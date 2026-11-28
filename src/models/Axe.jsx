import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'

// A chibi-voxel battle axe built from boxes, matching the character style and
// the Sword's conventions: origin at the grip, shaft running up (+Y), axe head
// near the top. Original design. Compiled by ./boxkit.js like the sword.
//
const bx = (tone, size, pos) => ({ tone, size, pos })

const PARTS = [
  // shaft
  bx('haft', [0.10, 1.20, 0.10], [0, 0.10, 0]),
  // pommel cap
  bx('band', [0.14, 0.10, 0.14], [0, -0.50, 0]),
  // grip bindings
  bx('band', [0.13, 0.05, 0.13], [0, -0.28, 0]),
  bx('band', [0.13, 0.05, 0.13], [0, -0.10, 0]),

  // axe head: socket + blade on the front (+Z) and a rear spike. The blade
  // steps overlap each other by a hair and each step is a bit deeper, so no
  // two faces share a plane (no z-fighting).
  bx('steelDark', [0.16, 0.30, 0.16], [0, 0.66, 0]),
  // main blade, stepped outward for a crescent silhouette
  bx('steel', [0.14, 0.34, 0.20], [0, 0.66, 0.16]),
  bx('steel', [0.14, 0.44, 0.14], [0, 0.66, 0.29]),
  bx('steel', [0.14, 0.52, 0.10], [0, 0.66, 0.40]),
  // rear spike
  bx('steelDark', [0.12, 0.16, 0.16], [0, 0.66, -0.14]),
  bx('steel', [0.08, 0.10, 0.12], [0, 0.66, -0.26]),
  // top spike
  bx('steel', [0.09, 0.14, 0.09], [0, 0.86, 0]),
]

const RECIPES = {
  steel: { family: 'steel', color: '#eef2fb' }, // bright polished steel
  steelDark: { family: 'steel', color: '#aeb6c6' },
  haft: { family: 'haft', color: '#4a3421' }, // wood
  band: { family: 'steel', color: '#d8b24a' }, // gold bindings
}

const FAMILIES = {
  steel: { name: 'axe-steel', roughness: 0.2, metalness: 0.85 },
  haft: { name: 'axe-haft', roughness: 0.7, metalness: 0 },
}

export default function Axe({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const meshes = useMemo(
    () => compileModel([{ boxes: PARTS }], { recipes: RECIPES, families: FAMILIES })[0].meshes,
    [],
  )
  useEffect(() => () => disposeModel([{ meshes, children: [] }]), [meshes])

  return (
    <group position={position} rotation={rotation} name="Weapon">
      <Boxes meshes={meshes} />
    </group>
  )
}
