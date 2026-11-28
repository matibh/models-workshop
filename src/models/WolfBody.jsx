import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'

// ===========================================================================
// WOLF — a quadruped with its own rig, not a remap of the humanoid one.
//
// The humanoid joints (LegL, ArmL, Head...) are a biped: four legs need four
// hips, four knees, a neck, a jaw and a tail, and the walk is a diagonal trot
// instead of a two-step cycle. Forcing that through poseCharacter() would mean
// pretending the front paws are arms, so the wolf gets its own joints and its
// own evaluator (see ../anim/wolfPose.js):
//
//   Neck > WolfHead > Jaw        the head chain (the jaw is a hinge)
//   Tail1 > Tail2 > Tail3        the tail, three tapering segments
//   LegFL > ShinFL               front left  (upper leg + paw)
//   LegFR > ShinFR               front right
//   LegRL > ShinRL               rear left
//   LegRR > ShinRR               rear right
//
// Naming: the front legs are "LegF*", the rear "LegR*". The lower joint of
// each leg ("Shin*") carries the paw, so the ground lock in wolfPose measures
// those joints only, exactly like the humanoid lock measures the knees.
//
// Rest pose: shoulder height ~0.92, body length ~1.5, tail sweeping back. The
// paws sit exactly on y = 0 at rest, so the model drops into the workshop
// without a per-frame offset.
//
// Box rules, same as the rest of the workshop: boxes of the same family land
// in the same mesh, and boxes of different families or joints overlap a few
// hundredths instead of sharing a face, so nothing shimmers.
// ===========================================================================

// A box: tone name + [w, h, d] + centre, in rig units.
const bx = (tone, size, pos) => ({ tone, size, pos })

function kit(skin) {
  const p = skin.palette
  return {
    recipes: {
      fur: { family: 'fur', color: p.fur, tones: 5, spread: 0.06 },
      furShade: { family: 'fur', color: p.furShade, tones: 4, spread: 0.06 },
      furDark: { family: 'fur', color: p.furDark, tones: 4, spread: 0.05 },
      belly: { family: 'belly', color: p.belly, tones: 4, spread: 0.05 },
      bellyShade: { family: 'belly', color: p.bellyShade, tones: 4, spread: 0.05 },
      leg: { family: 'fur', color: p.leg, tones: 3, spread: 0.05 },
      legShade: { family: 'fur', color: p.legShade, tones: 3, spread: 0.05 },
      nose: { family: 'nose', color: p.nose },
      claw: { family: 'claw', color: p.claw },
      mouth: { family: 'mouth', color: p.mouth },
      tongue: { family: 'tongue', color: p.tongue },
      eye: { family: 'eye', color: p.eye },
    },
    families: {
      fur: { roughness: 0.9, metalness: 0 },
      belly: { roughness: 0.94, metalness: 0 },
      nose: { roughness: 0.34, metalness: 0.06 },
      claw: { roughness: 0.5, metalness: 0.04 },
      mouth: { roughness: 0.92, metalness: 0 },
      tongue: { roughness: 0.62, metalness: 0 },
      // A faint ember in the iris keeps the eyes readable from the workshop
      // camera without turning the wolf into a lamp.
      eye: {
        roughness: 0.28,
        metalness: 0,
        emissive: p.eye,
        emissiveIntensity: 0.5,
      },
    },
  }
}

// ---------------------------------------------------------------------------
// Torso: hips, barrel, deep chest, belly and the saddle down the back. No
// joint name, so it moves with the root only.
// ---------------------------------------------------------------------------
const TORSO = [
  // barrel, the long middle
  bx('fur', [0.58, 0.56, 1.16], [0, 0.8, -0.02]),
  // chest, wider and deeper, tapering into the neck
  bx('fur', [0.66, 0.62, 0.5], [0, 0.8, 0.46]),
  bx('furShade', [0.6, 0.2, 0.46], [0, 1.06, 0.34]), // shoulder hump
  // hips and rump
  bx('fur', [0.54, 0.52, 0.4], [0, 0.84, -0.56]),
  bx('furShade', [0.5, 0.16, 0.3], [0, 1.03, -0.6]),
  // pale underside, tucked in under the chest
  bx('belly', [0.46, 0.26, 1.14], [0, 0.56, 0.0]),
  bx('belly', [0.4, 0.3, 0.28], [0, 0.6, 0.52]),
  // dark saddle: a wolf's guard hairs are darkest along the spine
  bx('furDark', [0.44, 0.1, 0.86], [0, 1.08, -0.1]),
  // flank shading: thin plates sunk into the barrel so the sides are not flat
  bx('furShade', [0.06, 0.3, 0.9], [-0.3, 0.82, -0.04]),
  bx('furShade', [0.06, 0.3, 0.9], [0.3, 0.82, -0.04]),
  // shoulder and hip plates
  bx('furShade', [0.1, 0.36, 0.36], [-0.31, 0.88, 0.42]),
  bx('furShade', [0.1, 0.36, 0.36], [0.31, 0.88, 0.42]),
  bx('furShade', [0.1, 0.32, 0.34], [-0.29, 0.9, -0.5]),
  bx('furShade', [0.1, 0.32, 0.34], [0.29, 0.9, -0.5]),
]

