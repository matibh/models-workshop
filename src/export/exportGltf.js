// ===========================================================================
// GLTF/GLB export: capture procedural animations and write them as clips.
//
// Strategy:
//   * Walk the character with poseCharacter() at a fixed sample rate (30 fps)
//     over each clip's duration, snapshotting animated node transforms.
//   * Build AnimationClips from those snapshots (see ./bake.js).
//   * Serialize the live scene graph + clips with GLTFExporter.
//   * Trigger a browser download of character.glb
// ===========================================================================
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { poseCharacter } from '../anim/pose.js'
import { poseWolf, getWolfParts, WOLF_MODES } from '../anim/wolfPose.js'
import { poseSlime, poseGhost, getSlimeParts, getGhostParts, SLIME_MODES, GHOST_MODES } from '../anim/specialPose.js'
import { poseCubeSlimeZombie, getCubeSlimeZombieParts, CUBE_SLIME_ZOMBIE_MODES } from '../anim/cubeSlimeZombiePose.js'
import { buildClip, CLIPS, ANIMATED_NODES } from './bake.js'

// Snapshot the animated nodes (and root) of the character group.
function snapshot(g) {
  const snap = {}
  const put = (name, obj) => {
    if (!obj) return
    snap[name] = { pos: obj.position.toArray(), quat: obj.quaternion.toArray(), scale: obj.scale.toArray() }
  }
  for (const name of ANIMATED_NODES) {
    put(name, name === '.' ? g : g.getObjectByName(name))
  }
  return snap
}

// Make a fresh weight object for a single mode.
function pureWeights(mode) {
  const w = { idle: 0, walk: 0, walkRelax: 0, walkGolem: 0, march: 0, sprint: 0, sprintArmed: 0, attack: 0, thrust: 0, slash: 0, golpeGolem: 0, disparo: 0, disparoM4: 0, disparoRailgun: 0, wolfIdle: 0, wolfWalk: 0, wolfRun: 0, wolfBite: 0, wolfHowl: 0, slimeIdle: 0, slimeWalk: 0, slimeHop: 0, slimeAttack: 0, slimeHit: 0, slimeDeath: 0, cubeSlimeIdle: 0, cubeSlimeWalk: 0, cubeSlimeRun: 0, cubeSlimeAttack: 0, cubeSlimeJump: 0, ghostFloat: 0, ghostGlide: 0, ghostScare: 0 }
  if (w[mode] !== undefined) w[mode] = 1
  return w
}

// Joint lookup for the humanoid rig (the evaluator expects this shape).
function humanoidParts(group) {
  const q = (n) => group.getObjectByName(n)
  const weapon = q('Weapon')
  return {
    legL: q('LegL'), legR: q('LegR'),
    kneeL: q('KneeL'), kneeR: q('KneeR'),
    armL: q('ArmL'), armR: q('ArmR'),
    elbowL: q('ElbowL'), elbowR: q('ElbowR'),
    head: q('Head'),
    weapon,
    armed: !!weapon,
    bow: weapon?.userData?.kind === 'bow',
    rifle: weapon?.userData?.kind === 'rifle',
    railgun: weapon?.userData?.kind === 'railgun',
    stringUp: q('StringUp'),
    stringDown: q('StringDown'),
    arrow: q('Arrow'),
    muzzle: q('MuzzleFlash'),
    charge: q('ChargeGlow'),
    pauldronL: q('PauldronL'),
    pauldronR: q('PauldronR'),
  }
}

