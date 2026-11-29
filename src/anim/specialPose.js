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
  return {
    body,
    head: root.getObjectByName('SlimeHead'),
    armL: root.getObjectByName('SlimeArmL'),
    armR: root.getObjectByName('SlimeArmR'),
    elbowL: root.getObjectByName('SlimeElbowL'),
    elbowR: root.getObjectByName('SlimeElbowR'),
    legL: root.getObjectByName('SlimeLegL'),
    legR: root.getObjectByName('SlimeLegR'),
    kneeL: root.getObjectByName('SlimeKneeL'),
    kneeR: root.getObjectByName('SlimeKneeR'),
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

  let y = 0
  let sx = 1
  let sy = 1
  let sz = 1
  let pitch = 0
  let yaw = Math.sin(t * 0.55) * 0.025 * idle

  // A heavy, slightly lopsided idle. The head and hands never stop moving.
  sx += Math.sin(t * 1.65 + 1.2) * 0.018 * idle
  sy += Math.sin(t * 1.65) * 0.018 * idle
  if (parts.head) {
    parts.head.rotation.set(Math.sin(t * 0.8) * 0.025 * idle, Math.sin(t * 0.48) * 0.055 * idle, Math.sin(t * 0.7) * 0.035 * idle)
  }

  const hopStride = Math.sin(phase)
  const walkStride = Math.sin(walkPhase)
  const hopLanding = Math.pow(Math.max(0, Math.cos(phase)), 10)
  const walkLanding = Math.pow(Math.max(0, Math.cos(walkPhase)), 10)
  y += Math.max(0, walkStride) * 0.1 * walk + Math.max(0, hopStride) * 0.24 * hop
  sx += (Math.max(0, walkStride) * 0.025 + walkLanding * 0.075) * walk
  sx += (Math.max(0, hopStride) * 0.035 + hopLanding * 0.12) * hop
  sz += (Math.max(0, walkStride) * 0.025 + walkLanding * 0.075) * walk
  sz += (Math.max(0, hopStride) * 0.035 + hopLanding * 0.12) * hop
  sy += (-Math.max(0, walkStride) * 0.035 - walkLanding * 0.1) * walk
  sy += (-Math.max(0, hopStride) * 0.08 - hopLanding * 0.17) * hop
  pitch += -Math.max(0, Math.cos(walkPhase)) * 0.035 * walk
  pitch += -Math.max(0, Math.cos(phase)) * 0.07 * hop

  const armSwing = Math.sin(phase) * 0.34 * hop + Math.sin(walkPhase) * 0.24 * walk + Math.sin(t * 1.7) * 0.035 * idle
  const legSwing = Math.sin(phase) * 0.3 * hop + Math.sin(walkPhase) * 0.22 * walk
  if (parts.armL) parts.armL.rotation.set(-0.04 - armSwing, 0, -0.09 + 0.025 * Math.sin(t) * idle)
  if (parts.armR) parts.armR.rotation.set(-0.04 + armSwing, 0, 0.09 - 0.025 * Math.sin(t) * idle)
  if (parts.elbowL) parts.elbowL.rotation.x = -0.08 + Math.max(0, armSwing) * 0.2
  if (parts.elbowR) parts.elbowR.rotation.x = -0.08 + Math.max(0, -armSwing) * 0.2
  if (parts.legL) parts.legL.rotation.x = legSwing
  if (parts.legR) parts.legR.rotation.x = -legSwing
  if (parts.kneeL) parts.kneeL.rotation.x = Math.max(0, -legSwing) * 0.55
  if (parts.kneeR) parts.kneeR.rotation.x = Math.max(0, legSwing) * 0.55

  if (attack > 0.001) {
    const u = Math.min(SLIME_ATTACK_DURATION, Math.max(0, osU))
    const crouch = smooth(u / 0.16) * (1 - smooth((u - 0.14) / 0.12))
    const lunge = smooth((u - 0.15) / 0.12) * (1 - smooth((u - 0.49) / 0.13))
    const impact = smooth((u - 0.53) / 0.08) * (1 - smooth((u - 0.72) / 0.1))
    const recoil = Math.sin(Math.max(0, u - 0.65) * 24) * Math.exp(-Math.max(0, u - 0.65) * 11)

    y += (-0.08 * crouch + 0.16 * lunge - 0.035 * impact + 0.025 * recoil) * attack
    pitch += (-0.12 * crouch - 0.34 * lunge + 0.1 * impact) * attack
    sx += (0.06 * lunge + 0.12 * impact) * attack
    sy += (-0.09 * crouch + 0.06 * lunge - 0.16 * impact + 0.035 * recoil) * attack
    sz += (0.06 * lunge + 0.12 * impact) * attack

    if (parts.armL) parts.armL.rotation.x = (-0.04 - 0.34 * crouch - 1.05 * lunge + 0.55 * impact) * attack + parts.armL.rotation.x * (1 - attack)
    if (parts.armR) parts.armR.rotation.x = (-0.04 - 0.34 * crouch - 1.05 * lunge + 0.55 * impact) * attack + parts.armR.rotation.x * (1 - attack)
    if (parts.elbowL) parts.elbowL.rotation.x = (-0.08 - 0.4 * lunge + 0.35 * impact) * attack + parts.elbowL.rotation.x * (1 - attack)
    if (parts.elbowR) parts.elbowR.rotation.x = (-0.08 - 0.4 * lunge + 0.35 * impact) * attack + parts.elbowR.rotation.x * (1 - attack)
    if (parts.legL) parts.legL.rotation.x = (0.12 * crouch - 0.12 * lunge) * attack + parts.legL.rotation.x * (1 - attack)
    if (parts.legR) parts.legR.rotation.x = (0.12 * crouch - 0.12 * lunge) * attack + parts.legR.rotation.x * (1 - attack)
    if (parts.kneeL) parts.kneeL.rotation.x = (0.32 * crouch + 0.08 * lunge) * attack + parts.kneeL.rotation.x * (1 - attack)
    if (parts.kneeR) parts.kneeR.rotation.x = (0.32 * crouch + 0.08 * lunge) * attack + parts.kneeR.rotation.x * (1 - attack)
  }

  // Hit: a fast recoil through the shoulders and head, then a clean return.
  if (hit > 0.001) {
    const u = Math.min(SLIME_HIT_DURATION, Math.max(0, osU))
    const pulse = smooth(u / 0.045) * (1 - smooth((u - 0.08) / 0.42))
    const w = hit * pulse
    y += 0.025 * w
    sx -= 0.045 * w
    sy += 0.045 * w
    sz -= 0.035 * w
    if (parts.head) {
      parts.head.rotation.x += 0.22 * w
      parts.head.rotation.z += 0.08 * w
    }
    if (parts.armL) {
      parts.armL.rotation.x += (-0.58 - parts.armL.rotation.x) * w
      parts.armL.rotation.z -= 0.12 * w
    }
    if (parts.armR) {
      parts.armR.rotation.x += (-0.62 - parts.armR.rotation.x) * w
      parts.armR.rotation.z += 0.12 * w
    }
    if (parts.elbowL) parts.elbowL.rotation.x += (0.42 - parts.elbowL.rotation.x) * w
    if (parts.elbowR) parts.elbowR.rotation.x += (0.42 - parts.elbowR.rotation.x) * w
    if (parts.legL) parts.legL.rotation.x += (0.12 - parts.legL.rotation.x) * w
    if (parts.legR) parts.legR.rotation.x += (0.12 - parts.legR.rotation.x) * w
  }

  // Death: the mass settles into a readable low, collapsed voxel pose.
  // The body pivot remains at floor level, so the squash never lifts the feet.
  if (death > 0.001) {
    const u = Math.min(SLIME_DEATH_DURATION, Math.max(0, osU))
    const collapse = smooth(u / 0.72)
    const settle = smooth((u - 0.24) / 0.72)
    const w = death * collapse
    yaw += 0.12 * settle * death
    sx *= 1 + 0.07 * w
    sy *= 1 - 0.43 * w
    sz *= 1 + 0.05 * w
    if (parts.head) {
      parts.head.rotation.x += -0.12 * w
      parts.head.rotation.z += 0.18 * settle * death
    }
    if (parts.armL) {
      parts.armL.rotation.x += (-0.22 - parts.armL.rotation.x) * w
      parts.armL.rotation.z += (-0.42 - parts.armL.rotation.z) * w
    }
    if (parts.armR) {
      parts.armR.rotation.x += (-0.22 - parts.armR.rotation.x) * w
      parts.armR.rotation.z += (0.42 - parts.armR.rotation.z) * w
    }
    if (parts.elbowL) parts.elbowL.rotation.x += (0.58 - parts.elbowL.rotation.x) * w
    if (parts.elbowR) parts.elbowR.rotation.x += (0.58 - parts.elbowR.rotation.x) * w
    if (parts.legL) parts.legL.rotation.x += (0.18 - parts.legL.rotation.x) * w
    if (parts.legR) parts.legR.rotation.x += (0.18 - parts.legR.rotation.x) * w
    if (parts.kneeL) parts.kneeL.rotation.x += (0.5 - parts.kneeL.rotation.x) * w
    if (parts.kneeR) parts.kneeR.rotation.x += (0.5 - parts.kneeR.rotation.x) * w
  }

  parts.body.position.set(0, y, 0)
  parts.body.rotation.set(pitch, yaw, 0)
  parts.body.scale.set(sx, sy, sz)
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