// ---------------------------------------------------------------------------
// Neck: the ruff at the base and the throat plate, climbing forward.
// ---------------------------------------------------------------------------
const NECK = [
  bx('fur', [0.42, 0.44, 0.44], [0, 0.06, 0.12]),
  bx('furShade', [0.5, 0.46, 0.2], [0, 0.08, -0.02]), // ruff
  bx('belly', [0.3, 0.18, 0.38], [0, -0.13, 0.14]),
]

// ---------------------------------------------------------------------------
// Head: skull, cheeks, brow, tapered muzzle, ears and the upper fangs. The
// dark box behind the lip is the mouth cavity, so the open jaw shows depth
// instead of the background.
// ---------------------------------------------------------------------------
const HEAD = [
  bx('fur', [0.4, 0.32, 0.34], [0, 0.04, 0.04]), // cranium
  bx('furShade', [0.46, 0.22, 0.24], [0, -0.02, 0.14]), // cheeks
  bx('furDark', [0.34, 0.08, 0.16], [0, 0.2, 0.12]), // brow
  bx('belly', [0.24, 0.18, 0.32], [0, -0.04, 0.36]), // muzzle
  bx('furShade', [0.26, 0.09, 0.22], [0, 0.05, 0.32]), // bridge
  bx('nose', [0.11, 0.08, 0.08], [0, 0.02, 0.54]), // nose leather
  bx('mouth', [0.2, 0.16, 0.24], [0, -0.11, 0.32]), // cavity
  bx('mouth', [0.2, 0.05, 0.28], [0, -0.13, 0.4]), // upper lip line
  // eyes, set into dark sockets under the brow
  bx('furDark', [0.13, 0.1, 0.08], [-0.16, 0.1, 0.18]),
  bx('furDark', [0.13, 0.1, 0.08], [0.16, 0.1, 0.18]),
  bx('eye', [0.08, 0.055, 0.04], [-0.16, 0.1, 0.225]),
  bx('eye', [0.08, 0.055, 0.04], [0.16, 0.1, 0.225]),
  // ears: two stepped boxes each, leaning outward, with a pale inner face
  bx('furDark', [0.13, 0.18, 0.1], [-0.14, 0.25, -0.02]),
  bx('furDark', [0.13, 0.18, 0.1], [0.14, 0.25, -0.02]),
  bx('fur', [0.09, 0.16, 0.08], [-0.17, 0.38, -0.03]),
  bx('fur', [0.09, 0.16, 0.08], [0.17, 0.38, -0.03]),
  bx('bellyShade', [0.05, 0.1, 0.03], [-0.14, 0.26, 0.035]),
  bx('bellyShade', [0.05, 0.1, 0.03], [0.14, 0.26, 0.035]),
  // upper fangs, hanging over the lower jaw
  bx('claw', [0.035, 0.08, 0.035], [-0.09, -0.14, 0.44]),
  bx('claw', [0.035, 0.08, 0.035], [0.09, -0.14, 0.44]),
]

// ---------------------------------------------------------------------------
// Jaw: a hinge under the muzzle. At rest it closes the mouth cavity; the bite
// clip swings it open and snaps it shut (see wolfPose.js).
// ---------------------------------------------------------------------------
const JAW = [
  bx('belly', [0.22, 0.09, 0.34], [0, -0.05, 0.26]),
  bx('bellyShade', [0.18, 0.06, 0.14], [0, -0.1, 0.38]),
  bx('tongue', [0.1, 0.03, 0.18], [0, -0.015, 0.3]),
  bx('claw', [0.03, 0.06, 0.03], [-0.08, 0.0, 0.36]),
  bx('claw', [0.03, 0.06, 0.03], [0.08, 0.0, 0.36]),
]

// ---------------------------------------------------------------------------
// Tail: three joints, each one shorter than the last, swept back and drooping
// a little. The evaluator adds the sway.
// ---------------------------------------------------------------------------
function tail() {
  return [
    {
      name: 'Tail1',
      pos: [0, 0.98, -0.68],
      boxes: [
        bx('fur', [0.2, 0.22, 0.46], [0, -0.02, -0.2]),
        bx('furShade', [0.22, 0.08, 0.4], [0, 0.08, -0.22]),
      ],
      children: [
        {
          name: 'Tail2',
          pos: [0, -0.02, -0.42],
          boxes: [
            bx('fur', [0.16, 0.17, 0.38], [0, -0.01, -0.16]),
            bx('furDark', [0.18, 0.06, 0.32], [0, 0.07, -0.18]),
          ],
          children: [
            {
              name: 'Tail3',
              pos: [0, -0.02, -0.34],
              boxes: [
                bx('furDark', [0.13, 0.14, 0.34], [0, 0, -0.14]),
                bx('furDark', [0.1, 0.1, 0.18], [0, -0.01, -0.33]),
              ],
              children: [],
            },
          ],
        },
      ],
    },
  ]
}

