import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'

// ===========================================================================
// DRAGON — a Smaug-sized quadruped, not a dressing of the recruit.
//
// The humanoid rig is remapped onto four legs:
//
//   LegL/LegR + KneeL/KneeR    front legs (the ground lock measures these,
//                              so the body height follows the front paws)
//   ArmL/ArmR + ElbowL/ElbowR  rear legs
//   Head                       skull, jaw and horns (the neck is torso)
//   Tail1..3 + TailTip         the tail chain
//   WingL/WingR                the wings
//
// The standard joint names keep the contract every other body honours, so the
// shared animation, the ground lock and the GLB export work unchanged; the
// tail and the wings are picked up by name and simply stay at rest (rotation
// 0) on the humanoid clips.
//
// Posture is baked into the rest pose, because joints are the only things the
// animation rotates: legs long enough to carry the chest high, a neck climbing
// forward in three steps, a deep chest overhanging the front legs, a long tail
// dragging behind, wings raised over the back.
//
// Everything is authored as plain boxes and compiled by ./boxkit.js: one mesh
// per joint per material family with the interior faces culled, so ~150 boxes
// cost a few dozen draw calls instead of a hundred and fifty.
//
// Box rules that keep it flicker free:
//   * boxes of the SAME family land in the same mesh (no z-fight at all);
//   * boxes of DIFFERENT families or different joints must overlap, never
//     touch: a shared plane would shimmer, so every seam overlaps by a few
//     hundredths and every seam plane is a different number.
// ===========================================================================

// A box: tone name + [w, h, d] + centre, in rig units.
const bx = (tone, size, pos) => ({ tone, size, pos })

function kit(skin) {
  const p = skin.palette
  return {
    recipes: {
      scale: { family: 'scale', color: p.scale, tones: 6, spread: 0.07 },
      scaleShade: { family: 'scale', color: p.scaleShade, tones: 5, spread: 0.07 },
      scaleDark: { family: 'scale', color: p.scaleDark, tones: 4, spread: 0.06 },
      belly: { family: 'belly', color: p.belly, tones: 5, spread: 0.05 },
      bellyShade: { family: 'belly', color: p.bellyShade, tones: 4, spread: 0.06 },
      horn: { family: 'horn', color: p.horn, tones: 4, spread: 0.05 },
      claw: { family: 'horn', color: p.claw, tones: 3, spread: 0.04 },
      membrane: { family: 'membrane', color: p.membrane, tones: 5, spread: 0.08 },
      membraneShade: { family: 'membrane', color: p.membraneShade, tones: 4, spread: 0.08 },
      // the mouth interior is a scale-family box so it merges with the skull
      dark: { family: 'scale', color: p.dark },
      eye: { family: 'eye', color: '#2a0d05' },
      fire: { family: 'fire', color: '#8a3d0d' },
    },
    families: {
      // hide: a little metalness makes the scales catch the light like Smaug
      scale: { roughness: 0.62, metalness: 0.06 },
      belly: { roughness: 0.84, metalness: 0.05 },
      horn: { roughness: 0.4, metalness: 0.05 },
      membrane: { roughness: 0.9, metalness: 0 },
      eye: {
        roughness: 0.3,
        metalness: 0,
        emissive: p.glow ?? '#ff8c1a',
        emissiveIntensity: 1.7,
      },
      // embers glowing in the open mouth
      fire: {
        roughness: 0.5,
        metalness: 0,
        emissive: p.glow ?? '#ff8c1a',
        emissiveIntensity: 1.5,
      },
    },
  }
}

// ---------------------------------------------------------------------------
// Front legs. The paw is the lowest box of the Knee group, which is exactly
// what the ground lock measures, so its bottom sits on y = 0 at rest.
// ---------------------------------------------------------------------------
const F_SHOULDER_Y = 3.0
const F_KNEE_Y = -1.25 // knee pivot at world y 1.75

