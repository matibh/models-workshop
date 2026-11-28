// ===========================================================================
// Wolf pose evaluator.
//
// The wolf is a quadruped with its own joints (see ../models/WolfBody.jsx), so
// it cannot ride the humanoid evaluator: the walk is a diagonal trot, the run
// is a rotary gallop and the bite is a lunge with a jaw hinge. This module
// mirrors the contract of ./pose.js:
//
//   poseWolf(root, parts, t, osU, weights)
//
//   * `t`     is the running clock, `osU` the one-shot progress in seconds;
//   * `weights` holds the eased per-mode blend (IdleAnimator.jsx);
//   * the evaluator writes every joint rotation from scratch each frame, then
//     drops the root so the lowest paw rests exactly on the floor.
//
// The humanoid mode names are aliased to the wolf ones (walk -> trot,
// sprint -> gallop, idle -> idle) so the world scene, which only knows the
// humanoid names, still drives a wolf correctly.
// ===========================================================================
import { Matrix4, Vector3 } from 'three'

// Modes the wolf owns. They join the animator's MODES list, so switching
// between them eases instead of snapping.
export const WOLF_MODES = ['wolfIdle', 'wolfWalk', 'wolfRun', 'wolfBite']

// The bite plays once per entry (and restarts when `replay` changes).
export const WOLF_ONESHOT = ['wolfBite']

// Full length of the bite, in seconds: crouch -> lunge -> snap -> recover.
export const WOLF_BITE_DURATION = 1.15
export const WOLF_HOWL_DURATION = 2.8

// Gait speeds (rad/s of the leg cycle).
export const WOLF_WALK_SPEED = 4.4
export const WOLF_RUN_SPEED = 9.2

// Joint names of the four legs, upper first. The order is the one the gait
// tables below index: front-left, front-right, rear-left, rear-right.
const LEGS = [
  ['LegFL', 'ShinFL'],
  ['LegFR', 'ShinFR'],
  ['LegRL', 'ShinRL'],
  ['LegRR', 'ShinRR'],
]

// Cached lookup of the wolf joints. Returns null for every other rig, which is
// how IdleAnimator decides which evaluator to run.
export function getWolfParts(g) {
  if (!g.getObjectByName('WolfHead')) return null
  const q = (n) => g.getObjectByName(n)
  return {
    wolf: true,
    neck: q('Neck'),
    head: q('WolfHead'),
    jaw: q('Jaw'),
    tail: [q('Tail1'), q('Tail2'), q('Tail3')],
    legs: LEGS.map(([upper, lower]) => ({ upper: q(upper), lower: q(lower) })),
  }
}

// ---------------------------------------------------------------------------
// Ground lock
//
// Same idea as the humanoid one: measure the real vertices of every paw in the
// root's local space and drop the root so the lowest one touches y = 0. The
// geometry is merged per joint, so a bounding box would be far too generous
// once the shin folds; the vertices are the honest contact points.
// ---------------------------------------------------------------------------
const pawCache = new WeakMap()
const _v = new Vector3()
const _rel = new Matrix4()

function pawPoints(lower) {
  const cached = pawCache.get(lower)
  if (cached) return cached
  const pts = []
  lower.updateWorldMatrix(true, true)
  lower.traverse((o) => {
    // Ink shells sit outside the paw; the lock follows the fur, not the line.
    if (o.userData?.outline) return
    const pos = o.geometry?.attributes?.position
    if (!pos) return
    const chain = []
    let n = o
    while (n && n !== lower) {
      chain.push(n)
      n = n.parent
    }
    _rel.identity()
    for (let i = chain.length - 1; i >= 0; i--) _rel.multiply(chain[i].matrix)
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_rel)
      pts.push(_v.clone())
    }
  })
  pawCache.set(lower, pts)
  return pts
}

