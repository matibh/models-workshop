import { Euler, Quaternion, Vector3 } from 'three'

// ===========================================================================
// M4A1 — shared placement and grip points.
//
// The rifle is a two-handed prop, so it cannot simply hang from one hand: the
// pose evaluator (see ../anim/pose.js) solves BOTH arms with the two-bone IK.
// This module holds the numbers the mesh and the evaluator must agree on.
//
// Frame: body-local (the unscaled frame of the rig, the same one the joint
// pivots live in). The character faces +Z and its right side is +X.
//   * M4_HAND   is the centre of the right fist (the pistol grip), so the
//               right arm is solved onto it. The mesh origin is not the grip:
//               it sits at the top of it, hence M4_GRIP below.
//   * M4_SUPPORT is the handguard grip in the rifle's local frame; the left
//               fist is placed exactly there, cupping the shell from below.
//   * M4_ORIENT  is the rifle's orientation in the body frame. The muzzle
//               points forward-left (a ready carry across the chest), which is
//               what keeps the gun clear of the belly and both hands in reach.
//   * M4_POLE_*  are the elbow hints for the IK, so the elbows bend outward and
//               down instead of flipping through the chest.
// ===========================================================================

// Right fist / pistol grip, body-local. Kept close to the chest and the
// centreline so both arms stay comfortably bent (no full extension) on wide
// rigs such as the king's fat shoulders.
export const M4_HAND = [0.18, 1.34, 0.6]

// Centre of the pistol grip in the rifle's local frame. The mesh origin sits
// at the top of the grip, so the prop is shifted by this much to bury the grip
// in the fist instead of floating above it.
export const M4_GRIP = [0, -0.13, -0.06]

// Left fist / handguard grip, in the rifle's local frame. The fist centre sits
// just under the handguard so the hand supports the shell from below and the
// rail/barrel stay visible above it.
export const M4_SUPPORT = [0, 0.13, 0.46]

// Ready-carry angles: muzzle ~70 deg to the character's left and a little down,
// with a small cant. Authored as a quaternion once, read by both the mesh and
// the IK.
export const M4_YAW = (-70 * Math.PI) / 180
export const M4_PITCH = (8 * Math.PI) / 180
export const M4_ROLL = (5 * Math.PI) / 180
export const M4_ORIENT = new Quaternion().setFromEuler(
  new Euler(M4_PITCH, M4_YAW, M4_ROLL, 'YXZ'),
)

export const M4_POLE_R = new Vector3(0.9, -1, -0.15)
export const M4_POLE_L = new Vector3(-0.8, -1, 0.45)

// ===========================================================================
// Shouldered aim (the "disparoM4" one-shot).
//
// The chibi arms are short, so a rifle pointing dead forward while pulled into
// the shoulder is out of reach: the gun is canted ~40 deg across the chest and
// the whole body blades to bring the muzzle back on the +Z axis. The head
// counter-yaws by the same amount so the character keeps looking down the
// barrel (and at the camera). The stock butt ends up in the front corner of the
// right pauldron (which hides it), as close to a shoulder pocket as these
// proportions allow.
//
//   * M4_AIM_HAND    right fist (pistol grip) just below and in front of the
//                    right shoulder. Pushing it forward is what keeps the butt
//                    from riding up into the deltoid: the stock tucks under the
//                    pauldron instead of poking through the top of the arm.
//   * M4_AIM_SUPPORT left fist on the rear of the handguard, close to the
//                    receiver so the left elbow keeps a bend on short arms.
//   * M4_BLADE       root yaw that turns the bladed stance into a forward shot.
// ===========================================================================
export const M4_AIM_HAND = [0.26, 1.43, 0.52]
// The handguard is gripped a hand's width ahead of the receiver, which still
// leaves the left elbow slightly bent on the short female arms.
export const M4_AIM_SUPPORT = [0, 0.13, 0.3]

export const M4_AIM_YAW = (-40 * Math.PI) / 180
// Positive pitch points the muzzle down (see M4_ORIENT), so a hair of negative
// pitch levels the bore instead of nosing it into the floor.
export const M4_AIM_PITCH = (-2 * Math.PI) / 180
export const M4_AIM_ROLL = 0
export const M4_AIM_ORIENT = new Quaternion().setFromEuler(
  new Euler(M4_AIM_PITCH, M4_AIM_YAW, M4_AIM_ROLL, 'YXZ'),
)

// Butt plate of the (collapsed) stock in the rifle's local frame. The recoil
// rotation pivots around this point, so the stock stays planted in the shoulder
// pocket while the muzzle climbs (see ../anim/pose.js).
export const M4_BUTT = [0, 0.26, -0.4]

// Root yaw of the bladed stance. It cancels most of the rifle's cross-body yaw
// so the muzzle still points nearly straight ahead, and the head turns back by
// the same amount to look down the barrel.
export const M4_BLADE = 0.6
export const M4_HEAD_YAW = -0.6
export const M4_HEAD_PITCH = 0.1

// Duration of the one-shot (raise -> burst -> lower) and the three trigger
// times inside it, in seconds. Both the live animator and the GLB baker read
// these, so the clip and the visible move always agree.
export const M4_SHOT_DURATION = 1.5
export const M4_SHOT_TIMES = [0.34, 0.58, 0.82]

// Recoil: the muzzle rises; the rotation pivots around the stock butt (M4_BUTT)
// so the stock never swings into the shoulder. Scaled by the shot pulse.
export const M4_RECOIL_RISE = 0.13

// How long the muzzle flash lives after each shot, in seconds. Long enough that
// a 30 fps sample always catches it, short enough not to read as a lamp.
export const M4_FLASH_TIME = 0.09
