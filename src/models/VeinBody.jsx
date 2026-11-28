import { useEffect, useMemo } from 'react'
import {
  CanvasTexture,
  DodecahedronGeometry,
  EquirectangularReflectionMapping,
  PMREMGenerator,
  SRGBColorSpace,
} from 'three'
import { useThree } from '@react-three/fiber'
import { familyMat, hex, lerpColor, mergeAndDispose, paint, placed } from './plantKit.js'

// The workshop scene has no environment map, so metal has nothing to reflect
// and a high metalness reads as a black lump. Build one tiny equirect
// environment — bright sky above, dark ground below, plus a hot sun spot — and
// share it between every ore vein. The sharp sky/ground contrast is what makes
// the flat-shaded facets snap between polished and dark, i.e. "shiny ore".
// It is never disposed on unmount: it lives with the WebGL context, not with
// the prop.
const ORE_ENV = new WeakMap()

function oreEnv(gl) {
  let tex = ORE_ENV.get(gl)
  if (tex) return tex
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 64)
  sky.addColorStop(0, '#f7fbff')
  sky.addColorStop(0.46, '#c3d4e6')
  sky.addColorStop(0.54, '#6d5a43')
  sky.addColorStop(1, '#160f09')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 128, 64)
  // one hot spot so at least a couple of facets catch a mirror highlight
  const sun = ctx.createRadialGradient(38, 14, 0, 38, 14, 16)
  sun.addColorStop(0, '#ffffff')
  sun.addColorStop(0.35, 'rgba(255,255,255,0.85)')
  sun.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, 128, 64)

  const src = new CanvasTexture(canvas)
  src.mapping = EquirectangularReflectionMapping
  src.colorSpace = SRGBColorSpace
  const pmrem = new PMREMGenerator(gl)
  tex = pmrem.fromEquirectangular(src).texture
  src.dispose()
  pmrem.dispose()
  ORE_ENV.set(gl, tex)
  return tex
}

// ===========================================================================
// ORE VEIN — a rocky outcrop with a metallic streak. Two meshes: matte stone
// and a metalness-heavy ore so iron and gold read as different minerals
// without extra textures.
// ===========================================================================

function rock(r, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return placed(new DodecahedronGeometry(r, 0), { x, y, z, rx, ry, rz, sx, sy, sz })
}

function buildStone(p) {
  const stone = hex(p.stone)
  const shade = hex(p.stoneShade)
  const dark = hex(p.stoneDark)

  const parts = [
    rock(0.55, 0.02, 0.38, 0.04, 0.2, 0.4, 0.1, 1.15, 0.85, 1.05),
    rock(0.42, -0.48, 0.32, 0.12, 0.3, 0.8, -0.15, 1.1, 0.8, 0.95),
    rock(0.38, 0.5, 0.28, -0.1, -0.2, 0.2, 0.25, 1, 0.75, 1.1),
    rock(0.32, 0.08, 0.55, -0.35, 0.4, 1.1, 0.1, 1.05, 0.7, 0.9),
    rock(0.28, -0.18, 0.22, 0.48, 0.15, 0.5, -0.3, 1.2, 0.65, 1),
    rock(0.22, 0.38, 0.16, 0.4, 0.5, 0.3, 0.2),
    rock(0.18, -0.42, 0.12, -0.32, 0.2, 0.9, 0.1),
  ]

  return paint(mergeAndDispose(parts), (c, x, y) => {
    lerpColor(c, shade, stone, Math.min(1, y * 1.1 + 0.25))
    if (y < 0.18) c.lerp(dark, 0.35)
    c.offsetHSL(x * 0.01, 0, 0)
  })
}

function chunk(r, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return placed(new DodecahedronGeometry(r, 0), { x, y, z, rx, ry, rz, sx, sy, sz })
}

