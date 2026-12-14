import * as THREE from 'three';

export class BattleRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 4500);

    this.entityMeshes = new Map();
    this.zoneMeshes = new Map();
    this.particles = [];
    this.hangarMesh = null;
    this.hangarAngle = 0;

    this._initLightingAndSky();
    this._initTerrain();

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initLightingAndSky() {
    this.scene.background = new THREE.Color(0x7c98b3);
    this.scene.fog = new THREE.FogExp2(0x8ba3b8, 0.00055);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x4b5338, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 1.5);
    sun.position.set(350, 520, 280);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 50;
    sun.shadow.camera.far = 1600;
    const d = 550;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);
  }

  getTerrainHeight(x, z) {
    // Deterministic rolling hills with flat capture-zone plateaus
    const distCenter = Math.hypot(x, z);
    const plateauFactor = Math.min(1, Math.max(0, (distCenter - 160) / 260));
    const h =
      Math.sin(x * 0.0065) * Math.cos(z * 0.0065) * 18 +
      Math.sin(x * 0.018 + z * 0.012) * 5.5;
    return h * plateauFactor;
  }

  _initTerrain() {
    const size = 2800;
    const segments = 120;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const cGrass = new THREE.Color(0x475935);
    const cDirt = new THREE.Color(0x695e48);
    const cRock = new THREE.Color(0x5b615e);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getTerrainHeight(x, z);
      pos.setY(i, y);

      const c = y > 10 ? cRock : y < -4 ? cDirt : cGrass;
      colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.05
    });

    const terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Tactical cover rocks & bunker blocks scattered across battlefield
    const rockGeo = new THREE.DodecahedronGeometry(6, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: 0.9 });
    for (let i = 0; i < 65; i++) {
      const rx = (Math.sin(i * 73.1) * 0.5) * 1300;
      const rz = (Math.cos(i * 41.7) * 0.5) * 1300;
      if (Math.hypot(rx, rz) < 45) continue;
      const ry = this.getTerrainHeight(rx, rz);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(rx, ry + 2.2, rz);
      rock.scale.set(1 + (i % 3) * 0.6, 0.8 + (i % 2) * 0.5, 1 + ((i + 1) % 3) * 0.5);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
    }
  }

  buildVehicleMesh(spec, team = 'ally') {
    const root = new THREE.Group();
    const baseHex =
      spec.nation === 'USA' ? 0x4b5c3e :
      spec.nation === 'GER' ? 0x565c61 : 0x3e5438;
    const mat = new THREE.MeshStandardMaterial({
      color: baseHex,
      roughness: 0.65,
      metalness: 0.25
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.8 });

    if (spec.domain === 'ground') {
      const isHeavy = spec.role.includes('Heavy') || spec.role.includes('Main');
      const isLight = spec.role.includes('Light') || spec.role.includes('Armored');
      const w = isHeavy ? 3.8 : isLight ? 2.6 : 3.2;
      const h = isHeavy ? 1.5 : 1.25;
      const l = isHeavy ? 7.2 : isLight ? 5.0 : 6.1;

      // Hull
      const hull = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
      hull.position.y = h * 0.5 + 0.45;
      hull.castShadow = true;
      hull.receiveShadow = true;
      root.add(hull);

      // Tracks
      const trackGeo = new THREE.BoxGeometry(0.65, 0.9, l * 1.04);
      const leftTrack = new THREE.Mesh(trackGeo, darkMat);
      leftTrack.position.set(-w * 0.5 - 0.15, 0.55, 0);
      const rightTrack = new THREE.Mesh(trackGeo, darkMat);
      rightTrack.position.set(w * 0.5 + 0.15, 0.55, 0);
      root.add(leftTrack, rightTrack);

      // Rotating Turret Group
      const turretPivot = new THREE.Group();
      turretPivot.position.set(0, h + 0.45, -0.2);

      const turretW = w * 0.68;
      const turretH = 0.95;
      const turretL = l * 0.46;
      const turretMesh = new THREE.Mesh(new THREE.BoxGeometry(turretW, turretH, turretL), mat);
      turretMesh.position.y = turretH * 0.5;
      turretMesh.castShadow = true;
      turretPivot.add(turretMesh);

      // Main Gun Barrel (+Z forward)
      const barrelLen = spec.branch === 'spaa' ? 2.6 : isHeavy ? 5.4 : 4.2;
      const barrelRad = spec.branch === 'spaa' ? 0.08 : 0.14;
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(barrelRad, barrelRad * 1.15, barrelLen, 10),
        darkMat
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, turretH * 0.5, turretL * 0.5 + barrelLen * 0.45);
      turretPivot.add(barrel);

      root.add(turretPivot);
      root.userData.turretPivot = turretPivot;
    } else {
      // Aircraft Silhouette (Fighter vs Strike/Bomber)
      const isBomber = spec.branch === 'strike';
      const fuseLen = isBomber ? 11.5 : 9.5;
      const wingSpan = isBomber ? 15.5 : 11.4;

      const fuselage = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, fuseLen, 10),
        mat
      );
      fuselage.rotation.x = Math.PI / 2;
      fuselage.castShadow = true;
      root.add(fuselage);

      // Canopy
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.55, 1.9),
        new THREE.MeshStandardMaterial({ color: 0x88c0d0, roughness: 0.2, metalness: 0.8 })
      );
      canopy.position.set(0, 0.65, 0.4);
      root.add(canopy);

      // Main Wings
      const wings = new THREE.Mesh(new THREE.BoxGeometry(wingSpan, 0.18, 2.1), mat);
      wings.position.set(0, 0.05, 0.6);
      wings.castShadow = true;
      root.add(wings);

      // Tailplane & Vertical Stabilizer
      const hStab = new THREE.Mesh(new THREE.BoxGeometry(wingSpan * 0.34, 0.12, 1.0), mat);
      hStab.position.set(0, 0.15, -fuseLen * 0.42);
      const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 1.2), mat);
      vStab.position.set(0, 0.85, -fuseLen * 0.42);
      root.add(hStab, vStab);
    }

    // Subtle team identification beacon
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ color: team === 'ally' ? 0x3b82f6 : 0xef4444 })
    );
    beacon.position.y = spec.domain === 'ground' ? 3.2 : 1.8;
    root.add(beacon);

    return root;
  }

  showHangarVehicle(spec) {
    this.clearBattleEntities();
    if (this.hangarMesh) {
      this.scene.remove(this.hangarMesh);
    }
    this.hangarMesh = this.buildVehicleMesh(spec, 'ally');
    const y = this.getTerrainHeight(0, 0) + (spec.domain === 'air' ? 3.2 : 0);
    this.hangarMesh.position.set(0, y, 0);
    this.scene.add(this.hangarMesh);
  }

  clearHangar() {
    if (this.hangarMesh) {
      this.scene.remove(this.hangarMesh);
      this.hangarMesh = null;
    }
  }

  setupCaptureZones(zones) {
    for (const m of this.zoneMeshes.values()) this.scene.remove(m);
    this.zoneMeshes.clear();

    for (const z of zones) {
      const ringGeo = new THREE.RingGeometry(z.radius - 1.2, z.radius, 48);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.set(z.x, this.getTerrainHeight(z.x, z.z) + 0.8, z.z);
      this.scene.add(mesh);
      this.zoneMeshes.set(z.id, mesh);
    }
  }

  updateZoneVisuals(zones) {
    for (const z of zones) {
      const mesh = this.zoneMeshes.get(z.id);
      if (!mesh) continue;
      mesh.material.color.setHex(
        z.owner === 'ally' ? 0x3b82f6 : z.owner === 'enemy' ? 0xef4444 : 0xe69d24
      );
    }
  }

  syncEntities(entities) {
    const activeIds = new Set();
    for (const ent of entities) {
      if (!ent.alive) continue;
      activeIds.add(ent.id);

      let mesh = this.entityMeshes.get(ent.id);
      if (!mesh) {
        mesh = this.buildVehicleMesh(ent.spec, ent.team);
        this.scene.add(mesh);
        this.entityMeshes.set(ent.id, mesh);
      }

      mesh.position.set(ent.x, ent.y, ent.z);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = ent.yaw;
      mesh.rotation.x = ent.pitch || 0;
      mesh.rotation.z = ent.roll || 0;

      if (mesh.userData.turretPivot) {
        mesh.userData.turretPivot.rotation.y = ent.turretYaw - ent.yaw;
      }
    }

    for (const [id, mesh] of this.entityMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.entityMeshes.delete(id);
      }
    }
  }

  clearBattleEntities() {
    for (const mesh of this.entityMeshes.values()) {
      this.scene.remove(mesh);
    }
    this.entityMeshes.clear();
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];
  }

  spawnExplosion(x, y, z, scale = 1.0) {
    const geo = new THREE.SphereGeometry(1.4 * scale, 10, 10);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff7b29, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.particles.push({ mesh, life: 0.55, maxLife: 0.55, grow: 9 * scale });
  }

  spawnTracer(start, end, color = 0xffcc44) {
    const points = [new THREE.Vector3(start.x, start.y, start.z), new THREE.Vector3(end.x, end.y, end.z)];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.particles.push({ mesh: line, life: 0.14, maxLife: 0.14, grow: 0 });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      if (p.grow > 0) {
        p.mesh.scale.addScalar(p.grow * dt);
      }
      if (p.mesh.material) {
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      }
    }
  }

  renderHangar(dt) {
    if (this.hangarMesh) {
      this.hangarAngle += dt * 0.32;
      this.hangarMesh.rotation.y = this.hangarAngle;
      const basePos = this.hangarMesh.position;
      this.camera.position.set(basePos.x + 11, basePos.y + 4.2, basePos.z + 11);
      this.camera.lookAt(basePos.x, basePos.y + 1.4, basePos.z);
    }
    this.renderer.render(this.scene, this.camera);
  }

  renderBattle(player, cameraState) {
    if (player && player.alive) {
      const { aimYaw, aimPitch, sniperZoom, freeLook } = cameraState;
      const lookYaw = freeLook ? aimYaw : player.spec.domain === 'ground' ? aimYaw : player.yaw;
      const lookPitch = aimPitch;

      if (player.spec.domain === 'ground') {
        if (sniperZoom) {
          this.camera.fov = 24;
          this.camera.position.set(
            player.x + Math.sin(player.turretYaw) * 1.6,
            player.y + 2.35,
            player.z + Math.cos(player.turretYaw) * 1.6
          );
          const target = new THREE.Vector3(
            this.camera.position.x + Math.sin(player.turretYaw) * 120 * Math.cos(lookPitch),
            this.camera.position.y + Math.sin(lookPitch) * 120,
            this.camera.position.z + Math.cos(player.turretYaw) * 120 * Math.cos(lookPitch)
          );
          this.camera.lookAt(target);
        } else {
          this.camera.fov = 62;
          const dist = 13.5;
          const height = 4.6;
          this.camera.position.set(
            player.x - Math.sin(lookYaw) * dist,
            player.y + height - Math.sin(lookPitch) * 5,
            player.z - Math.cos(lookYaw) * dist
          );
          this.camera.lookAt(
            player.x + Math.sin(lookYaw) * 28,
            player.y + 2.0 + Math.sin(lookPitch) * 22,
            player.z + Math.cos(lookYaw) * 28
          );
        }
      } else {
        // Aircraft 3rd-person chase camera
        this.camera.fov = sniperZoom ? 38 : 68;
        const dist = 18;
        this.camera.position.set(
          player.x - Math.sin(player.yaw) * Math.cos(player.pitch) * dist,
          player.y + 4.2 - Math.sin(player.pitch) * dist,
          player.z - Math.cos(player.yaw) * Math.cos(player.pitch) * dist
        );
        this.camera.lookAt(
          player.x + Math.sin(player.yaw) * 60,
          player.y + Math.sin(player.pitch) * 60,
          player.z + Math.cos(player.yaw) * 60
        );
      }
      this.camera.updateProjectionMatrix();
    }

    this.renderer.render(this.scene, this.camera);
  }
}