function lowestPawY(g, parts) {
  let minY = Infinity
  for (const leg of parts.legs) {
    if (!leg.upper || !leg.lower) continue
    const pts = pawPoints(leg.lower)
    if (!pts.length) continue
    leg.upper.updateMatrix()
    leg.lower.updateMatrix()
    for (const pt of pts) {
      _v.copy(pt).applyMatrix4(leg.lower.matrix).applyMatrix4(leg.upper.matrix)
      _v.multiply(g.scale)
      _v.applyQuaternion(g.quaternion)
      if (_v.y < minY) minY = _v.y
    }
  }
  return minY
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const smooth = (x) => x * x * (3 - 2 * x)

// Per-leg phase offsets of the two gaits. A trot moves diagonal pairs together
// (FL + RR, then FR + RL); a rotary gallop lands the front pair, then the rear
// pair, with a slight left/right stagger.
const TROT_OFFSET = [0, Math.PI, Math.PI, 0]
const GALLOP_OFFSET = [0, 0.32, Math.PI + 0.18, Math.PI + 0.5]

export function poseWolf(g, parts, t, osU, weights) {
  // ---- mode weights ----
  // The humanoid names are aliases, and any mode that has no wolf equivalent
  // (a weapon clip, a humanoid strike) folds back into the idle so a wolf is
  // never left frozen in its rest pose.
  const rawIdle = (weights.wolfIdle ?? 0) + (weights.idle ?? 0)
  const rawWalk =
    (weights.wolfWalk ?? 0) +
    (weights.walk ?? 0) +
    (weights.walkRelax ?? 0) +
    (weights.walkGolem ?? 0) +
    (weights.march ?? 0)
  const rawRun =
    (weights.wolfRun ?? 0) + (weights.sprint ?? 0) + (weights.sprintArmed ?? 0)
  const rawBite = weights.wolfBite ?? 0
  const rawHowl = weights.wolfHowl ?? 0
  const idleExtra = Math.max(0, 1 - (rawIdle + rawWalk + rawRun + rawBite + rawHowl))
  const wIdle = rawIdle + idleExtra
  const wWalk = rawWalk
  const wRun = rawRun
  const wBite = rawBite
  const wHowl = rawHowl

  // ---- accumulators ----
  // Root: pitch (nose down = +x), yaw, roll, forward slide and vertical offset.
  let rootPitch = 0
  let rootYaw = 0
  let rootRoll = 0
  let rootZ = 0
  let rootY = 0
  let scaleY = 1
  // Head chain.
  let neckX = 0
  let neckY = 0
  let headX = 0
  let headY = 0
  let jawX = 0
  // Tail segments, x = lift/droop, y = side sway.
  const tailX = [0, 0, 0]
  const tailY = [0, 0, 0]
  // Legs: upper swing (x), lower fold (x) and a touch of outward splay (z).
  const upX = [0, 0, 0, 0]
  const loX = [0, 0, 0, 0]
  const upZ = [0, 0, 0, 0]

  // ---- idle: breathing, slow look-around, lazy tail ----
  if (wIdle > 0.001) {
    const breathe = Math.sin(t * 1.4)
    rootY += breathe * 0.006 * wIdle
    scaleY += (breathe * 0.5 + 0.5) * 0.006 * wIdle
    rootYaw += Math.sin(t * 0.35 + 0.7) * 0.02 * wIdle
    rootRoll += Math.sin(t * 0.5) * 0.008 * wIdle
    neckY += Math.sin(t * 0.42 + 1.1) * 0.12 * wIdle
    headY += -Math.sin(t * 0.42 + 1.1) * 0.05 * wIdle
    headY += Math.sin(t * 0.19 + 2.2) * 0.16 * wIdle
    headX += Math.sin(t * 1.1) * 0.02 * wIdle
    // a light pant: the jaw hangs a couple of degrees open
    jawX += (0.045 + 0.025 * Math.sin(t * 2.6)) * wIdle
    // tail hangs low and wags slowly, each segment lagging the previous one
    tailX[0] += -0.16 * wIdle
    tailX[1] += -0.08 * wIdle
    tailX[2] += -0.04 * wIdle
    tailY[0] += Math.sin(t * 1.2) * 0.16 * wIdle
    tailY[1] += Math.sin(t * 1.2 - 0.5) * 0.2 * wIdle
    tailY[2] += Math.sin(t * 1.2 - 1.0) * 0.24 * wIdle
  }

  // ---- walk: diagonal trot ----
  if (wWalk > 0.001) {
    const phase = t * WOLF_WALK_SPEED
    for (let i = 0; i < 4; i++) {
      const ph = phase + TROT_OFFSET[i]
      const swing = Math.sin(ph)
      // +x on the upper joint swings the leg BACK, so forward is negative.
      upX[i] += -swing * 0.42 * wWalk
      // Fold the shin only while the leg travels forward (cos > 0), which is
      // exactly the recovery swing; through the stance it stays straight and
      // the ground lock keeps the paw planted.
      loX[i] += Math.max(0, Math.cos(ph)) * 0.55 * wWalk
      upZ[i] += 0.03 * (i < 2 ? 1 : -1) * wWalk
    }
    rootPitch += 0.045 * wWalk
    rootYaw += Math.sin(phase) * 0.035 * wWalk
    rootRoll += Math.sin(phase) * 0.015 * wWalk
    // Tracking walk: the nose drops toward the floor and sweeps side to side
    // at its own, slower rhythm, so the head reads as sniffing instead of
    // nodding with the gait. The neck reaches down and forward (+x tips the
    // muzzle down) and the head finishes the drop; the fast little bob on top
    // is the sniff itself. Every term is a multiple of the gait phase, so the
    // baked clip loops without a seam.
    neckX += (0.62 + Math.sin(phase * 2) * 0.03) * wWalk
    neckY += Math.sin(phase * 0.5) * 0.07 * wWalk
    headX += (0.5 + Math.sin(phase * 4) * 0.025) * wWalk
    headY += Math.sin(phase * 0.5 + 0.6) * 0.18 * wWalk
    tailX[0] += -0.1 * wWalk
    tailY[0] += Math.sin(phase) * 0.1 * wWalk
    tailY[1] += Math.sin(phase - 0.5) * 0.12 * wWalk
    tailY[2] += Math.sin(phase - 1.0) * 0.14 * wWalk
  }

  // ---- run: rotary gallop ----
  if (wRun > 0.001) {
    const phase = t * WOLF_RUN_SPEED
    for (let i = 0; i < 4; i++) {
      const ph = phase + GALLOP_OFFSET[i]
      const swing = Math.sin(ph)
      upX[i] += -swing * 0.72 * wRun
      loX[i] += Math.max(0, Math.cos(ph)) * 0.95 * wRun
      upZ[i] += 0.04 * (i < 2 ? 1 : -1) * wRun
    }
    // Body pitched into the run, neck stretched forward, gaze kept level.
    rootPitch += 0.12 * wRun
    rootYaw += Math.sin(phase) * 0.05 * wRun
    rootRoll += Math.sin(phase) * 0.02 * wRun
    neckX += 0.1 * wRun + Math.sin(phase * 2) * 0.03 * wRun
    headX += -0.12 * wRun
    // Tail streams out behind, with a light whip.
    tailX[0] += 0.18 * wRun
    tailX[1] += 0.1 * wRun
    tailY[0] += Math.sin(phase * 0.5) * 0.06 * wRun
    tailY[1] += Math.sin(phase * 0.5 - 0.4) * 0.07 * wRun
    tailY[2] += Math.sin(phase * 0.5 - 0.8) * 0.08 * wRun
  }

  // ---- bite: crouch, lunge, snap, recover ----
  // Timeline of the one-shot (WOLF_BITE_DURATION = 1.15 s):
  //   0.00 - 0.16  coil back, head lowers, jaw starts to open
  //   0.16 - 0.44  drive forward, jaw wide
  //   0.44 - 0.50  snap shut, head recoils
  //   0.50 - 1.15  settle back to the idle stance
  if (wBite > 0.001) {
    const u = Math.min(WOLF_BITE_DURATION, Math.max(0, osU))
    const wind = smooth(clamp01(u / 0.16)) * (1 - smooth(clamp01((u - 0.2) / 0.12)))
    const lunge =
      smooth(clamp01((u - 0.16) / 0.14)) * (1 - smooth(clamp01((u - 0.62) / 0.5)))
    const openUp = smooth(clamp01((u - 0.08) / 0.26))
    const close = smooth(clamp01((u - 0.44) / 0.06))
    const jawOpen = openUp * (1 - close)
    // a short chatter right after the snap, so the jaws do not read as a door
    const chatter = u > 0.44 ? Math.sin(u * 90) * Math.exp(-(u - 0.44) * 30) : 0

    jawX += (jawOpen * 0.85 + chatter * 0.05) * wBite
    headX += (wind * 0.22 + lunge * 0.3 - close * 0.12) * wBite
    headY += Math.sin(u * 7) * 0.03 * wBite
    neckX += (wind * 0.12 + lunge * 0.2) * wBite
    neckY += Math.sin(u * 5) * 0.02 * wBite
    rootPitch += (wind * 0.1 + lunge * 0.06) * wBite
    rootZ += (lunge * 0.3 - wind * 0.06) * wBite
    rootYaw += Math.sin(u * 5) * 0.02 * wBite
    for (let i = 0; i < 4; i++) {
      const front = i < 2
      // Coil: every leg folds and the body drops. Lunge: the front legs reach
      // forward, the rear legs drive back.
      upX[i] += (wind * (front ? 0.2 : 0.25) + lunge * (front ? -0.5 : 0.35)) * wBite
      loX[i] += (wind * 0.5 - lunge * 0.15) * wBite
    }
    tailX[0] += (-0.2 * wind + 0.3 * lunge) * wBite
    tailX[1] += (-0.1 * wind + 0.15 * lunge) * wBite
    tailY[0] += Math.sin(u * 8) * 0.1 * wBite
  }

  // ---- howl: plant the paws, lift the chest and throw the muzzle skyward ----
  // A deliberate one-shot: crouch, raise the head, hold the howl, then settle.
  if (wHowl > 0.001) {
    const u = Math.min(WOLF_HOWL_DURATION, Math.max(0, osU))
    const lift = smooth(clamp01(u / 0.72))
    const settle = smooth(clamp01((u - 2.05) / 0.75))
    const hold = lift * (1 - settle)
    const breath = Math.sin(u * 15) * Math.exp(-Math.max(0, u - 0.55) * 1.1)
    rootPitch += (-0.035 - 0.055 * hold) * wHowl
    rootY += (0.025 * hold) * wHowl
    neckX += (-0.72 * hold + 0.035 * breath) * wHowl
    headX += (-0.9 * hold + 0.07 * breath) * wHowl
    headY += Math.sin(u * 2.4) * 0.035 * hold * wHowl
    jawX += (0.82 * hold + 0.045 * Math.sin(u * 18) * hold) * wHowl
    tailX[0] += 0.22 * hold * wHowl
    tailX[1] += 0.12 * hold * wHowl
    tailX[2] += 0.08 * hold * wHowl
    // Forelegs brace slightly while the hindquarters stay planted.
    upX[0] += -0.08 * hold * wHowl
    upX[1] += -0.08 * hold * wHowl
    upX[2] += 0.035 * hold * wHowl
    upX[3] += 0.035 * hold * wHowl
  }

  // ---- write root and joints ----
  g.position.set(0, rootY, rootZ)
  g.rotation.set(rootPitch, rootYaw, rootRoll)
  g.scale.y = scaleY

  if (parts.neck) parts.neck.rotation.set(neckX, neckY, 0)
  if (parts.head) parts.head.rotation.set(headX, headY, 0)
  if (parts.jaw) parts.jaw.rotation.set(jawX, 0, 0)
  for (let i = 0; i < 3; i++) {
    const seg = parts.tail[i]
    if (seg) seg.rotation.set(tailX[i], tailY[i], 0)
  }
  for (let i = 0; i < 4; i++) {
    const leg = parts.legs[i]
    if (!leg) continue
    if (leg.upper) leg.upper.rotation.set(upX[i], 0, upZ[i])
    if (leg.lower) leg.lower.rotation.set(loX[i], 0, 0)
  }

  // ---- ground lock ----
  // Every clip keeps at least one paw near the floor, so this is safe for the
  // bite too: the lunge stretches the legs and the body follows them down.
  const minY = lowestPawY(g, parts)
  if (isFinite(minY)) g.position.y += -minY
}
