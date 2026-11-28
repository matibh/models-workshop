import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'

// ===========================================================================
// STONE GOLEM - a giant, not a dressing of the recruit.
//
// Same rig contract as every other body (LegL/LegR, KneeL/KneeR, ArmL/ArmR,
// ElbowL/ElbowR, Head), so the animations, the ground lock and the GLB export
// work unchanged. The shapes are the point: a hunched back, shoulders wider
// than the hips, arms so long the fists rest on the floor, and a big head sunk
// between the shoulders.
//
// The hunch is baked into the box positions (the chest and the collar move
// forward as they go up, the hump hangs behind): joints are the only things the
// animations rotate, so the rest pose has to carry the posture.
//
// Everything is compiled by ./boxkit.js with interior faces culled, so the
// whole golem is a handful of meshes: one per joint plus the eyes.
// ===========================================================================

const SCALE = 1.6

// A box: tone name + [w, h, d] + centre, in rig units.
const bx = (tone, size, pos) => ({ tone, size, pos })

function kit(skin) {
  const p = skin.palette
  return {
    recipes: {
      // Stone, moss, gaps: one matte family, the tone lives in the vertex colours.
      stone: { family: 'stone', color: p.stone, tones: 4, spread: 0.06 },
      stoneShade: { family: 'stone', color: p.stoneShade, tones: 3, spread: 0.07 },
      stoneDark: { family: 'stone', color: p.stoneDark, tones: 2, spread: 0.07 },
      moss: { family: 'stone', color: p.moss, tones: 3, spread: 0.08 },
      mossShade: { family: 'stone', color: p.mossShade, tones: 2, spread: 0.08 },
      dark: { family: 'stone', color: p.dark },
      eye: { family: 'eye', color: '#2a1204' },
    },
    families: {
      stone: { roughness: 0.92, metalness: 0.02 },
      eye: {
        roughness: 0.45,
        metalness: 0,
        emissive: p.glow ?? '#ffb347',
        emissiveIntensity: 3.2,
      },
    },
  }
}

// Legs: very short and thick, so the torso can be huge. The foot is the lowest
// box of the Knee group, which is what the ground lock measures, so it sits
// exactly on y = 0.
const LEG_Y = 1.06
const KNEE_Y = -0.4

function leg(side) {
  const x = 0.6 * side
  return {
    name: side < 0 ? 'LegL' : 'LegR',
    pos: [x, LEG_Y, 0],
    boxes: [
      bx('stone', [0.78, 0.44, 0.82], [0, -0.2, 0]),
      bx('stoneShade', [0.86, 0.18, 0.88], [0, -0.06, 0]),
      // moss growing on the hip
      bx('moss', [0.52, 0.1, 0.52], [0.02 * side, 0.03, 0.22]),
    ],
    children: [
      {
        name: side < 0 ? 'KneeL' : 'KneeR',
        pos: [0, KNEE_Y, 0],
        boxes: [
          bx('stone', [0.82, 0.46, 0.86], [0, -0.23, 0.02]),
          bx('stoneDark', [0.68, 0.2, 0.7], [0, -0.5, 0.02]),
          // foot: bottom at -0.66 from the knee pivot -> y 0 in the rig
          bx('stoneShade', [1.04, 0.2, 0.8], [0, -0.56, 0.08]),
          bx('stone', [0.9, 0.12, 0.3], [0, -0.585, 0.42]),
        ],
      },
    ],
  }
}

// Arms: longer than the body is tall, so the fists rest on the floor. The elbow
// pivot is the animation's wrist, so the fist hangs right under it.
const ARM_Y = 2.48
const ELBOW_Y = -1.2

function arm(side) {
  const x = 1.62 * side
  return {
    name: side < 0 ? 'ArmL' : 'ArmR',
    pos: [x, ARM_Y, 0.24],
    boxes: [
      // shoulder boulder
      bx('stone', [1.12, 0.74, 0.96], [0.02 * side, 0.05, -0.02]),
      bx('mossShade', [0.68, 0.12, 0.56], [0.08 * side, 0.38, 0.28]),
      bx('stoneDark', [0.46, 0.18, 0.34], [-0.26 * side, 0.34, -0.28]),
      // upper arm
      bx('stone', [0.84, 1.24, 0.86], [0, -0.63, 0]),
      bx('stoneShade', [0.88, 0.24, 0.9], [0, -1.12, 0]),
    ],
    children: [
      {
        name: side < 0 ? 'ElbowL' : 'ElbowR',
        pos: [0, ELBOW_Y, 0],
        boxes: [
          bx('stone', [0.76, 0.56, 0.8], [0, -0.27, 0]),
          // fist: a slab of rock hanging just clear of the floor, so the walk
          // (the body sinks on every stomp) can let it swing freely
          bx('stoneShade', [1.02, 0.7, 0.96], [0, -0.66, 0.05]),
          bx('stoneDark', [0.98, 0.24, 0.24], [0, -0.62, 0.54]),
          bx('moss', [0.44, 0.1, 0.36], [0.2 * side, -0.34, 0.48]),
        ],
      },
    ],
  }
}

