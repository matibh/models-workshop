import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three'
import { familyMat, hex, lerpColor, mergeAndDispose, paint, placed } from './plantKit.js'

// ===========================================================================
// OAK — a hero prop, not a character.
//
// Two meshes: bark (trunk, roots, branches) and a fat canopy of overlapping
// icosahedrons. Vertex colours, no textures, no joints. A tiny wind sway on
// the canopy group is the only animation.
// ===========================================================================

function buildBark(p) {
  const bark = hex(p.bark)
  const shade = hex(p.barkShade)
  const dark = hex(p.barkDark)
  const moss = hex(p.moss)

  const parts = [
    placed(new CylinderGeometry(0.2, 0.32, 1.35, 6), { y: 0.68 }),
    placed(new CylinderGeometry(0.13, 0.2, 1.15, 6), { y: 1.88, rz: 0.05, z: 0.04 }),
    placed(new CylinderGeometry(0.09, 0.14, 0.5, 5), { y: 2.55, rz: 0.07, z: 0.08 }),
    placed(new ConeGeometry(0.22, 0.55, 4), { x: 0.28, y: 0.16, z: 0.08, rz: 1.15, ry: 0.2 }),
    placed(new ConeGeometry(0.2, 0.5, 4), { x: -0.26, y: 0.14, z: 0.1, rz: -1.12, ry: -0.35 }),
    placed(new ConeGeometry(0.18, 0.48, 4), { x: 0.04, y: 0.13, z: 0.3, rx: 1.18 }),
    placed(new ConeGeometry(0.16, 0.42, 4), { x: -0.06, y: 0.12, z: -0.26, rx: -1.15 }),
    placed(new CylinderGeometry(0.05, 0.09, 0.95, 5), { x: 0.42, y: 2.35, z: 0.12, rz: -0.95 }),
    placed(new CylinderGeometry(0.045, 0.08, 0.85, 5), { x: -0.38, y: 2.22, z: -0.08, rz: 1.05 }),
    placed(new CylinderGeometry(0.04, 0.07, 0.72, 5), { x: 0.08, y: 2.42, z: 0.42, rx: 0.95 }),
    placed(new CylinderGeometry(0.04, 0.07, 0.7, 5), { x: -0.1, y: 2.38, z: -0.38, rx: -0.9 }),
  ]

  return paint(mergeAndDispose(parts), (c, x, y) => {
    if (y < 0.28) lerpColor(c, dark, moss, 0.35)
    else if (y > 2.2) lerpColor(c, shade, bark, 0.4)
    else lerpColor(c, shade, bark, 0.45 + x * 0.25)
  })
}

function blob(r, x, y, z, sx, sy, sz) {
  return placed(new IcosahedronGeometry(r, 0), { x, y, z, sx, sy, sz, ry: (x + z) * 0.4 })
}

function buildCanopy(p) {
  const leaf = hex(p.leaf)
  const lite = hex(p.leafLite)
  const shade = hex(p.leafShade)
  const fruit = hex(p.fruit)

  const parts = [
    blob(1.22, 0.02, 3.15, 0.04, 1.32, 1.08, 1.28),
    blob(0.98, 0.95, 3.02, 0.22, 1.18, 0.98, 1.12),
    blob(0.94, -0.9, 2.95, -0.12, 1.16, 0.98, 1.16),
    blob(0.9, 0.12, 2.88, 0.98, 1.22, 0.95, 1.12),
    blob(0.86, -0.22, 3.05, -0.92, 1.14, 0.96, 1.14),
    blob(0.78, 0.62, 2.62, -0.62, 1.16, 0.9, 1.1),
    blob(0.76, -0.7, 2.58, 0.55, 1.14, 0.88, 1.1),
    blob(0.7, 1.05, 3.28, -0.32, 1.06, 0.88, 1.04),
    blob(0.68, -1.02, 3.22, 0.35, 1.06, 0.9, 1.04),
    blob(0.82, 0.06, 3.95, 0.08, 1.22, 0.92, 1.18),
    blob(0.62, 0.55, 3.82, 0.62, 1.05, 0.85, 1.05),
    blob(0.6, -0.5, 3.78, -0.55, 1.05, 0.85, 1.05),
    blob(0.58, 0.72, 3.55, 0.78, 1, 0.82, 1),
    blob(0.55, -0.68, 3.48, -0.72, 1, 0.82, 1),
    blob(0.62, 0.18, 2.38, 0.12, 1.22, 0.78, 1.16),
    blob(0.55, -0.38, 2.42, -0.18, 1.12, 0.75, 1.1),
    blob(0.48, 0.42, 2.45, 0.55, 1.08, 0.72, 1.05),
    blob(0.46, -0.5, 2.48, 0.42, 1.06, 0.72, 1.05),
  ]

  const apples = [
    placed(new IcosahedronGeometry(0.08, 0), { x: 0.62, y: 2.72, z: 0.48 }),
    placed(new IcosahedronGeometry(0.07, 0), { x: -0.55, y: 2.82, z: 0.22 }),
    placed(new IcosahedronGeometry(0.075, 0), { x: 0.28, y: 3.22, z: 0.82 }),
    placed(new IcosahedronGeometry(0.065, 0), { x: -0.22, y: 3.68, z: -0.42 }),
    placed(new IcosahedronGeometry(0.07, 0), { x: 0.88, y: 3.05, z: -0.18 }),
  ]

  const leafGeo = paint(mergeAndDispose(parts), (c, x, y, z) => {
    const up = Math.min(1, Math.max(0, (y - 2.3) / 1.8))
    lerpColor(c, shade, lite, up * 0.72 + 0.12)
    c.lerp(leaf, 0.35)
    if (y < 2.7) c.lerp(shade, 0.32)
    c.offsetHSL(x * 0.018 + z * 0.012, 0, 0)
  })

  const fruitGeo = paint(mergeAndDispose(apples), (c) => c.copy(fruit))
  const geo = mergeAndDispose([leafGeo, fruitGeo])
  return geo
}

export default function TreeBody({ position = [0, 0, 0], skin }) {
  const canopy = useRef()
  const p = skin.palette

  const { bark, leaves, mats } = useMemo(() => {
    const mats = { bark: familyMat(), leaf: familyMat() }
    return { bark: buildBark(p), leaves: buildCanopy(p), mats }
  }, [p])

  useEffect(
    () => () => {
      bark.dispose()
      leaves.dispose()
      mats.bark.dispose()
      mats.leaf.dispose()
    },
    [bark, leaves, mats],
  )

  useFrame((state) => {
    const g = canopy.current
    if (!g) return
    const t = state.clock.elapsedTime
    g.rotation.z = Math.sin(t * 0.55) * 0.03
    g.rotation.x = Math.sin(t * 0.4 + 1.2) * 0.018
  })

  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }}>
      <mesh name="Trunk" geometry={bark} material={mats.bark} castShadow receiveShadow />
      <group ref={canopy} name="Canopy">
        <mesh geometry={leaves} material={mats.leaf} castShadow />
      </group>
    </group>
  )
}
