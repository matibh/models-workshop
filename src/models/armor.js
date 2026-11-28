import { compileModel } from './boxkit'

// ===========================================================================
// THE RECRUIT'S PLATE — two pieces, worn independently.
//
//   1. the cuirass      (chest, mounted on the root joint)
//   2. the great helm   (head, mounted on the Head joint)
//
// They are EQUIPMENT, not a skin: each one hangs off a joint the body already
// has, so the animation, the ground lock and the GLB export work on them with
// no special case. They can be put on and taken off one by one.
//
// The cuirass is the torso piece and covers the whole torso: breastplate in
// front, backplate behind, flanks on the sides and a pauldron over each
// shoulder, joined by a collar band. There is nothing else: no gauntlets, no
// boots, no fauld, no tassets. The body keeps its own sleeves, hands, belt and
// footwear.
//
// Both pieces are compiled with the same box kit as the skeleton
// (./boxkit.js): one mesh per joint and material family (polished plate, gold
// trim), with the boxes of a joint culled against each other. Four meshes for
// the whole set.
//
// Depth discipline (same rule as every body here): a plate never shares a
// plane with the body or with another plate. Each one either stands proud or
// sinks into its neighbour, so no two visible faces ever tie on depth.
//
// The palette comes from the skin (`steel`, `steelShade`, `steelDark`, `trim`)
// with sensible fallbacks, so the pieces fit on another body too.
// ===========================================================================

// A box: tone name + [w, h, d] + centre, in that joint's own space.
const bx = (tone, size, pos) => ({ tone, size, pos })

// ---------------------------------------------------------------------------
// CUIRASS — FRONT. One breastplate with its rolled borders, the gold keel and
// four rivets, over the shirt, the tactical vest and the badges.
//
// Body faces it has to clear: chest front z 0.27, vest 0.36, badges 0.39 and
// the necktie 0.41 (on the skins that wear one); chest top y 1.97, belt top
// y 1.34. The plate is 14cm thick, z 0.30..0.44: it swallows the vest and the
// badges and stands 3cm proud of the tie.
// ---------------------------------------------------------------------------
const FRONT = [
  bx('steel', [0.96, 0.56, 0.14], [0, 1.67, 0.37]),
  // collar: the rolled top edge, wrapping over the plate and 1.5cm proud
  bx('steelShade', [0.88, 0.1, 0.28], [0, 1.985, 0.315]),
  // bottom border: darker steel, so the plate reads as a solid piece; it
  // stands 1cm proud both front and back of the plate
  bx('steelDark', [0.92, 0.08, 0.14], [0, 1.41, 0.38]),
  // keel: the gold ridge down the middle, 5cm proud of the plate
  bx('trim', [0.12, 0.36, 0.06], [0, 1.69, 0.46]),
  // rivets: four gold studs, sunk 5mm into the plate and standing 5cm out
  bx('trim', [0.05, 0.05, 0.06], [-0.34, 1.8, 0.465]),
  bx('trim', [0.05, 0.05, 0.06], [0.34, 1.8, 0.465]),
  bx('trim', [0.05, 0.05, 0.06], [-0.34, 1.55, 0.465]),
  bx('trim', [0.05, 0.05, 0.06], [0.34, 1.55, 0.465]),
]

// ---------------------------------------------------------------------------
// CUIRASS — BACK. The backplate and the collar behind, the spine ridge and two
// studs. It closes the torso from behind with the same silhouette as the front.
//
// Body faces: chest back z -0.27, the cape on the caped skins z -0.30..-0.38.
// The plate is z -0.45..-0.34: its front face is buried inside the cape, so
// neither can ever tie, and its back face stands 7cm behind the cape.
// ---------------------------------------------------------------------------
const BACK = [
  bx('steel', [0.96, 0.56, 0.11], [0, 1.67, -0.395]),
  bx('steelShade', [0.88, 0.1, 0.28], [0, 1.985, -0.325]),
  bx('steelDark', [0.92, 0.08, 0.14], [0, 1.41, -0.39]),
  // spine ridge: sunk 1cm into the plate, 7.5cm proud of it
  bx('steelShade', [0.16, 0.5, 0.07], [0, 1.67, -0.49]),
  bx('trim', [0.05, 0.05, 0.06], [-0.34, 1.8, -0.475]),
  bx('trim', [0.05, 0.05, 0.06], [0.34, 1.8, -0.475]),
]

// ---------------------------------------------------------------------------
// CUIRASS — FLANKS. One panel per side joins the two plates under the arms and
// closes the side of the torso: it covers the chest box (x 0.45) and stands
// 1cm proud of it, running 1cm past each plate's inner face so the three
// pieces overlap instead of meeting on a plane. The sleeve (x 0.44..0.84) sits
// in front of it, so the flank is only seen once the arm swings away.
// ---------------------------------------------------------------------------
const FLANK = [
  bx('steelShade', [0.07, 0.54, 0.7], [-0.435, 1.67, 0]),
  bx('steelShade', [0.07, 0.54, 0.7], [0.435, 1.67, 0]),
]

