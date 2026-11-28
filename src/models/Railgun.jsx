import { useEffect, useMemo } from 'react'
import { compileModel, disposeModel } from './boxkit'
import Boxes from './Boxes'
import { M4_ORIENT } from './m4Shape'
import { RAIL_MUZZLE, RAIL_CHARGE_POS } from './railgunShape'

// ===========================================================================
// RAILGUN — chibi-voxel heavy railgun, built from boxes like the rest of the
// props. This is the Quake railgun silhouette (long twin rails, stacked coils,
// big optic) rebuilt with a cleaner, more deliberate design language:
//
//   * a broad machined receiver with side plates, a full-length top rail and
//     cooling fins, so it reads as hardware instead of a tube;
//   * an exposed twin-rail barrel with a glowing energy channel between the
//     rails and three copper accelerator coils;
//   * a large rear capacitor stock with a lit power window, a rubber butt pad
//     and a comb that doubles as a cheek rest;
//   * a proper long eye-relief scope with bell, turret and a lit objective;
//   * a support shelf under the fore-end so the left fist has something to
//     hold (see RAIL_SUPPORT).
//
// Local frame is the M4 frame (see ./m4Shape.js): origin at the top of the
// pistol grip, bore at y = 0.29, muzzle along +Z, butt plate at z = -0.4. That
// lets the shared rifle IK in ../anim/pose.js drive both guns.
//
// The mesh is authored at a deliberately larger scale than the carbine: it is
// longer, much wider at the receiver and taller at the optic, so it reads as a
// heavy weapon on the same chibi rig.
// ===========================================================================

const bx = (tone, size, pos) => ({ tone, size, pos })

// Rail teeth: a repeated block along the flat-top rail. They overlap the rail
// base so no face is coplanar with it.
function railTeeth(z0, z1, count, y, size) {
  const teeth = []
  for (let i = 0; i < count; i++) {
    const z = z0 + ((z1 - z0) * i) / (count - 1)
    teeth.push(bx('steel', size, [0, y, z]))
  }
  return teeth
}

// Three accelerator coils around the barrel. Each coil is a square collar of
// four copper slabs, which is the low-poly read of a wound electromagnet.
function coil(z) {
  return [
    bx('coil', [0.24, 0.05, 0.1], [0, 0.365, z]),
    bx('coil', [0.24, 0.05, 0.1], [0, 0.215, z]),
    bx('coil', [0.05, 0.2, 0.1], [-0.095, 0.29, z]),
    bx('coil', [0.05, 0.2, 0.1], [0.095, 0.29, z]),
    bx('steel', [0.2, 0.02, 0.02], [0, 0.39, z + 0.06]),
  ]
}

