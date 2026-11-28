import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'

// A chibi-voxel fantasy broadsword built from boxes, matching the character
// style. Its origin sits at the grip so a model can place it like a held
// weapon: the pommel hangs below (-Y), the crossguard crosses at the origin,
// and the blade points up (+Y). Original design.
//
// Kept deliberately simple (no coplanar detail layers) to avoid z-fighting,
// with a bright, polished-steel blade. The boxes are compiled by ./boxkit.js,
// so the whole sword is four meshes instead of nine.
//
const bx = (tone, size, pos) => ({ tone, size, pos })

const PARTS = [
  bx('grip', [0.10, 0.30, 0.10], [0, -0.02, 0]),
  bx('pommel', [0.16, 0.12, 0.16], [0, -0.22, 0]),
  bx('guard', [0.50, 0.11, 0.13], [0, 0.16, 0]),
  // ricasso / throat
  bx('blade', [0.16, 0.16, 0.07], [0, 0.285, 0]),
  // tapering blade segments: each one overlaps the previous by a hair and is
  // slightly thinner, so no two faces ever land on the same plane
  bx('blade', [0.15, 0.36, 0.065], [0, 0.53, 0]),
  bx('blade', [0.13, 0.36, 0.06], [0, 0.87, 0]),
  bx('blade', [0.10, 0.36, 0.055], [0, 1.21, 0]),
  // tip
  bx('blade', [0.09, 0.18, 0.05], [0, 1.44, 0]),
  bx('blade', [0.05, 0.14, 0.045], [0, 1.56, 0]),
]

const RECIPES = {
  blade: { family: 'steel', color: '#eef2fb' }, // bright polished steel
  guard: { family: 'steel', color: '#d8b24a' }, // gold
  grip: { family: 'grip', color: '#3a2a1a' }, // leather
  pommel: { family: 'steel', color: '#d8b24a' },
}

const FAMILIES = {
  steel: { name: 'sword-steel', roughness: 0.18, metalness: 0.88 },
  grip: { name: 'sword-grip', roughness: 0.7, metalness: 0 },
}

export default function Sword({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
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
