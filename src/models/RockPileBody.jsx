import { useEffect, useMemo } from 'react'
import { Box3, Color, CylinderGeometry, Float32BufferAttribute } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { familyMat, hex, lerpColor, mergeAndDispose, placed } from './plantKit.js'

// ===========================================================================
// TEMPLE RUBBLE — fallen ashlar blocks, not wild boulders. Three layouts of
// the same kit: a low collapse, a chunk of wall still standing in courses,
// and a big collapsed corner with a broken column drum. Every block is a
// beveled box merged into a single mesh, so the whole prop stays cheap.
// ===========================================================================

// width, height, depth (full sizes), then position / rotation. Blocks keep a
// sharp-ish edge: real ashlar is cut stone, not a pebble. Each block is also
// slightly skewed so its top face does not sit exactly over its base — that
// little deformation is what separates fallen masonry from a box of bricks.
function block(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const bevel = Math.min(0.024, w * 0.14, h * 0.14, d * 0.14)
  const geo = new RoundedBoxGeometry(w, h, d, 1, bevel)
  const seed = Math.sin(w * 37.1 + h * 91.7 + d * 13.3 + x * 5.1 + z * 2.7) * 43758.5453
  const k = seed - Math.floor(seed)
  const kx = (k - 0.5) * 0.22 * w
  const kz = (((k * 7.13) % 1) - 0.5) * 0.14 * d
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / h + 0.5 // 0 at the base, 1 at the top
    pos.setX(i, pos.getX(i) + (t - 0.5) * kx)
    pos.setZ(i, pos.getZ(i) + (t - 0.5) * kz)
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
  return placed(geo, { x, y, z, rx, ry, rz })
}

// A fallen column drum: short cylinder lying on its side.
function drum(r, len, x, z, tilt = 0, yaw = 0) {
  return placed(new CylinderGeometry(r, r, len, 10, 1), {
    x,
    y: r,
    z,
    rx: Math.PI / 2 + tilt,
    ry: yaw,
  })
}

// Low collapse: two big slabs half sunk plus blocks on top and debris that
// slid away from the wall.
function rubble() {
  return [
    block(1.62, 0.46, 0.95, -0.32, 0.22, 0.06, 0.02, 0.18, 0.02),
    block(1.15, 0.4, 0.85, 1.0, 0.19, -0.22, -0.02, -0.44, 0.03),
    block(0.95, 0.38, 0.62, 0.18, 0.6, 0.2, 0.1, 0.57, -0.08),
    block(0.72, 0.3, 0.52, -1.18, 0.14, 0.44, 0.16, 0.85, 0.12),
    block(0.64, 0.28, 0.48, -0.8, 0.13, -0.55, -0.12, 0.3, -0.08),
    block(0.5, 0.24, 0.4, 1.32, 0.12, 0.44, 0.1, 0.9, 0.2),
    block(0.36, 0.18, 0.3, 0.72, 0.08, 0.58, 0.05, 0.4, -0.1),
    block(0.3, 0.16, 0.26, -0.14, 0.07, 0.64, 0.2, 1.2, 0.05),
    block(0.24, 0.12, 0.2, 1.55, 0.06, -0.05, 0.1, 0.6, 0.1),
    drum(0.24, 0.7, 1.62, -0.36, 0.08, 1.25),
  ]
}

// A section of temple wall: courses of ashlar, a hole where the middle block
// dropped out, the top course caved in, and the pieces that fell off.
function cairn() {
  return [
    // bottom course
    block(1.34, 0.44, 0.72, -0.8, 0.21, 0, 0, 0.06, 0),
    block(1.16, 0.42, 0.7, 0.58, 0.2, 0.02, 0, -0.05, 0),
    block(0.36, 0.4, 0.66, 1.42, 0.2, 0.03, 0.02, 0.2, 0.03),
    // second course, staggered like real masonry, with a gap
    block(1.1, 0.4, 0.66, -0.54, 0.61, 0, 0, 0.02, 0),
    block(1.02, 0.38, 0.64, 0.62, 0.59, 0.02, 0.04, -0.08, 0),
    block(0.3, 0.36, 0.6, 1.44, 0.58, 0.05, 0.02, 0.1, 0.04),
    // top course, partly caved in and missing the middle
    block(1, 0.36, 0.6, -0.16, 0.98, 0.02, 0.06, 0.1, 0.05),
    block(0.78, 0.32, 0.56, 0.92, 0.95, 0.06, 0.22, -0.34, 0.14),
    // the block that fell out of the middle, lying at the foot
    block(0.88, 0.34, 0.58, 1.56, 0.17, 0.44, 0.1, 0.72, 0.16),
    block(0.46, 0.22, 0.4, -1.56, 0.11, 0.44, 0.1, 0.4, 0.1),
    block(0.34, 0.18, 0.3, -0.06, 0.09, 0.5, 0.16, 1.1, 0.08),
    block(0.26, 0.13, 0.24, 1.9, 0.06, -0.1, 0.1, 0.5, 0.1),
    drum(0.22, 0.6, -1.46, -0.4, 0.06, 0.9),
  ]
}

