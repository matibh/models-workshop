import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'
import { M4_ORIENT } from './m4Shape'

// ===========================================================================
// M4A1 — chibi-voxel carbine, built from boxes like the rest of the props.
//
// Local frame: origin at the pistol grip (the right fist), the muzzle along
// +Z, up along +Y and the right side of the gun along +X. The bore sits about
// 0.29 above the grip, the magazine hangs in front of the trigger, and the
// stock runs back behind the receiver. The mesh is compiled by ./boxkit.js, so
// the whole rifle is a handful of meshes instead of one per box.
//
// Details that make it read as an M4A1: flat-top upper with a picatinny rail,
// A2 front sight tower, flip-up rear sight, collapsible stock on a buffer
// tube, curved STANAG magazine, ejection port + forward assist + brass
// deflector on the right side, charging handle, trigger guard, round carbine
// handguard with heat-shield vents and a slotted flash hider.
//
// The pose evaluator pins the grip to the right fist, keeps the gun in the
// authored body-frame orientation and IK-solves the left arm onto the
// handguard (see ../anim/pose.js and ./m4Shape.js).
// ===========================================================================

const bx = (tone, size, pos) => ({ tone, size, pos })

// The teeth are the same little block repeated along a rail; they overlap the
// rail base so no face is coplanar with it.
function railTeeth(z0, z1, count, y, size) {
  const teeth = []
  for (let i = 0; i < count; i++) {
    const z = z0 + ((z1 - z0) * i) / (count - 1)
    teeth.push(bx('metal', size, [0, y, z]))
  }
  return teeth
}

