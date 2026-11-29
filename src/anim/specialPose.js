// Procedural rigs for the humanoid Slime and floating Ghost enemies.
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => {
  const x = clamp01(v)
  return x * x * (3 - 2 * x)
}

export const SLIME_HOP_SPEED = 5.6
export const SLIME_WALK_SPEED = 4.8
export const SLIME_ATTACK_DURATION = 0.82
export const SLIME_HIT_DURATION = 0.58
export const SLIME_DEATH_DURATION = 1.25
export const GHOST_FLOAT_SPEED = 1.55
export const GHOST_GLIDE_SPEED = 2.25
export const GHOST_SCARE_DURATION = 1.05

export const SLIME_MODES = ['slimeIdle', 'slimeWalk', 'slimeHop', 'slimeAttack', 'slimeHit', 'slimeDeath']
export const GHOST_MODES = ['ghostFloat', 'ghostGlide', 'ghostScare']

export function getSlimeParts(root) {
  const body = root.getObjectByName('SlimeBody')
  if (!body) return null
  const legL = root.getObjectByName('SlimeLegL')
  const legR = root.getObjectByName('SlimeLegR')
  return {
    body,
    head: root.getObjectByName('SlimeHead'),
    armL: root.getObjectByName('SlimeArmL'),
    armR: root.getObjectByName('SlimeArmR'),
    elbowL: root.getObjectByName('SlimeElbowL'),
    elbowR: root.getObjectByName('SlimeElbowR'),
    legL,
    legR,
    legRestL: legL?.position.clone(),
    legRestR: legR?.position.clone(),
    kneeL: root.getObjectByName('SlimeKneeL'),
    kneeR: root.getObjectByName('SlimeKneeR'),
    footL: root.getObjectByName('SlimeFootL'),
    footR: root.getObjectByName('SlimeFootR'),
    jaw: root.getObjectByName('SlimeJaw'),
    tongue: root.getObjectByName('SlimeTongue'),
    handL: root.getObjectByName('SlimeHandL'),
    handR: root.getObjectByName('SlimeHandR'),
    drips: ['SlimeDripArmL', 'SlimeDripArmR', 'SlimeDripTongue', 'SlimeDripTorsoL', 'SlimeDripTorsoR', 'SlimeDripWaist']
      .map((name) => root.getObjectByName(name))
      .filter(Boolean),
    deathChunks: [1, 2, 3, 4].map((i) => {
      const obj = root.getObjectByName('SlimeDeathChunk' + i)
      return obj ? {
        obj,
        origin: obj.position.clone(),
        direction: [
          [-0.9, 0.7, 0.8],
          [0.8, 0.9, 0.7],
          [-0.65, 0.45, 0.9],
          [0.75, 0.35, -0.8],
        ][i - 1],
      } : null
    }).filter(Boolean),
  }
}

export function getGhostParts(root) {
  const body = root.getObjectByName('GhostBody')
  if (!body) return null
  return {
    body,
    armL: root.getObjectByName('GhostArmL'),
    armR: root.getObjectByName('GhostArmR'),
  }
}

