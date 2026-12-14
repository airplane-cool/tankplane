import { normalizeAngle } from '../engine/physics.js';

// Adaptive AI state machine scaling accuracy, diamond angling, cover reversal, and lead prediction

export class BotController {
  constructor(playerLevel = 1, targetBR = 3.3) {
    this.playerLevel = playerLevel;
    this.targetBR = targetBR;
    // Skill factor scales from 0.35 (rookie) to 0.95 (veteran ace)
    this.skill = Math.min(0.95, 0.35 + playerLevel * 0.03 + targetBR * 0.04);
  }

  computeInput(bot, allEntities, zones, dt) {
    const input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      aimYaw: bot.turretYaw || bot.yaw,
      aimPitch: 0,
      fire: false,
      throttleUp: true,
      throttleDown: false
    };

    // Find nearest hostile
    let nearestEnemy = null;
    let nearestDist = Infinity;
    for (const other of allEntities) {
      if (!other.alive || other.team === bot.team) continue;
      // Ground tanks prioritize ground targets unless SPAA
      if (bot.spec.domain === 'ground' && bot.spec.branch !== 'spaa' && other.spec.domain === 'air') continue;
      const d = Math.hypot(other.x - bot.x, other.z - bot.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = other;
      }
    }

    if (bot.spec.domain === 'ground') {
      // Tactical objective: move toward uncaptured or enemy capture zone
      let targetZone = zones.find(z => z.owner !== bot.team) || zones[0];
      let navX = targetZone ? targetZone.x : 0;
      let navZ = targetZone ? targetZone.z : 0;

      // Veteran bots reverse into cover while reloading
      const isReloading = bot.reloadTimer > 0.4;
      if (nearestEnemy && nearestDist < 340) {
        const angleToEnemy = Math.atan2(nearestEnemy.x - bot.x, nearestEnemy.z - bot.z);

        // Lead-target calculation based on shell velocity
        const shellVel = bot.spec.shells[0].vel || 750;
        const flightTime = nearestDist / shellVel;
        const leadX = nearestEnemy.x + (nearestEnemy.vx || 0) * flightTime * this.skill;
        const leadZ = nearestEnemy.z + (nearestEnemy.vz || 0) * flightTime * this.skill;

        // Add skill-scaled dispersion jitter
        const jitter = (1 - this.skill) * 0.09 * Math.sin(performance.now() * 0.004 + bot.seed);
        input.aimYaw = Math.atan2(leadX - bot.x, leadZ - bot.z) + jitter;

        // Veteran diamond hull angling (~35 deg off enemy line of fire)
        if (this.skill > 0.6 && nearestDist < 240) {
          const desiredHullYaw = normalizeAngle(angleToEnemy + 0.62);
          const hullErr = normalizeAngle(desiredHullYaw - bot.yaw);
          if (Math.abs(hullErr) > 0.12) {
            input.left = hullErr > 0;
            input.right = hullErr < 0;
          }
          if (isReloading) {
            input.backward = true;
          }
        } else if (nearestDist > 130) {
          // Advance toward enemy
          const err = normalizeAngle(angleToEnemy - bot.yaw);
          input.forward = true;
          input.left = err > 0.12;
          input.right = err < -0.12;
        }

        // Fire when turret aligned
        const turretErr = Math.abs(normalizeAngle(input.aimYaw - bot.turretYaw));
        const fireThreshold = 0.05 + (1 - this.skill) * 0.08;
        if (turretErr < fireThreshold && bot.reloadTimer <= 0) {
          input.fire = true;
        }
      } else {
        // Patrol / Capture Zone
        const err = normalizeAngle(Math.atan2(navX - bot.x, navZ - bot.z) - bot.yaw);
        input.forward = true;
        input.left = err > 0.12;
        input.right = err < -0.12;
        input.aimYaw = bot.yaw;
      }
    } else {
      // Aircraft AI: Boom-and-Zoom & Lead Pursuit
      if (nearestEnemy) {
        const dist3D = Math.hypot(
          nearestEnemy.x - bot.x,
          nearestEnemy.y - bot.y,
          nearestEnemy.z - bot.z
        );
        const shellVel = bot.spec.shells[0].vel || 850;
        const t = dist3D / shellVel;
        const lx = nearestEnemy.x + (nearestEnemy.vx || 0) * t * this.skill;
        const ly = Math.max(95, nearestEnemy.y + (nearestEnemy.vy || 0) * t * this.skill);
        const lz = nearestEnemy.z + (nearestEnemy.vz || 0) * t * this.skill;

        input.aimYaw = Math.atan2(lx - bot.x, lz - bot.z);
        input.aimPitch = Math.atan2(ly - bot.y, Math.hypot(lx - bot.x, lz - bot.z));

        const yawErr = Math.abs(normalizeAngle(input.aimYaw - bot.yaw));
        if (dist3D < 680 && yawErr < 0.14 && bot.reloadTimer <= 0) {
          input.fire = true;
        }
      } else {
        // Orbit airspace at 220m altitude
        const orbitAngle = performance.now() * 0.00025 + bot.seed;
        const tx = Math.cos(orbitAngle) * 450;
        const tz = Math.sin(orbitAngle) * 450;
        input.aimYaw = Math.atan2(tx - bot.x, tz - bot.z);
        input.aimPitch = Math.atan2(220 - bot.y, 200);
      }
    }

    return input;
  }
}
