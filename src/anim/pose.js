// ===========================================================================
// Pure pose evaluator for the procedural character animations.
//
// Given the character root, its named joints, a clock time "t", the one-shot
// progress "osU" and the per-mode blend "weights", it writes joint rotations
// (and the root transform) exactly as the interactive animator does. Shared by
// IdleAnimator.jsx (live playback) and the glTF baker (offline sampling), so a
// baked clip always matches what you see in the workshop.
// ===========================================================================
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { BOW_TIP_Y, BOW_STRING_Z, BOW_ARROW_X } from '../models/bowShape.js'
import {
  M4_HAND,
  M4_GRIP,
  M4_SUPPORT,
  M4_ORIENT,
  M4_POLE_R,
  M4_POLE_L,
  M4_AIM_HAND,
  M4_AIM_SUPPORT,
  M4_AIM_ORIENT,
  M4_BUTT,
  M4_BLADE,
  M4_HEAD_YAW,
  M4_HEAD_PITCH,
  M4_RECOIL_RISE,
  M4_SHOT_TIMES,
  M4_FLASH_TIME,
} from '../models/m4Shape.js'
import {
  RAIL_SHOT_TIME,
  RAIL_CHARGE_START,
  RAIL_CHARGE_FULL,
  RAIL_RECOIL_RISE,
  RAIL_FLASH_TIME,
  RAIL_FLASH_SCALE,
} from '../models/railgunShape.js'

// Base "sword guard" pose, layered under every animation.
const HOLD = {
  rightShoulder: -0.55,
  rightAdduct: 0.5,
  rightElbow: -0.65,
  leftShoulder: -0.15,
  leftAdduct: 0.15,
  leftElbow: -0.35,
}

// Rest pose of the relaxed walk: the same carry as the armed right arm, but
// hanging much lower, so the hands rest next to the hips instead of being
// held up in front of the chest.
const RELAX_ARM = {
  shoulder: -0.25,
  adduct: HOLD.rightAdduct,
  elbow: -0.2,
}

// The relaxed walk takes its steps a little quicker than the normal walk.
const RELAX_STEP = 1.15

// Tuning knobs of the running cycles. The knee fold decides how high the
// swing foot lifts (less fold = straighter leg but the foot starts to drag),
// the hip swing makes up for it with a longer stride, and the lean is how far
// the torso tips forward.
export const TUNE = {
  sprintKnee: 0.95,
  sprintHip: 0.9,
  sprintLean: 0.16,
  // the free (left) arm of the run with a weapon: it stays much calmer than
  // the full sprint pump, so the character does not flail with the empty hand
  sprintFreeArm: 0.3,
  sprintFreeElbow: -1.1,
  // Tuning of the golem's stomp walk (see the walkGolem block below).
  walkGolem: {
    // longer than half the cycle: the foot owns the ground a little past the
    // halfway point, which is what makes the steps read as heavy (short swing,
    // long carry, the body hanging on that one planted leg)
    stance: 0.6,
    stride: 0.34, // hip angle at contact / push-off (rad)
    drive: 0.42, // extra thigh swing at the top of the knee lift (rad)
    //             NOTE the rig convention: +hip swings the leg BACK, so the
    //             thigh going forward is a negative hip.
    fold: 0.08, // shin angle at the top of the swing (rad): a touch of toe-down
    //             shin hanging back so the raised knee LEADS the foot. It has
    //             to stay small: the giant's toe reaches 1.2 m ahead of the
    //             ankle, so a big fold would drag the toe through the floor.
    splay: 0.09, // thighs bow outward so the knee clears the hanging belly (rad)
    hunch: 0.13, // shoulders rolled forward, the arms dangling like a gorilla
    swing: 0.2, // how far the arms sway around that hanging rest (rad)
    armSplay: 0.07, // arms held off the hips so the swing clears the body (rad)
    elbow: -0.15, // forearm leans FORWARD off the elbow (a positive bend here
    //               swings the fist BACK: the rig has no elbow direction flip)
    sway: 0.18, // pelvis slid over the planted foot (same units as the root)
    roll: 0.02, // torso banking over the planted foot (rad)
    lean: 0.1, // constant forward lean of the mass (rad)
    squash: 0.022, // impact compression of the whole body
    speed: 3.6, // cycle speed (rad/s): slack, deliberate steps
  },
}

function signWave(phase, exp) {
  const s = Math.sin(phase)
  return Math.sign(s) * Math.pow(Math.abs(s), exp)
}

// Knee flexion for the locomotion cycles.
//
// The rigs have no ankle: the boot is welded to the shin, so a bent knee means
// a folded foot. If the knee folds while the leg is planted, the character
// lands on its toes and looks like it is tiptoeing. So the knee must stay
// STRAIGHT through the whole stance and only fold during the recovery swing.
//
// Phase map of the left leg (the right leg is half a cycle ahead):
//   contact (heel strike)  p = 3PI/2
//   mid stance (leg under)  p = 0
//   toe off                p = PI/2
//   mid swing (leg folded) p = PI
// The curve below is 0 at contact, toe-off and mid stance, and peaks at mid
// swing, so the leg reaches the ground extended and folds only to clear it.
function swingBend(phase) {
  const c = -Math.cos(phase)
  return c > 0 ? c * c : 0
}

// ---------------------------------------------------------------------------
// Ground lock
//
// The locomotion cycles used to fake the vertical motion with a hand-made bob
// (a constant lift plus a sine), which left the character hovering above the
// floor. Instead we measure where the boots actually are: the rig has no ankle
// joint, so the foot only touches the ground when the shin is vertical, and
// the body has to follow the legs down/up accordingly.
//
// footPoints() caches the contact corners of one boot in knee-local space and
// lowestFootY() returns the lowest boot point in the root's local space (root
// rotation and scale included). The root is then dropped so that point rests
// exactly on the floor: the character is always planted, never floating.
// ---------------------------------------------------------------------------
const footCache = new WeakMap()
const _v = new Vector3()
const _v2 = new Vector3()
const _rel = new Matrix4()

// ---------------------------------------------------------------------------
// Archery helpers
//
// The bow is a rigid prop: unlike a sword it cannot roll with the wrist or it
// would aim at the floor. So the bow hand is posed with a two-bone IK and the
// bow itself is then re-oriented in the character's frame, keeping the limbs
// vertical and the arrow on +Z no matter how the arm cocks.
//
// The elbow is a hinge (rotation.x only), so the IK solves the shoulder
// quaternion AND the elbow angle: the shoulder frame's local Z is built from the
// bend plane, which makes the hinge land exactly on the two-bone solution.
// ---------------------------------------------------------------------------
const ARM_Y = 1.86
const ARM_X = 0.64
const UPPER_ARM = 0.66
const FOREARM = 0.36
// Fist centres, in elbow-local space (same boxes as StandardBody's hands).
const FIST_L = [-0.04, -0.36, 0.02]
const FIST_R = [0.04, -0.36, 0.02]
// Bow-local frame: grip at the origin, the string is at -Z, the arrow leaves
// towards +Z. The anchor heights, the brace nock and the sideways arrow offset
// are shared with the mesh (see models/bowShape.js) so the drawn string always
// meets the limb tips.
const BOW_REST_Z = BOW_STRING_Z
const ARROW_X = BOW_ARROW_X
// A hair of cant and up-tilt: a dead-level bow looks mechanical.
const BOW_TILT = new Quaternion().setFromEuler(new Euler(-0.06, 0, 0.1))
// At rest the fist hangs just below the elbow and the sleeve box reaches down
// to the knuckles, so a bow gripped dead-centre has its upper limb and string
// running through the arm. Carry it the way a real archer walks: the grip sits
// in front of the fingers (root-space +Z) and the limbs cant forward, clear of
// the sleeve. Both fade out with the shot weight so "disparo" is untouched.
const BOW_CARRY_OFFSET = new Vector3(0, 0, 0.14)
const BOW_CARRY_TILT = new Quaternion().setFromEuler(new Euler(0.38, 0.08, 0.12))
const BOW_UNIT_Z = new Vector3(0, 0, 1)
const DOWN = new Vector3(0, -1, 0)

