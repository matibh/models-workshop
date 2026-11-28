import { useEffect, useMemo } from 'react'
import { BoxGeometry, MeshStandardMaterial } from 'three'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'
import { BOW_TIP_Y, BOW_STRING_Z, BOW_REST_NOCK } from './bowShape'

// ===========================================================================
// A chibi-voxel recurve bow with a nocked arrow.
//
// Local frame (the weapon socket rotates it into the hand):
//   * the grip sits at the origin, the limbs run along ±Y;
//   * the string side is -Z (towards the archer), the arrow flies along +Z;
//   * the bow plane is XY, so with the left arm extended forward the limbs
//     stand vertical in the world and the arrow points where the character
//     is looking.
//
// The limbs/arrow are compiled with ./boxkit.js like every other prop, so the
// whole bow is four static meshes plus the two string segments and the arrow.
//
// The two string halves and the arrow are separate named nodes:
//   StringUp / StringDown  anchored at the tips, oriented and stretched by the
//                          pose evaluator so the string follows the draw hand;
//   Arrow                  starts hidden (scale 0) and is nocked/drawn/shot by
//                          the same evaluator, so the GLB carries the flight.
//
// Depth discipline: every box either sinks into its neighbour or stands proud
// of it, so no two visible faces share a plane (no voxel flicker).
// ===========================================================================

const bx = (tone, size, pos) => ({ tone, size, pos })

// Riser + stepped limbs. The limbs bow gently forward (+Z) and the tip blocks
// reach back to the string plane (-Z), which gives the classic D silhouette.
const BOW_PARTS = [
  // riser / grip, wrapped in gold
  bx('wood', [0.09, 0.30, 0.12], [0, 0, 0.02]),
  bx('gold', [0.11, 0.10, 0.14], [0, 0, 0.02]),
  bx('gold', [0.10, 0.05, 0.13], [0, 0.17, 0.02]),
  bx('gold', [0.10, 0.05, 0.13], [0, -0.17, 0.02]),
  // upper limb, stepping forward and tapering
  bx('wood', [0.08, 0.24, 0.09], [0, 0.25, 0.055]),
  bx('wood', [0.07, 0.22, 0.08], [0, 0.46, 0.075]),
  bx('gold', [0.075, 0.05, 0.085], [0, 0.36, 0.065]),
  // upper tip: reaches back to the string plane
  bx('wood', [0.055, 0.08, 0.22], [0, 0.55, -0.01]),
  bx('gold', [0.06, 0.05, 0.06], [0, 0.55, -0.10]),
  // lower limb, mirrored
  bx('wood', [0.08, 0.24, 0.09], [0, -0.25, 0.055]),
  bx('wood', [0.07, 0.22, 0.08], [0, -0.46, 0.075]),
  bx('gold', [0.075, 0.05, 0.085], [0, -0.36, 0.065]),
  bx('wood', [0.055, 0.08, 0.22], [0, -0.55, -0.01]),
  bx('gold', [0.06, 0.05, 0.06], [0, -0.55, -0.10]),
]

// Arrow, built along +Z from the nock. It is mounted at the nock point, so its
// origin is the string nock and the tip sits ~1.05 ahead.
const ARROW_PARTS = [
  bx('wood', [0.035, 0.035, 0.95], [0, 0, 0.475]),
  bx('gold', [0.045, 0.045, 0.04], [0, 0, 0.015]),
  // fletching: one horizontal feather and one vertical one
  bx('fletch', [0.11, 0.02, 0.16], [0, 0.045, 0.14]),
  bx('fletch', [0.02, 0.11, 0.16], [0.045, 0, 0.14]),
  // steel head
  bx('steel', [0.06, 0.06, 0.10], [0, 0, 0.985]),
  bx('steel', [0.03, 0.03, 0.08], [0, 0, 1.065]),
]

const RECIPES = {
  wood: { family: 'wood', color: '#6b4423' },
  gold: { family: 'gold', color: '#d8b24a' },
  steel: { family: 'steel', color: '#dfe6f2' },
  fletch: { family: 'fletch', color: '#d8554a' },
}

const FAMILIES = {
  wood: { name: 'bow-wood', roughness: 0.65, metalness: 0.05 },
  gold: { name: 'bow-gold', roughness: 0.35, metalness: 0.6 },
  steel: { name: 'bow-steel', roughness: 0.25, metalness: 0.8 },
  fletch: { name: 'bow-fletch', roughness: 0.85, metalness: 0 },
}

// String anchor heights and the rest (brace) nock live in ./bowShape.js, next
// to the arrows, so the geometry and the animation read the same numbers.
export default function Bow({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const bowMeshes = useMemo(
    () => compileModel([{ boxes: BOW_PARTS }], { recipes: RECIPES, families: FAMILIES })[0].meshes,
    [],
  )
  const arrowMeshes = useMemo(
    () => compileModel([{ boxes: ARROW_PARTS }], { recipes: RECIPES, families: FAMILIES })[0].meshes,
    [],
  )
  useEffect(
    () => () => {
      disposeModel([{ meshes: bowMeshes, children: [] }])
      disposeModel([{ meshes: arrowMeshes, children: [] }])
    },
    [bowMeshes, arrowMeshes],
  )

  // One shared unit string segment along +Z (0..1). The evaluator scales it to
  // the distance between a tip and the nock every frame.
  const stringGeometry = useMemo(() => {
    const g = new BoxGeometry(0.018, 0.018, 1)
    g.translate(0, 0, 0.5)
    return g
  }, [])
  const stringMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#e8e2cf', roughness: 0.8, metalness: 0.02 }),
    [],
  )
  useEffect(
    () => () => {
      stringGeometry.dispose()
      stringMaterial.dispose()
    },
    [stringGeometry, stringMaterial],
  )

  const stringProps = {
    geometry: stringGeometry,
    material: stringMaterial,
    castShadow: true,
    receiveShadow: true,
  }

  return (
    <group name="Weapon" position={position} rotation={rotation} userData={{ kind: 'bow' }}>
      <Boxes meshes={bowMeshes} />

      {/* Upper string half, anchored at the top tip and pointing at the nock. */}
      <group name="StringUp" position={[0, BOW_TIP_Y, BOW_STRING_Z]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, BOW_TIP_Y]}>
        <mesh {...stringProps} />
      </group>
      {/* Lower string half. */}
      <group name="StringDown" position={[0, -BOW_TIP_Y, BOW_STRING_Z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, BOW_TIP_Y]}>
        <mesh {...stringProps} />
      </group>

      {/* Arrow, nocked at the string and hidden until the shot clip draws it. */}
      <group name="Arrow" position={BOW_REST_NOCK} scale={0}>
        <Boxes meshes={arrowMeshes} />
      </group>
    </group>
  )
}