// A big collapsed corner: two huge slabs leaning on each other, a broken
// column drum and blocks that rolled away.
function boulders() {
  return [
    block(1.94, 0.72, 1.15, -0.3, 0.35, 0.05, 0.04, 0.22, 0.03),
    block(1.5, 0.64, 1, 0.94, 0.52, -0.46, -0.24, -0.45, 0.14),
    block(1.2, 0.5, 0.9, 0.3, 0.83, 0.44, 0.26, 0.65, -0.16),
    block(0.9, 0.4, 0.7, -1.26, 0.19, -0.57, -0.1, 0.85, -0.1),
    block(0.7, 0.34, 0.55, 1.42, 0.16, 0.56, 0.18, 0.3, 0.1),
    block(0.46, 0.22, 0.36, 0.1, 0.09, 0.8, 0.15, 0.5, 0.05),
    block(0.34, 0.17, 0.3, 1.12, 0.07, -0.52, 0.1, 1.1, 0.1),
    block(0.28, 0.14, 0.26, -0.72, 0.06, 0.72, 0.1, 0.2, 0.12),
    drum(0.34, 0.95, -1.46, 0.6, 0.05, -0.55),
  ]
}

const LAYOUTS = {
  rocks_rubble: rubble,
  rocks_cairn: cairn,
  rocks_boulders: boulders,
}

// Deterministic per-block jitter, so every block gets its own tone instead of
// reading as one cast piece of foam.
function jitter(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

// Same as plantKit.paint, but the callback also gets the vertex normal: the
// stone needs the tops bleached and the sides in shade, and that is a face
// property, not a position one.
function paintStone(geo, colorAt) {
  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const colors = new Float32Array(pos.count * 3)
  const c = new Color()
  for (let i = 0; i < pos.count; i++) {
    colorAt(
      c,
      pos.getX(i),
      pos.getY(i),
      pos.getZ(i),
      nor ? nor.getX(i) : 0,
      nor ? nor.getY(i) : 1,
      nor ? nor.getZ(i) : 0,
    )
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

function buildPile(p, id) {
  const stone = hex(p.stone)
  const shade = hex(p.stoneShade)
  const dark = hex(p.stoneDark)
  const moss = p.moss ? hex(p.moss) : null
  const parts = (LAYOUTS[id] ?? rubble)()

  parts.forEach((g, i) => {
    const t = jitter(i)
    const base = stone.clone().offsetHSL(0, -0.03, (t - 0.5) * 0.2)
    const worn = shade.clone().offsetHSL(0, 0, (t - 0.5) * 0.12)
    const bb = new Box3().setFromBufferAttribute(g.attributes.position)
    const h = Math.max(0.001, bb.max.y - bb.min.y)
    paintStone(g, (c, x, y, z, nx, ny, nz) => {
      // Local height inside the block: top faces catch the light, the underside
      // and the joints go dark. This is what makes the courses read as stone
      // instead of a single moulded lump.
      const ly = (y - bb.min.y) / h
      const n = Math.sin(x * 4.7 + y * 2.9 + z * 3.7) * 0.5 + Math.sin(x * 9.1 - z * 6.3) * 0.25
      lerpColor(c, worn, base, Math.min(1, 0.34 + ly * 0.62))
      if (ly < 0.4) c.lerp(dark, 0.24 * (1 - ly / 0.4))
      if (y < 0.1) c.lerp(dark, 0.5 * (1 - y / 0.1))
      // face shading: bleached tops, dusty sides, dark undersides
      if (ny > 0.6) c.offsetHSL(0, 0, 0.09)
      else if (ny < -0.6) c.lerp(dark, 0.5)
      else c.offsetHSL(0, 0, -0.11)
      c.offsetHSL(0, 0, n * 0.11)
      // chips and stains
      if (n > 0.24) c.lerp(dark, 0.35)
      // moss only where rain would sit: tops, and only on the taller piles
      if (moss && ny > 0.6 && y > 0.62 && Math.sin(x * 3.1 + z * 2.3) > 0.55) c.lerp(moss, 0.24)
    })
  })

  return mergeAndDispose(parts)
}

export default function RockPileBody({ position = [0, 0, 0], skin }) {
  const p = skin.palette
  const { geo, mat } = useMemo(() => ({ geo: buildPile(p, skin.id), mat: familyMat() }), [p, skin.id])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }}>
      <mesh name="Rocks" geometry={geo} material={mat} castShadow receiveShadow />
    </group>
  )
}
