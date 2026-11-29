import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { poseCharacter } from './anim/pose.js'
import { poseWolf, getWolfParts } from './anim/wolfPose.js'
import { poseSlime, poseGhost, getSlimeParts, getGhostParts } from './anim/specialPose.js'
import { poseCubeSlimeZombie, getCubeSlimeZombieParts } from './anim/cubeSlimeZombiePose.js'

// Gives a character life without any rigging beyond the named joint groups.
//
//   * mode "idle"  â€” breathing (bob + faint scale), gentle sway, light head turn.
//   * mode "walk"  â€” in-place walk: bent knees, vertical bob, hip roll, slight lean.
//   * mode "walkRelax" â€” the same walk with both arms held at rest (the carry
//                     shape of the armed right arm), so a character without a
//                     weapon walks as calmly as the one holding a sword.
//   * mode "march" â€” military march: upright posture, high knees, straight arms.
//   * mode "sprint" â€” Usain-Bolt run: deep forward lean, high knee drive, heel
//                     to glute, arms bent ~90Â° and pumping.
//   * mode "sprintArmed" â€” the same run, but the sword arm barely swings so the
//                     blade stays steadier in the hand while the free arm pumps.
//
// The locomotion cycles are ground-locked (see ./anim/pose.js): the lowest boot
// point is kept exactly on the floor, so the character runs planted instead of
// hovering, and the knee only folds on the recovery swing, so it lands on a
// straight leg instead of tiptoeing.
//   * mode "attack" â€” a single overhead sword chop: wind up the blade behind the
//                     shoulder, slam it down, then settle back to the carry.
//   * mode "thrust" â€” a single forward stab: pull the blade back, drive it at
//                     the front with a step, then settle back.
//   * mode "slash" â€” a single horizontal cut: wind the blade to one side, sweep
//                     it across the front, then settle back.
//
//   * mode "disparoM4" — a shouldered carbine burst: raise the M4, fire three
//                     rounds with recoil and a muzzle flash, then lower it.
//
//   * mode "disparoRailgun" — a charged railgun shot: shoulder the heavy gun,
//                     spool the coils up, fire one beam and absorb the kick.
//
// Quadrupeds take a different evaluator (./anim/wolfPose.js) with their own
// modes, because a wolf is not a biped with swapped names:
//   * mode "wolfIdle" — breathing, slow look-around and a lazy tail.
//   * mode "wolfWalk" — diagonal trot, ground-locked on the paws.
//   * mode "wolfRun"  — rotary gallop with the neck stretched and tail out.
//   * mode "wolfBite" — crouch, lunge, snap the jaw shut, recover.
//
// Joint groups (pivots already positioned by the models):
//   LegL/LegR (hips) > KneeL/KneeR (knees)
//   ArmL/ArmR (shoulders) > ElbowL/ElbowR (elbows)
//   Head
//
// The actual pose math lives in ./anim/pose.js (poseCharacter) so it can be
// reused off the render clock by the glTF baker (see ./export/bake.js).
const MODES = ['idle', 'walk', 'walkRelax', 'walkGolem', 'march', 'sprint', 'sprintArmed', 'attack', 'thrust', 'slash', 'golpeGolem', 'disparo', 'disparoM4', 'disparoRailgun', 'wolfIdle', 'wolfWalk', 'wolfRun', 'wolfBite', 'wolfHowl', 'slimeIdle', 'slimeWalk', 'slimeHop', 'slimeAttack', 'slimeHit', 'slimeDeath', 'cubeSlimeIdle', 'cubeSlimeWalk', 'cubeSlimeRun', 'cubeSlimeAttack', 'cubeSlimeJump', 'ghostFloat', 'ghostGlide', 'ghostScare']
// one-shot moves that play their envelope once on entering the mode
const ONESHOT = ['attack', 'thrust', 'slash', 'golpeGolem', 'disparo', 'disparoM4', 'disparoRailgun', 'wolfBite', 'wolfHowl', 'slimeAttack', 'slimeHit', 'slimeDeath', 'cubeSlimeAttack', 'cubeSlimeJump', 'ghostScare']

