import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import WeaponMount from './WeaponMount'
import Boxes from './Boxes'

// ===========================================================================
// SKELETON BODY - a different body, not a dressing of the recruit.
//
// Same rig contract as StandardBody (LegL/LegR, KneeL/KneeR, ArmL/ArmR,
// ElbowL/ElbowR, Head), so every animation, the ground lock and the GLB
// export work on it unchanged. Only the shapes differ: bare bones instead of
// flesh, a ribcage instead of a chest, a calavera instead of a head.
//
// Every face sits on its own depth plane: two boxes that share a plane fight
// for the depth buffer, and that is what makes voxels flicker.
//
// SCALE stretches the whole skeleton (sizes AND positions) so it reads bigger
// next to the recruit. It is applied to the geometry, not to a parent group,
// because the ground lock measures the boots in the rig's own units.
//
// `bulk` multiplies that scale again: the armoured variant is the same body,
// just a head taller, so the rig, the animations and the export need no
// special case.
//
// The body is authored as boxes and compiled (see ./boxkit.js): a joint holds
// one mesh per material family, not one per box, so a whole skeleton draws in
// about twenty calls instead of two hundred. The look is identical — the tone
// variation of every piece is baked into vertex colours.
// ===========================================================================

const SCALE = 1.08

// A box: tone name + [w, h, d] + centre, in rig units.
const bx = (tone, size, pos) => ({ tone, size, pos })

// Real bone is never one flat colour: it has warm and cool patches, and the
// pores and the shadows of every small feature break the tone up. A handful of
// slightly shifted variants of every tone, picked deterministically from the
// piece's own position, is enough to kill the plastic look.
function kit(skin) {
  const p = skin.palette
  return {
    recipes: {
      // Every matte surface (bone, teeth, sockets) is ONE family: the tone is
      // baked into the vertex colours, so a whole joint is a single mesh.
      bone: { family: 'body', color: p.bone, tones: 4, spread: 0.045 },
      boneShade: { family: 'body', color: p.boneShade, tones: 3, spread: 0.05 },
      boneDark: { family: 'body', color: p.boneDark, tones: 2, spread: 0.06 },
      enamel: { family: 'body', color: p.enamel, tones: 3, spread: 0.03 },
      dark: { family: 'body', color: p.dark },
      // The eye is its own light source: a dull carbon base with a red emitter
      // on top, so it burns without lighting the socket around it.
      eye: { family: 'eye', color: '#240504' },
      // All the metal (plates, trim, rivets) shares one PBR response too.
      steel: { family: 'metal', color: p.steel ?? '#b6ada0', tones: 3, spread: 0.05 },
      steelShade: { family: 'metal', color: p.steelShade ?? '#8b8276', tones: 2, spread: 0.06 },
      steelDark: { family: 'metal', color: p.steelDark ?? '#5a534a', tones: 2, spread: 0.06 },
      trim: { family: 'metal', color: p.trim ?? '#b0703f', tones: 2, spread: 0.06 },
    },
    families: {
      body: { roughness: 0.8, metalness: 0 },
      eye: {
        roughness: 0.5,
        metalness: 0,
        emissive: p.glow ?? '#ff2f16',
        emissiveIntensity: 2.6,
      },
      metal: { roughness: 0.55, metalness: 0.26 },
    },
  }
}

