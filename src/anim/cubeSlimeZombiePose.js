const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => { const x = clamp01(v); return x * x * (3 - 2 * x) }

export const CUBE_SLIME_WALK_SPEED = 5.0
export const CUBE_SLIME_RUN_SPEED = 9.2
export const CUBE_SLIME_ATTACK_DURATION = 0.88
export const CUBE_SLIME_JUMP_DURATION = 1.12
export const CUBE_SLIME_ZOMBIE_MODES = [
  'cubeSlimeIdle', 'cubeSlimeWalk', 'cubeSlimeRun', 'cubeSlimeAttack', 'cubeSlimeJump',
]

export function getCubeSlimeZombieParts(root) {
  const body = root.getObjectByName('CubeSlimeBody')
  if (!body) return null
  const legL = root.getObjectByName('CubeSlimeLegL')
  const legR = root.getObjectByName('CubeSlimeLegR')
  return {
    body,
    torso: root.getObjectByName('CubeSlimeTorso'),
    head: root.getObjectByName('CubeSlimeHead'),
    armL: root.getObjectByName('CubeSlimeArmL'),
    armR: root.getObjectByName('CubeSlimeArmR'),
    elbowL: root.getObjectByName('CubeSlimeElbowL'),
    elbowR: root.getObjectByName('CubeSlimeElbowR'),
    handL: root.getObjectByName('CubeSlimeHandL'),
    handR: root.getObjectByName('CubeSlimeHandR'),
    legL, legR,
    legRestL: legL?.position.clone(),
    legRestR: legR?.position.clone(),
    kneeL: root.getObjectByName('CubeSlimeKneeL'),
    kneeR: root.getObjectByName('CubeSlimeKneeR'),
    footL: root.getObjectByName('CubeSlimeFootL'),
    footR: root.getObjectByName('CubeSlimeFootR'),
    jaw: root.getObjectByName('CubeSlimeJaw'),
    tongue: root.getObjectByName('CubeSlimeTongue'),
    drips: ['CubeSlimeDripArmL', 'CubeSlimeDripArmR', 'CubeSlimeDripTongue', 'CubeSlimeDripTorsoL', 'CubeSlimeDripTorsoR', 'CubeSlimeDripWaist']
      .map((name) => root.getObjectByName(name))
      .filter(Boolean),
  }
}