const PARTS = [
  // ---- receiver ----
  bx('hull', [0.22, 0.26, 0.66], [0, 0.265, 0.02]),
  bx('plate', [0.03, 0.18, 0.5], [-0.115, 0.27, 0.0]),
  bx('plate', [0.03, 0.18, 0.5], [0.115, 0.27, 0.0]),
  bx('steel', [0.18, 0.035, 0.56], [0, 0.412, 0.01]),
  ...railTeeth(-0.23, 0.23, 8, 0.437, [0.19, 0.022, 0.028]),

  // ---- rear capacitor stock ----
  bx('hull', [0.24, 0.28, 0.26], [0, 0.27, -0.27]),
  bx('plate', [0.2, 0.05, 0.24], [0, 0.415, -0.28]), // comb / cheek rest
  bx('steel', [0.26, 0.025, 0.2], [0, 0.36, -0.3]), // cooling ribs
  bx('steel', [0.26, 0.025, 0.2], [0, 0.315, -0.3]),
  bx('rubber', [0.27, 0.33, 0.04], [0, 0.26, -0.4]),
  bx('glow', [0.015, 0.1, 0.15], [-0.123, 0.28, -0.3]), // power window
  bx('glow', [0.015, 0.1, 0.15], [0.123, 0.28, -0.3]),
  bx('dark', [0.03, 0.03, 0.2], [0, 0.2, -0.3]), // battery release slot

  // ---- front receiver / heat sink ----
  bx('plate', [0.24, 0.2, 0.16], [0, 0.27, 0.41]),
  bx('steel', [0.22, 0.02, 0.05], [0, 0.39, 0.35]),
  bx('steel', [0.22, 0.02, 0.05], [0, 0.39, 0.41]),
  bx('steel', [0.22, 0.02, 0.05], [0, 0.39, 0.47]),
  bx('dark', [0.02, 0.08, 0.1], [-0.123, 0.26, 0.41]),
  bx('dark', [0.02, 0.08, 0.1], [0.123, 0.26, 0.41]),

  // ---- controls ----
  bx('steel', [0.05, 0.05, 0.12], [0.115, 0.36, -0.14]), // charging handle
  bx('dark', [0.02, 0.09, 0.16], [0.121, 0.28, 0.12]), // ejection vent
  bx('steel', [0.03, 0.04, 0.05], [0.12, 0.19, 0.08]), // bolt catch
  bx('steel', [0.03, 0.06, 0.03], [0, 0.16, 0.26]), // sling loop

  // ---- grip, trigger ----
  bx('hull', [0.12, 0.34, 0.15], [0, -0.12, -0.06]),
  bx('plate', [0.015, 0.16, 0.1], [-0.068, -0.13, -0.06]),
  bx('plate', [0.015, 0.16, 0.1], [0.068, -0.13, -0.06]),
  bx('rubber', [0.14, 0.05, 0.17], [0, -0.31, -0.08]),
  bx('metal', [0.035, 0.03, 0.2], [0, 0.0, 0.16]), // trigger guard, bottom
  bx('metal', [0.035, 0.1, 0.035], [0, 0.055, 0.255]), // trigger guard, front
  bx('steel', [0.02, 0.06, 0.028], [0, 0.075, 0.19]), // trigger

  // ---- barrel shroud ----
  bx('hull', [0.17, 0.17, 0.62], [0, 0.29, 0.62]),
  bx('plate', [0.15, 0.04, 0.56], [0, 0.385, 0.6]),
  bx('plate', [0.02, 0.11, 0.5], [-0.088, 0.29, 0.62]),
  bx('plate', [0.02, 0.11, 0.5], [0.088, 0.29, 0.62]),
  bx('dark', [0.014, 0.05, 0.08], [-0.098, 0.28, 0.45]),
  bx('dark', [0.014, 0.05, 0.08], [-0.098, 0.28, 0.58]),
  bx('dark', [0.014, 0.05, 0.08], [-0.098, 0.28, 0.71]),
  bx('dark', [0.014, 0.05, 0.08], [0.098, 0.28, 0.45]),
  bx('dark', [0.014, 0.05, 0.08], [0.098, 0.28, 0.58]),
  bx('dark', [0.014, 0.05, 0.08], [0.098, 0.28, 0.71]),

  // ---- exposed twin rails + energy channel ----
  bx('steel', [0.042, 0.045, 0.95], [-0.085, 0.33, 0.98]),
  bx('steel', [0.042, 0.045, 0.95], [0.085, 0.33, 0.98]),
  bx('energy', [0.012, 0.018, 0.9], [-0.085, 0.304, 0.98]),
  bx('energy', [0.012, 0.018, 0.9], [0.085, 0.304, 0.98]),
  bx('energy', [0.08, 0.08, 0.88], [0, 0.29, 0.98]),
  ...coil(0.78),
  ...coil(0.98),
  ...coil(1.18),

  // ---- muzzle brake ----
  bx('steel', [0.19, 0.19, 0.03], [0, 0.29, 1.38]),
  bx('steel', [0.16, 0.16, 0.14], [0, 0.29, 1.44]),
  bx('dark', [0.02, 0.05, 0.06], [-0.083, 0.29, 1.44]),
  bx('dark', [0.02, 0.05, 0.06], [0.083, 0.29, 1.44]),
  bx('dark', [0.06, 0.06, 0.05], [0, 0.29, 1.51]),

  // ---- support shelf (left fist) ----
  bx('hull', [0.17, 0.06, 0.36], [0, 0.225, 0.53]),
  bx('plate', [0.19, 0.07, 0.05], [0, 0.205, 0.69]),
  bx('plate', [0.02, 0.05, 0.32], [-0.093, 0.22, 0.53]),
  bx('plate', [0.02, 0.05, 0.32], [0.093, 0.22, 0.53]),
  bx('energy', [0.1, 0.015, 0.3], [0, 0.26, 0.53]),

  // ---- optic ----
  bx('steel', [0.12, 0.05, 0.34], [0, 0.44, 0.0]), // mount base
  bx('steel', [0.17, 0.05, 0.05], [0, 0.475, -0.1]), // ring
  bx('steel', [0.17, 0.05, 0.05], [0, 0.475, 0.09]), // ring
  bx('hull', [0.12, 0.13, 0.3], [0, 0.545, -0.02]), // tube
  bx('plate', [0.15, 0.16, 0.07], [0, 0.545, 0.15]), // objective bell
  bx('lens', [0.1, 0.11, 0.02], [0, 0.545, 0.19]), // objective lens
  bx('plate', [0.13, 0.14, 0.07], [0, 0.545, -0.19]), // eyepiece
  bx('steel', [0.05, 0.05, 0.05], [0, 0.63, -0.02]), // elevation turret
  bx('steel', [0.045, 0.045, 0.045], [0.075, 0.545, 0.0]), // windage knob
]

