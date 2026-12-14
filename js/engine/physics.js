// Arcade & Realistic ground/flight physics, ballistics, and sloped armor penetration

export function isArcadeMode(mode) {
  return mode === 'GAB' || mode === 'AAB';
}

export function stepGroundEntity(ent, input, dt, mode, getTerrainHeight) {
  const arcade = isArcadeMode(mode);
  const boost = arcade ? 1.32 : 1.0;

  const maxSpeedMs = (ent.spec.speed / 3.6) * boost;
  const accel = (ent.spec.hpPerTon || 15) * (arcade ? 1.45 : 0.95) * (ent.modules.engine / 100);
  const turnRate = (arcade ? 1.55 : 0.98) * (Math.PI / 180) * 55;

  // Throttle & Brake
  if (input.forward) {
    ent.speed = Math.min(maxSpeedMs, ent.speed + accel * dt);
  } else if (input.backward) {
    ent.speed = Math.max(-maxSpeedMs * 0.45, ent.speed - accel * 1.15 * dt);
  } else {
    // Rolling resistance
    const drag = arcade ? 14 : 7.5;
    if (Math.abs(ent.speed) < 0.2) ent.speed = 0;
    else ent.speed -= Math.sign(ent.speed) * Math.min(Math.abs(ent.speed), drag * dt);
  }

  // Hull steering
  const steerDir = ent.speed < -0.5 ? -1 : 1;
  if (input.left) ent.yaw += turnRate * steerDir * dt;
  if (input.right) ent.yaw -= turnRate * steerDir * dt;

  // Position integration & terrain clamping
  ent.vx = Math.sin(ent.yaw) * ent.speed;
  ent.vz = Math.cos(ent.yaw) * ent.speed;
  ent.x = Math.max(-1250, Math.min(1250, ent.x + ent.vx * dt));
  ent.z = Math.max(-1250, Math.min(1250, ent.z + ent.vz * dt));
  ent.y = getTerrainHeight(ent.x, ent.z);

  // Terrain slope pitch/roll alignment
  const hFront = getTerrainHeight(ent.x + Math.sin(ent.yaw) * 2.5, ent.z + Math.cos(ent.yaw) * 2.5);
  const hRight = getTerrainHeight(ent.x + Math.cos(ent.yaw) * 2.0, ent.z - Math.sin(ent.yaw) * 2.0);
  ent.pitch = Math.atan2(hFront - ent.y, 2.5);
  ent.roll = Math.atan2(ent.y - hRight, 2.0);

  // Turret traverse toward desired aimYaw
  const turretRadSec = ((ent.spec.turretSpeed || 22) * (arcade ? 1.35 : 1.0) * Math.PI) / 180;
  let diff = normalizeAngle(input.aimYaw - ent.turretYaw);
  const step = Math.sign(diff) * Math.min(Math.abs(diff), turretRadSec * dt);
  ent.turretYaw = normalizeAngle(ent.turretYaw + step);
  ent.gunPitch = Math.max(-0.18, Math.min(0.42, input.aimPitch || 0));
}