export function poseSlime(root, parts, t, osU, weights) {
  const idle = (weights.slimeIdle ?? 0) + (weights.idle ?? 0)
  const walk = (weights.slimeWalk ?? 0) + (weights.walk ?? 0)
  const hop = (weights.slimeHop ?? 0) + (weights.sprint ?? 0) + (weights.sprintArmed ?? 0)
  const attack = weights.slimeAttack ?? 0
  const hit = weights.slimeHit ?? 0
  const death = weights.slimeDeath ?? 0
  const phase = t * SLIME_HOP_SPEED
  const walkPhase = t * SLIME_WALK_SPEED

  // One scalar is applied to the complete rig: every cube, especially the
  // oversized head, keeps its proportions throughout every animation.
  let y = 0
  let z = 0
  let bodyScale = 1
  let pitch = 0.105 * idle + 0.15 * walk + 0.025 * hop
  let yaw = Math.sin(t * 0.55) * 0.025 * idle
  let roll = 0

  y += (0.5 + 0.5 * Math.sin(t * 1.65)) * 0.035 * idle
  y -= 0.045 * walk
  bodyScale += Math.sin(t * 1.65) * 0.006 * idle
  if (parts.head) {
    parts.head.rotation.set(
      0.055 + 0.045 * walk + Math.sin(t * 0.8) * 0.018 * idle,
      Math.sin(t * 0.48) * 0.035 * idle,
      Math.sin(t * 0.7) * 0.022 * idle
    )
  }

  const hopStride = Math.sin(phase)
  const hopLanding = Math.pow(Math.max(0, Math.cos(phase)), 10)

  // Walk as a grounded alternating two-step cycle. A foot only rises during
  // its forward swing; during the opposite half-cycle it stays at floor level.
  const leftStride = Math.sin(walkPhase)
  const rightStride = Math.sin(walkPhase + Math.PI)
  const leftSwing = Math.max(0, leftStride)
  const rightSwing = Math.max(0, rightStride)
  const leftLift = Math.pow(leftSwing, 1.35) * 0.105 * walk
  const rightLift = Math.pow(rightSwing, 1.35) * 0.105 * walk
  const leftLegSwing = -leftStride * 0.17 * walk + Math.sin(phase) * 0.18 * hop
  const rightLegSwing = -rightStride * 0.17 * walk - Math.sin(phase) * 0.18 * hop
  const leftKneeFlex = Math.max(0, -leftStride) * 0.14 * walk
  const rightKneeFlex = Math.max(0, -rightStride) * 0.14 * walk

  // Keep the torso almost level: the feet are too long for large body pitches.
  y += Math.max(0, hopStride) * 0.25 * hop
  bodyScale += hopLanding * 0.014 * hop
  yaw += Math.sin(walkPhase * 0.5) * 0.012 * walk

  const idleArm = Math.sin(t * 1.7) * 0.025 * idle
  const leftArmSwing = -leftStride * 0.2 * walk - Math.sin(phase) * 0.18 * hop + idleArm
  const rightArmSwing = -rightStride * 0.2 * walk + Math.sin(phase) * 0.18 * hop - idleArm

  // The arms reach forward with bent elbows, not straight down at the sides.
  const forwardReach = 0.48 + 0.22 * walk + 0.06 * hop
  const leftReachSwing = Math.sin(walkPhase) * 0.11 * walk
  const rightReachSwing = Math.sin(walkPhase + Math.PI) * 0.11 * walk
  if (parts.armL) parts.armL.rotation.set(-0.025 + leftArmSwing, forwardReach + leftReachSwing, -0.035)
  if (parts.armR) parts.armR.rotation.set(-0.025 + rightArmSwing, -forwardReach - rightReachSwing, 0.035)
  if (parts.elbowL) parts.elbowL.rotation.x = -0.08 - 0.38 * walk + Math.max(0, leftArmSwing) * 0.12
  if (parts.elbowR) parts.elbowR.rotation.x = -0.08 - 0.38 * walk + Math.max(0, rightArmSwing) * 0.12
  if (parts.jaw) parts.jaw.rotation.set(0, 0, 0)
  if (parts.tongue) {
    parts.tongue.rotation.set(Math.sin(t * 1.4) * 0.018 * idle, 0, Math.sin(t * 1.15) * 0.025 * idle)
    parts.tongue.scale.set(1, 1, 1)
  }
  if (parts.handL) parts.handL.rotation.z = Math.sin(t * 1.8) * 0.018 * idle
  if (parts.handR) parts.handR.rotation.z = -Math.sin(t * 1.65) * 0.02 * idle
  for (const [i, drip] of (parts.drips ?? []).entries()) {
    drip.rotation.z = Math.sin(t * 2.1 + i * 1.2) * 0.035 * idle
    drip.rotation.x = Math.cos(t * 1.7 + i) * 0.025 * idle
  }

  if (parts.legL) {
    parts.legL.position.y = (parts.legRestL?.y ?? 0.34) + leftLift
    parts.legL.position.z = (parts.legRestL?.z ?? 0) + leftStride * 0.035 * walk
    parts.legL.rotation.x = leftLegSwing
  }
  if (parts.legR) {
    parts.legR.position.y = (parts.legRestR?.y ?? 0.34) + rightLift
    parts.legR.position.z = (parts.legRestR?.z ?? 0) + rightStride * 0.035 * walk
    parts.legR.rotation.x = rightLegSwing
  }
  if (parts.kneeL) parts.kneeL.rotation.x = leftKneeFlex
  if (parts.kneeR) parts.kneeR.rotation.x = rightKneeFlex

  // Counter-rotate each foot against hip, knee and torso pitch. Its blocky
  // sole remains horizontal even though the tiny leg swings below the body.
  const leftToeUp = -0.1 * leftSwing * walk
  const rightToeUp = -0.1 * rightSwing * walk
  if (parts.footL) {
    parts.footL.rotation.x = -pitch - leftLegSwing - leftKneeFlex + leftToeUp
  }
  if (parts.footR) {
    parts.footR.rotation.x = -pitch - rightLegSwing - rightKneeFlex + rightToeUp
  }

  if (attack > 0.001) {
    const u = Math.min(SLIME_ATTACK_DURATION, Math.max(0, osU))
    const crouch = smooth(u / 0.16) * (1 - smooth((u - 0.14) / 0.12))
    const lunge = smooth((u - 0.15) / 0.12) * (1 - smooth((u - 0.49) / 0.13))
    const impact = smooth((u - 0.53) / 0.08) * (1 - smooth((u - 0.72) / 0.1))
    const recoil = Math.sin(Math.max(0, u - 0.65) * 24) * Math.exp(-Math.max(0, u - 0.65) * 11)

    y += (-0.035 * crouch + 0.13 * lunge - 0.025 * impact + 0.015 * recoil) * attack
    z += 0.28 * lunge * attack
    pitch += (0.06 * crouch + 0.2 * lunge - 0.05 * impact) * attack
    bodyScale *= 1 + (0.012 * lunge - 0.012 * impact) * attack

    if (parts.armL) parts.armL.rotation.x += (-0.22 * crouch + 0.62 * lunge + 0.18 * impact) * attack
    if (parts.armR) parts.armR.rotation.x += (-0.22 * crouch + 0.62 * lunge + 0.18 * impact) * attack
    if (parts.armL) parts.armL.rotation.y += 0.26 * lunge * attack
    if (parts.armR) parts.armR.rotation.y -= 0.26 * lunge * attack
    if (parts.elbowL) parts.elbowL.rotation.x -= 0.12 * lunge * attack
    if (parts.elbowR) parts.elbowR.rotation.x -= 0.12 * lunge * attack
    if (parts.jaw) parts.jaw.rotation.x = -0.22 * lunge * attack
    if (parts.tongue) {
      parts.tongue.rotation.z += 0.10 * lunge * attack
      parts.tongue.scale.set(1 + 0.06 * lunge * attack, 1 + 0.12 * lunge * attack, 1 + 0.08 * lunge * attack)
    }
    if (parts.legL) parts.legL.rotation.x += (0.1 * crouch - 0.12 * lunge) * attack
    if (parts.legR) parts.legR.rotation.x += (0.1 * crouch - 0.12 * lunge) * attack
  }

  if (hit > 0.001) {
    const u = Math.min(SLIME_HIT_DURATION, Math.max(0, osU))
    const pulse = smooth(u / 0.045) * (1 - smooth((u - 0.08) / 0.42))
    const w = hit * pulse
    y += 0.025 * w
    bodyScale *= 1 + 0.025 * w
    yaw += 0.07 * w
    pitch -= 0.09 * w
    if (parts.head) {
      parts.head.rotation.x += 0.12 * w
      parts.head.rotation.z += 0.045 * w
    }
    if (parts.armL) parts.armL.rotation.x -= 0.3 * w
    if (parts.armR) parts.armR.rotation.x -= 0.32 * w
    if (parts.tongue) parts.tongue.rotation.z += 0.08 * w
  }

  // Death is a rigid voxel fall followed by a uniform shrink-away. The head
  // never gets flattened or reshaped.
  if (death > 0.001) {
    const u = Math.min(SLIME_DEATH_DURATION, Math.max(0, osU))
    const fall = smooth(u / 0.58)
    const disappear = smooth((u - 0.62) / 0.55)
    y -= (0.1 * fall + 0.28 * disappear) * death
    roll += 1.12 * fall * death
    bodyScale *= 1 - 0.98 * disappear * death
    if (parts.armL) parts.armL.rotation.z -= 0.18 * fall * death
    if (parts.armR) parts.armR.rotation.z += 0.18 * fall * death
    if (parts.jaw) parts.jaw.rotation.x = -0.16 * fall * death
    if (parts.tongue) parts.tongue.rotation.z = 0.18 * fall * death

    // Break into separate voxel chunks after the collapse, then scatter and fade.
    const burst = smooth((u - 0.22) / 0.28)
    const fade = 1 - smooth((u - 0.88) / 0.34)
    for (const chunk of parts.deathChunks ?? []) {
      const [dx, dy, dz] = chunk.direction
      chunk.obj.position.set(
        chunk.origin.x + dx * 0.52 * burst,
        chunk.origin.y + dy * 0.52 * burst,
        chunk.origin.z + dz * 0.52 * burst
      )
      chunk.obj.scale.setScalar(Math.max(0.001, 0.19 * burst * fade))
    }
  } else {
    for (const chunk of parts.deathChunks ?? []) {
      chunk.obj.position.copy(chunk.origin)
      chunk.obj.scale.setScalar(0.001)
    }
  }

  parts.body.position.set(0, y, z)
  parts.body.rotation.set(pitch, yaw, roll)
  parts.body.scale.setScalar(Math.max(0.02, bodyScale))
}