// ---------------------------------------------------------------------------
// Front leg. Upper leg hangs from the shoulder, the shin carries the paw.
// Paw bottom is exactly 0.5 below the shin pivot (which sits at y 0.5), so the
// paw rests on y = 0.
// ---------------------------------------------------------------------------
function frontLeg(side) {
  return {
    name: side < 0 ? 'LegFL' : 'LegFR',
    pos: [0.25 * side, 0.92, 0.44],
    boxes: [
      bx('fur', [0.3, 0.4, 0.34], [0, -0.04, 0]),
      bx('furShade', [0.32, 0.12, 0.36], [0, 0.14, 0]),
      bx('fur', [0.2, 0.4, 0.2], [0, -0.26, 0]),
      bx('furShade', [0.22, 0.1, 0.22], [0, -0.4, 0]),
    ],
    children: [
      {
        name: side < 0 ? 'ShinFL' : 'ShinFR',
        pos: [0, -0.42, 0],
        boxes: [
          bx('leg', [0.15, 0.4, 0.15], [0, -0.22, 0]),
          bx('legShade', [0.16, 0.08, 0.16], [0, -0.41, 0]),
          bx('leg', [0.18, 0.1, 0.3], [0, -0.45, 0.08]),
          bx('claw', [0.04, 0.05, 0.1], [-0.055, -0.472, 0.24]),
          bx('claw', [0.04, 0.05, 0.1], [0, -0.472, 0.25]),
          bx('claw', [0.04, 0.05, 0.1], [0.055, -0.472, 0.24]),
        ],
      },
    ],
  }
}

// ---------------------------------------------------------------------------
// Rear leg: a heavier haunch and the same paw at the bottom. The shin pivot
// sits at y 0.5 here too, so both pairs of paws meet the floor together.
// ---------------------------------------------------------------------------
function rearLeg(side) {
  return {
    name: side < 0 ? 'LegRL' : 'LegRR',
    pos: [0.26 * side, 0.95, -0.5],
    boxes: [
      bx('fur', [0.34, 0.48, 0.42], [0, -0.08, -0.02]),
      bx('furShade', [0.36, 0.14, 0.44], [0, 0.12, -0.02]),
      bx('fur', [0.2, 0.38, 0.22], [0, -0.3, 0.02]),
      bx('furShade', [0.22, 0.1, 0.24], [0, -0.44, 0.02]),
    ],
    children: [
      {
        name: side < 0 ? 'ShinRL' : 'ShinRR',
        pos: [0, -0.45, 0.02],
        boxes: [
          bx('leg', [0.14, 0.4, 0.15], [0, -0.22, 0]),
          bx('legShade', [0.15, 0.08, 0.16], [0, -0.41, 0]),
          bx('leg', [0.18, 0.1, 0.28], [0, -0.45, 0.06]),
          bx('claw', [0.04, 0.05, 0.1], [-0.055, -0.472, 0.2]),
          bx('claw', [0.04, 0.05, 0.1], [0, -0.472, 0.21]),
          bx('claw', [0.04, 0.05, 0.1], [0.055, -0.472, 0.2]),
        ],
      },
    ],
  }
}

function wolf() {
  return [
    frontLeg(-1),
    frontLeg(1),
    { boxes: TORSO },
    rearLeg(-1),
    rearLeg(1),
    ...tail(),
    {
      name: 'Neck',
      pos: [0, 1.0, 0.62],
      boxes: NECK,
      children: [
        {
          name: 'WolfHead',
          pos: [0, 0.2, 0.36],
          boxes: HEAD,
          children: [{ name: 'Jaw', pos: [0, -0.12, 0.1], boxes: JAW, children: [] }],
        },
      ],
    },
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

export default function WolfBody({ position = [0, 0, 0], skin, scale = [1, 1, 1] }) {
  const model = useMemo(() => kit(skin), [skin])
  const joints = useMemo(
    () => compileModel(wolf(), { recipes: model.recipes, families: model.families }),
    [model],
  )
  useEffect(() => () => disposeModel(joints), [joints])

  // `rig` is the flag the animator and the menus look for: this body is driven
  // by wolfPose.js, not by the humanoid pose evaluator.
  return (
    <group position={position} scale={scale} name={skin.id} userData={{ rig: 'wolf' }}>
      {joints.map((joint) => (
        <Joint key={joint.name ?? 'root'} joint={joint} />
      ))}
    </group>
  )
}
