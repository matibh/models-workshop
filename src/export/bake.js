// ===========================================================================
// Bakes the workshop's procedural animations into glTF AnimationClips.
//
// The character is animated entirely in code (see IdleAnimator.jsx): each frame
// the named joint groups are rotated from a clock. A glTF/GLB file, however,
// expects keyframe tracks. So we sample the *same* pose math over time and turn
// those samples into AnimationClips that GLTFExporter can write out.
//
// Flow (driven by the Export button in App.jsx):
//   1. Pose the live character at captureTime = k/FPS for each clip duration,
//      collecting a snapshot of every animated node per sample.
//   2. Build one AnimationClip per mode from the samples.
//   3. GLTFExporter.parse(scene, { animations }) -> .glb download.
// ===========================================================================
import { AnimationClip, VectorKeyframeTrack, QuaternionKeyframeTrack, NumberKeyframeTrack } from 'three'
import { M4_SHOT_DURATION } from '../models/m4Shape.js'
import { RAIL_SHOT_DURATION } from '../models/railgunShape.js'
import {
  WOLF_WALK_SPEED,
  WOLF_RUN_SPEED,
  WOLF_BITE_DURATION,
  WOLF_HOWL_DURATION,
} from '../anim/wolfPose.js'
import {
  SLIME_HOP_SPEED, SLIME_WALK_SPEED, SLIME_ATTACK_DURATION, SLIME_HIT_DURATION, SLIME_DEATH_DURATION,
  GHOST_FLOAT_SPEED, GHOST_GLIDE_SPEED, GHOST_SCARE_DURATION,
} from '../anim/specialPose.js'
import {
  CUBE_SLIME_WALK_SPEED, CUBE_SLIME_RUN_SPEED, CUBE_SLIME_ATTACK_DURATION, CUBE_SLIME_JUMP_DURATION,
} from '../anim/cubeSlimeZombiePose.js'

// Node names we keep as separate animation tracks (must match IdleAnimator).
// Humanoid and wolf joints share the list: snapshot() skips the ones a given
// rig does not have.
export const ANIMATED_NODES = [
  '.', 'LegL', 'LegR', 'KneeL', 'KneeR', 'ArmL', 'ArmR', 'ElbowL', 'ElbowR',
  'Head', 'Weapon', 'StringUp', 'StringDown', 'Arrow', 'MuzzleFlash',
  'ChargeGlow', 'PauldronL', 'PauldronR',
  // quadruped rig (see models/WolfBody.jsx)
  'Neck', 'WolfHead', 'Jaw', 'Tail1', 'Tail2', 'Tail3',
  'LegFL', 'ShinFL', 'LegFR', 'ShinFR', 'LegRL', 'ShinRL', 'LegRR', 'ShinRR',
  // Single-transform rigs for the simple enemies.
  'SlimeBody', 'SlimeHead', 'SlimeArmL', 'SlimeArmR', 'SlimeElbowL', 'SlimeElbowR', 'SlimeLegL', 'SlimeLegR', 'SlimeKneeL', 'SlimeKneeR',
  'SlimeFootL', 'SlimeFootR', 'SlimeJaw', 'SlimeTongue',
  'SlimeHandL', 'SlimeHandR', 'SlimeWristL', 'SlimeWristR',
  'SlimeDripArmL', 'SlimeDripArmR', 'SlimeDripTongue',
  'SlimeDripTorsoL', 'SlimeDripTorsoR', 'SlimeDripWaist',
  'SlimeDeathChunk1', 'SlimeDeathChunk2', 'SlimeDeathChunk3', 'SlimeDeathChunk4',
  'CubeSlimeBody', 'CubeSlimeTorso', 'CubeSlimeHead', 'CubeSlimeArmL', 'CubeSlimeArmR',
  'CubeSlimeElbowL', 'CubeSlimeElbowR', 'CubeSlimeHandL', 'CubeSlimeHandR',
  'CubeSlimeLegL', 'CubeSlimeLegR', 'CubeSlimeKneeL', 'CubeSlimeKneeR',
  'CubeSlimeFootL', 'CubeSlimeFootR', 'CubeSlimeJaw', 'CubeSlimeTongue',
  'CubeSlimeDripArmL', 'CubeSlimeDripArmR', 'CubeSlimeDripTongue',
  'CubeSlimeDripTorsoL', 'CubeSlimeDripTorsoR', 'CubeSlimeDripWaist',
  'GhostBody', 'GhostArmL', 'GhostArmR',
]

// Track path for a node. `.` means the character root itself.
function pathFor(name, rootName = 'Root') {
  return name === '.' ? `${rootName}.` : `${name}.`
}