const PARTS = [
  // ---- lower + upper receiver ----
  bx('poly', [0.13, 0.17, 0.34], [0, 0.13, 0]),
  bx('poly', [0.11, 0.08, 0.2], [0, 0.015, 0.1]), // magwell
  bx('poly', [0.14, 0.16, 0.38], [0, 0.285, 0]),
  bx('metal', [0.12, 0.03, 0.36], [0, 0.38, 0]),
  ...railTeeth(-0.16, 0.16, 7, 0.402, [0.145, 0.022, 0.026]),

  // ---- controls ----
  bx('steel', [0.095, 0.05, 0.1], [0, 0.345, -0.235]), // charging handle
  bx('metal', [0.018, 0.075, 0.16], [0.08, 0.29, 0.02]), // ejection port
  bx('poly', [0.055, 0.06, 0.055], [0.072, 0.345, -0.155]), // brass deflector
  bx('steel', [0.045, 0.045, 0.045], [0.083, 0.315, -0.075]), // forward assist
  bx('steel', [0.025, 0.045, 0.035], [0.08, 0.165, 0.015]), // bolt catch
  bx('steel', [0.03, 0.035, 0.04], [0.08, 0.08, 0.13]), // magazine release
  bx('steel', [0.04, 0.02, 0.03], [0.078, 0.055, 0.045]), // selector

  // ---- grip, trigger, magazine ----
  bx('poly', [0.11, 0.3, 0.13], [0, -0.09, -0.06]),
  bx('rubber', [0.13, 0.04, 0.15], [0, -0.25, -0.07]),
  bx('metal', [0.025, 0.03, 0.17], [0, 0.0, 0.165]), // trigger guard, bottom
  bx('metal', [0.025, 0.09, 0.03], [0, 0.045, 0.25]), // trigger guard, front
  bx('steel', [0.018, 0.055, 0.02], [0, 0.065, 0.19]), // trigger
  bx('poly', [0.095, 0.2, 0.15], [0, -0.12, 0.13]),
  bx('poly', [0.095, 0.16, 0.14], [0, -0.29, 0.16]),
  bx('poly', [0.095, 0.1, 0.13], [0, -0.4, 0.185]),
  bx('ribbed', [0.105, 0.03, 0.14], [0, -0.46, 0.195]), // floor plate

  // ---- handguard (round carbine shell) ----
  bx('polyLight', [0.13, 0.13, 0.44], [0, 0.29, 0.4]),
  bx('metal', [0.11, 0.03, 0.44], [0, 0.375, 0.4]),
  ...railTeeth(0.2, 0.58, 8, 0.397, [0.13, 0.022, 0.026]),
  bx('polyLight', [0.02, 0.09, 0.42], [-0.073, 0.29, 0.4]),
  bx('polyLight', [0.02, 0.09, 0.42], [0.073, 0.29, 0.4]),
  bx('polyLight', [0.09, 0.02, 0.42], [0, 0.216, 0.4]),
  // heat-shield vents down both sides
  bx('dark', [0.016, 0.03, 0.06], [-0.086, 0.29, 0.26]),
  bx('dark', [0.016, 0.03, 0.06], [-0.086, 0.29, 0.36]),
  bx('dark', [0.016, 0.03, 0.06], [-0.086, 0.29, 0.46]),
  bx('dark', [0.016, 0.03, 0.06], [-0.086, 0.29, 0.56]),
  bx('dark', [0.016, 0.03, 0.06], [0.086, 0.29, 0.26]),
  bx('dark', [0.016, 0.03, 0.06], [0.086, 0.29, 0.36]),
  bx('dark', [0.016, 0.03, 0.06], [0.086, 0.29, 0.46]),
  bx('dark', [0.016, 0.03, 0.06], [0.086, 0.29, 0.56]),
  bx('metal', [0.1, 0.1, 0.02], [0, 0.29, 0.63]), // handguard cap
  bx('steel', [0.025, 0.05, 0.03], [0.085, 0.25, 0.63]), // sling swivel

  // ---- barrel + front sight + flash hider ----
  bx('metal', [0.07, 0.07, 0.06], [0, 0.29, 0.63]), // gas block
  bx('metal', [0.055, 0.055, 0.22], [0, 0.29, 0.72]),
  bx('metal', [0.065, 0.05, 0.1], [0, 0.335, 0.64]), // sight base
  bx('poly', [0.05, 0.12, 0.06], [0, 0.41, 0.64]), // A2 tower
  bx('poly', [0.02, 0.08, 0.05], [-0.035, 0.465, 0.64]),
  bx('poly', [0.02, 0.08, 0.05], [0.035, 0.465, 0.64]),
  bx('steel', [0.015, 0.09, 0.015], [0, 0.5, 0.64]), // front post
  bx('metal', [0.04, 0.04, 0.06], [0, 0.245, 0.68]), // bayonet lug
  bx('steel', [0.06, 0.06, 0.14], [0, 0.29, 0.9]),
  bx('dark', [0.065, 0.02, 0.025], [0, 0.29, 0.86]),
  bx('dark', [0.065, 0.02, 0.025], [0, 0.29, 0.9]),
  bx('dark', [0.065, 0.02, 0.025], [0, 0.29, 0.94]),
  bx('steel', [0.05, 0.05, 0.02], [0, 0.29, 0.975]),

  // ---- buffer tube + collapsible stock ----
  // Collapsed all the way in: the butt stops just behind the receiver, so the
  // stock clears the shoulder instead of running through the pauldron (see
  // M4_AIM_HAND in ./m4Shape.js).
  bx('metal', [0.08, 0.08, 0.14], [0, 0.3, -0.23]),
  bx('polyLight', [0.12, 0.18, 0.16], [0, 0.27, -0.31]),
  bx('polyLight', [0.11, 0.06, 0.14], [0, 0.375, -0.3]),
  bx('rubber', [0.14, 0.22, 0.035], [0, 0.26, -0.4]),
  bx('steel', [0.03, 0.04, 0.06], [0, 0.17, -0.25]), // stock adjustment lever

  // ---- flip-up rear sight ----
  bx('poly', [0.09, 0.035, 0.09], [0, 0.405, -0.12]),
  bx('poly', [0.025, 0.065, 0.03], [-0.03, 0.445, -0.12]),
  bx('poly', [0.025, 0.065, 0.03], [0.03, 0.445, -0.12]),
  bx('steel', [0.03, 0.03, 0.03], [0.075, 0.405, -0.12]), // windage knob
]