const RECIPES = {
  hull: { family: 'rail-hull', color: '#23282e', tones: 3, spread: 0.15 },
  plate: { family: 'rail-metal', color: '#4b545e', tones: 3, spread: 0.12 },
  metal: { family: 'rail-metal', color: '#3d444c', tones: 2, spread: 0.1 },
  steel: { family: 'rail-steel', color: '#9aa4ae', tones: 2, spread: 0.1 },
  dark: { family: 'rail-hull', color: '#14171b' },
  rubber: { family: 'rail-rubber', color: '#22252a' },
  coil: { family: 'rail-coil', color: '#b5763f', tones: 3, spread: 0.12 },
  energy: { family: 'rail-energy', color: '#2ad8ff' },
  glow: { family: 'rail-glow', color: '#45e8ff' },
  lens: { family: 'rail-lens', color: '#63f1ff' },
}

const FAMILIES = {
  'rail-hull': { name: 'railgun-hull', roughness: 0.62, metalness: 0.25 },
  'rail-metal': { name: 'railgun-metal', roughness: 0.34, metalness: 0.8 },
  'rail-steel': { name: 'railgun-steel', roughness: 0.24, metalness: 0.92 },
  'rail-coil': { name: 'railgun-coil', roughness: 0.38, metalness: 0.85 },
  'rail-rubber': { name: 'railgun-rubber', roughness: 0.9, metalness: 0.04 },
  'rail-energy': {
    name: 'railgun-energy',
    roughness: 1,
    metalness: 0,
    emissive: 0x2ad8ff,
    emissiveIntensity: 0.8,
  },
  'rail-glow': {
    name: 'railgun-glow',
    roughness: 1,
    metalness: 0,
    emissive: 0x45e8ff,
    emissiveIntensity: 2.8,
  },
  'rail-lens': {
    name: 'railgun-lens',
    roughness: 1,
    metalness: 0,
    emissive: 0x63f1ff,
    emissiveIntensity: 2.2,
  },
}