function frontLeg(side) {
  return {
    name: side < 0 ? 'LegL' : 'LegR',
    pos: [0.95 * side, F_SHOULDER_Y, 1.2],
    boxes: [
      // shoulder mass, wider than the leg so it grows out of the chest
      bx('scale', [1.2, 1.15, 1.3], [0.02 * side, -0.2, 0]),
      bx('scaleShade', [1.3, 0.28, 1.4], [0.02 * side, 0.3, 0]),
      // upper leg, long enough to lift the chest off the floor
      bx('scale', [0.95, 1.5, 1.0], [0, -0.85, 0]),
      bx('scaleDark', [0.3, 0.8, 0.55], [0.32 * side, -0.7, -0.45]),
    ],
    children: [
      {
        name: side < 0 ? 'KneeL' : 'KneeR',
        pos: [0, F_KNEE_Y, 0],
        boxes: [
          // shin: local -1.35..0.15 -> world 0.4..1.9
          bx('scale', [0.8, 1.45, 0.82], [0, -0.6, 0.02]),
          bx('scaleShade', [0.86, 0.22, 0.88], [0, -1.2, 0.02]),
          // paw: local -1.75..-1.25 -> world 0.00..0.50
          bx('scale', [1.0, 0.5, 1.35], [0, -1.5, 0.32]),
          bx('scaleShade', [0.92, 0.12, 0.42], [0, -1.44, 0.9]),
          // claws: clear of the paw bottom so no two faces share a plane
          bx('claw', [0.17, 0.22, 0.42], [-0.33, -1.52, 0.92]),
          bx('claw', [0.17, 0.22, 0.42], [0, -1.52, 0.96]),
          bx('claw', [0.17, 0.22, 0.42], [0.33, -1.52, 0.92]),
        ],
      },
    ],
  }
}

// ---------------------------------------------------------------------------
// Rear legs: the haunch is the thigh, the Elbow is the hock. Same trick as
// the front: the foot's bottom rests on y = 0 at rest.
// ---------------------------------------------------------------------------
const R_HIP_Y = 2.95
const R_HOCK_Y = -1.2 // hock pivot at world y 1.75

function rearLeg(side) {
  return {
    name: side < 0 ? 'ArmL' : 'ArmR',
    pos: [1.02 * side, R_HIP_Y, -2.05],
    boxes: [
      // haunch: the heaviest mass of the body
      bx('scale', [1.35, 2.05, 2.1], [0.04 * side, -0.45, -0.05]),
      bx('scaleShade', [1.4, 0.45, 2.2], [0.04 * side, 0.4, -0.1]),
      bx('scaleDark', [0.34, 1.1, 1.4], [-0.36 * side, -0.4, -0.55]),
      bx('scale', [0.95, 1.15, 0.9], [0.02 * side, -1.0, 0.2]),
    ],
    children: [
      {
        name: side < 0 ? 'ElbowL' : 'ElbowR',
        pos: [0, R_HOCK_Y, 0.12],
        boxes: [
          // shank: local -1.35..0.15 -> world 0.4..1.9
          bx('scale', [0.7, 1.45, 0.78], [0, -0.6, 0.04]),
          bx('scaleShade', [0.76, 0.2, 0.82], [0, -1.2, 0.04]),
          // foot: local -1.75..-1.3 -> world 0.00..0.45
          bx('scale', [0.86, 0.45, 1.15], [0, -1.525, 0.32]),
          bx('claw', [0.15, 0.2, 0.38], [-0.28, -1.54, 0.86]),
          bx('claw', [0.15, 0.2, 0.38], [0.28, -1.54, 0.86]),
        ],
      },
    ],
  }
}