export function poseCubeSlimeZombie(root, parts, t, osU, weights) {
  const idle = weights.cubeSlimeIdle ?? 0
  const walk = weights.cubeSlimeWalk ?? 0
  const run = weights.cubeSlimeRun ?? 0
  const attack = weights.cubeSlimeAttack ?? 0
  const jump = weights.cubeSlimeJump ?? 0
  const locomotion = walk + run
  // Separate gait clocks prevent phase acceleration when walk/run weights crossfade.
  const walkPhase = t * CUBE_SLIME_WALK_SPEED
  const runPhase = t * CUBE_SLIME_RUN_SPEED
  const walkWaveL = Math.sin(walkPhase)
  const walkWaveR = Math.sin(walkPhase + Math.PI)
  const runWaveL = Math.sin(runPhase)
  const runWaveR = Math.sin(runPhase + Math.PI)
  const strideL = walkWaveL * walk + runWaveL * run
  const strideR = walkWaveR * walk + runWaveR * run

  let y = Math.sin(t * 1.8) * 0.025 * idle
  let pitch = 0.075 * idle + 0.14 * walk + 0.30 * run
  let yaw = Math.sin(t * 0.65) * 0.025 * idle
  let roll = Math.sin(t * 1.3) * 0.012 * idle
  if (locomotion > 0) {
    y += (0.025 + Math.abs(strideL) * 0.035) * locomotion
    yaw += (Math.sin(walkPhase * 0.5) * walk + Math.sin(runPhase * 0.5) * run) * 0.018
  }
  if (parts.body) {
    parts.body.position.set(0, y, 0)
    parts.body.rotation.set(pitch, yaw, roll)
    parts.body.scale.setScalar(1)
  }
  if (parts.torso) parts.torso.rotation.x = 0.04 + Math.sin(t * 1.7) * 0.018 * idle + 0.05 * locomotion
  if (parts.head) {
    parts.head.rotation.set(
      0.045 + 0.05 * locomotion + Math.sin(t * 1.15) * 0.018 * idle,
      Math.sin(t * 0.7) * 0.025 * idle,
      Math.sin(t * 0.85) * 0.02 * idle - 0.025 * run
    )
  }

  const armPulseL = -walkWaveL * 0.15 * walk - runWaveL * 0.30 * run + Math.sin(t * 1.7) * 0.025 * idle
  const armPulseR = -walkWaveR * 0.15 * walk - runWaveR * 0.30 * run - Math.sin(t * 1.7) * 0.025 * idle
  // Both shoulder rigs are mirrored: +/- PI/2 turns their outward local
  // X axes directly toward the character's front (+Z), not merely diagonally.
  const forwardFacing = 1.48 + 0.05 * walk + 0.06 * run
  if (parts.armL) parts.armL.rotation.set(0.02 + armPulseL - 0.08 * run, forwardFacing, 0.035)
  if (parts.armR) parts.armR.rotation.set(0.02 + armPulseR - 0.08 * run, -forwardFacing, -0.035)
  if (parts.elbowL) parts.elbowL.rotation.set(-0.12 - 0.30 * locomotion, 0, 0.06)
  if (parts.elbowR) parts.elbowR.rotation.set(-0.12 - 0.30 * locomotion, 0, -0.06)
  if (parts.handL) parts.handL.rotation.set(0.02 + 0.05 * locomotion, 0, strideL * 0.035)
  if (parts.handR) parts.handR.rotation.set(0.02 + 0.05 * locomotion, 0, -strideR * 0.035)

  const liftL = Math.max(0, walkWaveL) * 0.12 * walk + Math.max(0, runWaveL) * 0.20 * run
  const liftR = Math.max(0, walkWaveR) * 0.12 * walk + Math.max(0, runWaveR) * 0.20 * run
  const legL = -walkWaveL * 0.22 * walk - runWaveL * 0.34 * run
  const legR = -walkWaveR * 0.22 * walk - runWaveR * 0.34 * run
  const kneeL = Math.max(0, -walkWaveL) * 0.20 * walk + Math.max(0, -runWaveL) * 0.38 * run
  const kneeR = Math.max(0, -walkWaveR) * 0.20 * walk + Math.max(0, -runWaveR) * 0.38 * run
  if (parts.legL) {
    parts.legL.position.y = (parts.legRestL?.y ?? 0.72) + liftL
    parts.legL.rotation.x = legL
  }
  if (parts.legR) {
    parts.legR.position.y = (parts.legRestR?.y ?? 0.72) + liftR
    parts.legR.rotation.x = legR
  }
  if (parts.kneeL) parts.kneeL.rotation.x = kneeL
  if (parts.kneeR) parts.kneeR.rotation.x = kneeR
  if (parts.footL) parts.footL.rotation.x = -legL - kneeL + (Math.max(0, walkWaveL) * walk + Math.max(0, runWaveL) * run) * 0.05
  if (parts.footR) parts.footR.rotation.x = -legR - kneeR + (Math.max(0, walkWaveR) * walk + Math.max(0, runWaveR) * run) * 0.05

  if (parts.jaw) parts.jaw.rotation.x = 0
  if (parts.tongue) {
    parts.tongue.rotation.set(Math.sin(t * 1.5) * 0.025 * idle, 0, Math.sin(t * 1.7) * 0.045 * idle + strideL * 0.045)
    parts.tongue.scale.set(1, 1, 1)
  }
  for (const [i, drip] of (parts.drips ?? []).entries()) {
    drip.rotation.z = Math.sin(t * 2.2 + i * 1.3) * 0.035 * idle + (Math.sin(walkPhase + i) * walk + Math.sin(runPhase + i) * run) * 0.02
    drip.rotation.x = Math.cos(t * 1.8 + i) * 0.02 * idle
  }

  if (attack > 0.001) {
    const u = Math.min(CUBE_SLIME_ATTACK_DURATION, Math.max(0, osU))
    const windUp = smooth(u / 0.18) * (1 - smooth((u - 0.16) / 0.14))
    const lunge = smooth((u - 0.20) / 0.13) * (1 - smooth((u - 0.52) / 0.16))
    const recover = smooth((u - 0.58) / 0.30)
    y += (0.10 * windUp + 0.035 * lunge - 0.06 * recover) * attack
    pitch += (-0.10 * windUp + 0.34 * lunge - 0.03 * recover) * attack
    if (parts.armL) parts.armL.rotation.x += (-0.40 * windUp + 0.55 * lunge) * attack
    if (parts.armR) parts.armR.rotation.x += (-0.40 * windUp + 0.55 * lunge) * attack
    if (parts.elbowL) parts.elbowL.rotation.x -= 0.18 * attack
    if (parts.elbowR) parts.elbowR.rotation.x -= 0.18 * attack
    if (parts.jaw) parts.jaw.rotation.x = 0.48 * lunge * attack
    if (parts.tongue) {
      parts.tongue.rotation.z += 0.20 * lunge * attack
      parts.tongue.scale.set(1 + 0.05 * lunge * attack, 1 + 0.16 * lunge * attack, 1 + 0.06 * lunge * attack)
    }
  }

  if (jump > 0.001) {
    const u = Math.min(CUBE_SLIME_JUMP_DURATION, Math.max(0, osU))
    const crouch = smooth(u / 0.18) * (1 - smooth((u - 0.16) / 0.12))
    const launch = smooth((u - 0.18) / 0.14)
    const fall = smooth((u - 0.62) / 0.30)
    const arc = Math.sin(Math.PI * clamp01((u - 0.18) / 0.78))
    y += (-0.12 * crouch + 0.74 * Math.max(0, arc)) * jump
    pitch += (-0.08 * crouch - 0.12 * launch * (1 - fall)) * jump
    if (parts.armL) parts.armL.rotation.z -= 0.55 * launch * (1 - fall) * jump
    if (parts.armR) parts.armR.rotation.z += 0.55 * launch * (1 - fall) * jump
    if (parts.legL) parts.legL.rotation.x += 0.55 * launch * jump
    if (parts.legR) parts.legR.rotation.x += 0.55 * launch * jump
    if (parts.kneeL) parts.kneeL.rotation.x += 0.48 * launch * jump
    if (parts.kneeR) parts.kneeR.rotation.x += 0.48 * launch * jump
    if (parts.tongue) parts.tongue.rotation.z += Math.sin(u * 10) * 0.08 * jump
    if (fall > 0 && parts.body) parts.body.scale.setScalar(1 + 0.07 * fall * jump)
  }

  if (parts.body) {
    parts.body.position.y = y
    parts.body.rotation.set(pitch, yaw, roll)
  }
}
