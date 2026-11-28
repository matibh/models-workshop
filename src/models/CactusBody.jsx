import { useEffect, useMemo } from 'react'
import { CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three'
import { familyMat, hex, lerpColor, mergeAndDispose, paint, placed } from './plantKit.js'

// ===========================================================================
// SAGUARO — selectable desert prop. One mesh for the flesh, one for blooms.
// 7-sided cylinders read as ribs under flat shading; no spine cards, no
// extra materials. Arms are two-piece L shapes so the silhouette is classic
// without stacking dozens of segments.
// ===========================================================================

function column(rTop, rBot, h, x, y, z, rx = 0, ry = 0, rz = 0) {
  return placed(new CylinderGeometry(rTop, rBot, h, 7), { x, y, z, rx, ry, rz })
}

function buildFlesh(p) {
  const body = hex(p.cactus)
  const shade = hex(p.cactusShade)
  const lite = hex(p.cactusLite)

  const parts = [
    // main column, sits on y = 0
    column(0.28, 0.34, 2.85, 0, 1.42, 0),
    // crown bulge
    placed(new SphereGeometry(0.27, 7, 5), { y: 2.82, sy: 0.72 }),
    // left arm: out, then up
    column(0.14, 0.16, 0.72, -0.52, 1.55, 0.04, 0, 0, 1.12),
    column(0.13, 0.15, 0.95, -0.82, 2.12, 0.04),
    placed(new SphereGeometry(0.15, 7, 5), { x: -0.82, y: 2.58, sy: 0.7 }),
    // right arm, a little lower and shorter
    column(0.12, 0.14, 0.58, 0.46, 1.22, -0.06, 0, 0, -1.15),
    column(0.11, 0.13, 0.72, 0.72, 1.68, -0.06),
    placed(new SphereGeometry(0.13, 7, 5), { x: 0.72, y: 2.02, sy: 0.7 }),
    // small pup at the base
    column(0.1, 0.13, 0.62, 0.32, 0.32, 0.18, 0, 0.4, -0.18),
    placed(new SphereGeometry(0.11, 6, 4), { x: 0.38, y: 0.62, z: 0.2, sy: 0.7 }),
  ]

  return paint(mergeAndDispose(parts), (c, x, y) => {
    const up = Math.min(1, Math.max(0, y / 3))
    lerpColor(c, shade, lite, up * 0.55)
    c.lerp(body, 0.4)
    // fake rib: darken toward the sides in X so the 7-gon reads as grooves
    c.offsetHSL(0, 0, -Math.abs(x) * 0.08)
  })
}

function buildBloom(p) {
  const petal = hex(p.flower)
  const heart = hex(p.flowerCenter)

  const petals = [
    placed(new IcosahedronGeometry(0.09, 0), { x: 0, y: 3.02, z: 0, sy: 0.7 }),
    placed(new IcosahedronGeometry(0.07, 0), { x: -0.82, y: 2.72, z: 0.04, sy: 0.65 }),
    placed(new IcosahedronGeometry(0.065, 0), { x: 0.72, y: 2.16, z: -0.06, sy: 0.65 }),
  ]
  const hearts = [
    placed(new IcosahedronGeometry(0.035, 0), { y: 3.06 }),
    placed(new IcosahedronGeometry(0.03, 0), { x: -0.82, y: 2.76, z: 0.04 }),
  ]

  const petalGeo = paint(mergeAndDispose(petals), (c) => c.copy(petal))
  const heartGeo = paint(mergeAndDispose(hearts), (c) => c.copy(heart))
  return mergeAndDispose([petalGeo, heartGeo])
}

export default function CactusBody({ position = [0, 0, 0], skin }) {
  const p = skin.palette

  const { flesh, bloom, mats } = useMemo(() => {
    const mats = { flesh: familyMat(), bloom: familyMat() }
    mats.bloom.roughness = 0.55
    return { flesh: buildFlesh(p), bloom: buildBloom(p), mats }
  }, [p])

  useEffect(
    () => () => {
      flesh.dispose()
      bloom.dispose()
      mats.flesh.dispose()
      mats.bloom.dispose()
    },
    [flesh, bloom, mats],
  )

  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }}>
      <mesh name="Flesh" geometry={flesh} material={mats.flesh} castShadow receiveShadow />
      <mesh name="Bloom" geometry={bloom} material={mats.bloom} castShadow />
    </group>
  )
}
