# tankplane (this is ai made)
# SKY & STEEL — Browser-Based 3D Combined-Arms Combat Game

A 100% client-side, zero-build 3D vehicular combat game inspired by *War Thunder*, built with **Three.js** (WebGL), **PeerJS** (WebRTC peer-to-peer online multiplayer), and **Web Audio API**.

## Features
- **Four Distinct Game Modes:**
  - **Ground Arcade Battles (GAB):** Boosted engine/turret response, enemy markers, automatic rangefinder, and real-time sloped armor penetration indicator (Green / Yellow / Red).
  - **Ground Realistic Battles (GRB):** Heavier tank inertia, no enemy nameplates, mil-dot sniper optics (`Shift`), and a Spawn Point (SP) system.
  - **Air Arcade Battles (AAB):** Mouse-aim virtual instructor, boosted energy retention, and dynamic 3D lead-target indicator within 800m.
  - **Air Realistic Battles (ARB):** Energy-bleed climb/dive aerodynamics, stall speeds, and unassisted gunnery.
- **30-Vehicle Tech Tree (Ranks I–V):** Playable vehicles across **USA**, **Germany**, and **USSR** spanning Light, Medium/MBT, Heavy, SPAA, Fighters, and Strike Aircraft with persistent `localStorage` Research Points (RP) and Silver Lions (SL).
- **Serverless Online Multiplayer (PeerJS):** Host a room (`?room=SS-XXXX`), share a one-click invite URL, and automatically backfill empty slots (up to 12v12) with BR- and level-scaled AI bots.

## Local Testing
Because ES Modules require HTTP(S) rather than `file://`, serve the directory with any static file server:

```bash
# Python 3
python3 -m http.server 8080

# Or Node.js npx
npx serve .