export default function IdleAnimator({ children, seed = 0, mode = 'idle', replay = 0, onRoot = null }) {
  const root = useRef()
  const parts = useRef(null)
  const weights = useRef({ idle: 1, walk: 0, walkRelax: 0, walkGolem: 0, march: 0, sprint: 0, sprintArmed: 0, attack: 0, thrust: 0, slash: 0, golpeGolem: 0, disparo: 0, disparoM4: 0, disparoRailgun: 0, wolfIdle: 0, wolfWalk: 0, wolfRun: 0, wolfBite: 0, wolfHowl: 0, slimeIdle: 0, slimeWalk: 0, slimeHop: 0, slimeAttack: 0, slimeHit: 0, slimeDeath: 0, cubeSlimeIdle: 0, cubeSlimeWalk: 0, cubeSlimeRun: 0, cubeSlimeAttack: 0, cubeSlimeJump: 0, ghostFloat: 0, ghostGlide: 0, ghostScare: 0 })
  const oneshotRef = useRef({ mode: null, start: 0, replay: -1 })

  useFrame((state, delta) => {
    const g = root.current
    if (!g) return
    if (onRoot) onRoot(g)

    if (!parts.current) {
      const q = (n) => g.getObjectByName(n)
      const weapon = q('Weapon')
      parts.current = {
        legL: q('LegL'), legR: q('LegR'),
        kneeL: q('KneeL'), kneeR: q('KneeR'),
        armL: q('ArmL'), armR: q('ArmR'),
        elbowL: q('ElbowL'), elbowR: q('ElbowR'),
        head: q('Head'),
        weapon,
        armed: !!weapon,
        bow: weapon?.userData?.kind === 'bow',
        rifle: weapon?.userData?.kind === 'rifle',
        railgun: weapon?.userData?.kind === 'railgun',
        stringUp: q('StringUp'),
        stringDown: q('StringDown'),
        arrow: q('Arrow'),
        muzzle: q('MuzzleFlash'),
        charge: q('ChargeGlow'),
        pauldronL: q('PauldronL'),
        pauldronR: q('PauldronR'),
        // Quadrupeds answer to their own evaluator; null on every other rig.
        wolfRig: getWolfParts(g),
        slimeRig: getSlimeParts(g),
        cubeSlimeRig: getCubeSlimeZombieParts(g),
        ghostRig: getGhostParts(g),
      }
    }
    const p = parts.current
    // Props (trees, etc.) have no character joints. Leave their transforms
    // alone so a walk clip does not tip the whole model over.
    if (!p.wolfRig && !p.slimeRig && !p.cubeSlimeRig && !p.ghostRig && !p.legL && !p.legR && !p.armL && !p.armR && !p.head) return

    // ease each mode weight toward its target so switches never snap. The delta
    // is clamped: a clock reset (e.g. the still-frame capture in the workshop)
    // can hand back a negative step, which would run the weights off to
    // infinity instead of holding them.
    const k = Math.min(1, Math.max(0, delta * 6))
    for (const m of MODES) {
      const target = mode === m ? 1 : 0
      weights.current[m] += (target - weights.current[m]) * k
    }

    // one-shot moves: remember when we entered the mode so the swing plays once.
    // A change in `replay` re-triggers the current one-shot from the start.
    if (ONESHOT.includes(mode)) {
      if (oneshotRef.current.mode !== mode || oneshotRef.current.replay !== replay) {
        oneshotRef.current.mode = mode
        oneshotRef.current.replay = replay
        oneshotRef.current.start = state.clock.elapsedTime
      }
    } else {
      oneshotRef.current.mode = null
      oneshotRef.current.replay = replay
    }
    const osU = oneshotRef.current.mode ? state.clock.elapsedTime - oneshotRef.current.start : 0

    const t = state.clock.elapsedTime + seed * 1.7

    if (p.wolfRig) poseWolf(g, p.wolfRig, t, osU, weights.current)
    else if (p.slimeRig) poseSlime(g, p.slimeRig, t, osU, weights.current)
    else if (p.cubeSlimeRig) poseCubeSlimeZombie(g, p.cubeSlimeRig, t, osU, weights.current)
    else if (p.ghostRig) poseGhost(g, p.ghostRig, t, osU, weights.current)
    else poseCharacter(g, p, t, osU, weights.current)
  })

  return <group ref={root}>{children}</group>
}