// ---------------------------------------------------------------------------
// CUIRASS — PAULDRONS. One per shoulder, and the only part of the cuirass that
// is NOT bolted to the torso: a spaulder is laced over the shoulder joint, so
// it has to ride the arm or the sleeve swings out from under a frozen plate.
//
// It is articulated the way the real thing is, in two pieces:
//   * the CAP belongs to the harness: it stays on the torso. It also has no
//     room to move - it tucks 1cm under the skull at y 2.06, so any tilt would
//     push it into the head.
//   * the LAME and its gold band hang off the upper arm as their own joint
//     (PauldronL / PauldronR) and follow it part of the way (see
//     followPauldrons in anim/pose.js). It is sunk into the cap, so whatever
//     swings up hides inside the cap and only the lower edge articulates.
//
// The cap box is in root space; the lame boxes are in SHOULDER-LOCAL space
// (origin at the arm joint, x = +-0.64, y = 1.86), because that is where the
// joint that carries them lives.
// ---------------------------------------------------------------------------
const cap = (s) => [
  // cap: covers the pad's footprint (x 0.35..0.85, z +-0.27) and 10cm more
  bx('steel', [0.62, 0.22, 0.68], [0.64 * s, 1.95, 0]),
]

const LAME = [
  // lame: the second plate, sunk into the cap and hanging down over the sleeve
  bx('steelShade', [0.58, 0.18, 0.64], [0, -0.04, 0]),
  // gold band in the groove, 6cm proud of the lame and 4cm of the cap
  bx('trim', [0.5, 0.05, 0.1], [0, -0.035, 0.33]),
]

// ---------------------------------------------------------------------------
// GREAT HELM (the Head joint): a dome that keeps the face open.
//
// Body faces: skull 0.98 x 0.90 x 0.92 (front z 0.46, back -0.46, sides
// ±0.49); the skins' hair/cap/cowl pieces are left out while the helm is on
// (see StandardBody), so the helm only has to clear the bare skull.
//
// The helm wraps the skull but the face opening stays: brow rim above, cheek
// plates to the sides, nasal guard down the middle.
// ---------------------------------------------------------------------------
const HEAD = [
  // dome: covers the crown and the back of the skull, sides included
  bx('steel', [1.14, 0.34, 1.14], [0, 0.43, -0.01]),
  // brow rim: over the brows, 7cm proud of the face, 3cm inside the dome front
  bx('steelShade', [1.16, 0.14, 0.2], [0, 0.21, 0.43]),
  // cheek plates: from the dome down past the jaw line, in front of the hair
  // sides (0.44) and 1cm behind the face (0.46). Their inner face sits 5mm
  // outside the hair side (0.40), so no two visible faces tie.
  bx('steel', [0.22, 0.5, 0.9], [-0.515, 0.06, 0]),
  bx('steel', [0.22, 0.5, 0.9], [0.515, 0.06, 0]),
  // back plate: the nape, sunk 5mm into the skull and INSIDE the dome (1.12
  // wide instead of 1.14), so its side faces never share the dome's plane
  bx('steel', [1.12, 0.44, 0.16], [0, 0.06, -0.545]),
  // nasal guard: hangs from the rim over the nose, 1cm behind the rim front
  bx('steel', [0.14, 0.34, 0.1], [0, 0, 0.47]),
  // crest: the gold fin along the crown, sunk into the dome
  bx('trim', [0.12, 0.12, 0.88], [0, 0.63, -0.02]),
]

const TORSO = [...FRONT, ...BACK, ...FLANK, ...cap(-1), ...cap(1)]

// Tone recipes: every matte plate is ONE family (the tone lives in the vertex
// colours), and the gold is a second, brighter metal family.
function kit(palette) {
  return {
    recipes: {
      steel: { family: 'plate', color: palette.steel ?? '#aab3c0', tones: 3, spread: 0.05 },
      steelShade: { family: 'plate', color: palette.steelShade ?? '#8792a1', tones: 2, spread: 0.06 },
      steelDark: { family: 'plate', color: palette.steelDark ?? '#5a6472', tones: 2, spread: 0.06 },
      trim: { family: 'trim', color: palette.trim ?? palette.accent ?? '#d8c15a', tones: 2, spread: 0.05 },
    },
    families: {
      plate: { roughness: 0.5, metalness: 0.22 },
      trim: { roughness: 0.36, metalness: 0.45 },
    },
  }
}

// The raw boxes, exported as the single source of truth: the compiler reads
// them and the tooling (the coplanarity probe) can check them directly.
export const ARMOR = {
  torso: TORSO,
  PauldronL: LAME,
  PauldronR: LAME,
  Head: HEAD,
}

// Compiles the requested pieces into `{ torso?, PauldronL?, PauldronR?, Head? }`
// -> meshes. Positions are already in each joint's space, so the meshes mount
// at the origin of the joint group they belong to. Pass `{ chest: false }` or
// `{ helm: false }` to compile only the other piece.
export function armorPlates(palette, { chest = true, helm = true } = {}) {
  const joints = []
  if (chest) {
    joints.push({ name: 'torso', boxes: TORSO })
    joints.push({ name: 'PauldronL', boxes: LAME })
    joints.push({ name: 'PauldronR', boxes: LAME })
  }
  if (helm) joints.push({ name: 'Head', boxes: HEAD })
  if (joints.length === 0) return {}
  const { recipes, families } = kit(palette)
  const compiled = compileModel(joints, { recipes, families })
  return Object.fromEntries(compiled.map((joint) => [joint.name, joint.meshes]))
}

// Frees the geometries and materials of one compiled set.
export function disposeArmor(plates) {
  const materials = new Set()
  for (const meshes of Object.values(plates)) {
    for (const mesh of meshes) {
      mesh.geometry?.dispose()
      if (mesh.material) materials.add(mesh.material)
    }
  }
  for (const material of materials) material.dispose()
}