const _S = new Vector3()
const _d = new Vector3()
const _e = new Vector3()
const _u1 = new Vector3()
const _u2 = new Vector3()
const _c = new Vector3()
const _x = new Vector3()
const _ny = new Vector3()
const _E = new Vector3()
const _fistL = new Vector3()
const _armQ = new Quaternion()
const _elbQ = new Quaternion()
const _handQ = new Quaternion()
const _basis = new Matrix4()
const _ikL = { quat: new Quaternion(), elbow: 0 }
const _ikR = { quat: new Quaternion(), elbow: 0 }
const _gl = new Vector3()
const _nock = new Vector3()
const _nockFull = new Vector3()
const _target = new Vector3()
const _grip = new Vector3()
const _carryOff = new Vector3()
const _carryQ = new Quaternion()
const _rifleOff = new Vector3()
const _rifleGrip = new Vector3()
const _rifleFist = new Vector3()
const _rifleSupport = new Vector3()
// shouldered-aim scratch
const _m4Hand = new Vector3()
const _m4Support = new Vector3()
const _m4Quat = new Quaternion()
const _m4BaseQ = new Quaternion()
const _m4Recoil = new Quaternion()
const _m4GripLocal = new Vector3().fromArray(M4_GRIP)
const _m4ButtLocal = new Vector3().fromArray(M4_BUTT)
const _m4Butt = new Vector3()
const _m4Anchor = new Vector3()
const X_AXIS = new Vector3(1, 0, 0)
// Archer's marks, root-local (character faces +Z, left hand holds the bow).
//
// The cuirass is the hard limit here: the breastplate face is at z = 0.44, the
// collar band reaches x = +-0.44 at y ~ 1.99, and the helmet is a 1.25 m wide
// block. A full "string to the jaw" draw (45 cm) put the string hand *inside*
// the chest, so the draw is kept short and the whole shot is played out in
// front of the plate: grip at z ~ 0.86, string drawn back only until the nock
// is still clear of the breastplate (z ~ 0.62).
//
//   CARRY   bow hand hangs at the left hip, out past the flank (x <= -0.62)
//   RAISE   waypoint in front of the left pauldron: the hand goes AROUND the
//           plate instead of through it on the way up
//   AIM     extended bow arm, a little left of the centreline so the upper arm
//           crosses the plate edge instead of its face
const BOW_CARRY = new Vector3(-0.66, 0.98, 0.42)
const BOW_RAISE = new Vector3(-0.8, 1.86, 0.62)
const BOW_AIM = new Vector3(-0.1, 1.92, 0.85)
// draw hand: in front of the collarbone, below the string line
const DRAW_HANG = new Vector3(0.72, 1.25, 0.25)
const DRAW_LIFT = new Vector3(0.7, 1.55, 0.55)
const DRAW_RELEASE = new Vector3(0.72, 1.9, 0.55)
// Elbow hints. The bow elbow is pulled outboard/down so the upper arm leaves
// the shoulder outward; the draw elbow is kept LOW and FORWARD, in front of the
// breastplate, away from the skull and the collar.
const POLE_BOW = new Vector3(-0.6, -1, 0.2)
const POLE_DRAW = new Vector3(1, -0.8, 0.95)
// short draw: 0.115 m of string travel (from z 0.725 to z 0.61)
const DRAW_FULL = 0.115
// the fist grips the nock from below and a hair in front: the string enters the
// top of the hand instead of the hand sitting on the arrow line
const GRIP_DOWN = -0.12
const GRIP_FWD = 0.04

// Shot pulse: each trigger pulls the rifle back along the bore and kicks the
// muzzle up. `dt` is seconds since that trigger; negative = not fired yet.
// The 20 ms rise keeps the kick readable at 30 and 60 fps instead of aliasing
// in and out between two frames, and the 19 rad/s decay lets it settle before
// the next round in the burst (240 ms later).
function shotKick(dt) {
  if (dt < 0 || dt > 0.2) return 0
  return Math.min(1, dt / 0.02) * Math.exp(-dt * 19)
}

// Exponential-ish star that lives just long enough to be sampled once or twice.
function shotFlash(dt) {
  if (dt < 0 || dt > M4_FLASH_TIME) return 0
  return 1 - dt / M4_FLASH_TIME
}

// Railgun discharge: one heavy round instead of a burst. The muzzle climbs
// further and settles slower than the carbine (the gun is much heavier), so the
// kick gets its own curve but the same trigger semantics.
function railKick(dt) {
  if (dt < 0 || dt > 0.45) return 0
  return Math.min(1, dt / 0.03) * Math.exp(-dt * 7.5)
}

function railFlash(dt) {
  if (dt < 0 || dt > RAIL_FLASH_TIME) return 0
  return 1 - dt / RAIL_FLASH_TIME
}

// Capacitor spool-up for the railgun: 0 until the gun is up, a smooth ramp to
// full heat, a fast flicker on top, then an instant dump when the beam fires.
function railCharge(u) {
  if (u < RAIL_CHARGE_START || u >= RAIL_SHOT_TIME) return 0
  const k = Math.min(1, (u - RAIL_CHARGE_START) / (RAIL_CHARGE_FULL - RAIL_CHARGE_START))
  const ease = k * k * (3 - 2 * k)
  // a hair of instability so the coils read as live energy, not a lamp
  return ease * (0.92 + 0.08 * Math.sin(u * 47))
}

// Solve one arm so that the end of the forearm lands on `target` (root-local).
// `pole` is the direction the elbow wants to bulge toward (it is projected into
// the plane of the reach, so only the side matters). `origin` is the shoulder
// pivot in the same frame; rigs differ (standard 0.64, fat king 0.72, female
// 0.55 and lower), so it is read from the live joint instead of assumed.
function solveArm(side, target, pole, out, origin) {
  if (origin) _S.copy(origin)
  else _S.set(ARM_X * side, ARM_Y, 0)
  _d.subVectors(target, _S)
  let r = _d.length()
  // stay off the singular poses: dead straight and fully folded
  r = Math.min(UPPER_ARM + FOREARM - 0.02, Math.max(Math.abs(UPPER_ARM - FOREARM) + 0.14, r))
  _d.normalize()
  _e.copy(pole).addScaledVector(_d, -pole.dot(_d))
  if (_e.lengthSq() < 1e-6) _e.copy(DOWN)
  _e.normalize()

  const cosA = (UPPER_ARM * UPPER_ARM + r * r - FOREARM * FOREARM) / (2 * UPPER_ARM * r)
  const a = Math.acos(Math.min(1, Math.max(-1, cosA)))
  _u1.copy(_d).multiplyScalar(Math.cos(a)).addScaledVector(_e, Math.sin(a))
  _E.copy(_S).addScaledVector(_u1, UPPER_ARM)
  _u2.copy(_S).addScaledVector(_d, r).sub(_E).normalize()

  const beta = Math.acos(Math.min(1, Math.max(-1, _u1.dot(_u2))))
  const sb = Math.sin(beta)
  if (sb < 1e-4) {
    // straight arm: no bend plane, so just swing the arm onto the target
    out.quat.setFromUnitVectors(DOWN, _u1)
  } else {
    // local Z of the shoulder frame that makes rotation.x = beta reach _u2
    _c.copy(_u1).multiplyScalar(Math.cos(beta)).sub(_u2).divideScalar(sb)
    _ny.copy(_u1).multiplyScalar(-1)
    _x.copy(_ny).cross(_c)
    _basis.makeBasis(_x, _ny, _c)
    out.quat.setFromRotationMatrix(_basis)
  }
  out.elbow = beta
}

// Blend a solved arm over the pose already written on the joints.
function applyIK(arm, elbow, ik, w) {
  arm.quaternion.slerp(ik.quat, w)
  elbow.rotation.x += (ik.elbow - elbow.rotation.x) * w
}

// Exact fist position for the joints as they stand now, root-local.
function fistOf(side, arm, elbow, out) {
  _S.copy(arm.position)
  _armQ.copy(arm.quaternion)
  _elbQ.setFromEuler(elbow.rotation)
  _fistL.fromArray(side < 0 ? FIST_L : FIST_R)
  _fistL.applyQuaternion(_elbQ).add(_E.set(0, -UPPER_ARM, 0))
  _fistL.applyQuaternion(_armQ).add(_S)
  out.copy(_fistL)
}

// Stick the bow's grip in the left fist and keep the bow upright in the
// character's frame. The weapon node's parent rotates with arm + elbow, so the
// local quaternion that makes the bow stand still is the inverse of that chain.
//
// `carry` (0..1) blends in the walking hold: the grip moves forward of the
// knuckles and the limbs cant away from the sleeve. It is 0 while the shot clip
// owns the arm, so the drawn shot keeps the bare fist grip.
function placeBow(p, carry) {
  fistOf(-1, p.armL, p.elbowL, _grip)
  _armQ.copy(p.armL.quaternion)
  _elbQ.copy(p.elbowL.quaternion)
  _handQ.copy(_armQ).multiply(_elbQ).invert()
  // the offset is authored in root space (the character's forward), so it has to
  // be rotated into the hand frame before being added to the local position
  _carryOff.copy(BOW_CARRY_OFFSET).multiplyScalar(carry).applyQuaternion(_handQ)
  p.weapon.position.fromArray(FIST_L).add(_carryOff)
  _carryQ.copy(BOW_TILT).slerp(BOW_CARRY_TILT, carry)
  p.weapon.quaternion.copy(_handQ).multiply(_carryQ)
}

// Spread the two string halves from the tips to the nock, and park the arrow
// on the plate. zN is the nock's bow-local Z (negative: the string is behind
// the grip, and drawing pulls it further back).
function setBowString(p, zN) {
  const dz = zN - BOW_REST_Z
  _v.set(ARROW_X, -BOW_TIP_Y, dz)
  let len = _v.length()
  p.stringUp.quaternion.setFromUnitVectors(BOW_UNIT_Z, _v.divideScalar(len))
  p.stringUp.scale.set(1, 1, len)
  _v.set(ARROW_X, BOW_TIP_Y, dz)
  len = _v.length()
  p.stringDown.quaternion.setFromUnitVectors(BOW_UNIT_Z, _v.divideScalar(len))
  p.stringDown.scale.set(1, 1, len)
}