// Duration of each clip, in seconds.
//   * Loops use exactly one base period so playback tiles seamlessly.
//   * One-shots use their full beat sequence length (matches IdleAnimator).
export const CLIPS = {
  idle: { loop: true, duration: 2 * Math.PI / 1.6 },
  walk: { loop: true, duration: 2 * Math.PI / 4.8 },
  walkRelax: { loop: true, duration: 2 * Math.PI / 5.52 },
  // the golem's stomp: one full cycle at the slow, deliberate 3.6 rad/s
  walkGolem: { loop: true, duration: 2 * Math.PI / 3.6 },
  march: { loop: true, duration: 2 * Math.PI / 3.0 },
  sprint: { loop: true, duration: 2 * Math.PI / 8.5 },
  sprintArmed: { loop: true, duration: 2 * Math.PI / 8.5 },
  attack: { loop: false, duration: 0.7 },
  thrust: { loop: false, duration: 0.6 },
  slash: { loop: false, duration: 0.72 },
  golpeGolem: { loop: false, duration: 0.62 },
  disparo: { loop: false, duration: 1.1 },
  disparoM4: { loop: false, duration: M4_SHOT_DURATION },
  disparoRailgun: { loop: false, duration: RAIL_SHOT_DURATION },
  // Wolf clips. The idle is sampled over the tail's slow wag so the loop seam
  // is short; the gaits use one full leg cycle; the bite is a one-shot.
  wolfIdle: { loop: true, duration: (2 * Math.PI) / 1.2 },
  wolfWalk: { loop: true, duration: (2 * Math.PI) / WOLF_WALK_SPEED },
  wolfRun: { loop: true, duration: (2 * Math.PI) / WOLF_RUN_SPEED },
  wolfBite: { loop: false, duration: WOLF_BITE_DURATION },
  wolfHowl: { loop: false, duration: WOLF_HOWL_DURATION },
  slimeIdle: { loop: true, duration: (2 * Math.PI) / 1.65 },
  slimeWalk: { loop: true, duration: (2 * Math.PI) / SLIME_WALK_SPEED },
  slimeHop: { loop: true, duration: (2 * Math.PI) / SLIME_HOP_SPEED },
  slimeAttack: { loop: false, duration: SLIME_ATTACK_DURATION },
  slimeHit: { loop: false, duration: SLIME_HIT_DURATION },
  slimeDeath: { loop: false, duration: SLIME_DEATH_DURATION },
  cubeSlimeIdle: { loop: true, duration: 2 * Math.PI / 1.8 },
  cubeSlimeWalk: { loop: true, duration: 2 * Math.PI / CUBE_SLIME_WALK_SPEED },
  cubeSlimeRun: { loop: true, duration: 2 * Math.PI / CUBE_SLIME_RUN_SPEED },
  cubeSlimeAttack: { loop: false, duration: CUBE_SLIME_ATTACK_DURATION },
  cubeSlimeJump: { loop: false, duration: CUBE_SLIME_JUMP_DURATION },
  ghostFloat: { loop: true, duration: (2 * Math.PI) / GHOST_FLOAT_SPEED },
  ghostGlide: { loop: true, duration: (2 * Math.PI) / GHOST_GLIDE_SPEED },
  ghostScare: { loop: false, duration: GHOST_SCARE_DURATION },
}

const EPS = 1e-6

// Loop clips must return to their starting pose, otherwise the last frame
// pops when the animation repeats. Loops whose motion is already periodic
// (walk/march/sprint) need no fix; others (idle) get a short cross-fade of the
// tail into the head so the wrap is seamless.
const SEAM_EPS = 0.02
const BLEND_WINDOW = 0.25

function lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}
function lerp4(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]
}

// Deep copy of a sample set (node transforms are nested objects).
function cloneSamples(samples) {
  return samples.map((s) => {
    const out = {}
    for (const k of Object.keys(s)) {
      out[k] = { pos: s[k].pos.slice(), quat: s[k].quat.slice(), scale: s[k].scale.slice() }
    }
    return out
  })
}

