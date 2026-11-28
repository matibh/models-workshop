import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'

// ===========================================================================
// NEW GOLEM — a second, squatter stone giant. Voxel-first: every block is
// aligned to the grid and the mass is built in visible steps, so the model
// reads as carved voxels instead of a smooth sculpt.
//
// The silhouette is the brief:
//   * shoulders and chest far wider than the hips (5 units across the fists,
//     a hair over 4 tall);
//   * a hunch: the back climbs behind the head into a moss-capped hump, and the
//     head is thrust forward out of it;
//   * short legs: the hips sit at 1.16, under a third of the total height;
//   * arms long enough that the knuckles all but drag on the floor, splayed
//     outwards so the fists frame the body instead of merging with the feet;
//   * hands wide enough to be the third largest mass in the body.
//
// Same rig contract as every other body (LegL/LegR, KneeL/KneeR, ArmL/ArmR,
// ElbowL/ElbowR, Head), so the animations, the ground lock and the GLB export
// work unchanged. The hunch is baked into the rest pose: joints are the only
// things the clips rotate, so the posture has to live in the box positions.
//
// Cost: 67 boxes, compiled by ./boxkit.js into one mesh per joint per material
// family with the interior faces culled — nine stone meshes plus the eyes, ten
// draw calls for the whole giant, about 900 triangles, in the beauty pass and
// in the shadow pass alike. That is the fps story: nothing here scales with
// the box count.
//
// Seam rules, so nothing shimmers:
//   * boxes of the same family in the same joint are merged, so they may
//     overlap freely;
//   * a "crevice" line (a dark box) is always a few hundredths WIDER than the
//     block it cuts, never flush, or the two faces would share a plane;
//   * joints never share a face with the parent: the child always overlaps.
// ===========================================================================

// A box: tone name + [w, h, d] + centre, in world units.
const bx = (tone, size, pos) => ({ tone, size, pos })

function kit(skin) {
  const p = skin.palette
  return {
    recipes: {
      // One matte stone family; the tone lives in the vertex colours, so all
      // the rock shares a single material (one draw call per joint).
      stone: { family: 'stone', color: p.stone, tones: 5, spread: 0.08 },
      stoneShade: { family: 'stone', color: p.stoneShade, tones: 3, spread: 0.06 },
      stoneDark: { family: 'stone', color: p.stoneDark, tones: 2, spread: 0.05 },
      dark: { family: 'stone', color: p.dark },
      moss: { family: 'stone', color: p.moss, tones: 3, spread: 0.07 },
      mossShade: { family: 'stone', color: p.mossShade, tones: 2, spread: 0.06 },
      // ground grime: the same rock, a shade browner, only at the lowest blocks
      dirt: { family: 'stone', color: p.dirt ?? '#5c574b', tones: 2, spread: 0.07 },
      eye: { family: 'eye', color: '#2a1204' },
    },
    families: {
      stone: { roughness: 0.94, metalness: 0.01 },
      // a small, deep-set glow is what makes the stone look alive
      eye: {
        roughness: 0.4,
        metalness: 0,
        emissive: p.glow ?? '#ffc15a',
        emissiveIntensity: 2.6,
      },
    },
  }
}

// ---------------------------------------------------------------------------
// Legs. Short, thick and splayed: hip at 1.16, knee at 0.58, foot on the floor.
// The foot is the lowest box of the Knee group, and the ground lock measures
// exactly that, so its bottom is y = 0 at rest.
// ---------------------------------------------------------------------------
function leg(side) {
  return {
    name: side < 0 ? 'LegL' : 'LegR',
    pos: [0.53 * side, 1.16, 0.05],
    boxes: [
      // thigh, plus the hip cap that makes the voxel step outwards
      bx('stone', [0.95, 0.54, 1.12], [0.02 * side, -0.03, 0]),
      bx('stoneShade', [1.06, 0.2, 1.2], [0.02 * side, 0.21, 0]),
      // moss only on a sky-facing face
      bx('moss', [0.5, 0.1, 0.5], [-0.2 * side, 0.31, 0.18]),
      // dark groove at the knee: wider than the bones, so it reads as a gap
      bx('stoneDark', [1.0, 0.13, 1.16], [0.02 * side, -0.28, 0]),
    ],
    children: [
      {
        name: side < 0 ? 'KneeL' : 'KneeR',
        pos: [0, -0.58, 0],
        boxes: [
          // shin, overlapping the thigh above it
          bx('stone', [0.86, 0.56, 1.02], [0, 0.04, 0.01]),
          // foot: local -0.4 tall 0.36 -> world 0.00..0.36
          bx('stone', [0.96, 0.36, 1.26], [0, -0.4, 0.14]),
          bx('stoneShade', [1.0, 0.14, 1.3], [0, -0.2, 0.14]),
          // toe slab, a shade proud of the foot
          bx('stoneShade', [0.86, 0.18, 0.36], [0, -0.49, 0.78]),
          // grime packed around the sole, so the foot sits in the ground
          bx('dirt', [0.98, 0.1, 1.28], [0, -0.51, 0.14]),
        ],
      },
    ],
  }
}