// ===========================================================================
// THE CALAVERA
//
// A sculpted skull, not a flat mask. The relief comes from the BONE itself:
// the braincase sinks behind the brow, the orbits are cavities under a shelf,
// the cheekbones push forward, the jaw hangs under the maxilla. The dark
// pieces are real holes in the bone (orbit cavities, nasal aperture), not
// painted on.
//
// Proportions are the anatomy of a skull, in rig units:
//
//   cranium     0.98 wide, 0.74 tall, 0.64 deep
//   orbits      0.23 x 0.16, 0.43 apart, sunk 0.1 behind the brow
//   cheekbones  reach x = 0.43, the widest bone of the face
//   jaw         one piece, hanging 0.30 below the orbits
//
// The face is built in depth layers so it does not read as a flat cube: every
// forward point of the face and the jaw steps back under the maxilla.
//
//   depth plan (z, in rig units)
//     0.37  nose bridge          <- the most forward bone of the face
//     0.34  brow ridge
//     0.335 cheekbone (zygomatic)
//     0.30  upper incisors
//     0.285 eye glow (an ember just inside the orbit)
//     0.27  maxilla
//     0.25  orbits + nasal aperture
//     0.24  braincase front
//     0.00  back of the braincase
//
// Nothing is decorated: no rims around the eyes, no bands, no extra pieces.
// Every shape earns its place in the anatomy, and every face sits on its own
// depth plane so two surfaces never fight for the depth buffer.
// ===========================================================================
const SKULL = [
  // --- braincase -------------------------------------------------------
  bx('bone', [0.98, 0.74, 0.64], [0, 0.06, -0.08]),
  // occipital protuberance: the bump at the back of the skull
  bx('boneShade', [0.46, 0.22, 0.14], [0, -0.05, -0.42]),
  // sagittal + coronal sutures: the cracks between the skull plates
  bx('boneDark', [0.05, 0.05, 0.42], [0, 0.44, -0.1]),
  bx('boneDark', [0.84, 0.05, 0.05], [0, 0.4, -0.32]),

  // --- forehead and brow ridge ----------------------------------------
  // the frontal bone sits back, so the brow can stand proud of it
  bx('bone', [0.9, 0.26, 0.26], [0, 0.17, 0.13]),
  // supraorbital ridge: the shelf that overhangs both orbits. It stops just
  // above them, so the orbits stay open and dark.
  bx('bone', [0.84, 0.1, 0.32], [0, 0.11, 0.18]),

  // --- orbits ---------------------------------------------------------
  // the sockets themselves: deep dark volumes, sunk under the brow. They have
  // to reach just past the front of the braincase, or the braincase would
  // swallow them.
  bx('dark', [0.23, 0.16, 0.2], [-0.215, -0.035, 0.15]),
  bx('dark', [0.23, 0.16, 0.2], [0.215, -0.035, 0.15]),
  // eye light: a small ember sitting just inside the front of each orbit, so
  // the dark socket frames it and the face keeps its dead stare
  bx('eye', [0.095, 0.07, 0.05], [-0.215, -0.04, 0.26]),
  bx('eye', [0.095, 0.07, 0.05], [0.215, -0.04, 0.26]),
  // zygomatic bone: the cheekbone, framing the outer corner of the orbit
  bx('bone', [0.17, 0.23, 0.29], [-0.345, -0.04, 0.19]),
  bx('bone', [0.17, 0.23, 0.29], [0.345, -0.04, 0.19]),
  // zygomatic arch: the bar under the cheekbone, with the temporal gap below
  // it — the detail that makes a skull read as a skull
  bx('boneShade', [0.11, 0.1, 0.3], [-0.33, -0.21, 0.02]),
  bx('boneShade', [0.11, 0.1, 0.3], [0.33, -0.21, 0.02]),

  // --- nose -----------------------------------------------------------
  // bridge of the nose: the most forward bone of the whole face
  bx('bone', [0.15, 0.18, 0.26], [0, -0.01, 0.24]),
  // pear shaped aperture: narrow at the top, wide at the bottom. The two boxes
  // overlap, so the hole reads as one shape.
  bx('dark', [0.1, 0.07, 0.2], [0, -0.15, 0.15]),
  bx('dark', [0.16, 0.09, 0.2], [0, -0.21, 0.15]),

  // --- upper jaw ------------------------------------------------------
  bx('boneShade', [0.46, 0.09, 0.26], [0, -0.295, 0.14]),

  // --- lower jaw ------------------------------------------------------
  // the body of the mandible: its front sits behind the upper teeth
  bx('bone', [0.36, 0.11, 0.32], [0, -0.415, 0.1]),
  bx('bone', [0.15, 0.1, 0.3], [-0.235, -0.415, 0.01]),
  bx('bone', [0.15, 0.1, 0.3], [0.235, -0.415, 0.01]),
  // rami: the vertical part that hinges the jaw on the skull
  bx('boneShade', [0.1, 0.3, 0.13], [-0.29, -0.29, -0.05]),
  bx('boneShade', [0.1, 0.3, 0.13], [0.29, -0.29, -0.05]),
  // condyle: the knob that sits in the socket under the skull
  bx('bone', [0.11, 0.09, 0.12], [-0.29, -0.12, -0.055]),
  bx('bone', [0.11, 0.09, 0.12], [0.29, -0.12, -0.055]),
]

// ===========================================================================
// THE HELMET (armoured variant only)
//
// A great helm that keeps the face open: a dome over the braincase, a rim
// pushed down onto the brow ridge, a crest along the crown and a cheek plate
// on each side. The plates stand proud of the bone, so the skull reads under
// the metal instead of being swallowed by it.
// ===========================================================================
const HELMET = [
  // dome: covers the braincase down to just above the orbits
  bx('steel', [1.06, 0.36, 0.74], [0, 0.35, -0.07]),
  // brow rim: pushed down onto the brow ridge
  bx('steelShade', [1.06, 0.1, 0.12], [0, 0.15, 0.26]),
  // crest: a low gold fin along the crown
  bx('trim', [0.1, 0.12, 0.44], [0, 0.55, -0.14]),
  // cheek plates: they ride over the zygomatic bone, leaving the orbits and
  // the jaw open
  bx('steel', [0.08, 0.3, 0.36], [-0.465, -0.04, 0.03]),
  bx('steel', [0.08, 0.3, 0.36], [0.465, -0.04, 0.03]),
]

