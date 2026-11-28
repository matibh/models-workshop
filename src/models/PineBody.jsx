import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ConeGeometry, CylinderGeometry } from 'three'
import { familyMat, hex, lerpColor, mergeAndDispose, paint, placed } from './plantKit.js'

// ===========================================================================
// TALL PINE — stacked low-poly cones on a slim trunk. Two meshes, vertex
// colours so the needles go from deep forest at the bottom to a sunlit tip.
// Layers are slightly offset and scaled so it does not read as a Christmas
// tree primitive.
// ===========================================================================

function buildBark(p) {
  const bark = hex(p.bark)
  const shade = hex(p.barkShade)
  const dark = hex(p.barkDark)

  const parts = [
    placed(new CylinderGeometry(0.16, 0.26, 2.2, 6), { y: 1.1 }),
    placed(new CylinderGeometry(0.09, 0.16, 2.4, 6), { y: 3.35 }),
    placed(new CylinderGeometry(0.045, 0.09, 1.6, 5), { y: 5.3 }),
    // a couple of roots so it plants
    placed(new ConeGeometry(0.16, 0.42, 4), { x: 0.2, y: 0.12, z: 0.06, rz: 1.2 }),
    placed(new ConeGeometry(0.14, 0.38, 4), { x: -0.18, y: 0.11, z: -0.08, rz: -1.18 }),
  ]

  return paint(mergeAndDispose(parts), (c, x, y) => {
    if (y < 0.25) lerpColor(c, dark, shade, 0.3)
    else lerpColor(c, shade, bark, Math.min(1, y / 6) * 0.5 + 0.2 + x * 0.15)
  })
}

function whorl(r, h, x, y, z, ry = 0) {
  // 6-gon cone: cheap, reads as a needle skirt
  return placed(new ConeGeometry(r, h, 6), { x, y, z, ry })
}

function buildNeedles(p) {
  const needle = hex(p.needle)
  const lite = hex(p.needleLite)
  const shade = hex(p.needleShade)

  const parts = [
    whorl(1.35, 1.55, 0.04, 2.15, 0.02, 0.15),
    whorl(1.18, 1.45, -0.06, 2.85, -0.05, 0.7),
    whorl(1.02, 1.35, 0.07, 3.55, 0.06, 0.35),
    whorl(0.86, 1.25, -0.04, 4.2, -0.04, 0.9),
    whorl(0.7, 1.15, 0.05, 4.85, 0.03, 0.2),
    whorl(0.52, 1.05, -0.02, 5.45, -0.02, 0.55),
    whorl(0.32, 0.95, 0.01, 6.05, 0.01, 0.1),
    // side tufts so the skirts are not perfect discs
    whorl(0.42, 0.7, 0.55, 3.15, 0.22, 0.4),
    whorl(0.38, 0.65, -0.48, 3.85, -0.18, 1.1),
    whorl(0.34, 0.6, 0.38, 4.55, -0.28, 0.2),
  ]

  return paint(mergeAndDispose(parts), (c, x, y, z) => {
    const up = Math.min(1, Math.max(0, (y - 1.6) / 4.6))
    lerpColor(c, shade, lite, up)
    c.lerp(needle, 0.38)
    if (Math.abs(x) + Math.abs(z) > 0.7) c.lerp(shade, 0.18)
  })
}

export default function PineBody({ position = [0, 0, 0], skin }) {
  const crown = useRef()
  const p = skin.palette

  const { bark, needles, mats } = useMemo(() => {
    const mats = { bark: familyMat(), needle: familyMat() }
    return { bark: buildBark(p), needles: buildNeedles(p), mats }
  }, [p])

  useEffect(
    () => () => {
      bark.dispose()
      needles.dispose()
      mats.bark.dispose()
      mats.needle.dispose()
    },
    [bark, needles, mats],
  )

  useFrame((state) => {
    const g = crown.current
    if (!g) return
    const t = state.clock.elapsedTime
    g.rotation.z = Math.sin(t * 0.45) * 0.018
    g.rotation.x = Math.sin(t * 0.32 + 0.8) * 0.012
  })

  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }}>
      <mesh name="Trunk" geometry={bark} material={mats.bark} castShadow receiveShadow />
      <group ref={crown} name="Crown">
        <mesh geometry={needles} material={mats.needle} castShadow />
      </group>
    </group>
  )
}