// ---------------------------------------------------------------------------
// Torso: hips, waist, deep chest, shoulder hump, and the neck climbing forward
// in three steps. No joint name, so it only ever moves with the root.
// ---------------------------------------------------------------------------
const TORSO = [
  // hips
  bx('scale', [1.95, 1.7, 2.6], [0, 2.75, -2.0]),
  bx('scaleShade', [2.0, 0.32, 2.7], [0, 3.5, -2.05]),
  // waist: narrower than hips and chest, so the body has a profile
  bx('scale', [1.75, 1.7, 2.3], [0, 2.85, -0.05]),
  // chest, the widest and deepest part
  bx('scale', [2.4, 2.1, 2.5], [0, 2.95, 1.3]),
  bx('scaleShade', [2.45, 0.4, 2.2], [0, 3.75, 1.15]),
  // chest tapers forward into the neck instead of ending in a wall
  bx('scale', [2.0, 1.75, 0.8], [0, 2.85, 2.45]),
  // shoulder hump the wings sit on
  bx('scaleShade', [2.2, 0.85, 1.9], [0, 3.9, 0.85]),
  // belly plates hanging under the chest between the legs
  bx('belly', [1.55, 0.46, 2.6], [0, 1.95, 1.15]),
  bx('bellyShade', [1.4, 0.42, 2.4], [0, 1.88, -1.1]),
  // one chest plate, not a stack of drawers
  bx('bellyShade', [1.3, 0.4, 0.55], [0, 2.6, 2.62]),
  // neck: three segments reaching forward and up
  bx('scale', [1.3, 1.2, 1.5], [0, 3.95, 2.4]),
  bx('scale', [1.05, 1.0, 1.3], [0, 4.3, 3.05]),
  bx('scale', [0.9, 0.9, 1.1], [0, 4.65, 3.62]),
  // throat plates under the neck
  bx('belly', [1.0, 0.55, 1.4], [0, 3.55, 2.5]),
  bx('bellyShade', [0.9, 0.5, 1.25], [0, 3.9, 3.1]),
  bx('belly', [0.8, 0.45, 1.1], [0, 4.25, 3.65]),
  // spine ridge running down the back, following the shoulder line
  bx('scaleDark', [0.42, 0.52, 0.52], [0, 4.42, 0.85]),
  bx('scaleDark', [0.38, 0.5, 0.46], [0, 4.05, 0.05]),
  bx('scaleDark', [0.34, 0.46, 0.42], [0, 3.8, -0.75]),
  bx('scaleDark', [0.3, 0.4, 0.36], [0, 3.65, -1.55]),
  bx('scaleDark', [0.26, 0.34, 0.3], [0, 3.55, -2.35]),
  // armoured scale plates breaking up the flat flanks
  bx('scaleShade', [0.22, 0.8, 1.1], [-1.2, 3.1, 1.3]),
  bx('scaleShade', [0.22, 0.8, 1.1], [1.2, 3.1, 1.3]),
  bx('scaleShade', [0.24, 0.6, 1.2], [-0.9, 2.6, -0.6]),
  bx('scaleShade', [0.24, 0.6, 1.2], [0.9, 2.6, -0.6]),
  bx('scaleDark', [0.26, 0.26, 0.9], [-0.88, 3.05, -0.6]),
  bx('scaleDark', [0.26, 0.26, 0.9], [0.88, 3.05, -0.6]),
]