const RECIPES = {
  poly: { family: 'polymer', color: '#31363c', tones: 3, spread: 0.16 },
  polyLight: { family: 'polymer', color: '#3b4149', tones: 3, spread: 0.14 },
  metal: { family: 'metal', color: '#5d6670', tones: 3, spread: 0.12 },
  steel: { family: 'steel', color: '#98a1ab', tones: 2, spread: 0.1 },
  dark: { family: 'metal', color: '#24272c' },
  rubber: { family: 'polymer', color: '#26292e' },
  ribbed: { family: 'metal', color: '#3b4046' },
}

const FAMILIES = {
  polymer: { name: 'm4-polymer', roughness: 0.72, metalness: 0.06 },
  metal: { name: 'm4-metal', roughness: 0.38, metalness: 0.78 },
  steel: { name: 'm4-steel', roughness: 0.26, metalness: 0.92 },
}

// ---- muzzle flash ----
// A short-lived star at the flash hider. It lives in its own `MuzzleFlash`
// node, parked at the muzzle, and the pose evaluator scales it from 0.001 (invisible)
// up to ~1 on every shot (see ../anim/pose.js). The boxes are emissive, so the
// flash reads as light even without bloom, and the scale track survives the GLB
// export. Two layers rotated 45 deg apart give an eight-point star.
const FLASH_PARTS = [
  bx('flashCore', [0.15, 0.15, 0.3], [0, 0, 0.12]),
  bx('flashCore', [0.08, 0.08, 0.22], [0, 0, 0.33]),
  bx('flashOuter', [0.46, 0.055, 0.08], [0, 0, 0.03]),
  bx('flashOuter', [0.055, 0.46, 0.08], [0, 0, 0.03]),
]
const FLASH_DIAG = [
  bx('flashOuter', [0.32, 0.045, 0.07], [0, 0, 0.04]),
  bx('flashOuter', [0.045, 0.32, 0.07], [0, 0, 0.04]),
]
const FLASH_RECIPES = {
  flashCore: { family: 'flash-core', color: '#fff6c8' },
  flashOuter: { family: 'flash-outer', color: '#ffb020' },
}
const FLASH_FAMILIES = {
  'flash-core': {
    name: 'm4-flash-core',
    roughness: 1,
    metalness: 0,
    emissive: 0xfff3a8,
    emissiveIntensity: 2.6,
  },
  'flash-outer': {
    name: 'm4-flash',
    roughness: 1,
    metalness: 0,
    emissive: 0xff8a1f,
    emissiveIntensity: 2.0,
  },
}

export default function Rifle({ position = [0, 0, 0] }) {
  const meshes = useMemo(
    () => compileModel([{ boxes: PARTS }], { recipes: RECIPES, families: FAMILIES })[0].meshes,
    [],
  )
  const flash = useMemo(
    () =>
      compileModel([{ boxes: FLASH_PARTS }, { boxes: FLASH_DIAG }], {
        recipes: FLASH_RECIPES,
        families: FLASH_FAMILIES,
      }),
    [],
  )
  useEffect(() => () => disposeModel([{ meshes, children: [] }]), [meshes])
  useEffect(() => () => disposeModel(flash), [flash])

  // Initial orientation only: the pose evaluator re-places the rifle every
  // frame (grip on the right fist, muzzle forward-left).
  return (
    <group position={position} quaternion={M4_ORIENT} name="Weapon" userData={{ kind: 'rifle' }}>
      <Boxes meshes={meshes} />
      <group
        name="MuzzleFlash"
        position={[0, 0.29, 1.0]}
        scale={[0.001, 0.001, 0.001]}
      >
        <Boxes meshes={flash[0].meshes} />
        <group rotation={[0, 0, Math.PI / 4]}>
          <Boxes meshes={flash[1].meshes} />
        </group>
      </group>
    </group>
  )
}