// Capture one clip by sampling the rig's evaluator offline.
// `group` is the root <group> that contains the named joints (IdleAnimator root).
export function captureClip(group, mode, { fps = 30, seed = 0, rootName = 'Root' } = {}) {
  const { duration } = CLIPS[mode] || { duration: 1 }
  const samples = []
  // A wolf answers to its own evaluator; every other rig uses the humanoid one.
  const cubeSlime = getCubeSlimeZombieParts(group)
  const wolf = getWolfParts(group)
  const slime = getSlimeParts(group)
  const ghost = getGhostParts(group)
  const parts = cubeSlime || wolf || slime || ghost || humanoidParts(group)

  const weights = pureWeights(mode)
  const steps = Math.round(duration * fps) + 1
  for (let i = 0; i < steps; i++) {
    const t = i / fps
    // For loops, sample a full period; for one-shots same (duration matches the move).
    const osU = t
    if (cubeSlime) poseCubeSlimeZombie(group, parts, t + seed * 1.7, osU, weights)
    else if (wolf) poseWolf(group, parts, t + seed * 1.7, osU, weights)
    else if (slime) poseSlime(group, parts, t + seed * 1.7, osU, weights)
    else if (ghost) poseGhost(group, parts, t + seed * 1.7, osU, weights)
    else poseCharacter(group, parts, t + seed * 1.7, osU, weights)
    samples.push(snapshot(group))
  }
  return buildClip(mode, samples, fps, rootName, { loop: !!CLIPS[mode]?.loop })
}

// Export the character group + all procedural animations as a .glb download.
// `group` should be the cloned/live character group with named joints (e.g.
// the IdleAnimator root containing the model). If null, the export is cancelled.
export async function exportCharacterGlb(group, options = {}) {
  if (!group) return null
  const { fps = 30, seed = 0, name = 'character.glb' } = options

  // Work on a clone so the visible character is never disturbed while baking.
  // GLTFExporter serialises the Object3D hierarchy plus the AnimationClips we
  // pass in; the named-joint setup needs no skinning.
  const root = group.clone(true)
  // A wolf is a quadruped: exporting the humanoid clip list would bake a row of
  // static tracks. Detect the rig on the clone and pick its own clip set.
  const isCubeSlime = !!getCubeSlimeZombieParts(root)
  const isWolf = !!getWolfParts(root)
  const isSlime = !!getSlimeParts(root)
  const isGhost = !!getGhostParts(root)
  const modes =
    options.modes ||
    (isCubeSlime
      ? CUBE_SLIME_ZOMBIE_MODES
      : isWolf
        ? WOLF_MODES.concat(['wolfHowl'])
        : isSlime
          ? SLIME_MODES
          : isGhost
            ? GHOST_MODES
            : ['idle', 'walk', 'walkRelax', 'walkGolem', 'march', 'sprint', 'sprintArmed', 'attack', 'thrust', 'slash', 'golpeGolem', 'disparo', 'disparoM4', 'disparoRailgun'])
  // Outline shells are a render trick: in an engine they would export as black
  // blobs around every piece, so the copy leaves them behind.
  const shells = []
  root.traverse((obj) => {
    if (obj.userData?.outline) shells.push(obj)
  })
  for (const shell of shells) shell.removeFromParent()
  // Ensure every node keeps its name (GLTF uses names to bind animation tracks).
  root.traverse((obj) => {
    if (!obj.name) obj.name = obj.type
  })
  // Normals are pure weight in this style: every face is flat, and the glTF
  // spec tells clients to derive flat normals when NORMAL_0 is missing. The
  // live scene keeps its normals; only the exported copy drops them (a third
  // off the vertex buffer, no visual change).
  const stripped = []
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.normal) return
    const geometry = obj.geometry.clone()
    geometry.deleteAttribute('normal')
    obj.geometry = geometry
    stripped.push(geometry)
  })
  root.name = 'Root'
  // Neutral rest pose: the clone inherited the live character's breathing scale
  // and lean, which would otherwise become the glTF rest pose.
  root.position.set(0, 0, 0)
  root.rotation.set(0, 0, 0)
  root.scale.set(1, 1, 1)

  const animations = []
  for (const mode of modes) {
    if (!CLIPS[mode]) continue
    animations.push(captureClip(root, mode, { fps, seed, rootName: 'Root' }))
  }

  const exporter = new GLTFExporter()
  return new Promise((resolve, reject) => {
    exporter.parse(
      root,
      (result) => {
        try {
          const blob = result instanceof ArrayBuffer ? new Blob([result], { type: 'model/gltf-binary' }) : new Blob([JSON.stringify(result)], { type: 'model/gltf+json' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = name
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          for (const g of stripped) g.dispose()
          resolve(name)
        } catch (e) {
          reject(e)
        }
      },
      (err) => {
        for (const g of stripped) g.dispose()
        reject(err)
      },
      { binary: true, animations, trs: true }
    )
  })
}