// ---------------------------------------------------------------------------
// Head: a broad Smaug skull. The brow shelf and the flaring cheeks give the
// face structure, so the snout is not one flat wall; the mouth is a dark cavity
// wedged between the upper lip and a hanging jaw, with two bone fangs and a
// small ember deep in the throat. Boxes cannot rotate, so the horns are three
// steps that also step OUTWARD as they climb: from the front they read as a V
// instead of two parallel posts.
// ---------------------------------------------------------------------------
const HEAD = [
  // cranium, broad and deep
  bx('scale', [1.3, 0.94, 1.34], [0, 0.1, -0.06]),
  // brow shelf, overhanging the eyes
  bx('scaleShade', [1.34, 0.22, 0.62], [0, 0.52, 0.34]),
  // cheeks: wider than the cranium at the hinge, so the skull has a jaw line
  bx('scaleShade', [1.42, 0.5, 0.72], [0, -0.3, 0.02]),
  // snout, narrower and shallower than the skull, with a raised bridge
  bx('scale', [0.8, 0.46, 1.1], [0, -0.02, 1.0]),
  bx('scaleShade', [0.86, 0.16, 0.62], [0, 0.2, 0.98]),
  // nostrils: small pits on the front of the muzzle, not a second pair of eyes
  bx('dark', [0.09, 0.07, 0.11], [-0.16, 0.12, 1.5]),
  bx('dark', [0.09, 0.07, 0.11], [0.16, 0.12, 1.5]),
  // mouth: dark cavity under the upper lip
  bx('dark', [0.7, 0.36, 1.0], [0, -0.45, 0.98]),
  // lower jaw, hanging below the cavity
  bx('scale', [0.72, 0.32, 1.0], [0, -0.76, 0.96]),
  bx('scaleShade', [0.6, 0.12, 0.86], [0, -0.93, 0.94]),
  // fangs and the ember deep in the throat
  bx('horn', [0.08, 0.24, 0.12], [-0.22, -0.56, 1.4]),
  bx('horn', [0.08, 0.24, 0.12], [0.22, -0.56, 1.4]),
  bx('fire', [0.18, 0.06, 0.1], [0, -0.5, 1.3]),
  // eyes: a thin ember slit set into a dark socket under the brow
  bx('scaleDark', [0.26, 0.2, 0.16], [-0.52, 0.16, 0.56]),
  bx('scaleDark', [0.26, 0.2, 0.16], [0.52, 0.16, 0.56]),
  bx('eye', [0.12, 0.06, 0.24], [-0.52, 0.16, 0.62]),
  bx('eye', [0.12, 0.06, 0.24], [0.52, 0.16, 0.62]),
  bx('scaleShade', [0.32, 0.14, 0.4], [-0.52, 0.32, 0.52]),
  bx('scaleShade', [0.32, 0.14, 0.4], [0.52, 0.32, 0.52]),
  // horns: a short swept-back pair over the skull. Long horns read as a plank
  // floating over the neck from the side, so they stop at the back of the head.
  bx('horn', [0.34, 0.4, 0.72], [-0.44, 0.55, -0.42]),
  bx('horn', [0.34, 0.4, 0.72], [0.44, 0.55, -0.42]),
  bx('horn', [0.24, 0.32, 0.5], [-0.5, 0.78, -0.98]),
  bx('horn', [0.24, 0.32, 0.5], [0.5, 0.78, -0.98]),
  bx('claw', [0.16, 0.22, 0.3], [-0.54, 0.94, -1.24]),
  bx('claw', [0.16, 0.22, 0.3], [0.54, 0.94, -1.24]),
  // small dark spikes swept back along the jaw line
  bx('scaleDark', [0.12, 0.16, 0.34], [-0.7, -0.34, -0.12]),
  bx('scaleDark', [0.12, 0.16, 0.34], [0.7, -0.34, -0.12]),
]

// ---------------------------------------------------------------------------
// Wings. The fan is authored flat: the arm runs outboard along +X over the
// leading edge and the membrane hangs below it in -Y, tapering toward the tip.
// Each panel is also stepped back in Z, so the wing has a chord: from the side
// it is a swept surface instead of a paper edge, and the joint turns the whole
// assembly (Y sweeps it back along the flank, Z raises the tip).
// ---------------------------------------------------------------------------
function wing(side) {
  return {
    name: side < 0 ? 'WingL' : 'WingR',
    pos: [0.95 * side, 3.9, 0.85],
    rot: [0, 0.62 * side, 0.38 * side],
    boxes: [
      // membrane: four overlapping panels, each one shorter and thinner than
      // the last, so the lower edge steps up into the classic pointed fan.
      // Neighbouring panels alternate thickness: two coplanar sheets would
      // z-fight where they overlap.
      bx('membrane', [1.55, 1.7, 0.9], [0.7 * side, -0.6, -0.4]),
      bx('membraneShade', [1.35, 1.45, 0.75], [1.85 * side, -0.3, -0.55]),
      bx('membrane', [1.2, 1.15, 0.6], [2.95 * side, -0.03, -0.7]),
      bx('membraneShade', [1.05, 0.85, 0.45], [3.9 * side, 0.18, -0.82]),
      // finger bones pressed into the membrane: a hair deeper than the sheet,
      // so they read as ridges instead of z-fighting with it
      bx('scaleDark', [0.14, 1.65, 1.0], [0.75 * side, -0.6, -0.4]),
      bx('scaleDark', [0.13, 1.4, 0.85], [1.9 * side, -0.3, -0.55]),
      bx('scaleDark', [0.12, 1.1, 0.7], [3.0 * side, -0.03, -0.7]),
      bx('scaleDark', [0.11, 0.8, 0.55], [3.95 * side, 0.18, -0.82]),
      // leading edge: shoulder -> elbow -> wrist, climbing as it reaches out
      bx('scale', [1.0, 0.36, 0.5], [0.45 * side, 0.32, -0.1]),
      bx('scaleShade', [0.95, 0.32, 0.46], [1.4 * side, 0.46, -0.2]),
      bx('scale', [0.9, 0.3, 0.42], [2.32 * side, 0.58, -0.3]),
      bx('scaleShade', [0.85, 0.26, 0.38], [3.22 * side, 0.68, -0.4]),
      bx('scale', [0.7, 0.24, 0.32], [4.0 * side, 0.75, -0.45]),
      // the thumb claw: short and dark at the root, bone only at the very tip,
      // so it never reads as a pale antenna against the sky
      bx('scaleDark', [0.3, 0.22, 0.22], [4.46 * side, 0.77, -0.45]),
      bx('claw', [0.26, 0.14, 0.14], [4.68 * side, 0.79, -0.45]),
    ],
  }
}

