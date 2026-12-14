// Serverless WebRTC PeerJS Networking Manager (Host/Client Mesh + Hybrid Bot Backfill)

export class PeerManager {
  constructor(callbacks) {
    this.callbacks = callbacks; // { onLog, onRosterUpdate, onRemoteState, onBattleStart, onEvent }
    this.peer = null;
    this.isHost = false;
    this.roomId = null;
    this.connections = new Map(); // peerId -> { conn, meta }
    this.hostConn = null;
    this.pingMs = 0;
    this._pingTimer = null;
  }

  _shortCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `SS-${num}`;
  }

  hostRoom(playerMeta, mode, teamSize) {
    this.disconnect();
    this.isHost = true;
    const code = this._shortCode();
    this.roomId = code;

    this.peer = new window.Peer(code);

    this.peer.on('open', (id) => {
      this.callbacks.onLog(`Room live! Share code: ${id}`);
      this.callbacks.onRosterUpdate(this.getRoster(playerMeta));
    });

    this.peer.on('connection', (conn) => {
      this._setupHostConnection(conn, playerMeta, mode, teamSize);
    });

    this.peer.on('error', (err) => {
      this.callbacks.onLog(`PeerJS Notice: ${err.type || err.message}`);
    });

    this._pingTimer = setInterval(() => {
      this.broadcast({ type: 'ping', t: performance.now() }, false);
    }, 2000);

    return code;
  }

  _setupHostConnection(conn, hostMeta, mode, teamSize) {
    conn.on('open', () => {
      this.connections.set(conn.peer, {
        conn,
        meta: { id: conn.peer, name: `Pilot-${conn.peer.slice(-4)}`, vehicleId: 'us_m4a1', br: 3.3 }
      });
      this.callbacks.onLog(`Peer connected: ${conn.peer}`);
      this.callbacks.onRosterUpdate(this.getRoster(hostMeta));

      conn.send({
        type: 'welcome',
        mode,
        teamSize,
        roster: this.getRoster(hostMeta)
      });
    });

    conn.on('data', (packet) => {
      if (!packet || !packet.type) return;
      if (packet.type === 'hello') {
        const entry = this.connections.get(conn.peer);
        if (entry) entry.meta = { ...entry.meta, ...packet.meta, id: conn.peer };
        this.callbacks.onRosterUpdate(this.getRoster(hostMeta));
        this.broadcast({ type: 'roster', roster: this.getRoster(hostMeta) }, true);
      } else if (packet.type === 'pong') {
        this.pingMs = Math.round(performance.now() - packet.t);
      } else if (packet.type === 'state') {
        this.callbacks.onRemoteState(conn.peer, packet.entity);
      } else if (packet.type === 'fire' || packet.type === 'hit') {
        this.callbacks.onEvent(conn.peer, packet);
        // Relay event to other peers
        this.broadcast(packet, true, conn.peer);
      }
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      this.callbacks.onLog(`Peer disconnected: ${conn.peer}`);
      this.callbacks.onRosterUpdate(this.getRoster(hostMeta));
    });
  }

  joinRoom(targetRoomId, playerMeta) {
    this.disconnect();
    this.isHost = false;
    this.roomId = targetRoomId.trim().toUpperCase();

    this.peer = new window.Peer();
    this.peer.on('open', () => {
      this.callbacks.onLog(`Connecting to Host ${this.roomId}...`);
      const conn = this.peer.connect(this.roomId, { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        this.callbacks.onLog(`Connected to Host ${this.roomId}!`);
        conn.send({ type: 'hello', meta: playerMeta });
      });

      conn.on('data', (packet) => {
        if (!packet || !packet.type) return;
        if (packet.type === 'welcome') {
          this.callbacks.onRosterUpdate(packet.roster);
        } else if (packet.type === 'roster') {
          this.callbacks.onRosterUpdate(packet.roster);
        } else if (packet.type === 'start_battle') {
          this.callbacks.onBattleStart(packet.mode, packet.teamSize);
        } else if (packet.type === 'world_snapshot') {
          this.callbacks.onRemoteState('host', packet.entities);
        } else if (packet.type === 'ping') {
          conn.send({ type: 'pong', t: packet.t });
        } else if (packet.type === 'fire' || packet.type === 'hit') {
          this.callbacks.onEvent('host', packet);
        }
      });

      conn.on('close', () => {
        this.callbacks.onLog('Disconnected from Host.');
        this.hostConn = null;
      });
    });

    this.peer.on('error', (err) => {
      this.callbacks.onLog(`Connection Error: ${err.type || err.message}`);
    });
  }

  broadcast(packet, reliable = false, excludePeerId = null) {
    if (!this.isHost) return;
    for (const [peerId, entry] of this.connections.entries()) {
      if (peerId === excludePeerId) continue;
      if (entry.conn && entry.conn.open) {
        entry.conn.send(packet);
      }
    }
  }

  sendToHost(packet) {
    if (!this.isHost && this.hostConn && this.hostConn.open) {
      this.hostConn.send(packet);
    }
  }

  isConnected() {
    if (this.isHost) return this.connections.size > 0;
    return !!(this.hostConn && this.hostConn.open);
  }

  getPeerCount() {
    if (this.isHost) return 1 + this.connections.size;
    return this.hostConn && this.hostConn.open ? 2 : 1;
  }

  getRoster(localMeta) {
    const list = [{ ...localMeta, role: this.isHost ? 'HOST' : 'CLIENT' }];
    for (const entry of this.connections.values()) {
      list.push({ ...entry.meta, role: 'PEER' });
    }
    return list;
  }

  disconnect() {
    if (this._pingTimer) clearInterval(this._pingTimer);
    this.connections.clear();
    if (this.hostConn) this.hostConn.close();
    this.hostConn = null;
    if (this.peer) this.peer.destroy();
    this.peer = null;
    this.isHost = false;
    this.roomId = null;
  }
}