// Deterministic pseudo-random in [0, 1): the nugget ring has to look scattered
// but still be identical on every render (and on every re-mount).
function rnd(i, salt) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Explicit nugget seeds: one cluster per side of the outcrop (front, front-left,
// left, back-left, back, back-right, right, front-right) plus two on the crown.
// Each one is sunk about half way into the stone lump behind it, so the rock
// still reads as rock and the ore stays visible from every orbit angle.
// size, x, y, z
const NUGGETS = [
  [0.26, 0.06, 0.50, 0.60], // front
  [0.22, -0.38, 0.36, 0.50], // front-left
  [0.24, -0.62, 0.34, 0.22], // left-front
  [0.26, -0.74, 0.30, -0.10], // left
  [0.22, -0.44, 0.30, -0.42], // back-left
  [0.26, 0.04, 0.44, -0.56], // back
  [0.24, 0.56, 0.32, -0.26], // back-right
  [0.26, 0.74, 0.34, 0.10], // right
  [0.22, 0.42, 0.28, 0.50], // front-right
  [0.28, 0.02, 0.80, 0.02], // crown
  [0.22, -0.24, 0.66, -0.18], // crown side
]

function buildOre(p) {
  const ore = hex(p.ore)
  const lite = hex(p.oreLite)
  const dark = hex(p.oreDark)

  const parts = NUGGETS.map(([size, x, y, z], i) =>
    chunk(
      size,
      x,
      y,
      z,
      rnd(i, 1) * 1.1,
      rnd(i, 2) * Math.PI,
      rnd(i, 3) * 0.6 - 0.3,
      1.05 + 0.2 * rnd(i, 4),
      0.85 + 0.2 * rnd(i, 5),
      1.05 + 0.2 * rnd(i, 6),
    ),
  )

  return paint(mergeAndDispose(parts), (c, x, y, z) => {
    // Per-facet hash: quantising the position makes every face of the
    // dodecahedron sample one single value, so a nugget breaks into hard
    // light/dark facets on top of the real lighting. Combined with the low
    // roughness + env map above, that faceted contrast is what reads as
    // "shiny metal" at this poly budget.
    const qx = Math.round(x * 5)
    const qy = Math.round(y * 5)
    const qz = Math.round(z * 5)
    const h = Math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719) * 43758.5453
    const facet = h - Math.floor(h)

    const t = Math.min(1, 0.02 + facet * 0.55 + Math.max(0, y - 0.35) * 0.3)
    lerpColor(c, ore, lite, t)
    if (y < 0.28) c.lerp(dark, 0.5)
  })
}

export default function VeinBody({ position = [0, 0, 0], skin }) {
  const p = skin.palette
  const gl = useThree((s) => s.gl)
  // Metallic ore with a dedicated environment map, so the facets mirror a
  // bright sky / dark ground: that light-dark snap is what reads as "shiny".
  // A tiny emissive keeps the vein from going pitch black on the shadow side.
  const metal = p.metalness ?? 0.85
  const rough = p.oreRoughness ?? 0.2
  const glow = p.oreGlowStrength ?? 0.08

  const { stone, ore, mats } = useMemo(() => {
    const env = oreEnv(gl)
    const mats = {
      stone: familyMat(),
      ore: familyMat({
        roughness: rough,
        metalness: metal,
        envMap: env,
        envMapIntensity: 1,
        emissive: p.oreGlow ?? p.oreLite,
        emissiveIntensity: glow,
      }),
    }
    return { stone: buildStone(p), ore: buildOre(p), mats }
  }, [p, metal, rough, glow, gl])

  useEffect(
    () => () => {
      stone.dispose()
      ore.dispose()
      mats.stone.dispose()
      mats.ore.dispose()
    },
    [stone, ore, mats],
  )

  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }} scale={1.08}>
      <mesh name="Stone" geometry={stone} material={mats.stone} castShadow receiveShadow />
      <mesh name="Ore" geometry={ore} material={mats.ore} castShadow />
    </group>
  )
}
