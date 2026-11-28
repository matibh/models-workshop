import { useEffect, useMemo } from 'react'
import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three'
import { familyMat, hex, lerpColor, mergeAndDispose, paint, placed } from './plantKit.js'

// ===========================================================================
// DEAD STUMP — cut trunk, no canopy. One mesh: bark, roots, a sawn face with
// growth rings (vertex colour) and a few chips on the ground.
// ===========================================================================

function buildStump(p) {
  const bark = hex(p.bark)
  const shade = hex(p.barkShade)
  const dark = hex(p.barkDark)
  const sap = hex(p.sap)
  const heart = hex(p.heart)
  const lichen = hex(p.lichen)

  const parts = [
    // trunk, sits on y = 0
    placed(new CylinderGeometry(0.4, 0.5, 0.92, 7), { y: 0.46 }),
    // bark lip around the cut
    placed(new CylinderGeometry(0.43, 0.4, 0.12, 7), { y: 0.9 }),
    // sawn face
    placed(new CylinderGeometry(0.38, 0.38, 0.045, 12), { y: 0.96 }),
    // split in the face
    placed(new BoxGeometry(0.04, 0.08, 0.62), { y: 0.97, ry: 0.35 }),
    // dead branch stub
    placed(new CylinderGeometry(0.07, 0.11, 0.42, 5), { x: 0.38, y: 0.62, z: 0.08, rz: -1.05 }),
    placed(new CylinderGeometry(0.04, 0.07, 0.22, 5), { x: 0.58, y: 0.7, z: 0.1, rz: -0.55 }),
    // roots
    placed(new ConeGeometry(0.2, 0.5, 4), { x: 0.32, y: 0.14, z: 0.1, rz: 1.18, ry: 0.2 }),
    placed(new ConeGeometry(0.18, 0.46, 4), { x: -0.3, y: 0.13, z: 0.06, rz: -1.14, ry: -0.3 }),
    placed(new ConeGeometry(0.16, 0.42, 4), { x: 0.04, y: 0.12, z: 0.32, rx: 1.16 }),
    placed(new ConeGeometry(0.15, 0.4, 4), { x: -0.08, y: 0.11, z: -0.28, rx: -1.12 }),
    // chips
    placed(new BoxGeometry(0.16, 0.05, 0.1), { x: 0.55, y: 0.03, z: 0.28, ry: 0.6 }),
    placed(new BoxGeometry(0.12, 0.04, 0.08), { x: -0.48, y: 0.025, z: 0.22, ry: -0.4 }),
    placed(new BoxGeometry(0.1, 0.035, 0.07), { x: 0.22, y: 0.02, z: 0.55, ry: 1.1 }),
  ]

  return paint(mergeAndDispose(parts), (c, x, y, z) => {
    const r = Math.hypot(x, z)
    if (y > 0.92) {
      const ring = 0.5 + 0.5 * Math.sin(r * 32)
      lerpColor(c, heart, sap, ring)
      if (r < 0.07) c.copy(heart)
      if (Math.abs(x * 0.7 + z * 0.5) < 0.025 && r < 0.34) c.copy(dark)
      return
    }
    if (y < 0.22) lerpColor(c, dark, lichen, 0.28)
    else lerpColor(c, shade, bark, 0.4 + x * 0.2)
    c.offsetHSL(0, 0, -0.04 * Math.abs(z))
  })
}

export default function StumpBody({ position = [0, 0, 0], skin }) {
  const p = skin.palette
  const { geo, mat } = useMemo(() => ({ geo: buildStump(p), mat: familyMat() }), [p])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }}>
      <mesh name="Stump" geometry={geo} material={mat} castShadow receiveShadow />
    </group>
  )
}