// Blend the tail of a loop into its first frame so the wrap is invisible.
export function loopify(samples, window = BLEND_WINDOW) {
  if (samples.length < 4) return samples
  const frames = cloneSamples(samples)
  const first = frames[0]
  const last = frames[frames.length - 1]

  // Already seamless? Then leave the clip untouched.
  let seam = 0
  for (const node of Object.keys(first)) {
    const f = first[node]
    const l = last[node]
    if (!l) continue
    for (let c = 0; c < 3; c++) seam = Math.max(seam, Math.abs(f.pos[c] - l.pos[c]))
    for (let c = 0; c < 4; c++) seam = Math.max(seam, Math.abs(f.quat[c] - l.quat[c]))
  }
  if (seam <= SEAM_EPS) return frames

  const n = frames.length
  const start = Math.max(1, Math.floor(n * (1 - window)))
  for (let i = start; i < n; i++) {
    const k = (i - start) / (n - start) // 0 -> 1 across the blend
    const e = k * k * (3 - 2 * k) // smoothstep
    const s = frames[i]
    for (const node of Object.keys(first)) {
      if (!s[node]) continue
      s[node].pos = lerp3(s[node].pos, first[node].pos, e)
      s[node].quat = lerp4(s[node].quat, first[node].quat, e)
      s[node].scale = lerp3(s[node].scale, first[node].scale, e)
    }
  }
  return frames
}

// Build one AnimationClip from a list of per-frame snapshots.
// `samples[i]` is { nodeName: { pos:[3], quat:[4], scale:[3] } }.
//
// Every animated joint always gets a rotation track, even when it never moves
// in this clip: the glTF rest pose is the pose the character happened to be in
// when it was cloned, so a missing track would leave that joint frozen in the
// wrong pose when this clip plays. The root also always carries position and
// scale tracks for the same reason (the clone inherits the live pose).
// Tracks are sampled from smooth procedural curves, so most of the 30 fps keys
// are redundant: this drops every interior key whose linear interpolation stays
// within the tolerance of the sampled value. A sine arm swing keeps its
// extremes and loses the in-between samples, which is most of the file.
const TOL = { position: 8e-4, quaternion: 1.5e-3, scale: 8e-4 }

function reduceKeys(track, eps) {
  const n = track.times.length
  if (n < 3) return track
  const times = track.times
  const values = track.values
  const stride = values.length / n
  const keep = [0]
  let i = 0
  while (i < n - 1) {
    let j = i + 1
    while (j < n - 1) {
      const cand = j + 1
      let ok = true
      for (let k = i + 1; k < cand && ok; k++) {
        const f = (times[k] - times[i]) / (times[cand] - times[i])
        for (let c = 0; c < stride; c++) {
          const lin = values[i * stride + c] + (values[cand * stride + c] - values[i * stride + c]) * f
          if (Math.abs(lin - values[k * stride + c]) > eps) {
            ok = false
            break
          }
        }
      }
      if (!ok) break
      j = cand
    }
    keep.push(j)
    i = j
  }
  if (keep.length === n) return track
  const newTimes = new Float32Array(keep.length)
  const newValues = new Float32Array(keep.length * stride)
  keep.forEach((k, idx) => {
    newTimes[idx] = times[k]
    for (let c = 0; c < stride; c++) newValues[idx * stride + c] = values[k * stride + c]
  })
  return new track.constructor(track.name, newTimes, newValues)
}

export function buildClip(name, samples, fps, rootName = 'Root', { loop = false } = {}) {
  const frames = loop ? loopify(samples) : cloneSamples(samples)
  const times = frames.map((_, i) => i / fps)
  const tracks = []

  for (const node of ANIMATED_NODES) {
    const first = frames[0]?.[node]
    if (!first) continue
    const isRoot = node === '.'

    let movesPos = false
    let movesScale = false
    for (let i = 1; i < frames.length; i++) {
      const s = frames[i][node]
      for (let c = 0; c < 3; c++) {
        if (Math.abs(s.pos[c] - first.pos[c]) > EPS) movesPos = true
        if (Math.abs(s.scale[c] - first.scale[c]) > EPS) movesScale = true
      }
    }

    const p = pathFor(node, rootName)
    if (movesPos || isRoot) {
      const values = new Float32Array(frames.length * 3)
      frames.forEach((s, i) => values.set(s[node].pos, i * 3))
      tracks.push(reduceKeys(new VectorKeyframeTrack(`${p}position`, times, values), TOL.position))
    }
    {
      const values = new Float32Array(frames.length * 4)
      frames.forEach((s, i) => values.set(s[node].quat, i * 4))
      tracks.push(reduceKeys(new QuaternionKeyframeTrack(`${p}quaternion`, times, values), TOL.quaternion))
    }
    if (movesScale || isRoot) {
      const values = new Float32Array(frames.length * 3)
      frames.forEach((s, i) => values.set(s[node].scale, i * 3))
      tracks.push(reduceKeys(new NumberKeyframeTrack(`${p}scale`, times, values), TOL.scale))
    }
  }

  return new AnimationClip(name, times[times.length - 1] ?? 0, tracks)
}