// ---------------------------------------------------------------------------
// Tail: four joints plus the tip, each segment overlapping the previous one by
// a few hundredths so no seam plane is ever shared, and each one smaller so the
// tail tapers. It droops a little as it goes back.
// ---------------------------------------------------------------------------
function tail() {
  return [
    {
      name: 'Tail1',
      pos: [0, 2.85, -3.25],
      boxes: [
        bx('scale', [1.45, 1.25, 1.9], [0, 0, -0.75]),
        bx('scaleShade', [1.5, 0.22, 1.9], [0, 0.52, -0.78]),
        bx('scaleDark', [0.3, 0.4, 0.36], [0, 0.72, -0.7]),
      ],
      children: [
        {
          name: 'Tail2',
          pos: [0, -0.16, -1.6],
          boxes: [
            bx('scale', [1.1, 0.95, 1.75], [0, 0, -0.62]),
            bx('scaleShade', [1.15, 0.18, 1.7], [0, 0.4, -0.64]),
            bx('scaleDark', [0.26, 0.34, 0.3], [0, 0.56, -0.55]),
          ],
          children: [
            {
              name: 'Tail3',
              pos: [0, -0.18, -1.45],
              boxes: [
                bx('scale', [0.82, 0.72, 1.5], [0, 0, -0.55]),
                bx('scaleShade', [0.87, 0.14, 1.45], [0, 0.3, -0.57]),
                bx('scaleDark', [0.22, 0.3, 0.26], [0, 0.42, -0.5]),
              ],
              children: [
                {
                  name: 'TailTip',
                  pos: [0, -0.2, -1.3],
                  boxes: [
                    bx('scale', [0.58, 0.5, 1.1], [0, 0, -0.4]),
                    bx('scaleShade', [0.62, 0.12, 1.05], [0, 0.22, -0.42]),
                    // barbed blade at the very end
                    bx('horn', [0.18, 0.5, 0.55], [0, 0.1, -1.0]),
                    bx('claw', [0.13, 0.28, 0.42], [0, 0.05, -1.32]),
                  ],
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    },
  ]
}

function dragon() {
  return [
    frontLeg(-1),
    frontLeg(1),
    { boxes: TORSO },
    rearLeg(-1),
    rearLeg(1),
    wing(-1),
    wing(1),
    ...tail(),
    // the skull is authored at human scale and scaled up as one joint: Smaug's
    // head is huge next to the body, and the animation only rotates the joint
    { name: 'Head', pos: [0, 5.45, 4.2], scale: [1.28, 1.28, 1.28], boxes: HEAD },
  ]
}

function Joint({ joint }) {
  return (
    <group name={joint.name} position={joint.pos} rotation={joint.rot} scale={joint.scale}>
      <Boxes meshes={joint.meshes} />
      {joint.children.map((child) => (
        <Joint key={child.name} joint={child} />
      ))}
    </group>
  )
}

export default function DragonBody({ position = [0, 0, 0], skin }) {
  const model = useMemo(() => kit(skin), [skin])
  const joints = useMemo(
    () => compileModel(dragon(), { recipes: model.recipes, families: model.families }),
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