// The upper dental arch, right half: [x, z centre, width, depth, height]. The
// row curves backwards with the arch and every tooth keeps a gap of about a
// centimetre to its neighbour, so a dark line shows between them.
const UPPER_TEETH = [
  [0.048, 0.25, 0.085, 0.1, 0.09], // central incisor: the longest, the most forward
  [0.13, 0.235, 0.072, 0.1, 0.085], // lateral incisor
  [0.205, 0.21, 0.062, 0.1, 0.085], // canine
  [0.272, 0.165, 0.068, 0.1, 0.08], // premolar
  [0.345, 0.11, 0.075, 0.1, 0.075], // molar
]

// One dental arch: the right side of the table, mirrored to the left. The
// crowns all hang from the same occlusal plane and their tops are buried in
// the maxilla, so the row reads as one continuous arch of teeth with even gaps
// between them.
const TEETH = UPPER_TEETH.flatMap(([x, z, w, d, h]) => {
  const y = -0.33 + h / 2
  return [
    bx('enamel', [w, h, d], [x, y, z]),
    bx('enamel', [w, h, d], [-x, y, z]),
  ]
})

// A leg: femur, hip ball and knee condyle, then the shin and the boot on the
// knee joint so the knee bend carries them.
const leg = (s, armor) => ({
  name: s < 0 ? 'LegL' : 'LegR',
  pos: [0.25 * s, 1.0, 0],
  boxes: [
    bx('bone', [0.2, 0.46, 0.2], [0, -0.28, 0]),
    bx('boneShade', [0.26, 0.18, 0.26], [0, -0.05, 0]),
    bx('boneShade', [0.28, 0.2, 0.28], [0, -0.48, 0]),
  ],
  children: [
    {
      name: s < 0 ? 'KneeL' : 'KneeR',
      pos: [0, -0.48, 0],
      boxes: [
        // tibia + fibula
        bx('bone', [0.2, 0.4, 0.2], [0, -0.26, 0]),
        bx('boneShade', [0.08, 0.36, 0.08], [0.13 * s, -0.25, 0.02]),
        // foot + heel
        bx('bone', [0.26, 0.1, 0.42], [0, -0.46, 0.05]),
        bx('boneShade', [0.18, 0.14, 0.14], [0, -0.42, -0.15]),
        // knee cop: rides on the joint, so it follows the knee bend
        ...(armor ? [bx('steel', [0.34, 0.16, 0.3], [0, 0, 0.03])] : []),
      ],
    },
  ],
})

// An arm: shoulder ball and humerus, then the forearm and the fist on the
// elbow joint. The pauldron is part of the arm, so it swings with it.
const arm = (s, armor) => ({
  name: s < 0 ? 'ArmL' : 'ArmR',
  pos: [0.64 * s, 1.86, 0],
  boxes: [
    // the humerus reaches the elbow ball, so the arm has no gap in the middle
    bx('boneShade', [0.26, 0.24, 0.26], [0, 0.02, 0]),
    bx('bone', [0.17, 0.5, 0.17], [0, -0.33, 0]),
    ...(armor
      ? [
          bx('steel', [0.36, 0.26, 0.4], [0, 0.1, 0]),
          bx('steelShade', [0.3, 0.12, 0.34], [0, -0.06, 0]),
        ]
      : []),
  ],
  children: [
    {
      name: s < 0 ? 'ElbowL' : 'ElbowR',
      pos: [0, -0.66, 0],
      boxes: [
        // elbow ball + radius + ulna
        bx('boneShade', [0.21, 0.21, 0.21], [0, 0, 0]),
        bx('bone', [0.16, 0.42, 0.16], [0, -0.24, 0]),
        bx('boneShade', [0.07, 0.4, 0.07], [0.1 * s, -0.24, 0.01]),
        // Hand: a bony fist, not the big fleshy box of the common bodies. It
        // keeps the same centre (FIST_L/FIST_R in the pose code) so the weapon
        // socket still lands in the palm, but it is small enough next to the
        // thin forearm to not read as a floating cube.
        bx('bone', [0.28, 0.26, 0.32], [0.04 * s, -0.36, 0.02]),
        // curled fingers wrapping the grip, then the thumb on the inner side
        bx('boneShade', [0.24, 0.13, 0.14], [0.04 * s, -0.42, 0.22]),
        bx('boneShade', [0.1, 0.12, 0.12], [-0.08 * s, -0.33, 0.2]),
      ],
      // Both hands carry a socket: the sword and the axe go in the right one,
      // the bow in the left, exactly like the common bodies.
      mount: s > 0 ? 'R' : 'L',
    },
  ],
})