// ---------------------------------------------------------------------------
// Arms. The shoulder pivot is at 2.8 and the elbow at 1.14, and the elbow is
// pushed outwards so the forearm hangs clear of the legs: the fists frame the
// body instead of merging with the feet. The fist bottom lands at 0.06, so the
// knuckles all but drag on the floor. The shoulder boulder is part of this
// joint, so the whole mass swings with the arm and the chest never tears.
// ---------------------------------------------------------------------------
function arm(side) {
  return {
    name: side < 0 ? 'ArmL' : 'ArmR',
    pos: [1.5 * side, 2.8, 0.12],
    boxes: [
      // shoulder boulder: the widest thing in the body
      bx('stone', [1.36, 0.98, 1.55], [0.06 * side, 0.04, 0]),
      // the cap is not a flat plate: a lump of rock sits off-centre on top and
      // moss has taken the flat, so the silhouette is never a clean cube and
      // the two shoulders are not twins
      bx('stone', [0.86 * (side > 0 ? 1 : 0.74), 0.24, 0.9], [0.26 * side, 0.56, -0.14]),
      bx('stoneShade', [0.56, 0.12, 0.56], [0.3 * side, 0.74, -0.16]),
      bx('moss', [0.66, 0.1, 0.62], [0.24 * side, 0.85, -0.14]),
      bx('moss', [0.54, 0.06, 0.44], [0.3 * side, 0.54, 0.44]),
      // step under the outer edge, so the boulder does not sit on top of the
      // arm like a hat
      bx('stoneShade', [0.9, 0.34, 1.2], [0.18 * side, -0.5, 0]),
      // plate on the chest side
      bx('stoneShade', [1.0, 0.56, 0.22], [0.02 * side, 0, 0.8]),
      // upper arm, stepping outwards as it drops: the voxel way of a splay
      bx('stone', [0.94, 1.2, 1.12], [0.04 * side, -0.82, 0]),
      bx('stone', [0.88, 0.44, 1.06], [0.24 * side, -1.44, 0.03]),
      bx('stoneShade', [0.98, 0.2, 1.16], [0.3 * side, -1.62, 0.06]),
    ],
    children: [
      {
        name: side < 0 ? 'ElbowL' : 'ElbowR',
        pos: [0.36 * side, -1.66, 0.14],
        boxes: [
          // forearm
          bx('stone', [0.96, 0.62, 1.12], [0, -0.13, 0.02]),
          // wrist cuff: narrower than the fist, so the hand reads as a hand
          bx('stoneShade', [1.08, 0.16, 1.2], [0, -0.28, 0.05]),
          // the hand: a block of rock the size of a cauldron
          bx('stoneShade', [1.3, 0.78, 1.32], [0, -0.69, 0.12]),
          // three fingers, proud of the front face and lighter than the fist
          bx('stone', [0.36, 0.5, 0.18], [-0.42, -0.62, 0.84]),
          bx('stone', [0.36, 0.5, 0.18], [0, -0.62, 0.86]),
          bx('stone', [0.36, 0.5, 0.18], [0.42, -0.62, 0.84]),
          // thumb, on the inside of the fist
          bx('stone', [0.3, 0.34, 0.44], [-0.56 * side, -0.5, 0.62]),
          // dirt packed against the stone where it touches the ground
          bx('dirt', [1.32, 0.12, 1.34], [0, -1.0, 0.12]),
          // a moss cap on the wrist: the giant has stood in the rain for a while
          bx('moss', [0.5, 0.1, 0.46], [0.26 * side, -0.4, 0.46]),
          // a chipped corner, so the stone is not a clean cube
          bx('stoneDark', [0.24, 0.2, 0.24], [-0.46 * side, -0.4, 0.5]),
        ],
      },
    ],
  }
}

