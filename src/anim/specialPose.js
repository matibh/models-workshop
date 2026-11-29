// Lightweight procedural rigs for the Slime and Ghost enemies.
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => {
  const x = clamp01(v)
  return x * x * (3 - 2 * x)
}

export const SLIME_HOP_SPEED = 5.6
export const SLIME_ATTACK_DURATION = 0.82
export const GHOST_FLOAT_SPEED = 1.55
export const GHOST_GLIDE_SPEED = 2.25
export const GHOST_SCARE_DURATION = 1.05

export const SLIME_MODES = ['slimeIdle', 'slimeHop', 'slimeAttack']
export const GHOST_MODES = ['ghostFloat', 'ghostGlide', 'ghostScare']

export function getSlimeParts(root) {
  const body = root.getObjectByName('SlimeBody')
  return body ? { body } : null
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
  const hop = (weights.slimeHop ?? 0) + (weights.walk ?? 0) + (weights.sprint ?? 0) + (weights.sprintArmed ?? 0)
  const attack = weights.slimeAttack ?? 0
  const phase = t * SLIME_HOP_SPEED

  let y = 0
  let z = 0
  let sx = 1
  let sy = 1
  let sz = 1
  let rx = 0
  let ry = Math.sin(t * 0.55) * 0.025 * idle

  y += (0.022 * Math.sin(t * 1.65)) * idle
  sx += 0.025 * Math.sin(t * 1.65 + 1.2) * idle
  sy += 0.035 * Math.sin(t * 1.65) * idle

  // A short anticipation and a quick elastic landing sell the jelly material.
  const jump = Math.max(0, Math.sin(phase))
  const landing = Math.pow(Math.max(0, Math.cos(phase)), 10)
  y += jump * 0.39 * hop
  sx += (jump * 0.1 + landing * 0.15) * hop
  sz += (jump * 0.1 + landing * 0.15) * hop
  sy += (-jump * 0.2 - landing * 0.26) * hop
  z += Math.sin(phase) * 0.045 * hop
  ry += Math.sin(phase) * 0.055 * hop
  rx += -Math.max(0, Math.cos(phase)) * 0.035 * hop

  if (attack > 0.001) {
    const u = Math.min(SLIME_ATTACK_DURATION, Math.max(0, osU))
    const crouch = smooth(u / 0.16) * (1 - smooth((u - 0.14) / 0.12))
    const launch = smooth((u - 0.15) / 0.12) * (1 - smooth((u - 0.48) / 0.12))
    const impact = smooth((u - 0.54) / 0.08) * (1 - smooth((u - 0.7) / 0.12))
    const rebound = Math.sin(Math.max(0, u - 0.62) * 24) * Math.exp(-Math.max(0, u - 0.62) * 12)
    y += (-0.1 * crouch + 0.58 * launch - 0.055 * impact + 0.05 * rebound) * attack
    z += 0.46 * launch * attack
    sx += (0.2 * launch + 0.2 * impact) * attack
    sz += (0.2 * launch + 0.2 * impact) * attack
    sy += (-0.28 * crouch + 0.22 * launch - 0.34 * impact + 0.06 * rebound) * attack
    rx += (-0.16 * launch + 0.08 * impact) * attack
  }

  parts.body.position.set(0, y, z)
  parts.body.rotation.set(rx, ry, 0)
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