// ---------------------------------------------------------------------------
// Pauldron lames
//
// The lower plate of each pauldron is the only articulated piece of the
// cuirass: it is laced over the shoulder joint, so it has to follow the arm,
// but a real spaulder is not welded to the sleeve either - it hangs from the
// harness and only tips part of the way, which is what keeps the plate over the
// deltoid instead of sliding around to the front. So the lame copies the arm's
// DIRECTION (no wrist roll, no IK twist) at a fraction, capped at a small
// angle: the part that swings up disappears inside the cap, the lower edge
// articulates.
// ---------------------------------------------------------------------------
const PAULDRON_FOLLOW = 0.5
const PAULDRON_MAX = 0.3 // rad (~17 deg) of total tilt, however far the arm swings
const _pDir = new Vector3()
const _pQ = new Quaternion()
const _pId = new Quaternion()

function followPauldrons(p) {
  const pairs = [[p.pauldronL, p.armL], [p.pauldronR, p.armR]]
  for (const [node, arm] of pairs) {
    if (!node || !arm) continue
    _pDir.set(0, -1, 0).applyQuaternion(arm.quaternion)
    _pQ.setFromUnitVectors(DOWN, _pDir)
    const angle = 2 * Math.acos(Math.min(1, Math.abs(_pQ.w)))
    const k = angle > 1e-4 ? Math.min(PAULDRON_FOLLOW, PAULDRON_MAX / angle) : 0
    node.quaternion.copy(_pId.identity().slerp(_pQ, k))
  }
}

// Contact points of one boot, in knee-local space: every vertex of every box
// hanging off the knee. Cached, the geometry never changes.
//
// Geometry is merged per joint (see models/boxkit.js), so the bounding box of a
// mesh is NOT the shape of one box: once the knee folds, a bbox corner sticks
// out far past the stone and would lift the whole body off the floor. The real
// vertices are the only honest contact points.
function footPoints(knee) {
  const cached = footCache.get(knee)
  if (cached) return cached
  const pts = []
  knee.updateWorldMatrix(true, true)
  knee.traverse((o) => {
    // Ink shells sit a hair outside the boot; the ground lock must follow the
    // bone, not the outline, or the whole body floats by the ink width.
    if (o.userData?.outline) return
    const geom = o.geometry
    const pos = geom?.attributes?.position
    if (!pos) return
    // matrix of the mesh relative to the knee
    const chain = []
    let n = o
    while (n && n !== knee) {
      chain.push(n)
      n = n.parent
    }
    _rel.identity()
    for (let i = chain.length - 1; i >= 0; i--) _rel.multiply(chain[i].matrix)
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_rel)
      pts.push(_v.clone())
    }
  })
  footCache.set(knee, pts)
  return pts
}

// Lowest boot point in the root's local space (root rotation + scale applied).
// Returns Infinity for rigs without knees, which keeps the old bob-based
// behaviour for them (the standard rig, the Police Recruit, has knees).
function lowestFootY(g, p) {
  let minY = Infinity
  const legs = [[p.legL, p.kneeL], [p.legR, p.kneeR]]
  for (const [leg, knee] of legs) {
    if (!leg || !knee) continue
    const pts = footPoints(knee)
    if (!pts.length) continue
    leg.updateMatrix()
    knee.updateMatrix()
    for (const pt of pts) {
      _v.copy(pt).applyMatrix4(knee.matrix).applyMatrix4(leg.matrix)
      _v.multiply(g.scale)
      _v2.copy(_v).applyQuaternion(g.quaternion)
      if (_v2.y < minY) minY = _v2.y
    }
  }
  return minY
}