// ---------------------------------------------------------------------------
// Torso: narrow hips, thin waist, then the chest explodes outwards and the
// back climbs into the hump. No joint name: it only ever moves with the root.
// ---------------------------------------------------------------------------
const TORSO = [
  // hips
  bx('stone', [1.56, 0.62, 1.3], [0, 1.46, 0.02]),
  bx('stoneShade', [1.62, 0.18, 1.36], [0, 1.24, 0.02]),
  // waist: the narrowest point of the whole giant
  bx('stone', [1.36, 0.52, 1.2], [0, 1.98, 0.04]),
  bx('stoneDark', [1.5, 0.1, 1.28], [0, 1.98, 0.04]),
  // chest, stepping out in two slabs
  bx('stone', [2.1, 0.62, 1.5], [0, 2.4, 0.14]),
  bx('stone', [2.62, 0.66, 1.5], [0, 2.92, 0.06]),
  bx('stoneShade', [2.3, 0.26, 1.2], [0, 3.24, 0.02]),
  // dark line under the chest, where the light never reaches
  bx('stoneDark', [2.22, 0.12, 1.2], [0, 2.08, 0.12]),
  // belly plate and a raised sternum, so the chest is not one flat wall
  bx('stoneShade', [1.3, 0.3, 0.3], [0, 2.42, 0.9]),
  bx('stone', [0.7, 0.5, 0.3], [0, 2.95, 0.84]),
  // the hump: two steps behind the shoulders, capped with moss
  bx('stone', [1.95, 0.7, 1.25], [0, 3.0, -0.72]),
  bx('stone', [1.45, 0.42, 1.0], [0, 3.46, -0.66]),
  bx('moss', [1.2, 0.12, 0.8], [-0.1, 3.72, -0.66]),
  bx('mossShade', [0.52, 0.12, 0.5], [0.4, 3.6, -0.35]),
  // spine: stone vertebrae standing out of the back of the hump, split by dark
  // seams. A raised light ridge, not a black panel.
  bx('stone', [0.46, 1.0, 0.34], [0, 2.95, -1.35]),
  bx('stoneDark', [0.52, 0.07, 0.38], [0, 2.78, -1.35]),
  bx('stoneDark', [0.52, 0.07, 0.38], [0, 3.12, -1.35]),
  // collar shelf the head sits in
  bx('stone', [1.5, 0.3, 0.95], [0, 3.3, 0.62]),
  // cracks across the chest plate
  bx('stoneDark', [0.08, 0.4, 0.08], [0.55, 2.5, 0.88]),
  bx('stoneDark', [0.3, 0.08, 0.08], [0.7, 2.62, 0.88]),
]

// ---------------------------------------------------------------------------
// Head. Sunk between the shoulders, wide jaw, heavy brow, two small embers
// deep under it. Moss on the crown, a crack down one cheek.
// ---------------------------------------------------------------------------
const HEAD = [
  // skull
  bx('stone', [1.5, 0.93, 1.45], [0, 0.13, -0.03]),
  bx('stone', [1.55, 0.31, 0.65], [0, 0.47, 0.39]),
  // the socket is narrow: a dark band across the whole face reads as a visor
  bx('stoneDark', [1.1, 0.32, 0.1], [0, 0.12, 0.69]),
  // brow: three stones, the middle one proud, the outer two sitting at
  // different heights. Nothing about a worn face is symmetrical.
  bx('stone', [0.6, 0.2, 0.24], [0, 0.31, 0.77]),
  bx('stone', [0.44, 0.16, 0.18], [-0.52, 0.27, 0.74]),
  bx('stone', [0.44, 0.16, 0.18], [0.52, 0.29, 0.74]),
  // jaw, with a chin block under it
  bx('stone', [1.24, 0.42, 1.3], [0, -0.36, 0.1]),
  bx('stoneShade', [0.7, 0.18, 0.34], [0, -0.56, 0.6]),
  // mouth, broken by a tooth
  bx('dark', [0.66, 0.16, 0.12], [0, -0.28, 0.72]),
  bx('stoneShade', [0.13, 0.15, 0.14], [0.16, -0.28, 0.74]),
  // the nose: two blunt steps, the one thing that stops a helmet reading
  bx('stoneShade', [0.34, 0.24, 0.24], [0, 0.0, 0.76]),
  bx('stoneShade', [0.44, 0.16, 0.16], [0, -0.16, 0.72]),
  // cheeks
  bx('stoneShade', [0.39, 0.42, 0.44], [-0.67, -0.05, 0.42]),
  bx('stoneShade', [0.39, 0.42, 0.44], [0.67, -0.05, 0.42]),
  // the eyes: small, deep and warm
  bx('eye', [0.19, 0.11, 0.09], [-0.34, 0.09, 0.72]),
  bx('eye', [0.19, 0.11, 0.09], [0.34, 0.09, 0.72]),
  // moss on the crown
  bx('moss', [0.83, 0.15, 0.75], [-0.2, 0.68, -0.13]),
  // crack down the cheek, on the stone beside the socket
  bx('stoneDark', [0.08, 0.26, 0.1], [0.6, -0.04, 0.66]),
]

function newGolem() {
  return [
    leg(-1),
    leg(1),
    { boxes: TORSO },
    arm(-1),
    arm(1),
    { name: 'Head', pos: [0, 3.28, 0.68], boxes: HEAD },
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

export default function NewGolemBody({ position = [0, 0, 0], skin }) {
  const model = useMemo(() => kit(skin), [skin])
  const joints = useMemo(
    () => compileModel(newGolem(), { recipes: model.recipes, families: model.families }),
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
