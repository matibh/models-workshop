// ===========================================================================
// RAILGUN — shared placement and shot timing.
//
// The railgun is a two-handed prop built in the same local frame as the M4
// (see ./m4Shape.js): origin at the top of the pistol grip, the bore on +Y
// 0.29, the muzzle along +Z and the butt plate at z = -0.4. That means the
// rifle IK in ../anim/pose.js can drive both guns with the same grip, support
// and shoulder anchors; only the shot envelope differs.
//
// Unlike the carbine it is a single, charged shot: the coils spool up, the
// capacitor dumps everything into one beam and the recoil is heavier and
// slower. Both the live animator and the GLB baker read these numbers, so the
// clip and the visible move always agree.
// ===========================================================================

// Full length of the one-shot (raise -> charge -> shot -> lower), in seconds.
export const RAIL_SHOT_DURATION = 2.1

// When the beam leaves the muzzle, seconds into the clip.
export const RAIL_SHOT_TIME = 1.2

// How long the muzzle flash and the beam live after the shot, in seconds.
export const RAIL_FLASH_TIME = 0.16

// The capacitor starts glowing here and is fully hot at RAIL_CHARGE_FULL.
export const RAIL_CHARGE_START = 0.45
export const RAIL_CHARGE_FULL = 1.15

// Recoil: a heavier kick than the carbine, and a slower settle.
export const RAIL_RECOIL_RISE = 0.26

// The flash group is authored at carbine scale but a railgun's discharge is
// bigger, so the pose evaluator scales it up by this factor.
export const RAIL_FLASH_SCALE = 1.7

// Muzzle (front face of the barrel) in the gun's local frame. The mesh parks
// both the flash and the charge orb here, so the capacitor visibly gathers at
// the aperture and the coils light up down the rails behind it.
export const RAIL_MUZZLE = [0, 0.29, 1.52]
export const RAIL_CHARGE_POS = RAIL_MUZZLE

// The left hand grips the shared M4 support anchor (see M4_SUPPORT), so the
// railgun IKs with the carbine numbers; the mesh grows a support shelf under
// that exact spot.