export function stepAirEntity(ent, input, dt, mode, getTerrainHeight) {
  const arcade = isArcadeMode(mode);
  const maxSpeedMs = ((ent.spec.speed || 650) / 3.6) * (arcade ? 1.25 : 1.0);
  const stallSpeedMs = arcade ? 35 : 58;

  // Throttle control
  if (input.throttleUp) ent.throttle = Math.min(1, ent.throttle + 0.55 * dt);
  if (input.throttleDown) ent.throttle = Math.max(0.15, ent.throttle - 0.55 * dt);

  const engineFactor = 0.45 + 0.55 * (ent.modules.engine / 100);
  const targetSpeed = Math.max(stallSpeedMs, maxSpeedMs * ent.throttle * engineFactor);

  // Energy retention (ARB loses speed in climbs, gains in dives)
  const gravityEnergy = arcade ? 0 : -Math.sin(ent.pitch) * 24 * dt;
  ent.speed += (targetSpeed - ent.speed) * (arcade ? 1.4 : 0.55) * dt + gravityEnergy;
  ent.speed = Math.max(stallSpeedMs * 0.85, Math.min(maxSpeedMs * 1.18, ent.speed));

  // Mouse-aim virtual instructor steers nose toward aimYaw / aimPitch
  const wingEfficiency = 0.5 + 0.5 * (ent.modules.wings / 100);
  const turnAgility = (26 / (ent.spec.turnTime || 20)) * (arcade ? 1.45 : 1.0) * wingEfficiency;

  const yawErr = normalizeAngle(input.aimYaw - ent.yaw);
  const pitchErr = Math.max(-1.1, Math.min(1.1, (input.aimPitch || 0) - ent.pitch));

  ent.yaw = normalizeAngle(ent.yaw + Math.max(-turnAgility, Math.min(turnAgility, yawErr * 2.4)) * dt);
  ent.pitch = Math.max(-1.25, Math.min(1.25, ent.pitch + Math.max(-turnAgility, Math.min(turnAgility, pitchErr * 2.4)) * dt));

  // Bank roll into turns
  const desiredRoll = Math.max(-1.2, Math.min(1.2, -yawErr * 1.8));
  ent.roll += (desiredRoll - ent.roll) * 5.0 * dt;

  // Realistic stall nose-drop
  if (!arcade && ent.speed < stallSpeedMs) {
    ent.pitch -= 0.45 * dt;
  }

  ent.vx = Math.sin(ent.yaw) * Math.cos(ent.pitch) * ent.speed;
  ent.vy = Math.sin(ent.pitch) * ent.speed;
  ent.vz = Math.cos(ent.yaw) * Math.cos(ent.pitch) * ent.speed;

  ent.x = Math.max(-1350, Math.min(1350, ent.x + ent.vx * dt));
  ent.y += ent.vy * dt;
  ent.z = Math.max(-1350, Math.min(1350, ent.z + ent.vz * dt));

  const floor = getTerrainHeight(ent.x, ent.z) + 2.5;
  if (ent.y < floor) {
    ent.y = floor;
    if (ent.pitch < -0.35) {
      // Crash impact
      ent.hp = 0;
    } else {
      ent.pitch = Math.max(0.05, ent.pitch);
    }
  }
}

export function evaluateArmorPenetration(shell, distance, attackerPos, target) {
  if (target.spec.domain === 'air') {
    return {
      status: 'green',
      penetrated: true,
      damage: shell.dmg * (shell.type === 'HEI' || shell.type === 'HE' ? 1.35 : 1.0),
      effectiveArmor: 8,
      penAtRange: shell.pen
    };
  }

  // Penetration drop-off over distance
  const dropFactor = shell.type === 'HEATFS' || shell.type === 'HEAT'
    ? 1.0
    : Math.max(0.42, 1 - (distance / 2200) * 0.45);
  const penAtRange = shell.pen * dropFactor;

  // Determine impact facing (Front / Side / Rear)
  const dx = attackerPos.x - target.x;
  const dz = attackerPos.z - target.z;
  const angleToAttacker = Math.atan2(dx, dz);
  const relAngle = Math.abs(normalizeAngle(angleToAttacker - target.yaw));

  let baseArmor = target.spec.armor.front;
  let slopeDeg = target.spec.armor.slope || 20;

  if (relAngle > (Math.PI * 3) / 4) {
    baseArmor = target.spec.armor.rear;
    slopeDeg = 10;
  } else if (relAngle > Math.PI / 4) {
    baseArmor = target.spec.armor.side;
    slopeDeg = 15;
    // Diamond angling bonus if player angles hull at ~35-55 deg
    const obliquity = Math.abs(relAngle - Math.PI / 2);
    slopeDeg += (obliquity * 180) / Math.PI * 0.55;
  }

  const rad = (Math.min(72, slopeDeg) * Math.PI) / 180;
  const effectiveArmor = baseArmor / Math.max(0.3, Math.cos(rad));

  // HE splashes light roofs/tracks
  if (shell.type === 'HE') {
    const canOverpressure = shell.pen >= baseArmor * 0.45;
    return {
      status: canOverpressure ? 'yellow' : 'red',
      penetrated: canOverpressure,
      damage: canOverpressure ? shell.dmg : shell.dmg * 0.14,
      effectiveArmor: Math.round(effectiveArmor),
      penAtRange: Math.round(penAtRange)
    };
  }

  const ratio = penAtRange / effectiveArmor;
  if (ratio >= 1.15) {
    return {
      status: 'green',
      penetrated: true,
      damage: shell.dmg,
      effectiveArmor: Math.round(effectiveArmor),
      penAtRange: Math.round(penAtRange)
    };
  } else if (ratio >= 0.88) {
    const success = Math.random() < 0.55;
    return {
      status: 'yellow',
      penetrated: success,
      damage: success ? shell.dmg * 0.72 : 0,
      effectiveArmor: Math.round(effectiveArmor),
      penAtRange: Math.round(penAtRange)
    };
  }

  return {
    status: 'red',
    penetrated: false,
    damage: 0,
    effectiveArmor: Math.round(effectiveArmor),
    penAtRange: Math.round(penAtRange)
  };
}

export function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