// Pelvis, spine, ribcage and the armour plates that hang off the torso. They
// move with the root, so they live on it.
const TORSO = [
  // Pelvis: sacrum plus the two ilium wings
  bx('boneShade', [0.22, 0.28, 0.36], [0, 1.06, -0.02]),
  bx('bone', [0.2, 0.26, 0.32], [-0.26, 1.06, 0.02]),
  bx('bone', [0.2, 0.26, 0.32], [0.26, 1.06, 0.02]),

  // Spine: five stacked vertebrae. Each one is a slightly different size so
  // that no two of them share a depth plane (coplanar faces fight for the
  // depth buffer and speckle).
  bx('bone', [0.2, 0.22, 0.15], [0, 1.28, -0.1]),
  bx('bone', [0.18, 0.22, 0.14], [0, 1.46, -0.1]),
  bx('bone', [0.19, 0.22, 0.155], [0, 1.64, -0.1]),
  bx('bone', [0.17, 0.22, 0.13], [0, 1.82, -0.1]),
  bx('bone', [0.185, 0.22, 0.145], [0, 2.0, -0.1]),

  // Ribcage: three rib bars per side + sternum
  bx('bone', [0.44, 0.12, 0.18], [-0.23, 1.52, 0.02]),
  bx('bone', [0.44, 0.12, 0.18], [0.23, 1.52, 0.02]),
  bx('bone', [0.44, 0.12, 0.18], [-0.23, 1.72, 0.02]),
  bx('bone', [0.44, 0.12, 0.18], [0.23, 1.72, 0.02]),
  bx('bone', [0.44, 0.12, 0.18], [-0.23, 1.92, 0.02]),
  bx('bone', [0.44, 0.12, 0.18], [0.23, 1.92, 0.02]),
  // the sternum reaches up to the collarbones, so the chest has no hole
  bx('boneShade', [0.16, 0.52, 0.12], [0, 1.8, 0.14]),

  // Clavicles + cervical spine. The collarbones are wide enough to reach the
  // shoulder balls, and the neck reaches up into the braincase.
  bx('bone', [1.3, 0.22, 0.14], [0, 2.07, 0.02]),
  bx('boneShade', [0.17, 0.4, 0.18], [0, 2.24, -0.05]),
]

// Armour (armoured variant only): breastplate with a keel, back plate, belt
// and hip tassets. Every plate stands proud of the bone.
const ARMOUR = [
  bx('steel', [0.88, 0.48, 0.22], [0, 1.69, 0.15]),
  bx('trim', [0.2, 0.42, 0.08], [0, 1.69, 0.26]),
  bx('steel', [0.84, 0.46, 0.16], [0, 1.7, -0.22]),
  bx('steelDark', [0.84, 0.16, 0.4], [0, 1.32, 0]),
  bx('trim', [0.32, 0.2, 0.06], [-0.235, 1.08, 0.23]),
  bx('trim', [0.32, 0.2, 0.06], [0.235, 1.08, 0.23]),
]

function skeleton(armor) {
  return [
    leg(-1, armor),
    leg(1, armor),
    {
      boxes: [...TORSO, ...(armor ? ARMOUR : [])],
    },
    arm(-1, armor),
    arm(1, armor),
    {
      name: 'Head',
      pos: [0, 2.52, 0],
      boxes: [...SKULL, ...TEETH, ...(armor ? HELMET : [])],
    },
  ]
}

function Joint({ joint }) {
  return (
    <group name={joint.name} position={joint.pos} rotation={joint.rot}>
      <Boxes meshes={joint.meshes} />
      {joint.mount ? <WeaponMount side={joint.mount} /> : null}
      {joint.children.map((child) => (
        <Joint key={child.name} joint={child} />
      ))}
    </group>
  )
}

export default function SkeletonBody({ position = [0, 0, 0], skin, bulk = 1, armor = false }) {
  const K = SCALE * bulk
  const model = useMemo(() => kit(skin), [skin])
  const joints = useMemo(
    () => compileModel(skeleton(armor), { k: K, recipes: model.recipes, families: model.families }),
    [K, armor, model],
  )
  // Geometries are built here (not by react-three-fiber), so they are freed
  // here too when the body changes or leaves the scene.
  useEffect(() => () => disposeModel(joints), [joints])

  return (
      <group position={position} name={skin.id}>
        {joints.map((joint) => (
          <Joint key={joint.name ?? 'root'} joint={joint} />
        ))}
      </group>
  )
}