// The torso: hips narrow, then a huge chest that leans forward, a hump behind
// it and a collar shelf the head sits in. No joint name: it never animates
// apart from the root.
const TORSO = [
  bx('stone', [1.56, 0.56, 0.96], [0, 1.3, 0.02]),
  bx('stoneShade', [1.62, 0.18, 1], [0, 1.06, 0.02]),
  bx('stone', [1.48, 0.64, 0.94], [0, 1.8, 0.08]),
  // chest, pushed forward: the hunch starts here
  bx('stone', [2.2, 0.9, 1.08], [0, 2.36, 0.2]),
  bx('stoneShade', [1.94, 0.22, 0.56], [0, 2.58, 0.62]),
  // hump
  bx('stone', [2, 0.66, 0.9], [0, 2.52, -0.34]),
  bx('moss', [1.5, 0.12, 0.64], [0, 2.9, -0.34]),
  bx('mossShade', [0.6, 0.16, 0.46], [-0.4, 2.84, -0.18]),
  // spine ridge down the back
  bx('stoneDark', [0.6, 1.3, 0.4], [0, 2.18, -0.72]),
  bx('stoneShade', [0.72, 0.2, 0.46], [0, 1.8, -0.7]),
  // collar shelf + neck
  bx('stone', [1.76, 0.34, 0.7], [0, 2.84, 0.28]),
  bx('stoneShade', [0.64, 0.4, 0.62], [0, 2.9, 0.38]),
  // a crack across the belly plate
  bx('stoneDark', [0.1, 0.46, 0.06], [0.26, 1.88, 0.55]),
  bx('stoneDark', [0.34, 0.09, 0.06], [0.42, 2.1, 0.55]),
]

// A big, heavy head: slab cranium, shelf brow, wide jaw, glowing eyes and a
// couple of moss patches on top. Sunk forward into the collar.
const HEAD = [
  bx('stone', [1.02, 0.78, 0.9], [0, 0.1, -0.02]),
  bx('stoneShade', [1.06, 0.2, 0.4], [0, 0.42, 0.1]),
  // brow shelf over the eyes
  bx('stone', [0.96, 0.2, 0.34], [0, 0.3, 0.38]),
  bx('stoneDark', [0.9, 0.08, 0.1], [0, 0.19, 0.46]),
  // cheek blocks and jaw
  bx('stoneShade', [0.3, 0.32, 0.26], [-0.44, -0.02, 0.34]),
  bx('stoneShade', [0.3, 0.32, 0.26], [0.44, -0.02, 0.34]),
  bx('stone', [0.88, 0.34, 0.8], [0, -0.3, 0.06]),
  bx('stoneShade', [0.56, 0.18, 0.22], [0, -0.375, 0.44]),
  // mouth
  bx('dark', [0.52, 0.1, 0.08], [0, -0.2, 0.45]),
  // eyes
  bx('eye', [0.16, 0.12, 0.07], [-0.23, 0.06, 0.45]),
  bx('eye', [0.16, 0.12, 0.07], [0.23, 0.06, 0.45]),
  // moss on the crown, offset to one side
  bx('moss', [0.62, 0.12, 0.5], [-0.14, 0.55, -0.12]),
  bx('mossShade', [0.3, 0.14, 0.26], [0.22, 0.56, 0.06]),
  // crack
  bx('stoneDark', [0.08, 0.24, 0.05], [0.3, 0.24, 0.44]),
]

function golem() {
  return [
    leg(-1),
    leg(1),
    { boxes: TORSO },
    arm(-1),
    arm(1),
    { name: 'Head', pos: [0, 2.92, 0.5], boxes: HEAD },
  ]
}

function Joint({ joint }) {
  return (
    <group name={joint.name} position={joint.pos} rotation={joint.rot}>
      <Boxes meshes={joint.meshes} />
      {joint.children.map((child) => (
        <Joint key={child.name} joint={child} />
      ))}
    </group>
  )
}

export default function GolemBody({ position = [0, 0, 0], skin }) {
  const model = useMemo(() => kit(skin), [skin])
  const joints = useMemo(
    () => compileModel(golem(), { k: SCALE, recipes: model.recipes, families: model.families }),
    [model],
  )
  useEffect(() => () => disposeModel(joints), [joints])

  return (
    <group position={position} name={skin.id}>
      {joints.map((joint) => (
        <Joint key={joint.name ?? 'root'} joint={joint} />
      ))}
    </group>
  )
}