export function poseGhost(root, parts, t, osU, weights) {
  const floating = (weights.ghostFloat ?? 0) + (weights.idle ?? 0)
  const glide = (weights.ghostGlide ?? 0) + (weights.walk ?? 0) + (weights.sprint ?? 0) + (weights.sprintArmed ?? 0)
  const scare = weights.ghostScare ?? 0

  let y = 0.16
  let z = 0
  let sx = 1
  let sy = 1
  let sz = 1
  let rx = 0
  let ry = Math.sin(t * 0.7) * 0.035 * floating
  let rz = Math.sin(t * 0.9) * 0.035 * floating

  y += Math.sin(t * GHOST_FLOAT_SPEED) * 0.12 * floating
  sx += Math.sin(t * 1.1) * 0.018 * floating
  sy += Math.sin(t * 1.1 + 0.8) * 0.025 * floating

  const drift = Math.sin(t * GHOST_GLIDE_SPEED)
  y += (0.14 + Math.abs(drift) * 0.08) * glide
  z += drift * 0.12 * glide
  ry += drift * 0.1 * glide
  rz += Math.cos(t * GHOST_GLIDE_SPEED) * 0.07 * glide

  let armSwing = Math.sin(t * 1.7) * 0.1
  if (glide > 0.001) armSwing += -0.32 * glide
  if (scare > 0.001) {
    const u = Math.min(GHOST_SCARE_DURATION, Math.max(0, osU))
    const inhale = smooth(u / 0.2) * (1 - smooth((u - 0.24) / 0.18))
    const lunge = smooth((u - 0.24) / 0.12) * (1 - smooth((u - 0.62) / 0.2))
    const recoil = smooth((u - 0.68) / 0.16)
    y += (0.12 * inhale + 0.22 * lunge - 0.08 * recoil) * scare
    z += (0.48 * lunge) * scare
    sx += (0.16 * lunge - 0.08 * recoil) * scare
    sy += (0.12 * inhale + 0.14 * lunge) * scare
    sz += (0.16 * lunge) * scare
    rx += (-0.18 * lunge + 0.12 * recoil) * scare
    rz += Math.sin(u * 22) * 0.035 * lunge * scare
    armSwing += (0.85 * inhale + 1.05 * lunge - 0.5 * recoil) * scare
  }

  parts.body.position.set(0, y, z)
  parts.body.rotation.set(rx, ry, rz)
  parts.body.scale.set(sx, sy, sz)
  if (parts.armL) parts.armL.rotation.z = armSwing
  if (parts.armR) parts.armR.rotation.z = -armSwing
}