// ---- charge glow ----
// The capacitor plasma that spools up before the shot. It lives in its own
// `ChargeGlow` node on the muzzle and starts at scale 0.001 (invisible); the
// pose evaluator grows it while the railgun charges and drops it to zero the
// instant the beam leaves (see ../anim/pose.js). As the node scales up, the
// orb at the aperture swells and the three coil rings slide back into place
// along the rails, so the energy visibly travels into the barrel. Everything
// in the node is emissive, so it reads as light without bloom, and the scale
// track survives the GLB export.
const CHARGE_PARTS = [
  bx('glowCore', [0.2, 0.2, 0.2], [0, 0, 0.1]), // aperture orb
  bx('glowCore', [0.5, 0.06, 0.07], [0, 0, 0.1]), // orb star
  bx('glowCore', [0.06, 0.5, 0.07], [0, 0, 0.1]),
  bx('glowCore', [0.16, 0.16, 0.44], [0, 0, -0.44]), // energy down the rails
  // The coil halos sit inside the square opening of each copper collar, so
  // they glow through it instead of z-fighting with the copper faces.
  bx('glowArc', [0.19, 0.19, 0.06], [0, 0, -0.74]),
  bx('glowArc', [0.19, 0.19, 0.06], [0, 0, -0.54]),
  bx('glowArc', [0.19, 0.19, 0.06], [0, 0, -0.34]),
]
const CHARGE_RECIPES = {
  glowCore: { family: 'charge-core', color: '#c8f8ff' },
  glowArc: { family: 'charge-arc', color: '#45e8ff' },
}
const CHARGE_FAMILIES = {
  'charge-core': {
    name: 'railgun-charge-core',
    roughness: 1,
    metalness: 0,
    emissive: 0x7adeff,
    emissiveIntensity: 2.1,
  },
  'charge-arc': {
    name: 'railgun-charge-arc',
    roughness: 1,
    metalness: 0,
    emissive: 0x2fb8ff,
    emissiveIntensity: 2.4,
  },
}

// ---- muzzle flash ----
// A star plus a short beam at the muzzle. Same trick as the M4: two layers
// rotated 45 deg apart, parked in a `MuzzleFlash` node that the pose evaluator
// scales from 0.001 up to RAIL_FLASH_SCALE for a couple of frames.
const FLASH_PARTS = [
  bx('flashCore', [0.17, 0.17, 0.42], [0, 0, 0.2]),
  bx('flashCore', [0.1, 0.1, 0.28], [0, 0, 0.48]),
  bx('flashCore', [0.07, 0.07, 1.1], [0, 0, 0.65]), // beam
  bx('flashOuter', [0.62, 0.07, 0.1], [0, 0, 0.03]),
  bx('flashOuter', [0.07, 0.62, 0.1], [0, 0, 0.03]),
]
const FLASH_DIAG = [
  bx('flashOuter', [0.4, 0.05, 0.08], [0, 0, 0.03]),
  bx('flashOuter', [0.05, 0.4, 0.08], [0, 0, 0.03]),
]
const FLASH_RECIPES = {
  flashCore: { family: 'flash-core', color: '#e8ffff' },
  flashOuter: { family: 'flash-outer', color: '#2fd4ff' },
}
const FLASH_FAMILIES = {
  'flash-core': {
    name: 'railgun-flash-core',
    roughness: 1,
    metalness: 0,
    emissive: 0xa8f4ff,
    emissiveIntensity: 2.8,
  },
  'flash-outer': {
    name: 'railgun-flash',
    roughness: 1,
    metalness: 0,
    emissive: 0x27c8ff,
    emissiveIntensity: 2.4,
  },
}

export default function Railgun({ position = [0, 0, 0] }) {
  const meshes = useMemo(
    () => compileModel([{ boxes: PARTS }], { recipes: RECIPES, families: FAMILIES })[0].meshes,
    [],
  )
  const charge = useMemo(
    () => compileModel([{ boxes: CHARGE_PARTS }], { recipes: CHARGE_RECIPES, families: CHARGE_FAMILIES }),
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
  useEffect(() => () => disposeModel(charge), [charge])
  useEffect(() => () => disposeModel(flash), [flash])

  // Initial orientation only: the pose evaluator re-places the railgun every
  // frame (grip on the right fist, muzzle forward-left), exactly like the M4.
  return (
    <group position={position} quaternion={M4_ORIENT} name="Weapon" userData={{ kind: 'railgun' }}>
      <Boxes meshes={meshes} />
      <group name="ChargeGlow" position={RAIL_CHARGE_POS} scale={[0.001, 0.001, 0.001]}>
        <Boxes meshes={charge[0].meshes} />
      </group>
      <group name="MuzzleFlash" position={RAIL_MUZZLE} scale={[0.001, 0.001, 0.001]}>
        <Boxes meshes={flash[0].meshes} />
        <group rotation={[0, 0, Math.PI / 4]}>
          <Boxes meshes={flash[1].meshes} />
        </group>
      </group>
    </group>
  )
}
