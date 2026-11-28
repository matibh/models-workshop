import { BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// ===========================================================================
// BOX KIT â€” compiles box-built characters into a handful of meshes.
//
// The models are authored as hundreds of little boxes. One mesh per box is
// beautiful to write and terrible to draw: every box is its own draw call, in
// the beauty pass AND in the shadow pass. A character with 90 boxes costs 180
// draws a frame, and a row of ten of them eats the whole GPU budget.
//
// This compiler bakes the same boxes into ONE geometry per joint and material
// family, so the rig still moves each limb and the look is untouched:
//
//   * the mesh hierarchy only keeps the joints (LegL, KneeL, Head...), each
//     with one mesh per family;
//   * the per-box colour variation is baked as vertex colours, so the bone
//     tones stay exactly as they were;
//   * the ink outline is baked as a second, slightly larger box per piece and
//     merged into a single back-face mesh per joint.
//
// Authoring stays plain data: a box is `[w, h, d]` at `[x, y, z]` in rig units
// plus a tone name. A joint is `{ name, pos, boxes, children, mount }`.
// ===========================================================================

// Same black every body uses; the shells carry userData.outline so the GLB
// exporter leaves them behind.
export const OUTLINE_MAT = new MeshBasicMaterial({ color: 0x000000, side: BackSide })
OUTLINE_MAT.name = 'outline'

// Deterministic tone picker (identical to the one the JSX bodies used): the
// same bone always gets the same shade, neighbouring bones differ.
function toneIndex(pos, count) {
  if (count < 2) return 0
  const k = Math.round((pos[0] * 97 + pos[1] * 131 + pos[2] * 197) * 1000)
  return ((k % count) + count) % count
}

// A box in joint space, ready for the face tests: full size, centre and half
// extents.
function makeBox(size, pos, k, grow) {
  return {
    size: [size[0] * k + 2 * grow, size[1] * k + 2 * grow, size[2] * k + 2 * grow],
    c: [pos[0] * k, pos[1] * k, pos[2] * k],
    h: [
      (size[0] * k + 2 * grow) / 2,
      (size[1] * k + 2 * grow) / 2,
      (size[2] * k + 2 * grow) / 2,
    ],
  }
}

// Box faces in BoxGeometry order: +x, -x, +y, -y, +z, -z.
const EPS = 1e-4

// Boxes are axis aligned in joint space, so a face is invisible when another
// box of the same joint covers it: the face sits strictly inside the other
// box's volume and its rectangle fits inside the box's cross section. Culling
// those interior faces is free geometry (nothing ever sees them), which is
// what makes the compiled model cheap to rasterise.
//
// Boxes of different joints are never used as occluders: they move apart when
// the rig animates.
function visibleFaces(box, others) {
  const faces = []
  for (let f = 0; f < 6; f++) {
    const axis = f >> 1
    const plane = box.c[axis] + (f % 2 === 0 ? box.h[axis] : -box.h[axis])
    const a = (axis + 1) % 3
    const b = (axis + 2) % 3
    let hidden = false
    for (const other of others) {
      if (other === box) continue
      if (!(other.c[axis] - other.h[axis] < plane - EPS)) continue
      if (!(other.c[axis] + other.h[axis] > plane + EPS)) continue
      if (!(other.c[a] - other.h[a] <= box.c[a] - box.h[a] + EPS)) continue
      if (!(other.c[a] + other.h[a] >= box.c[a] + box.h[a] - EPS)) continue
      if (!(other.c[b] - other.h[b] <= box.c[b] - box.h[b] + EPS)) continue
      if (!(other.c[b] + other.h[b] >= box.c[b] + box.h[b] - EPS)) continue
      hidden = true
      break
    }
    if (!hidden) faces.push(f)
  }
  return faces
}

// Just the kept faces of a box, compacted to the vertices they use, moved to
// the box centre. BoxGeometry keeps the winding right, so nothing flips.
function faceGeometry(box, faces) {
  const base = new BoxGeometry(box.size[0], box.size[1], box.size[2])
  const source = base.index.array
  const remap = new Map()
  const positions = []
  const normals = []
  const indices = []
  for (const face of faces) {
    for (let i = face * 6; i < face * 6 + 6; i++) {
      const vi = source[i]
      let n = remap.get(vi)
      if (n === undefined) {
        n = positions.length / 3
        remap.set(vi, n)
        positions.push(
          base.attributes.position.getX(vi),
          base.attributes.position.getY(vi),
          base.attributes.position.getZ(vi),
        )
        normals.push(
          base.attributes.normal.getX(vi),
          base.attributes.normal.getY(vi),
          base.attributes.normal.getZ(vi),
        )
      }
      indices.push(n)
    }
  }
  base.dispose()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setIndex(indices)
  geometry.translate(box.c[0], box.c[1], box.c[2])
  return geometry
}

// Bake the tone into the vertex colours: the material stays white, so the
// shaded colour is exactly the tone the box used to have. Colours are stored
// as normalised bytes: 4 bytes per vertex instead of 12, which is a straight
// third off the vertex buffer (and off the GLB) with no visible banding at
// these spreads.
function tint(geometry, color) {
  const count = geometry.attributes.position.count
  const array = new Uint8Array(count * 3)
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
  const r = q(color.r)
  const g = q(color.g)
  const b = q(color.b)
  for (let i = 0; i < count; i++) {
    array[i * 3] = r
    array[i * 3 + 1] = g
    array[i * 3 + 2] = b
  }
  geometry.setAttribute('color', new BufferAttribute(array, 3, true))
  return geometry
}

function merge(parts) {
  if (parts.length === 1) return parts[0]
  const merged = mergeGeometries(parts, false)
  for (const part of parts) part.dispose()
  return merged
}

// `recipes` maps a tone name to how it looks: which family it belongs to, its
// base colour and the deterministic variation it allows.
// `families` maps a family to the PBR response shared by all its boxes.
export function compileModel(joints, { k = 1, ink = 0, recipes, families }) {
  const materials = new Map()
  const materialFor = (name) => {
    let material = materials.get(name)
    if (material) return material
    const family = families[name]
    material = new MeshStandardMaterial({
      name: family.name ?? name,
      color: 0xffffff,
      vertexColors: true,
      flatShading: true,
      roughness: family.roughness ?? 0.8,
      metalness: family.metalness ?? 0,
      emissive: family.emissive ?? 0x000000,
      emissiveIntensity: family.emissiveIntensity ?? 1,
    })
    materials.set(name, material)
    return material
  }

  const compileJoint = (joint) => {
    const byFamily = new Map()
    const shells = []
    const solids = (joint.boxes ?? []).map((b) => makeBox(b.size, b.pos, k, 0))
    const grown = ink > 0 ? (joint.boxes ?? []).map((b) => makeBox(b.size, b.pos, k, ink)) : []

    ;(joint.boxes ?? []).forEach((box, i) => {
      const recipe = recipes[box.tone]
      const tones = recipe.tones ?? 1
      const color = new Color(recipe.color).multiplyScalar(
        1 + (toneIndex(box.pos, tones) - (tones - 1) / 2) * (recipe.spread ?? 0),
      )
      // A box buried inside its neighbours (and every one of its faces covered)
      // draws nothing at all, so it is dropped.
      const faces = visibleFaces(solids[i], solids)
      if (faces.length) {
        if (!byFamily.has(recipe.family)) byFamily.set(recipe.family, [])
        byFamily.get(recipe.family).push(tint(faceGeometry(solids[i], faces), color))
      }
      if (ink > 0) {
        const shellFaces = visibleFaces(grown[i], grown)
        if (shellFaces.length) shells.push(faceGeometry(grown[i], shellFaces))
      }
    })

    const meshes = []
    for (const [family, parts] of byFamily) {
      meshes.push({ geometry: merge(parts), material: materialFor(family) })
    }
    if (shells.length) {
      meshes.push({ geometry: merge(shells), material: OUTLINE_MAT, outline: true })
    }

    return {
      name: joint.name,
      pos: joint.pos ? joint.pos.map((v) => v * k) : undefined,
      rot: joint.rot,
      mount: joint.mount,
      meshes,
      children: (joint.children ?? []).map(compileJoint),
    }
  }

  return joints.map(compileJoint)
}

// Frees every geometry a compiled model owns (materials stay: the families are
// shared by all the joints of that body).
export function disposeModel(joints) {
  for (const joint of joints) {
    for (const mesh of joint.meshes) mesh.geometry?.dispose()
    disposeModel(joint.children)
  }
}
