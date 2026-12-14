import { VEHICLES, BRANCHES, getVehicleById, getVehiclesByNation } from './data/techTree.js';
import { BattleRenderer } from './engine/renderer.js';
import { stepGroundEntity, stepAirEntity, evaluateArmorPenetration, normalizeAngle } from './engine/physics.js';
import { BotController } from './ai/botController.js';
import { PeerManager } from './network/peerManager.js';
import { SoundEngine } from './audio/soundEngine.js';

const SAVE_KEY = 'sky_and_steel_profile_v1';

class SkyAndSteelGame {
  constructor() {
    this.profile = this._loadProfile();
    this.selectedNation = 'USA';
    this.selectedVehicleId = this.profile.lineups.USA[0];
    this.mode = 'GAB';
    this.teamSize = 8;

    this.state = 'HANGAR'; // HANGAR | BATTLE
    this.renderer = new BattleRenderer(document.getElementById('game-canvas'));
    this.sound = new SoundEngine();

    // Battle state
    this.entities = [];
    this.playerEntity = null;
    this.botAI = null;
    this.zones = [];
    this.tickets = { ally: 1000, enemy: 1000 };
    this.spawnPoints = 450;
    this.selectedShellIdx = 0;
    this.matchStats = { kills: 0, captures: 0, hits: 0 };

    // Input & Camera state
    this.keys = {};
    this.cameraState = {
      aimYaw: 0,
      aimPitch: 0,
      sniperZoom: false,
      freeLook: false
    };

    // Networking
    this.peerMgr = new PeerManager({
      onLog: (msg) => {
        document.getElementById('lobby-log').textContent = msg;
      },
      onRosterUpdate: (roster) => this._renderLobbyRoster(roster),
      onRemoteState: (senderId, payload) => this._handleRemoteState(senderId, payload),
      onBattleStart: (mode, teamSize) => {
        this.mode = mode;
        this.teamSize = teamSize;
        document.getElementById('game-mode-select').value = mode;
        this.startBattle();
      },
      onEvent: (senderId, pkt) => this._handleRemoteEvent(pkt)
    });

    this._bindUI();
    this._bindInputs();
    this._checkUrlInvite();
    this._refreshHangarUI();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _loadProfile() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (_) {}
    }
    return {
      sl: 150000,
      rp: 2500,
      xp: 0,
      level: 1,
      owned: ['us_m3_stuart', 'us_m4a1', 'us_p51d', 'ger_pz2c', 'ger_pz4f2', 'ger_bf109f4', 'ussr_bt5', 'ussr_t34_1942', 'ussr_yak3'],
      researching: { USA: 'us_m24_chaffee', GER: 'ger_tiger_h1', USSR: 'ussr_is2' },
      rpProgress: {},
      lineups: {
        USA: ['us_m4a1', 'us_m3_stuart', 'us_p51d'],
        GER: ['ger_pz4f2', 'ger_pz2c', 'ger_bf109f4'],
        USSR: ['ussr_t34_1942', 'ussr_bt5', 'ussr_yak3']
      }
    };
  }

  _saveProfile() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.profile));
  }

  _checkUrlInvite() {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
      document.getElementById('lobby-modal').classList.remove('hidden');
      document.getElementById('join-room-input').value = room;
      this.peerMgr.joinRoom(room, this._getLocalMeta());
    }
  }

  _getLocalMeta() {
    const v = getVehicleById(this.selectedVehicleId);
    return {
      name: `Commander Lvl.${this.profile.level}`,
      vehicleId: v.id,
      br: v.br
    };
  }

  _bindUI() {
    // Mode selector
    document.getElementById('game-mode-select').addEventListener('change', (e) => {
      this.mode = e.target.value;
      this._autoPickDomainVehicle();
      this._refreshHangarUI();
    });

    // Start Battle
    document.getElementById('btn-to-battle').addEventListener('click', () => {
      this.sound.unlock();
      if (this.peerMgr.isHost) {
        this.teamSize = parseInt(document.getElementById('lobby-team-size').value, 10) || 8;
        this.peerMgr.broadcast({ type: 'start_battle', mode: this.mode, teamSize: this.teamSize }, true);
      }
      this.startBattle();
    });

    // Nation tabs in Hangar
    document.querySelectorAll('.nation-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nation-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedNation = btn.dataset.nation;
        this.selectedVehicleId = this.profile.lineups[this.selectedNation][0];
        this._autoPickDomainVehicle();
        this._refreshHangarUI();
      });
    });

    // Tech Tree Modal
    document.getElementById('btn-open-techtree').addEventListener('click', () => {
      document.getElementById('techtree-modal').classList.remove('hidden');
      this._renderTechTree(this.selectedNation);
    });
    document.getElementById('btn-close-techtree').addEventListener('click', () => {
      document.getElementById('techtree-modal').classList.add('hidden');
    });
    document.querySelectorAll('.nation-btn-tt').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nation-btn-tt').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderTechTree(btn.dataset.nation);
      });
    });

    // Lobby Modal
    document.getElementById('btn-open-lobby').addEventListener('click', () => {
      document.getElementById('lobby-modal').classList.remove('hidden');
    });
    document.getElementById('btn-close-lobby').addEventListener('click', () => {
      document.getElementById('lobby-modal').classList.add('hidden');
    });
    document.getElementById('btn-host-match').addEventListener('click', () => {
      const tSize = parseInt(document.getElementById('lobby-team-size').value, 10) || 8;
      const code = this.peerMgr.hostRoom(this._getLocalMeta(), this.mode, tSize);
      document.getElementById('host-room-box').classList.remove('hidden');
      document.getElementById('host-room-id').value = code;
    });
    document.getElementById('btn-copy-room').addEventListener('click', () => {
      const code = document.getElementById('host-room-id').value;
      const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
      navigator.clipboard?.writeText(url);
      document.getElementById('lobby-log').textContent = `Invite URL copied: ${url}`;
    });
    document.getElementById('btn-join-match').addEventListener('click', () => {
      const code = document.getElementById('join-room-input').value;
      if (code) this.peerMgr.joinRoom(code, this._getLocalMeta());
    });

    // Exit / Return Hangar
    document.getElementById('btn-leave-battle').addEventListener('click', () => this.returnToHangar());
    document.getElementById('btn-return-hangar').addEventListener('click', () => this.returnToHangar());
  }

  _autoPickDomainVehicle() {
    const reqDomain = this.mode.startsWith('A') ? 'air' : 'ground';
    const current = getVehicleById(this.selectedVehicleId);
    if (current.domain !== reqDomain) {
      const lineup = this.profile.lineups[this.selectedNation];
      const match = lineup.map(getVehicleById).find((v) => v.domain === reqDomain);
      if (match) this.selectedVehicleId = match.id;
    }
  }

  _refreshHangarUI() {
    document.getElementById('hud-level').textContent = this.profile.level;
    document.getElementById('hud-sl').textContent = `${this.profile.sl.toLocaleString()} SL`;
    document.getElementById('hud-rp').textContent = `${this.profile.rp.toLocaleString()} RP`;

    const spec = getVehicleById(this.selectedVehicleId);
    document.getElementById('card-nation').textContent = spec.nation;
    document.getElementById('card-br').textContent = `BR ${spec.br.toFixed(1)}`;
    document.getElementById('card-name').textContent = spec.name;
    document.getElementById('card-class').textContent = `Rank ${spec.rank} • ${spec.role}`;

    const statsEl = document.getElementById('card-stats');
    if (spec.domain === 'ground') {
      statsEl.innerHTML = `
        <div class="stat-cell"><span>ARMOR (F/S/R)</span><strong>${spec.armor.front}/${spec.armor.side}/${spec.armor.rear} mm</strong></div>
        <div class="stat-cell"><span>MAX PENETRATION</span><strong>${spec.gun.pen} mm</strong></div>
        <div class="stat-cell"><span>RELOAD TIME</span><strong>${spec.gun.reload.toFixed(1)} s</strong></div>
        <div class="stat-cell"><span>MAX SPEED</span><strong>${spec.speed} km/h</strong></div>
      `;
      document.getElementById('controls-list').innerHTML =
        'WASD: Drive • Mouse: Aim Turret • LMB: Fire Cannon • Shift: Sniper Sight • 1-3: Select Shell';
    } else {
      statsEl.innerHTML = `
        <div class="stat-cell"><span>MAX SPEED</span><strong>${spec.speed} km/h</strong></div>
        <div class="stat-cell"><span>CLIMB RATE</span><strong>${spec.climbRate} m/s</strong></div>
        <div class="stat-cell"><span>TURN TIME</span><strong>${spec.turnTime} s</strong></div>
        <div class="stat-cell"><span>ARMAMENT</span><strong>${spec.shells[0].code}</strong></div>
      `;
      document.getElementById('controls-list').innerHTML =
        'Mouse: Virtual Instructor Aim • W/S: Throttle • LMB: Fire Guns • Space: Drop Bombs';
    }

    // Crew Slots
    const slotsEl = document.getElementById('crew-slots');
    slotsEl.innerHTML = '';
    for (const vid of this.profile.lineups[this.selectedNation]) {
      const v = getVehicleById(vid);
      const div = document.createElement('div');
      div.className = `crew-slot ${vid === this.selectedVehicleId ? 'selected' : ''}`;
      div.innerHTML = `
        <div class="slot-top"><span>BR ${v.br.toFixed(1)}</span><span>RANK ${v.rank}</span></div>
        <div class="slot-name">${v.name}</div>
        <div class="slot-type">${v.role}</div>
      `;
      div.addEventListener('click', () => {
        this.selectedVehicleId = vid;
        this._refreshHangarUI();
      });
      slotsEl.appendChild(div);
    }

    this.renderer.showHangarVehicle(spec);
  }

  _renderTechTree(nation) {
    document.getElementById('tt-nation-title').textContent = nation;
    const grid = document.getElementById('techtree-grid');
    grid.innerHTML = '';

    const nationVehicles = getVehiclesByNation(nation);
    for (let rank = 1; rank <= 5; rank++) {
      const row = document.createElement('div');
      row.className = 'rank-row';
      row.innerHTML = `<span class="rank-label">RANK ${rank}</span>`;

      for (const branch of BRANCHES) {
        const v = nationVehicles.find((item) => item.rank === rank && item.branch === branch);
        const cell = document.createElement('div');
        if (!v) {
          row.appendChild(cell);
          continue;
        }

        const owned = this.profile.owned.includes(v.id);
        const prereqMet = !v.prereq || this.profile.owned.includes(v.prereq);
        const prog = this.profile.rpProgress[v.id] || 0;
        const researched = owned || prog >= v.rpCost;
        const isTarget = this.profile.researching[nation] === v.id;

        cell.className = `tt-node ${owned ? 'owned' : !prereqMet ? 'locked' : isTarget ? 'researching' : ''}`;
        cell.innerHTML = `
          <div>
            <div class="tt-node-top"><span>BR ${v.br.toFixed(1)}</span><span>${v.domain.toUpperCase()}</span></div>
            <div class="tt-node-name">${v.name}</div>
          </div>
        `;

        const btn = document.createElement('button');
        btn.className = 'tt-node-btn';

        if (owned) {
          btn.classList.add('equip');
          btn.textContent = 'ASSIGN TO CREW';
          btn.addEventListener('click', () => {
            const lineup = this.profile.lineups[nation];
            if (!lineup.includes(v.id)) {
              lineup[0] = v.id;
            }
            this.selectedNation = nation;
            this.selectedVehicleId = v.id;
            this._saveProfile();
            this._refreshHangarUI();
            document.getElementById('techtree-modal').classList.add('hidden');
          });
        } else if (!prereqMet) {
          btn.textContent = `REQ: ${getVehicleById(v.prereq).name}`;
          btn.disabled = true;
        } else if (researched) {
          btn.classList.add('buy');
          btn.textContent = `ORDER (${v.slCost.toLocaleString()} SL)`;
          btn.addEventListener('click', () => {
            if (this.profile.sl >= v.slCost) {
              this.profile.sl -= v.slCost;
              this.profile.owned.push(v.id);
              this._saveProfile();
              this._refreshHangarUI();
              this._renderTechTree(nation);
            }
          });
        } else {
          btn.textContent = isTarget
            ? `RESEARCHING (${prog}/${v.rpCost} RP)`
            : `RESEARCH (${v.rpCost} RP)`;
          btn.addEventListener('click', () => {
            this.profile.researching[nation] = v.id;
            this._saveProfile();
            this._renderTechTree(nation);
          });
        }

        cell.appendChild(btn);
        row.appendChild(cell);
      }

      grid.appendChild(row);
    }
  }

  _renderLobbyRoster(roster) {
    const list = document.getElementById('lobby-player-list');
    list.innerHTML = roster
      .map((p) => `<li><strong>[${p.role}]</strong> ${p.name} — BR ${Number(p.br).toFixed(1)}</li>`)
      .join('');
    document.getElementById('lobby-mini-status').innerHTML =
      `STATUS: <span class="status-dot online"></span> CONNECTED (${roster.length} PILOTS)`;
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (this.state !== 'BATTLE') return;

      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.cameraState.sniperZoom = !this.cameraState.sniperZoom;
        document.getElementById('sniper-vignette').classList.toggle('hidden', !this.cameraState.sniperZoom);
      }
      if (e.code === 'Digit1') this._selectShell(0);
      if (e.code === 'Digit2') this._selectShell(1);
      if (e.code === 'Digit3') this._selectShell(2);
      if (e.code === 'Space' && this.playerEntity?.spec.domain === 'air') {
        this._dropOrdnance(this.playerEntity);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.state !== 'BATTLE') return;
      if (document.pointerLockElement === this.renderer.canvas) {
        this.cameraState.aimYaw = normalizeAngle(this.cameraState.aimYaw - e.movementX * 0.0024);
        this.cameraState.aimPitch = Math.max(-0.85, Math.min(0.85, this.cameraState.aimPitch - e.movementY * 0.002));
      } else {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        this.cameraState.aimYaw = normalizeAngle(-nx * Math.PI);
        this.cameraState.aimPitch = -ny * 0.55;
      }
    });

    this.renderer.canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'BATTLE') return;
      if (e.button === 0) {
        if (document.pointerLockElement !== this.renderer.canvas) {
          this.renderer.canvas.requestPointerLock?.();
        }
        if (this.playerEntity?.alive) {
          this._fireWeapon(this.playerEntity, this.selectedShellIdx);
        }
      }
    });
  }

  _selectShell(idx) {
    if (!this.playerEntity) return;
    if (idx < this.playerEntity.spec.shells.length) {
      this.selectedShellIdx = idx;
      this._renderAmmoSlots();
    }
  }

  // ==================== BATTLE LIFECYCLE ====================
  startBattle() {
    this.state = 'BATTLE';
    this.renderer.clearHangar();
    document.getElementById('hangar-ui').classList.remove('active');
    document.getElementById('hangar-ui').classList.add('hidden');
    document.getElementById('lobby-modal').classList.add('hidden');
    document.getElementById('techtree-modal').classList.add('hidden');
    document.getElementById('battle-hud').classList.remove('hidden');
    document.getElementById('debrief-overlay').classList.add('hidden');
    document.getElementById('respawn-overlay').classList.add('hidden');

    document.getElementById('hud-mode-badge').textContent = this.mode;
    this.tickets = { ally: 1000, enemy: 1000 };
    this.spawnPoints = 450;
    this.matchStats = { kills: 0, captures: 0, hits: 0 };
    this.entities = [];

    // Setup Capture Zones A, B, C
    this.zones = [
      { id: 'A', x: -240, z: 0, radius: 38, owner: 'neutral', progress: 0 },
      { id: 'B', x: 0, z: 0, radius: 42, owner: 'neutral', progress: 0 },
      { id: 'C', x: 240, z: 0, radius: 38, owner: 'neutral', progress: 0 }
    ];
    this.renderer.setupCaptureZones(this.zones);

    // Spawn Local Player
    const spec = getVehicleById(this.selectedVehicleId);
    this.playerEntity = this._createEntity('player_local', 'Player', 'ally', spec, 0, -420, 0);
    this.entities.push(this.playerEntity);
    this.cameraState.aimYaw = 0;
    this.cameraState.aimPitch = 0;
    this.selectedShellIdx = 0;

    // Initialize Adaptive Bot Controller matched to player BR and level
    this.botAI = new BotController(this.profile.level, spec.br);

    // Populate Teams with BR-matched AI Bots (Hybrid Backfill)
    const isAirMode = this.mode.startsWith('A');
    const pool = VEHICLES.filter(
      (v) => v.domain === (isAirMode ? 'air' : 'ground') && Math.abs(v.br - spec.br) <= 1.3
    );
    const candidates = pool.length > 0 ? pool : VEHICLES.filter((v) => v.domain === (isAirMode ? 'air' : 'ground'));

    for (let i = 1; i < this.teamSize; i++) {
      const botSpec = candidates[i % candidates.length];
      const offsetX = ((i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2)) * 45;
      this.entities.push(
        this._createEntity(`ally_bot_${i}`, `Ally Bot ${i}`, 'ally', botSpec, offsetX, -440, 0)
      );
    }

    for (let i = 0; i < this.teamSize; i++) {
      const botSpec = candidates[(i + 1) % candidates.length];
      const offsetX = ((i % 2 === 0 ? 1 : -1) * Math.ceil((i + 1) / 2)) * 45;
      this.entities.push(
        this._createEntity(`enemy_bot_${i}`, `Hostile ${botSpec.name}`, 'enemy', botSpec, offsetX, 440, Math.PI)
      );
    }

    this._renderAmmoSlots();
  }

  _createEntity(id, name, team, spec, x, z, yaw) {
    const isAir = spec.domain === 'air';
    const y = isAir ? 260 : this.renderer.getTerrainHeight(x, z);
    return {
      id,
      name,
      team,
      spec,
      alive: true,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      pitch: 0,
      roll: 0,
      turretYaw: yaw,
      gunPitch: 0,
      speed: isAir ? (spec.speed / 3.6) * 0.75 : 0,
      throttle: 0.85,
      hp: spec.hp,
      maxHp: spec.hp,
      reloadTimer: 0,
      bombsLeft: spec.ordnance?.bombs || 0,
      seed: Math.random() * 100,
      modules: { engine: 100, wings: 100, gunner: 100 }
    };
  }

  _renderAmmoSlots() {
    const container = document.getElementById('ammo-slots');
    if (!this.playerEntity) return;
    container.innerHTML = this.playerEntity.spec.shells
      .map(
        (s, idx) =>
          `<div class="ammo-slot ${idx === this.selectedShellIdx ? 'active' : ''}">[${idx + 1}] ${s.code} (${s.pen}mm)</div>`
      )
      .join('');
  }

  _fireWeapon(attacker, shellIdx = 0) {
    if (!attacker.alive || attacker.reloadTimer > 0) return;
    const shell = attacker.spec.shells[shellIdx] || attacker.spec.shells[0];
    attacker.reloadTimer = attacker.spec.gun.reload;

    if (attacker.id === 'player_local') {
      this.sound.playCannon(attacker.spec.gun.caliber);
      if (this.peerMgr.isConnected()) {
        const pkt = { type: 'fire', id: attacker.id, x: attacker.x, y: attacker.y, z: attacker.z, yaw: attacker.turretYaw };
        this.peerMgr.isHost ? this.peerMgr.broadcast(pkt, true) : this.peerMgr.sendToHost(pkt);
      }
    }

    const fireYaw = attacker.spec.domain === 'ground' ? attacker.turretYaw : attacker.yaw;
    const firePitch = attacker.spec.domain === 'ground' ? attacker.gunPitch : attacker.pitch;

    const dirX = Math.sin(fireYaw) * Math.cos(firePitch);
    const dirY = Math.sin(firePitch);
    const dirZ = Math.cos(fireYaw) * Math.cos(firePitch);

    const start = { x: attacker.x + dirX * 3.5, y: attacker.y + 2.1, z: attacker.z + dirZ * 3.5 };
    const maxRange = attacker.spec.domain === 'ground' ? 950 : 850;
    let end = { x: start.x + dirX * maxRange, y: start.y + dirY * maxRange, z: start.z + dirZ * maxRange };

    // Ray-sphere intersection check against opposing entities
    let hitTarget = null;
    let hitDist = maxRange;

    for (const target of this.entities) {
      if (!target.alive || target.id === attacker.id || target.team === attacker.team) continue;
      const toTargetX = target.x - start.x;
      const toTargetY = target.y + 1.4 - start.y;
      const toTargetZ = target.z - start.z;
      const proj = toTargetX * dirX + toTargetY * dirY + toTargetZ * dirZ;
      if (proj < 0 || proj > hitDist) continue;

      const closestX = start.x + dirX * proj;
      const closestY = start.y + dirY * proj;
      const closestZ = start.z + dirZ * proj;
      const perpDist = Math.hypot(target.x - closestX, target.y + 1.4 - closestY, target.z - closestZ);

      const hitRadius = target.spec.domain === 'air' ? 5.8 : 3.6;
      if (perpDist <= hitRadius) {
        hitDist = proj;
        hitTarget = target;
        end = { x: closestX, y: closestY, z: closestZ };
      }
    }

    this.renderer.spawnTracer(start, end, attacker.team === 'ally' ? 0xffcc44 : 0xff5544);

    if (hitTarget) {
      const result = evaluateArmorPenetration(shell, hitDist, attacker, hitTarget);
      if (result.penetrated) {
        hitTarget.hp -= result.damage;
        // Modular damage
        if (Math.random() < 0.35) {
          if (hitTarget.spec.domain === 'air') hitTarget.modules.wings = Math.max(30, hitTarget.modules.wings - 28);
          else hitTarget.modules.engine = Math.max(35, hitTarget.modules.engine - 25);
        }

        if (attacker.id === 'player_local') {
          this.matchStats.hits++;
          this.sound.playHitTick(hitTarget.hp <= 0);
          this._flashHitMarker();
        }

        if (hitTarget.hp <= 0) {
          this._destroyEntity(hitTarget, attacker);
        }
      } else if (attacker.id === 'player_local') {
        this.sound.playRicochet();
      }
    }
  }

  _dropOrdnance(aircraft) {
    if (aircraft.bombsLeft <= 0) return;
    aircraft.bombsLeft--;
    const impactX = aircraft.x + aircraft.vx * 1.4;
    const impactZ = aircraft.z + aircraft.vz * 1.4;
    const impactY = this.renderer.getTerrainHeight(impactX, impactZ);
    this.renderer.spawnExplosion(impactX, impactY, impactZ, 2.4);
    this.sound.playExplosion();

    for (const target of this.entities) {
      if (!target.alive || target.team === aircraft.team) continue;
      const d = Math.hypot(target.x - impactX, target.z - impactZ);
      if (d < 34) {
        target.hp -= (aircraft.spec.ordnance.bombDmg || 600) * (1 - d / 36);
        if (target.hp <= 0) this._destroyEntity(target, aircraft);
      }
    }
  }

  _destroyEntity(victim, killer) {
    if (!victim.alive) return;
    victim.alive = false;
    victim.hp = 0;
    this.renderer.spawnExplosion(victim.x, victim.y + 1.5, victim.z, 1.8);
    if (victim.id === 'player_local' || killer.id === 'player_local') {
      this.sound.playExplosion();
    }

    this.tickets[victim.team] = Math.max(0, this.tickets[victim.team] - 75);
    this._pushKillFeed(`${killer.name} ➔ [${killer.spec.name}] ➔ ${victim.name}`);

    if (killer.id === 'player_local') {
      this.matchStats.kills++;
      this.spawnPoints += 180;
    }

    if (victim.id === 'player_local') {
      this._openRespawnMenu();
    }
  }

  _pushKillFeed(text) {
    const feed = document.getElementById('kill-feed');
    const div = document.createElement('div');
    div.className = 'kill-item';
    div.textContent = text;
    feed.prepend(div);
    while (feed.children.length > 5) feed.removeChild(feed.lastChild);
  }

  _flashHitMarker() {
    const hm = document.getElementById('hit-marker');
    hm.classList.remove('hidden');
    clearTimeout(this._hmTimeout);
    this._hmTimeout = setTimeout(() => hm.classList.add('hidden'), 140);
  }

  _openRespawnMenu() {
    const overlay = document.getElementById('respawn-overlay');
    overlay.classList.remove('hidden');
    document.getElementById('respawn-sp').textContent = this.spawnPoints;

    const opts = document.getElementById('respawn-options');
    opts.innerHTML = '';

    for (const vid of this.profile.lineups[this.selectedNation]) {
      const v = getVehicleById(vid);
      if (this.mode.startsWith('A') && v.domain !== 'air') continue;
      if (this.mode === 'GAB' && v.domain !== 'ground') continue;

      const spCost = v.domain === 'air' ? 480 : 150;
      const btn = document.createElement('button');
      btn.className = 'respawn-btn';
      btn.disabled = this.spawnPoints < spCost;
      btn.innerHTML = `<strong>${v.name}</strong><br><small>${v.role} • Cost: ${spCost} SP</small>`;
      btn.addEventListener('click', () => {
        this.spawnPoints -= spCost;
        const idx = this.entities.findIndex((e) => e.id === 'player_local');
        const newEnt = this._createEntity('player_local', 'Player', 'ally', v, (Math.random() - 0.5) * 140, -420, 0);
        if (idx >= 0) this.entities[idx] = newEnt;
        else this.entities.push(newEnt);
        this.playerEntity = newEnt;
        this.selectedShellIdx = 0;
        this._renderAmmoSlots();
        overlay.classList.add('hidden');
      });
      opts.appendChild(btn);
    }
  }

  _updateZones(dt) {
    for (const z of this.zones) {
      let allyCount = 0;
      let enemyCount = 0;
      for (const e of this.entities) {
        if (!e.alive || e.spec.domain !== 'ground') continue;
        if (Math.hypot(e.x - z.x, e.z - z.z) <= z.radius) {
          if (e.team === 'ally') allyCount++;
          else enemyCount++;
        }
      }

      if (allyCount > 0 && enemyCount === 0) {
        z.progress = Math.min(100, z.progress + 14 * dt);
        if (z.progress >= 100 && z.owner !== 'ally') {
          z.owner = 'ally';
          this.matchStats.captures++;
          this.spawnPoints += 120;
        }
      } else if (enemyCount > 0 && allyCount === 0) {
        z.progress = Math.max(-100, z.progress - 14 * dt);
        if (z.progress <= -100 && z.owner !== 'enemy') {
          z.owner = 'enemy';
        }
      }

      const pill = document.getElementById(`zone-${z.id}`);
      if (pill) {
        pill.className = `zone-pill ${z.owner === 'ally' ? 'ally' : z.owner === 'enemy' ? 'enemy' : ''}`;
      }

      if (z.owner === 'ally') this.tickets.enemy = Math.max(0, this.tickets.enemy - 4.5 * dt);
      if (z.owner === 'enemy') this.tickets.ally = Math.max(0, this.tickets.ally - 4.5 * dt);
    }
    this.renderer.updateZoneVisuals(this.zones);
  }

  _updateBattleHUD() {
    if (!this.playerEntity) return;
    const p = this.playerEntity;

    document.getElementById('tickets-ally-val').textContent = Math.ceil(this.tickets.ally);
    document.getElementById('tickets-enemy-val').textContent = Math.ceil(this.tickets.enemy);
    document.getElementById('tickets-ally-fill').style.width = `${(this.tickets.ally / 1000) * 100}%`;
    document.getElementById('tickets-enemy-fill').style.width = `${(this.tickets.enemy / 1000) * 100}%`;

    const hdg = (((-p.yaw * 180) / Math.PI) % 360 + 360) % 360;
    document.getElementById('compass-heading').textContent = `HDG ${String(Math.round(hdg)).padStart(3, '0')}°`;

    document.getElementById('hud-sp').textContent = `SP: ${this.spawnPoints}`;
    document.getElementById('hud-ping').textContent = this.peerMgr.isConnected()
      ? `PING: ${this.peerMgr.pingMs}ms (${this.peerMgr.getPeerCount()} PEERS)`
      : 'PING: 0ms (LOCAL)';

    const spdKmh = Math.round(Math.abs(p.speed) * 3.6);
    if (p.spec.domain === 'ground') {
      document.getElementById('telem-line-1').textContent = `SPD: ${spdKmh} km/h | TURRET: ${Math.round((p.turretYaw * 180) / Math.PI)}°`;
      document.getElementById('telem-line-2').textContent = `HULL HP: ${Math.max(0, Math.round(p.hp))}/${p.maxHp}`;
      document.getElementById('telem-line-3').textContent = `ENGINE: ${p.modules.engine}% | SHELL: ${p.spec.shells[this.selectedShellIdx]?.code}`;
    } else {
      document.getElementById('telem-line-1').textContent = `IAS: ${spdKmh} km/h | ALT: ${Math.round(p.y)} m`;
      document.getElementById('telem-line-2').textContent = `THR: ${Math.round(p.throttle * 100)}% | BOMBS: ${p.bombsLeft}`;
      document.getElementById('telem-line-3').textContent = `AIRFRAME: ${Math.max(0, Math.round(p.hp))}/${p.maxHp} | WINGS: ${p.modules.wings}%`;
    }

    // Reload bar
    const reloadRatio = p.spec.gun.reload > 0 ? Math.max(0, 1 - p.reloadTimer / p.spec.gun.reload) : 1;
    document.getElementById('reload-progress').style.width = `${reloadRatio * 100}%`;
    document.getElementById('reload-text').textContent = reloadRatio >= 1 ? 'READY' : `${p.reloadTimer.toFixed(1)}s`;

    // Arcade Armor Penetration Indicator & Rangefinder
    const penDot = document.getElementById('pen-indicator');
    const rfText = document.getElementById('rangefinder-text');
    const leadCircle = document.getElementById('lead-indicator');
    penDot.className = 'pen-dot';
    leadCircle.classList.add('hidden');

    if (this.mode === 'GAB' && p.spec.domain === 'ground') {
      const fireYaw = p.turretYaw;
      const dirX = Math.sin(fireYaw);
      const dirZ = Math.cos(fireYaw);
      let aimedTarget = null;
      let aimedDist = 900;
      for (const e of this.entities) {
        if (!e.alive || e.team === 'ally') continue;
        const dx = e.x - p.x;
        const dz = e.z - p.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj > 0 && proj < aimedDist) {
          const perp = Math.hypot(dx - dirX * proj, dz - dirZ * proj);
          if (perp < 6) {
            aimedTarget = e;
            aimedDist = proj;
          }
        }
      }
      if (aimedTarget) {
        const res = evaluateArmorPenetration(p.spec.shells[this.selectedShellIdx], aimedDist, p, aimedTarget);
        penDot.classList.add(res.status);
        rfText.textContent = `${Math.round(aimedDist)} m (${res.penAtRange}/${res.effectiveArmor}mm)`;
      } else {
        rfText.textContent = '--- m';
      }
    } else if (this.mode === 'AAB' && p.spec.domain === 'air') {
      // Lead indicator on closest enemy aircraft within 800m
      const target = this.entities.find((e) => e.alive && e.team === 'enemy' && Math.hypot(e.x - p.x, e.z - p.z) < 800);
      if (target) {
        const d = Math.hypot(target.x - p.x, target.y - p.y, target.z - p.z);
        const t = d / (p.spec.shells[0].vel || 850);
        const lx = target.x + target.vx * t;
        const ly = target.y + target.vy * t;
        const lz = target.z + target.vz * t;
        const vec = new window.THREE.Vector3(lx, ly, lz);
        vec.project(this.renderer.camera);
        if (vec.z < 1) {
          leadCircle.classList.remove('hidden');
          leadCircle.style.left = `${(vec.x * 0.5 + 0.5) * window.innerWidth}px`;
          leadCircle.style.top = `${(-vec.y * 0.5 + 0.5) * window.innerHeight}px`;
        }
      }
    }

    this._renderTargetMarkers();
    this._renderMinimap();
  }

  _renderTargetMarkers() {
    const layer = document.getElementById('target-markers-layer');
    layer.innerHTML = '';
    const showEnemyMarkers = this.mode === 'GAB' || this.mode === 'AAB';

    for (const e of this.entities) {
      if (!e.alive || e.id === 'player_local') continue;
      if (e.team === 'enemy' && !showEnemyMarkers) continue;

      const d = Math.hypot(e.x - this.playerEntity.x, e.z - this.playerEntity.z);
      if (d > 1100) continue;

      // Project 3D position to screen
      const pos = this.renderer.entityMeshes.get(e.id)?.position.clone();
      if (!pos) continue;
      pos.y += 4.2;
      pos.project(this.renderer.camera);
      if (pos.z > 1) continue;

      const x = (pos.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-pos.y * 0.5 + 0.5) * window.innerHeight;

      const tag = document.createElement('div');
      tag.className = `target-marker ${e.team}`;
      tag.style.left = `${x}px`;
      tag.style.top = `${y}px`;
      tag.innerHTML = `▼<br>${e.spec.name}<br>${Math.round(d)}m`;
      layer.appendChild(tag);
    }
  }

  _renderMinimap() {
    const canvas = document.getElementById('minimap-canvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#14191e';
    ctx.fillRect(0, 0, w, h);

    const scale = w / 1600;
    const toMap = (wx, wz) => [w / 2 + wx * scale, h / 2 + wz * scale];

    // Zones
    for (const z of this.zones) {
      const [mx, my] = toMap(z.x, z.z);
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.fillStyle = z.owner === 'ally' ? '#3b82f6' : z.owner === 'enemy' ? '#ef4444' : '#e69d24';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(z.id, mx - 3, my + 3);
    }

    const showEnemies = this.mode === 'GAB' || this.mode === 'AAB';
    for (const e of this.entities) {
      if (!e.alive) continue;
      if (e.team === 'enemy' && !showEnemies) continue;
      const [mx, my] = toMap(e.x, e.z);
      ctx.beginPath();
      ctx.arc(mx, my, e.id === 'player_local' ? 4 : 3, 0, Math.PI * 2);
      ctx.fillStyle = e.id === 'player_local' ? '#39d353' : e.team === 'ally' ? '#60a5fa' : '#f87171';
      ctx.fill();
    }
  }

  _finishMatch(victory) {
    this.state = 'DEBRIEF';
    document.exitPointerLock?.();

    const slEarned = (victory ? 8500 : 3200) + this.matchStats.kills * 2400 + this.matchStats.captures * 1800;
    const rpEarned = (victory ? 1200 : 480) + this.matchStats.kills * 360 + this.matchStats.captures * 280;

    this.profile.sl += slEarned;
    this.profile.rp += rpEarned;
    this.profile.xp += rpEarned;
    this.profile.level = 1 + Math.floor(this.profile.xp / 3500);

    const targetId = this.profile.researching[this.selectedNation];
    if (targetId) {
      this.profile.rpProgress[targetId] = (this.profile.rpProgress[targetId] || 0) + rpEarned;
    }
    this._saveProfile();

    document.getElementById('debrief-result').textContent = victory ? 'MISSION ACCOMPLISHED — VICTORY' : 'DEFEAT — TICKETS DEPLETED';
    document.getElementById('debrief-stats').innerHTML = `
      <div>TARGETS DESTROYED: <strong>${this.matchStats.kills}</strong></div>
      <div>STRATEGIC ZONES CAPTURED: <strong>${this.matchStats.captures}</strong></div>
      <div>SILVER LIONS AWARDED: <strong class="silver">+${slEarned.toLocaleString()} SL</strong></div>
      <div>RESEARCH POINTS EARNED: <strong class="blue">+${rpEarned.toLocaleString()} RP</strong></div>
    `;
    document.getElementById('debrief-overlay').classList.remove('hidden');
  }

  returnToHangar() {
    this.state = 'HANGAR';
    document.exitPointerLock?.();
    this.renderer.clearBattleEntities();
    document.getElementById('battle-hud').classList.add('hidden');
    document.getElementById('hangar-ui').classList.remove('hidden');
    document.getElementById('hangar-ui').classList.add('active');
    this._refreshHangarUI();
  }

  _handleRemoteState(senderId, payload) {
    if (!this.peerMgr.isHost && Array.isArray(payload)) {
      // Client receives authoritative world snapshot from host
      for (const remote of payload) {
        if (remote.id === 'player_local') continue;
        let ent = this.entities.find((e) => e.id === remote.id);
        if (!ent) {
          ent = this._createEntity(remote.id, remote.name, remote.team, getVehicleById(remote.vehicleId), remote.x, remote.z, remote.yaw);
          this.entities.push(ent);
        }
        Object.assign(ent, remote);
      }
    }
  }

  _handleRemoteEvent(pkt) {
    if (pkt.type === 'fire') {
      this.sound.playCannon(75);
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'HANGAR') {
      this.renderer.renderHangar(dt);
    } else if (this.state === 'BATTLE') {
      // Step Player
      if (this.playerEntity && this.playerEntity.alive) {
        this.playerEntity.reloadTimer = Math.max(0, this.playerEntity.reloadTimer - dt);
        const pInput = {
          forward: !!this.keys['KeyW'],
          backward: !!this.keys['KeyS'],
          left: !!this.keys['KeyA'],
          right: !!this.keys['KeyD'],
          throttleUp: !!this.keys['KeyW'],
          throttleDown: !!this.keys['KeyS'],
          aimYaw: this.cameraState.aimYaw,
          aimPitch: this.cameraState.aimPitch
        };
        if (this.playerEntity.spec.domain === 'ground') {
          stepGroundEntity(this.playerEntity, pInput, dt, this.mode, (x, z) => this.renderer.getTerrainHeight(x, z));
        } else {
          stepAirEntity(this.playerEntity, pInput, dt, this.mode, (x, z) => this.renderer.getTerrainHeight(x, z));
        }
      }

      // Step AI Bots
      for (const ent of this.entities) {
        if (!ent.alive || ent.id === 'player_local') continue;
        ent.reloadTimer = Math.max(0, ent.reloadTimer - dt);
        const botInput = this.botAI.computeInput(ent, this.entities, this.zones, dt);
        if (ent.spec.domain === 'ground') {
          stepGroundEntity(ent, botInput, dt, this.mode, (x, z) => this.renderer.getTerrainHeight(x, z));
        } else {
          stepAirEntity(ent, botInput, dt, this.mode, (x, z) => this.renderer.getTerrainHeight(x, z));
        }
        if (botInput.fire) {
          this._fireWeapon(ent, 0);
        }
      }

      // Host broadcasts authoritative snapshot to WebRTC peers
      if (this.peerMgr.isHost && this.peerMgr.isConnected()) {
        const snapshot = this.entities.map((e) => ({
          id: e.id,
          name: e.name,
          team: e.team,
          vehicleId: e.spec.id,
          alive: e.alive,
          x: e.x,
          y: e.y,
          z: e.z,
          yaw: e.yaw,
          pitch: e.pitch,
          roll: e.roll,
          turretYaw: e.turretYaw,
          hp: e.hp
        }));
        this.peerMgr.broadcast({ type: 'world_snapshot', entities: snapshot }, false);
      }

      this._updateZones(dt);
      this.renderer.updateParticles(dt);
      this.renderer.syncEntities(this.entities);
      this.renderer.renderBattle(this.playerEntity, this.cameraState);
      this._updateBattleHUD();

      if (this.tickets.enemy <= 0) this._finishMatch(true);
      else if (this.tickets.ally <= 0) this._finishMatch(false);
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new SkyAndSteelGame();
});