export function poseCharacter(g, p, t, osU, weights) {
  const {
    idle: wIdle,
    walk: wWalk,
    walkRelax: wWalkRelax,
    walkGolem: wWalkGolem,
    march: wMarch,
    sprint: wSprint,
    sprintArmed: wSprintArmed,
    attack: wAttack,
    thrust: wThrust,
    slash: wSlash,
    golpeGolem: wGolpeGolem,
    disparo: wDisparo,
    disparoM4: wDisparoM4,
    disparoRailgun: wDisparoRailgun,
  } = weights

    const walkPhase = t * 4.8
    const marchPhase = t * 3.0
    const sprintPhase = t * 8.5
    const golemPhase = t * TUNE.walkGolem.speed

    // reset root transforms (all modes write them)
    g.position.set(0, 0, 0)
    g.rotation.set(0, 0, 0)
    let scaleY = 1

    // joint accumulators; sign convention: +hip = leg forward, +knee = heel up
    let hipL = 0, hipR = 0, kneeL = 0, kneeR = 0
    let shL = 0, shR = 0, elbL = 0, elbR = 0
    let abL = 0, abR = 0
    let legZL = 0, legZR = 0
  let armZL = 0, armZR = 0
    let torsoPitch = 0, torsoTwist = 0
    let wristRoll = 0
    let headGX = 0, headGY = 0
    // fake vertical bob of the locomotion cycles; replaced by the real ground
    // lock at the end of this function when the rig has knees.
    let locoBob = 0

    // ---- idle ----
    if (wIdle > 0.001) {
      const breathe = Math.sin(t * 1.6) * 0.5 + 0.5
      g.position.y += Math.sin(t * 1.6) * 0.012 * wIdle
      scaleY += breathe * 0.012 * wIdle
      g.rotation.z += Math.sin(t * 0.8) * 0.012 * wIdle
      g.rotation.y += Math.sin(t * 0.5 + 1.0) * 0.05 * wIdle
    }

    // ---- walk / walkRelax ----
    // Both share the same legs, only the arms and the step rate differ:
    //   walk       â€” the classic walk, the free arm swings, the sword arm
    //                barely moves (so the blade stays steady in the hand).
    //   walkRelax  â€” the walk of the armed version, but for a character
    //                without a weapon: BOTH arms stay in the rest/carry shape
    //                of the armed right arm and only drift slightly. The
    //                steps are a little quicker.
    // The relaxed cycle runs on the same clock, only 15% faster, so switching
    // between both walks never pops.
    const walkCycle = (phase, w, armLw, armRw) => {
      const s = 0.62 * w
      hipL += signWave(phase, 0.72) * s
      hipR += signWave(phase + Math.PI, 0.72) * s
      // the knee only folds while the leg swings through (never while planted)
      kneeL += swingBend(phase) * 0.6 * w
      kneeR += swingBend(phase + Math.PI) * 0.6 * w
      locoBob += Math.abs(Math.sin(phase)) * 0.05 * w
      g.rotation.z += Math.sin(phase) * 0.045 * w
      g.rotation.y += Math.sin(phase) * 0.09 * w
      g.rotation.x += 0.06 * w
      shL += -signWave(phase, 0.72) * 0.5 * w * armLw
      shR += -signWave(phase + Math.PI, 0.72) * 0.5 * w * armRw
      elbL += Math.max(0, Math.sin(phase)) * 0.25 * w * armLw
      elbR += Math.max(0, Math.sin(phase + Math.PI)) * 0.25 * w * armRw
    }
    if (wWalk > 0.001) walkCycle(walkPhase, wWalk, 1, p.armed ? 0.35 : 1)
    if (wWalkRelax > 0.001) walkCycle(walkPhase * RELAX_STEP, wWalkRelax, 0.35, 0.35)

    // ---- march (military) ----
    if (wMarch > 0.001) {
      const s = 0.95 * wMarch // high knees
      hipL += signWave(marchPhase, 0.55) * s
      hipR += signWave(marchPhase + Math.PI, 0.55) * s
      // straight leg up front, the knee folds on the way forward and snaps
      // straight again for the plant
      kneeL += swingBend(marchPhase) * 0.45 * wMarch
      kneeR += swingBend(marchPhase + Math.PI) * 0.45 * wMarch
      // arms straight & stiff, opposite the leg
      shL += -signWave(marchPhase, 0.55) * 0.95 * wMarch
      shR += -signWave(marchPhase + Math.PI, 0.55) * 0.95 * wMarch
      locoBob += Math.abs(Math.sin(marchPhase)) * 0.06 * wMarch
      g.rotation.z += Math.sin(marchPhase) * 0.02 * wMarch
    }

    // ---- walkGolem (heavy stomp) ----
    // A giant does not stroll: every step is a commitment.
    //
    // One leg owns most of the cycle (TUNE.walkGolem.stance): the foot lands in
    // front, the whole mass rolls over it (pelvis slid over the planted foot,
    // torso banking onto it) and pushes off the toe; only then does the other
    // leg take its short, fast swing: knee driven up high, shin snapped
    // straight just before the plant, foot slamming down in front. On contact
    // the body compresses a touch (scaleY) and the head dips: that is what
    // sells the weight.
    //
    // The long arms cannot stay resting on the floor while the body drops (they
    // would sink into it), so both shoulders swing back to a lifted rest and the
    // arms sway around it, trailing the legs.
    if (wWalkGolem > 0.001) {
      const G = TUNE.walkGolem
      const smooth = (x) => {
        const c = x <= 0 ? 0 : x >= 1 ? 1 : x
        return c * c * (3 - 2 * c)
      }
      // One leg over its own cycle: u = 0 is the contact (foot forward), the
      // stance sweeps the leg back, the swing brings it forward again. The
      // Knee joint counter-rotates the shin so the stone slab of a foot stays
      // level instead of pivoting its long toe into the floor: knee = -hip
      // keeps the sole flat in both phases, which is also what lets the
      // ground lock hold the body at a steady height.
      const golemLeg = (u) => {
        if (u < G.stance) {
          const s = u / G.stance
          const a = -G.stride * Math.cos(Math.PI * s) // thigh: front -> back
          return { hip: a, knee: -a }
        }
        const x = (u - G.stance) / (1 - G.stance)
        // swing: the thigh is hauled forward (negative hip) and the knee
        // folds, so the foot is dragged up and ahead under the raised knee,
        // then everything extends to meet the ground again.
        const drive = Math.min(smooth(x / 0.5), 1 - smooth((x - 0.7) / 0.3))
        // reach: the foot points forward under the flexed knee (sole tilted
        // toe-down) and the tilt is gone before the slam, so it always lands
        // flat. Peaking early keeps the toe high while it is at its lowest.
        const reach = G.fold * Math.min(smooth(x / 0.3), 1 - smooth((x - 0.5) / 0.3))
        const hip = G.stride - 2 * G.stride * smooth(x) - G.drive * drive
        return { hip, knee: reach - hip }
      }
      const uL = (((golemPhase / (2 * Math.PI)) % 1) + 1) % 1
      const L = golemLeg(uL)
      const R = golemLeg((uL + 0.5) % 1)
      hipL += L.hip * wWalkGolem
      hipR += R.hip * wWalkGolem
      // bow the thighs outward so the swinging knee clears the hanging belly
      legZL += -G.splay * wWalkGolem
      legZR += G.splay * wWalkGolem
      kneeL += L.knee * wWalkGolem
      kneeR += R.knee * wWalkGolem

      // the mass commits to the planted foot: slid and banked over it, peaking
      // mid-stance (half a step either side of the contact)
      const weight = Math.cos(2 * Math.PI * (uL - G.stance / 2))
      g.position.x += -G.sway * weight * wWalkGolem
      g.rotation.z += G.roll * weight * wWalkGolem
      g.rotation.x += G.lean * wWalkGolem
      g.rotation.y += 0.05 * Math.sin(2 * Math.PI * uL) * wWalkGolem

      // impact: two contacts per cycle (u = 0 and 0.5). The pulse rises as the
      // foot comes down and decays right after it lands.
      const q = (uL * 2) % 1
      const d = q > 0.5 ? q - 1 : q
      const impact = Math.exp(-((d / 0.085) ** 2)) * wWalkGolem
      scaleY -= G.squash * impact

      // arms: hung off hunched shoulders, swinging like pendulums against the
      // legs, the knuckles grazing the floor and rising as the arm swings out.
      const armSwing = Math.cos(2 * Math.PI * uL)
      shL += (-G.hunch - G.swing * armSwing) * wWalkGolem + 0.04 * impact
      shR += (-G.hunch + G.swing * armSwing) * wWalkGolem + 0.04 * impact
      armZL -= G.armSplay * wWalkGolem
      armZR += G.armSplay * wWalkGolem
      elbL += (G.elbow - 0.06 * armSwing) * wWalkGolem
      elbR += (G.elbow + 0.06 * armSwing) * wWalkGolem

      headGX += 0.1 * impact - 0.02 * wWalkGolem
      headGY += 0.05 * Math.sin(2 * Math.PI * uL) * wWalkGolem
    }

    // ---- sprint ----
    if (wSprint > 0.001) {
      const s = TUNE.sprintHip * wSprint
      hipL += signWave(sprintPhase, 0.6) * s
      hipR += signWave(sprintPhase + Math.PI, 0.6) * s
      // the knee folds on the recovery swing (heel to glute) and stays
      // straight while the leg carries the body, so the foot lands flat
      // instead of on its toes. The fold is kept moderate so the leg reads
      // as straight instead of crumpled.
      kneeL += swingBend(sprintPhase) * TUNE.sprintKnee * wSprint
      kneeR += swingBend(sprintPhase + Math.PI) * TUNE.sprintKnee * wSprint
      // arms bent ~90Â° (elbow folds the forearm forward, toward the chest)
      shL += -signWave(sprintPhase, 0.6) * 1.0 * wSprint
      shR += -signWave(sprintPhase + Math.PI, 0.6) * 1.0 * wSprint
      elbL += -1.3 * wSprint
      elbR += -1.3 * wSprint
      // light forward lean, pelvis driven back under the body
      g.rotation.x += TUNE.sprintLean * wSprint
      g.position.z += 0.06 * wSprint
      locoBob += Math.abs(Math.sin(sprintPhase)) * 0.08 * wSprint
      g.rotation.z += Math.sin(sprintPhase) * 0.04 * wSprint
      g.rotation.y += Math.sin(sprintPhase) * 0.12 * wSprint
    }

    // ---- sprintArmed (run holding the sword) ----
    // Identical to sprint, except the sword arm (right) hardly swings: the
    // shoulder keeps only a faint motion and the elbow holds its carry angle
    // so the blade stays steady, while the free arm pumps as usual.
    if (wSprintArmed > 0.001) {
      const s = TUNE.sprintHip * wSprintArmed
      hipL += signWave(sprintPhase, 0.6) * s
      hipR += signWave(sprintPhase + Math.PI, 0.6) * s
      // same moderate knee fold as the plain sprint: the leg stays straight
      // while it carries the body and only folds on the recovery.
      kneeL += swingBend(sprintPhase) * TUNE.sprintKnee * wSprintArmed
      kneeR += swingBend(sprintPhase + Math.PI) * TUNE.sprintKnee * wSprintArmed
      // free (left) arm: it keeps the running bend but swings only a little,
      // so the empty hand stays calm next to the body
      shL += -signWave(sprintPhase, 0.6) * TUNE.sprintFreeArm * wSprintArmed
      elbL += TUNE.sprintFreeElbow * wSprintArmed
      // sword (right) arm: swings back so the blade points behind the body
      // (clear of the face), lifted a touch, held off the torso, barely moves.
      shR += (0.7 - signWave(sprintPhase + Math.PI, 0.6) * 0.08) * wSprintArmed
      elbR += -0.1 * wSprintArmed
      abR += 0.45 * wSprintArmed // push the sword hand away from the torso
      g.rotation.x += TUNE.sprintLean * wSprintArmed
      g.position.z += 0.06 * wSprintArmed
      locoBob += Math.abs(Math.sin(sprintPhase)) * 0.08 * wSprintArmed
      g.rotation.z += Math.sin(sprintPhase) * 0.04 * wSprintArmed
      g.rotation.y += Math.sin(sprintPhase) * 0.12 * wSprintArmed
    }

    // ---- attack / thrust / slash (single strikes) ----
    // Each move is its own full 5-beat sequence (anticipation -> accelerated
    // strike -> brief impact hold -> follow-through -> recovery), so the strikes
    // stay readable and distinct from each other.

    // ---- attack (diagonal power cut) ----
    // Five-beat sword attack: quick anticipation -> attack -> impact (with a
    // short hold) -> follow-through -> snappy recovery. Compact swing: the tip
    // sweeps a short coherding arc in front of the body, never through the legs
    // (verified with forward kinematics):
    //   tip path: [0.9,3.3,0.9] -> [-0.1,2.4,1.6] -> [-0.8,1.1,1.2] -> [-0.9,0.8,0.7]
    if (wAttack > 0.001) {
      const dur = 0.7

      // key poses (joint deltas over HOLD); torso/legs handled separately below
      const READY = { sh: 0, elb: 0, ab: 0 }
      const ANTIC = { sh: -0.6, elb: 0.2, ab: 0.6 } // blade up over right shoulder
      const IMPACT = { sh: 0.15, elb: 0.8, ab: 0 } // drive it forward at the foe
      const FOLLOW = { sh: 0.2, elb: 0.85, ab: -0.1 } // short forward push-through
      const lerp = (a, b, t) => a + (b - a) * t
      const mix = (P, Q, t) => ({ sh: lerp(P.sh, Q.sh, t), elb: lerp(P.elb, Q.elb, t), ab: lerp(P.ab, Q.ab, t) })
      // easing helpers (no constant velocity anywhere)
      const easeIn = (x) => x * x // accelerate
      const easeOut = (x) => 1 - (1 - x) * (1 - x) // decelerate
      const smooth = (x) => x * x * (3 - 2 * x)

      // beat boundaries as fractions of the total duration (snappy: short prep,
      // short swing, quick settle)
      const B_ANTIC = 0.2 // quick anticipation
      const B_STRIKE = 0.34 // fast attack (tip hits max speed just before impact)
      const B_HOLD = 0.42 // short impact hold
      const B_FOLLOW = 0.56 // short follow-through
      // remainder: quick recovery back to READY

      let pose = READY
      let torsoP = 0, torsoR = 0 // pitch / twist
      let knee = 0, step = 0
      let strike = 0 // 0..1 how "into the hit" we are (for fx)

      if (osU < B_ANTIC * dur) {
        // anticipation: ease in, lean back, wind the torso, load the legs
        const t = smooth(osU / (B_ANTIC * dur))
        pose = mix(READY, ANTIC, t)
        torsoP = 0.06 * t - 0.18 * t * t // slight back lean
        torsoR = 0.3 * t // torso winds up (weapon shoulder back)
        knee = 0.18 * t
        step = -0.04 * t // weight shifts back
      } else if (osU < B_STRIKE * dur) {
        // attack: accelerate hard from anticipation into the impact
        const x = (osU - B_ANTIC * dur) / ((B_STRIKE - B_ANTIC) * dur)
        const t = easeIn(x)
        pose = mix(ANTIC, IMPACT, t)
        torsoP = lerp(0.06 - 0.18, 0.16, t) // drive the torso forward (moderate)
        torsoR = lerp(0.3, -0.3, t) // unwind through the cut
        knee = lerp(0.18, 0.1, t)
        step = lerp(-0.04, 0.1, t) // step into it
        strike = x
      } else if (osU < B_HOLD * dur) {
        // impact hold: a brief visual pause right on contact (nothing freezes)
        pose = IMPACT
        torsoP = 0.16
        torsoR = -0.3
        knee = 0.1
        step = 0.1
        strike = 1
      } else if (osU < B_FOLLOW * dur) {
        // follow-through: the blade keeps travelling a little, decelerating
        const x = (osU - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur)
        const t = easeOut(x)
        pose = mix(IMPACT, FOLLOW, t)
        torsoP = lerp(0.16, 0.12, t)
        torsoR = lerp(-0.3, -0.35, t)
        knee = lerp(0.1, 0.13, t)
        step = lerp(0.1, 0.07, t)
        strike = 1 - x
      } else {
        // recovery: settle quickly back to a balanced guard
        const x = Math.min(1, (osU - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur))
        const t = smooth(x)
        pose = mix(FOLLOW, READY, t)
        torsoP = lerp(0.08, 0, t)
        torsoR = lerp(-0.35, 0, t)
        knee = lerp(0.13, 0, t)
        step = lerp(0.07, 0, t)
        strike = 0
      }

      shR += pose.sh * wAttack
      elbR += pose.elb * wAttack
      abR += pose.ab * wAttack
      torsoPitch += torsoP * wAttack
      torsoTwist += torsoR * wAttack
      kneeL += knee * wAttack
      kneeR += knee * wAttack
      // planted stance: front foot out during the drive, back foot braced
      hipL += (step * 0.6) * wAttack
      hipR += (-step * 0.4) * wAttack
      g.position.z += step * wAttack
      g.position.y += (-0.03 * (strike > 0.6 ? 1 : 0)) * wAttack // small dig-in on impact

      // ---- off-hand (left arm) ----
      // Acts as a counterweight to the torso rotation: it eases back a little on
      // the prep, then swings further back and out as the blade drives forward,
      // and settles fluidly back to the combat rest. The elbow stays bent the
      // whole time and the hand never crosses the back/torso/legs. Runs on a
      // slightly delayed clock so it trails the sword arm by a natural beat.
      const lag = dur * 0.06
      const osU2 = Math.max(0, osU - lag)
      const BACK_SLIGHT = { sh: 0.15, elb: -0.6, ab: 0.1 } // slight pull back
      const BACK_OUT = { sh: 0.4, elb: -0.8, ab: 0.5 } // further back & out (counterweight)
      const REST = { sh: 0, elb: 0, ab: 0 }
      let lpose = REST
      if (osU2 < B_ANTIC * dur) {
        lpose = mix(REST, BACK_SLIGHT, smooth(osU2 / (B_ANTIC * dur))) // prep: ease back
      } else if (osU2 < B_STRIKE * dur) {
        lpose = mix(BACK_SLIGHT, BACK_OUT, easeOut((osU2 - B_ANTIC * dur) / ((B_STRIKE - B_ANTIC) * dur)))
      } else if (osU2 < B_HOLD * dur) {
        lpose = BACK_OUT
      } else if (osU2 < B_FOLLOW * dur) {
        lpose = mix(BACK_OUT, BACK_SLIGHT, smooth((osU2 - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur)))
      } else {
        lpose = mix(BACK_SLIGHT, REST, smooth(Math.min(1, (osU2 - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur))))
      }
      shL += lpose.sh * wAttack
      elbL += lpose.elb * wAttack
      abL += lpose.ab * wAttack
    }

    // ---- thrust (fencing lunge) ----
    // A precise fencing thrust, NOT a cut or a wide arc. From an en-garde stance
    // (body angled, knees bent, blade aimed at the foe) the arm extends FIRST
    // and the front foot/hip/torso drive in immediately after, so the body
    // follows the point. The tip travels a dead-straight line down the body's
    // axis (x = const), then a short hold at full extension (elbow unlocked),
    // then a quick, balanced recovery. Verified by forward kinematics:
    //   tip path: [0.7,1.7,1.9] -> [0.7,0.8,1.8]  (x constant -> straight)
    if (wThrust > 0.001) {
      const dur = 0.6

      const READY = { sh: 0, elb: 0, ab: 0 }
      const GUARD = { sh: 0.2, elb: 0.55, ab: 0.5 } // en garde, tip aimed forward
      const EXTEND = { sh: 0.5, elb: 0.65, ab: 0.5 } // straight, horizontal point at the foe
      const OVEREXT = { sh: 0.5, elb: 0.78, ab: 0.5 } // drives the point through, dead level
      const lerp = (a, b, t) => a + (b - a) * t
      const mix = (P, Q, t) => ({ sh: lerp(P.sh, Q.sh, t), elb: lerp(P.elb, Q.elb, t), ab: lerp(P.ab, Q.ab, t) })
      const easeIn = (x) => x * x // explosive acceleration
      const easeOut = (x) => 1 - (1 - x) * (1 - x)
      const smooth = (x) => x * x * (3 - 2 * x)

      const B_GUARD = 0.22 // brief settle into en garde
      const B_EXTEND = 0.36 // explosive extension of the point
      const B_HOLD = 0.48 // short natural pause at full extension
      const B_FOLLOW = 0.6 // begin retract
      // remainder: fast, balanced recovery

      let pose = READY
      let torsoP = 0, torsoR = 0
      let knee = 0, step = 0, hipDrive = 0
      let armLead = 0 // 0..1 arm extension (leads the body slightly)

      if (osU < B_GUARD * dur) {
        // preparation: drop into an en-garde, weight settling back onto the rear
        const t = smooth(osU / (B_GUARD * dur))
        pose = mix(READY, GUARD, t)
        torsoP = -0.08 * t // slight back lean
        torsoR = 0.16 * t // torso turns to profile (shoulder leads)
        knee = 0.34 * t // knees flex, loading the lunge
        step = -0.03 * t
        hipDrive = 0
        armLead = 0.15 * t // arm already set, tip on target
      } else if (osU < B_EXTEND * dur) {
        // explosive thrust: arm snaps nearly straight while foot/hip/torso drive
        const x = (osU - B_GUARD * dur) / ((B_EXTEND - B_GUARD) * dur)
        const t = easeIn(x)
        pose = mix(GUARD, EXTEND, t)
        torsoP = lerp(-0.08, 0.14, t) // torso leans into the thrust (level, not diving)
        torsoR = lerp(0.16, -0.04, t) // squares to target
        knee = lerp(0.34, 0.16, t)
        step = lerp(-0.03, 0.18, t) // front foot lunges out (explosive, from rear leg)
        hipDrive = t
        armLead = lerp(0.15, 1, Math.sqrt(x)) // arm leads the body (fully out early)
      } else if (osU < B_HOLD * dur) {
        // impact: hold with the blade driven through the enemy
        pose = EXTEND
        torsoP = 0.14
        torsoR = -0.04
        knee = 0.16
        step = 0.18
        hipDrive = 1
        armLead = 1
      } else if (osU < B_FOLLOW * dur) {
        // settle a hair further (decelerating, no hyperextension)
        const x = (osU - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur)
        const t = easeOut(x)
        pose = mix(EXTEND, OVEREXT, t)
        torsoP = lerp(0.14, 0.12, t)
        torsoR = -0.04
        knee = lerp(0.16, 0.18, t)
        step = 0.18
        hipDrive = 1
        armLead = 1
      } else {
        // recovery: snap the blade back along its path to guard, rebalance fast
        const x = Math.min(1, (osU - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur))
        const t = smooth(x)
        pose = mix(OVEREXT, READY, t)
        torsoP = lerp(0.08, 0, t)
        torsoR = lerp(-0.04, 0, t)
        knee = lerp(0.18, 0, t)
        step = lerp(0.18, 0, t)
        hipDrive = 1 - t
        armLead = 1 - t
      }

      shR += pose.sh * wThrust
      elbR += pose.elb * wThrust
      abR += pose.ab * wThrust
      torsoPitch += torsoP * wThrust
      torsoTwist += torsoR * wThrust
      // legs: front (left) knee deeply flexed into the lunge, rear leg drives.
      // The arm leads (armLead) so the foot follows the point by a beat.
      const stepLead = step * (0.55 + 0.45 * armLead)
      kneeL += knee * wThrust
      kneeR += knee * 0.35 * wThrust
      hipL += (stepLead * 0.95) * wThrust
      hipR += (-stepLead * 0.5) * wThrust
      g.position.z += stepLead * wThrust
      g.position.y += -0.045 * hipDrive * wThrust // sink on the lunge

      // counterweight free arm: swept back to balance the lunge, no rigidity
      const lag = dur * 0.05
      const osU2 = Math.max(0, osU - lag)
      const WIND = { sh: 0.1, elb: -0.5, ab: 0.1 }
      const BACK = { sh: 0.5, elb: -0.85, ab: 0.4 }
      const REST = { sh: 0, elb: 0, ab: 0 }
      let lpose = REST
      if (osU2 < B_GUARD * dur) {
        lpose = mix(REST, WIND, smooth(osU2 / (B_GUARD * dur)))
      } else if (osU2 < B_EXTEND * dur) {
        lpose = mix(WIND, BACK, easeOut((osU2 - B_GUARD * dur) / ((B_EXTEND - B_GUARD) * dur)))
      } else if (osU2 < B_HOLD * dur) {
        lpose = BACK
      } else if (osU2 < B_FOLLOW * dur) {
        lpose = mix(BACK, WIND, smooth((osU2 - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur)))
      } else {
        lpose = mix(WIND, REST, smooth(Math.min(1, (osU2 - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur))))
      }
      shL += lpose.sh * wThrust
      elbL += lpose.elb * wThrust
      abL += lpose.ab * wThrust
    }

    // ---- slash (lateral cutting arc) ----
    // A real diagonal cut, distinct from the forward attack: the blade is cocked
    // back to the RIGHT with a bent elbow, then sweeps a compact diagonal arc
    // across the front to the LEFT, staying at chest/head height so it never
    // crosses the body or legs. Same 5-beat structure (fast prep -> accelerated
    // strike -> brief impact hold -> decelerating follow-through -> fluid
    // recovery). Tip path verified by forward kinematics:
    //   [1.6,2.9,0.7] -> [0.3,2.7,1.4] -> [-0.4,2.3,1.4] -> [-0.9,1.9,0.8]
    if (wSlash > 0.001) {
      const dur = 0.72

      const READY = { sh: 0, elb: 0, ab: 0 }
      const ANTIC = { sh: -0.35, elb: 0, ab: 1.1 } // cocked back to the right
      const IMPACT = { sh: -0.05, elb: 0.35, ab: -0.15 } // cutting across, diagonal
      const FOLLOW = { sh: 0.05, elb: 0.3, ab: -0.7 } // swept through to the left
      const lerp = (a, b, t) => a + (b - a) * t
      const mix = (P, Q, t) => ({ sh: lerp(P.sh, Q.sh, t), elb: lerp(P.elb, Q.elb, t), ab: lerp(P.ab, Q.ab, t) })
      const easeIn = (x) => x * x
      const easeOut = (x) => 1 - (1 - x) * (1 - x)
      const smooth = (x) => x * x * (3 - 2 * x)

      const B_ANTIC = 0.22
      const B_STRIKE = 0.38 // fast cut (max speed right before impact)
      const B_HOLD = 0.46
      const B_FOLLOW = 0.62
      // remainder: fluid recovery back to READY

      let pose = READY
      let torsoP = 0, torsoR = 0
      let knee = 0, step = 0

      if (osU < B_ANTIC * dur) {
        // preparation: cock the blade back-right, wind the torso, load the legs
        const t = smooth(osU / (B_ANTIC * dur))
        pose = mix(READY, ANTIC, t)
        torsoP = 0.05 * t
        torsoR = 0.35 * t // wound to the right (weapon side back)
        knee = 0.16 * t
        step = -0.03 * t
      } else if (osU < B_STRIKE * dur) {
        // cut: accelerate from the cocked pose through the diagonal arc
        const x = (osU - B_ANTIC * dur) / ((B_STRIKE - B_ANTIC) * dur)
        const t = easeIn(x)
        pose = mix(ANTIC, IMPACT, t)
        torsoP = lerp(0.05, 0.12, t)
        torsoR = lerp(0.35, -0.35, t) // unwind through the sweep (larger twist than attack)
        knee = lerp(0.16, 0.1, t)
        step = lerp(-0.03, 0.09, t)
      } else if (osU < B_HOLD * dur) {
        // brief impact: maximum sharpness moment
        pose = IMPACT
        torsoP = 0.12
        torsoR = -0.35
        knee = 0.1
        step = 0.09
      } else if (osU < B_FOLLOW * dur) {
        // follow-through: blade keeps travelling left, decelerating
        const x = (osU - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur)
        const t = easeOut(x)
        pose = mix(IMPACT, FOLLOW, t)
        torsoP = lerp(0.12, 0.1, t)
        torsoR = lerp(-0.35, -0.42, t)
        knee = lerp(0.1, 0.12, t)
        step = lerp(0.09, 0.06, t)
      } else {
        // recovery: fluid, controlled return to combat stance
        const x = Math.min(1, (osU - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur))
        const t = smooth(x)
        pose = mix(FOLLOW, READY, t)
        torsoP = lerp(0.1, 0, t)
        torsoR = lerp(-0.42, 0, t)
        knee = lerp(0.12, 0, t)
        step = lerp(0.06, 0, t)
      }

      shR += pose.sh * wSlash
      elbR += pose.elb * wSlash
      abR += pose.ab * wSlash
      torsoPitch += torsoP * wSlash
      torsoTwist += torsoR * wSlash
      kneeL += knee * wSlash
      kneeR += knee * wSlash
      hipL += (step * 0.6) * wSlash
      hipR += (-step * 0.4) * wSlash
      g.position.z += step * wSlash
      g.rotation.z += 0.06 * torsoR * wSlash // subtle banking into the cut

      // counterweight free arm: eases slightly back on the prep, then drives
      // further back/out through the cut to balance the torso twist, and settles
      // fluidly. Elbow stays bent throughout.
      const lag = dur * 0.06
      const osU2 = Math.max(0, osU - lag)
      const BACK_SLIGHT = { sh: 0.12, elb: -0.55, ab: 0.1 }
      const BACK_OUT = { sh: 0.35, elb: -0.75, ab: 0.45 }
      const REST = { sh: 0, elb: 0, ab: 0 }
      let lpose = REST
      if (osU2 < B_ANTIC * dur) {
        lpose = mix(REST, BACK_SLIGHT, smooth(osU2 / (B_ANTIC * dur)))
      } else if (osU2 < B_STRIKE * dur) {
        lpose = mix(BACK_SLIGHT, BACK_OUT, easeOut((osU2 - B_ANTIC * dur) / ((B_STRIKE - B_ANTIC) * dur)))
      } else if (osU2 < B_HOLD * dur) {
        lpose = BACK_OUT
      } else if (osU2 < B_FOLLOW * dur) {
        lpose = mix(BACK_OUT, BACK_SLIGHT, smooth((osU2 - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur)))
      } else {
        lpose = mix(BACK_SLIGHT, REST, smooth(Math.min(1, (osU2 - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur))))
      }
      shL += lpose.sh * wSlash
      elbL += lpose.elb * wSlash
      abL += lpose.ab * wSlash
    }

    // ---- golpeGolem (double-fist overhead smash) ----
    // Short wind-up with both stone fists hauled up over the head, then a very
    // fast drop: the shoulders snap down and forward, the knees fold and the
    // whole mass lands on the fists. No elbow ever bends backwards (the rig's
    // positive elbow throws the fist back), so the wind-up keeps them open.
    if (wGolpeGolem > 0.001) {
      const dur = 0.62
      const lerp = (a, b, t) => a + (b - a) * t
      const smooth = (x) => x * x * (3 - 2 * x)
      const easeIn = (x) => x * x
      const easeOut = (x) => 1 - (1 - x) * (1 - x)

      const GUARD = { sh: -0.15, elb: -0.15, ab: 0 }
      const WIND = { sh: -2.1, elb: -0.45, ab: 0.1 } // fists up over the head
      const HIT = { sh: -0.72, elb: -0.1, ab: 0 } // driven down in front
      const SETTLE = { sh: -0.4, elb: -0.22, ab: 0 }
      const mix = (P, Q, t) => ({
        sh: lerp(P.sh, Q.sh, t),
        elb: lerp(P.elb, Q.elb, t),
        ab: lerp(P.ab, Q.ab, t),
      })

      const B_ANTIC = 0.22
      const B_HIT = 0.38 // the drop is the fast part
      const B_HOLD = 0.46
      const B_FOLLOW = 0.66

      let pose = GUARD
      let torsoP = 0
      // vertical compression of the mass. No knee bend on the hit: the rig has
      // no ankle, so folding the knee would just dig the toe into the floor.
      let dump = 0
      let step = 0
      if (osU < B_ANTIC * dur) {
        // wind-up: haul the fists up, the body rises and rocks back
        const t = easeOut(osU / (B_ANTIC * dur))
        pose = mix(GUARD, WIND, t)
        torsoP = lerp(0, -0.06, t)
        dump = lerp(0, -0.015, t)
        step = lerp(0, -0.05, t)
      } else if (osU < B_HIT * dur) {
        // the strike: accelerate down into the ground
        const t = easeIn((osU - B_ANTIC * dur) / ((B_HIT - B_ANTIC) * dur))
        pose = mix(WIND, HIT, t)
        torsoP = lerp(-0.06, 0.13, t)
        dump = lerp(-0.015, 0.075, t)
        step = lerp(-0.05, 0.22, t)
      } else if (osU < B_HOLD * dur) {
        // impact: the mass settles onto the fists
        pose = HIT
        torsoP = 0.13
        dump = 0.065
        step = 0.22
      } else if (osU < B_FOLLOW * dur) {
        const t = easeOut((osU - B_HOLD * dur) / ((B_FOLLOW - B_HOLD) * dur))
        pose = mix(HIT, SETTLE, t)
        torsoP = lerp(0.13, 0.08, t)
        dump = lerp(0.075, 0.035, t)
        step = lerp(0.22, 0.1, t)
      } else {
        // recovery: back to the guard so the mode can blend out
        const t = smooth(Math.min(1, (osU - B_FOLLOW * dur) / ((1 - B_FOLLOW) * dur)))
        pose = mix(SETTLE, GUARD, t)
        torsoP = lerp(0.08, 0, t)
        dump = lerp(0.035, 0, t)
        step = lerp(0.1, 0, t)
      }

      shL += pose.sh * wGolpeGolem
      shR += pose.sh * wGolpeGolem
      elbL += pose.elb * wGolpeGolem
      elbR += pose.elb * wGolpeGolem
      abL += pose.ab * wGolpeGolem
      abR += pose.ab * wGolpeGolem
      torsoPitch += torsoP * wGolpeGolem
      scaleY -= dump * wGolpeGolem
      g.position.z += step * wGolpeGolem
    }


    // apply joints
    //
    // Arm base shape: the "carry" rest pose. A model that holds a weapon takes
    // the light carry on the left arm and the sword carry on the right; the
    // relaxed walk puts BOTH arms in a lower version of that sword carry,
    // with or without a weapon in the hand.
    const bow = !!p.bow && !!p.weapon
    // The M4 and the railgun share the two-handed rig: both are long guns, so
    // the same reach, poles and aim anchors drive them.
    const rifle = !!p.rifle && !!p.weapon
    const railgun = !!p.railgun && !!p.weapon
    const longGun = rifle || railgun
    const a = p.armed && !bow && !longGun ? 1 : 0
    const rw = Math.min(1, wWalkRelax)
    // with a bow the right hand is the free hand: it hangs at rest instead of
    // carrying an invisible sword, until the shot clip raises it to the string
    const rwR = bow ? 1 : rw
    const carryR = Math.max(a, rwR)
    const shBaseL = HOLD.leftShoulder * a * (1 - rw) + RELAX_ARM.shoulder * rw
    const adBaseL = HOLD.leftAdduct * a * (1 - rw) + RELAX_ARM.adduct * rw
    const elBaseL = HOLD.leftElbow * a * (1 - rw) + RELAX_ARM.elbow * rw
    const shBaseR = HOLD.rightShoulder * carryR * (1 - rwR) + RELAX_ARM.shoulder * rwR
    const adBaseR = HOLD.rightAdduct * carryR * (1 - rwR) + RELAX_ARM.adduct * rwR
    const elBaseR = HOLD.rightElbow * carryR * (1 - rwR) + RELAX_ARM.elbow * rwR
    if (p.legL) { p.legL.rotation.x = hipL; p.legL.rotation.z = legZL }
    if (p.legR) { p.legR.rotation.x = hipR; p.legR.rotation.z = legZR }
    if (p.kneeL) p.kneeL.rotation.x = kneeL
    if (p.kneeR) p.kneeR.rotation.x = kneeR
    if (p.armL) {
      p.armL.rotation.x = shL + shBaseL
      p.armL.rotation.y = adBaseL + abL
      p.armL.rotation.z = armZL
    }
    if (p.armR) {
      p.armR.rotation.x = shR + shBaseR
      p.armR.rotation.y = -adBaseR + abR
      p.armR.rotation.z = armZR
    }
    if (p.elbowL) p.elbowL.rotation.x = elbL + elBaseL
    if (p.elbowR) p.elbowR.rotation.x = elbR + elBaseR
    if (p.weapon && !bow && !longGun) p.weapon.rotation.z = wristRoll // wrist flick rides on the blade

    g.rotation.x += torsoPitch
    g.rotation.y += torsoTwist
    g.scale.y = scaleY

    // ---- head ----
    if (p.head) {
      let hy = Math.sin(t * 0.6 + 2.0) * 0.10 * wIdle
      let hx = Math.sin(t * 1.1) * 0.02 * wIdle
      hy += -Math.sin(walkPhase) * 0.05 * wWalk
      hx += Math.sin(walkPhase * 2) * 0.02 * wWalk
      hy += -Math.sin(walkPhase * RELAX_STEP) * 0.05 * wWalkRelax
      hx += Math.sin(walkPhase * RELAX_STEP * 2) * 0.02 * wWalkRelax
      hx += -0.03 * wMarch
      hx += 0.12 * wSprint // head tips forward, following the run
      hx += headGX
      hy += headGY
      p.head.rotation.y = hy
      p.head.rotation.x = hx
    }

    // ---- archery: the bow in the fist and the "disparo" one-shot ----
    // A bow is held vertically, not swung: the pose is authored on IK targets
    // (bow hand, draw hand) and the bow node is counter-rotated every frame so
    // the limbs stay upright and the arrow always leaves along the aim +Z.
    // Full beat sequence, ~1.1 s:
    //   raise -> grab -> draw -> hold -> loose -> follow-through -> carry.
    // The body (arms, stance) of "disparo" also bakes without a bow so the GLB
    // always ships that clip; string/arrow tracks only exist when a bow is on.
    const canArms = p.armL && p.elbowL && p.armR && p.elbowR
    const canBow = canArms && p.bow && p.weapon && p.stringUp && p.stringDown
    // A long gun keeps both hands on it: the archery block must never run
    // (even with the bow's "disparo" selected) while one is equipped.
    if (!longGun && (canBow || (wDisparo > 0.001 && canArms))) {
      let draw = 0
      let arrowZ = BOW_REST_Z
      let arrowScale = 0

      // The bow arm is ALWAYS solved when a bow is in hand: at rest it hangs at
      // the side with the bow vertical, and the shot clip layers the aim on top.
      if (canBow) {
        solveArm(-1, BOW_CARRY, POLE_BOW, _ikL, p.armL.position)
        applyIK(p.armL, p.elbowL, _ikL, 1)
      }

      if (wDisparo > 0.001) {
        const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
        const smooth = (x) => x * x * (3 - 2 * x)
        const u = Math.min(1.1, osU)

        const aim = smooth(clamp01(u / 0.26))
        const settle = smooth(clamp01((u - 0.16) / 0.14))
        const pull = smooth(clamp01((u - 0.3) / 0.22))
        const lift = smooth(clamp01((u - 0.18) / 0.07))
        const grab = smooth(clamp01((u - 0.24) / 0.08))
        const follow = smooth(clamp01((u - 0.66) / 0.16))
        const recover = smooth(clamp01((u - 0.94) / 0.16))
        const stance = aim * (1 - recover)

        // draw length: pull to the jaw, hold a beat, snap back on the loose
        draw = DRAW_FULL * pull
        if (u > 0.66) draw *= 1 - smooth(clamp01((u - 0.66) / 0.05))

        // bow hand: hip -> waypoint in front of the left pauldron -> aim, so the
        // hand goes around the breastplate instead of through it, then back down
        _gl.copy(BOW_CARRY).lerp(BOW_RAISE, aim).lerp(BOW_AIM, settle).lerp(BOW_CARRY, recover)
        solveArm(-1, _gl, POLE_BOW, _ikL, p.armL.position)
        applyIK(p.armL, p.elbowL, _ikL, wDisparo)
        fistOf(-1, p.armL, p.elbowL, _grip)

        // draw hand: reach the string, pull it in, fly off, recover. The fist
        // sits below the nock and a hair in front, so the string enters the top
        // of the hand (and the hand clears the breastplate).
        if (u < 0.66) {
          _nock.set(ARROW_X, GRIP_DOWN, BOW_REST_Z - draw + GRIP_FWD).applyQuaternion(BOW_TILT).add(_grip)
          _target.copy(DRAW_HANG).lerp(DRAW_LIFT, lift).lerp(_nock, grab)
        } else {
          _nockFull.set(ARROW_X, GRIP_DOWN, BOW_REST_Z - DRAW_FULL + GRIP_FWD).applyQuaternion(BOW_TILT).add(_grip)
          _target.copy(_nockFull).lerp(DRAW_RELEASE, follow).lerp(DRAW_HANG, recover)
        }
        solveArm(1, _target, POLE_DRAW, _ikR, p.armR.position)
        applyIK(p.armR, p.elbowR, _ikR, wDisparo)

        // weight settles into the stance; the torso leans in and the head aims.
        // No root yaw: the arrow has to leave along the character's +Z.
        if (p.legL) p.legL.rotation.x += 0.09 * stance
        if (p.legR) p.legR.rotation.x += 0.09 * stance
        g.rotation.x += 0.035 * stance * wDisparo
        if (p.head) {
          p.head.rotation.y += -0.05 * stance * wDisparo
          p.head.rotation.x += 0.02 * stance * wDisparo
        }

        // arrow: fades in on the string as the draw starts (at brace the shaft
        // would sit inside the grip), then flies away with the loose
        if (u < 0.3) {
          arrowScale = 0
        } else if (u < 0.66) {
          arrowZ = BOW_REST_Z - draw
          arrowScale = smooth(clamp01((u - 0.3) / 0.08))
        } else {
          arrowZ = BOW_REST_Z - DRAW_FULL + (u - 0.66) * 8
          arrowScale = 1 - smooth(clamp01((u - 0.86) / 0.16))
        }
      }

      if (canBow) {
        placeBow(p, 1 - wDisparo)
        setBowString(p, BOW_REST_Z - draw)
        if (p.arrow) {
          p.arrow.position.set(ARROW_X, 0, arrowZ)
          p.arrow.scale.setScalar(arrowScale)
        }
      }
    }

    // ---- long gun: two-handed carry and the firing clips ----
    // The M4 and the railgun hang from the right fist, but they are two-handed
    // props: the right arm is IK-solved onto the pistol grip, the gun is
    // counter-rotated so it keeps the authored body-frame orientation, and the
    // left fist is then solved onto the handguard. The left target is derived
    // from the grip the right fist ACTUALLY reached (not the requested one), so
    // both hands stay on the gun even when the reach is clamped on a short or
    // wide rig.
    //
    // "disparoM4" adds a shouldered aim on top: raise the carbine across the
    // chest (0 -> 0.22 s), fire a three-round burst (0.34 / 0.58 / 0.82 s) with
    // recoil and a muzzle flash, then lower it back to the carry
    // (1.15 -> 1.45 s). Every difference is a single blend factor between the
    // carry numbers and the aim numbers, so the same code drives the live view
    // and the baked clip.
    //
    // "disparoRailgun" reuses the same rig and aim anchors, but it is a heavy
    // single shot: the gun comes up slower, the coils charge with a growing
    // glow, one beam leaves at 1.2 s with a heavier kick, and the weapon is
    // lowered once the capacitor has dumped (see ./railgunShape.js).
    if (canArms && longGun) {
      const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
      const smooth = (x) => x * x * (3 - 2 * x)

      const raise = smooth(clamp01(osU / (railgun ? 0.38 : 0.22)))
      const lower = smooth(
        clamp01((osU - (railgun ? 1.5 : 1.15)) / (railgun ? 0.45 : 0.3)),
      )
      // The mode weight also gates the aim: it is 0 until the animator has
      // entered the mode, and it eases out if the mode is interrupted.
      const gunW = railgun ? wDisparoRailgun : wDisparoM4
      const aim = raise * (1 - lower) * Math.min(1, gunW * 3)

      // Base orientation for this frame: carry -> aim. Recoil is applied in the
      // gun's own frame afterwards, so the muzzle rise always kicks around the
      // bore's X axis no matter how the body is bladed.
      _m4BaseQ.copy(M4_ORIENT).slerp(M4_AIM_ORIENT, aim)
      _m4Quat.copy(_m4BaseQ)

      let kick = 0
      let flash = 0
      let charge = 0
      if (aim > 0.001) {
        if (railgun) {
          const dt = osU - RAIL_SHOT_TIME
          kick = railKick(dt)
          flash = railFlash(dt)
          charge = railCharge(osU)
        } else {
          for (let i = 0; i < M4_SHOT_TIMES.length; i++) {
            const dt = osU - M4_SHOT_TIMES[i]
            kick = Math.max(kick, shotKick(dt))
            flash = Math.max(flash, shotFlash(dt))
          }
        }
        if (kick > 0) {
          _m4Recoil.setFromAxisAngle(X_AXIS, -(railgun ? RAIL_RECOIL_RISE : M4_RECOIL_RISE) * kick)
          _m4Quat.multiply(_m4Recoil)
        }
      }

      // Right fist: carry point -> aim point. The kick pivots the rifle around
      // the stock butt instead of the grip: a shouldered gun rotates in the
      // shoulder pocket, so the stock stays put and the muzzle climbs. Rotating
      // around the grip would swing the butt down into the pauldron.
      _rifleGrip.fromArray(M4_HAND).lerp(_m4Hand.fromArray(M4_AIM_HAND), aim)
      if (kick > 0.0001) {
        _m4Butt.subVectors(_m4ButtLocal, _m4GripLocal).applyQuaternion(_m4BaseQ)
        _m4Anchor.copy(_rifleGrip).add(_m4Butt)
        _m4Butt.subVectors(_m4ButtLocal, _m4GripLocal).applyQuaternion(_m4Quat)
        _rifleGrip.copy(_m4Anchor).sub(_m4Butt)
      }
      solveArm(1, _rifleGrip, M4_POLE_R, _ikR, p.armR.position)
      applyIK(p.armR, p.elbowR, _ikR, 1)

      fistOf(1, p.armR, p.elbowR, _rifleFist)
      _armQ.copy(p.armR.quaternion)
      _elbQ.copy(p.elbowR.quaternion)
      _handQ.copy(_armQ).multiply(_elbQ).invert()
      // The mesh origin sits at the top of the grip; shift along the rifle's
      // own up/back so the grip box is buried in the fist.
      _rifleOff.fromArray(M4_GRIP).applyQuaternion(_m4Quat).negate().applyQuaternion(_handQ)
      p.weapon.position.fromArray(FIST_R).add(_rifleOff)
      p.weapon.quaternion.copy(_handQ).multiply(_m4Quat)

      // handguard grip in the body frame: fist + (support - grip) rotated by
      // the rifle's CURRENT orientation (recoil included), so the support hand
      // rides the kick with the gun instead of lagging behind it.
      _rifleSupport.fromArray(M4_SUPPORT)
      if (aim > 0) _rifleSupport.lerp(_m4Support.fromArray(M4_AIM_SUPPORT), aim)
      _rifleSupport.sub(_m4Hand.fromArray(M4_GRIP)).applyQuaternion(_m4Quat).add(_rifleFist)
      solveArm(-1, _rifleSupport, M4_POLE_L, _ikL, p.armL.position)
      applyIK(p.armL, p.elbowL, _ikL, 1)

      // Bladed SWAT stance: the body squares up with the shot, the off leg
      // leads, both knees soften and the head counter-turns so the character
      // keeps looking down the barrel.
      if (aim > 0.001) {
        g.rotation.y += M4_BLADE * aim
        g.rotation.x += 0.025 * aim
        if (p.legL) p.legL.rotation.x += 0.07 * aim
        if (p.legR) p.legR.rotation.x -= 0.03 * aim
        if (p.kneeL) p.kneeL.rotation.x += 0.05 * aim
        if (p.kneeR) p.kneeR.rotation.x += 0.03 * aim
        if (p.head) {
          p.head.rotation.y += M4_HEAD_YAW * aim
          p.head.rotation.x += M4_HEAD_PITCH * aim
        }
      }

      // Muzzle flash: parked at the muzzle in the gun's local frame and scaled
      // up for a couple of frames after the shot. The railgun's discharge is
      // authored bigger, so its node is scaled past 1 while it flashes.
      if (p.muzzle) {
        p.muzzle.scale.setScalar(Math.max(0.001, flash * aim * (railgun ? RAIL_FLASH_SCALE : 1)))
      }

      // Capacitor glow: only the railgun owns a ChargeGlow node. It grows from
      // nothing to full heat while the coils spool up and drops to nothing the
      // instant the beam fires (railCharge returns 0 from the shot onwards).
      if (p.charge) p.charge.scale.setScalar(Math.max(0.001, charge * Math.min(1, gunW * 3)))
    }

    // ---- pauldron lames ----
    // Last, after every clip and the archery IK have written the arms, so the
    // plates ride the pose that is actually on screen this frame.
    followPauldrons(p)

    // ---- ground lock ----
    // The locomotion cycles used to fake the vertical motion with a hand-made
    // bob (a constant lift plus a sine), which left the character hovering
    // above the floor. Instead we drop the root so the lowest boot point rests
    // exactly on the floor: the character stays planted, lands on a straight
    // leg and never tiptoes. The strikes keep their own verified root motion,
    // so the lock fades out while a one-shot is playing.
    const oneShotW = Math.min(1, wAttack + wThrust + wSlash)
    const minY = lowestFootY(g, p)
    if (isFinite(minY)) {
      g.position.y += -minY * (1 - oneShotW)
    } else {
      g.position.y += locoBob // rig without knees: keep the old bob
    }
}
