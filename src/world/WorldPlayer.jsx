import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, SEA_LEVEL } from './terrain.js'

// ===========================================================================
// First/third-person explorer with basic physics.
//
// Mouse look is implemented directly against the Pointer Lock API instead of
// drei's PointerLockControls: drei attaches a blanket `document` click handler
// that calls lock(), which throws "SecurityError: Pointer lock cannot be
// acquired immediately after the user has exited the lock" whenever you click
// right after pressing Esc or toggling the view. Here we:
//   * lock only on an explicit canvas click,
//   * guard against the browser's post-exit cooldown,
//   * swallow the (expected) rejected promise from requestPointerLock.
// Movement is WASD relative to the look yaw, Shift to run, Space to jump.
// Gravity + a heightfield ground check keep the player on the island and stop
// them sinking through the floor or falling under the map. Obstacles push the
// player out radially. `firstPerson` toggles free-look vs a chase camera.
// ===========================================================================

const WALK_SPEED = 3.2
const RUN_SPEED = 6.5
const GRAVITY = 26
const JUMP_SPEED = 9
const EYE_HEIGHT = 1.7
const PLAYER_RADIUS = 0.45
const THIRD_PERSON_DIST = 5.5
const LOOK_SENS = 0.0022
const PITCH_LIMIT = Math.PI / 2 - 0.05
const LOCK_COOLDOWN = 1200 // ms; browsers ignore lock during this window

export default function WorldPlayer({
  world,
  spawn,
  obstacles = [],
  firstPerson = true,
  children,
  onLockChange,
  onMoveState,
  playerPos = null,
}) {
  const { camera, gl } = useThree()
  const groupRef = useRef()
  const keys = useRef({})
  const locked = useRef(false)
  const lastUnlock = useRef(0)
  const lastMoveState = useRef('idle')
  const look = useRef({ yaw: 0, pitch: 0 })
  const player = useRef({
    pos: new THREE.Vector3(spawn.x, 0, spawn.z),
    velY: 0,
    grounded: false,
  })
  const scratch = useRef({
    dir: new THREE.Vector3(),
    right: new THREE.Vector3(),
    move: new THREE.Vector3(),
    fwd: new THREE.Vector3(),
    camPos: new THREE.Vector3(),
    euler: new THREE.Euler(0, 0, 0, 'YXZ'),
  }).current

  // Snap the spawn onto the ground at start.
  useEffect(() => {
    const p = player.current
    p.pos.y = Math.max(heightAt(world, p.pos.x, p.pos.z), SEA_LEVEL) + EYE_HEIGHT
  }, [world, spawn])

  // Keyboard.
  useEffect(() => {
    const down = (e) => (keys.current[e.code] = true)
    const up = (e) => (keys.current[e.code] = false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  // Pointer lock: request on canvas click, release on Esc (handled by browser).
  useEffect(() => {
    const el = gl.domElement
    const onPointerLockChange = () => {
      const isLocked = document.pointerLockElement === el
      locked.current = isLocked
      if (!isLocked) lastUnlock.current = performance.now()
      onLockChange?.(isLocked)
    }
    const onClick = () => {
      if (document.pointerLockElement === el) return
      // Respect the browser cooldown after an exit; don't spam request lock.
      if (performance.now() - lastUnlock.current < LOCK_COOLDOWN) return
      const req = el.requestPointerLock?.()
      if (req && typeof req.catch === 'function') req.catch(() => {})
    }
    const onMouseMove = (e) => {
      if (!locked.current) return
      look.current.yaw -= e.movementX * LOOK_SENS
      look.current.pitch -= e.movementY * LOOK_SENS
      look.current.pitch = THREE.MathUtils.clamp(look.current.pitch, -PITCH_LIMIT, PITCH_LIMIT)
    }
    el.addEventListener('click', onClick)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('pointerlockerror', () => {})
    window.addEventListener('mousemove', onMouseMove)
    return () => {
      el.removeEventListener('click', onClick)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      window.removeEventListener('mousemove', onMouseMove)
      if (document.pointerLockElement === el) document.exitPointerLock?.()
    }
  }, [gl, onLockChange])

  // Orient the camera from yaw/pitch every frame (look direction).
  const applyLook = () => {
    scratch.euler.set(look.current.pitch, look.current.yaw, 0)
    camera.quaternion.setFromEuler(scratch.euler)
  }

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const p = player.current
    const k = keys.current
    const yaw = look.current.yaw

    // --- desired planar movement, relative to look yaw ---
    const fwdIn = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0)
    const strafeIn = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0)
    scratch.dir.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    scratch.right.set(Math.cos(yaw), 0, -Math.sin(yaw))
    scratch.move.set(0, 0, 0)
    scratch.move.addScaledVector(scratch.dir, fwdIn)
    scratch.move.addScaledVector(scratch.right, strafeIn)
    const running = k.ShiftLeft || k.ShiftRight
    if (scratch.move.lengthSq() > 0) {
      scratch.move.normalize().multiplyScalar(running ? RUN_SPEED : WALK_SPEED)
    }

    // report the locomotion state (only when it changes, to avoid re-renders)
    const moveState = scratch.move.lengthSq() > 0 ? (running ? 'run' : 'walk') : 'idle'
    if (moveState !== lastMoveState.current) {
      lastMoveState.current = moveState
      onMoveState?.(moveState)
    }

    // --- integrate horizontal position ---
    p.pos.x += scratch.move.x * dt
    p.pos.z += scratch.move.z * dt

    // --- obstacle collisions: push out radially ---
    for (const o of obstacles) {
      const dx = p.pos.x - o.x
      const dz = p.pos.z - o.z
      const minD = o.r + PLAYER_RADIUS
      const d2 = dx * dx + dz * dz
      if (d2 < minD * minD) {
        const d = Math.sqrt(d2) || 0.0001
        const push = (minD - d) / d
        p.pos.x += dx * push
        p.pos.z += dz * push
      }
    }

    // --- clamp inside the world bounds ---
    const bound = 600
    p.pos.x = THREE.MathUtils.clamp(p.pos.x, -bound, bound)
    p.pos.z = THREE.MathUtils.clamp(p.pos.z, -bound, bound)

    // --- gravity + ground collision ---
    p.velY -= GRAVITY * dt
    p.pos.y += p.velY * dt
    const groundY = Math.max(heightAt(world, p.pos.x, p.pos.z), SEA_LEVEL) + EYE_HEIGHT
    if (p.pos.y <= groundY) {
      p.pos.y = groundY
      p.velY = 0
      p.grounded = true
    } else {
      p.grounded = false
    }
    if (p.pos.y < groundY) p.pos.y = groundY // never fall under the map

    if (k.Space && p.grounded) {
      p.velY = JUMP_SPEED
      p.grounded = false
    }

    // --- place + orient the camera ---
    if (firstPerson) {
      camera.position.set(p.pos.x, p.pos.y, p.pos.z)
      applyLook()
    } else {
      scratch.fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw))
      const pitch = look.current.pitch
      scratch.camPos.set(
        p.pos.x - scratch.fwd.x * THIRD_PERSON_DIST,
        p.pos.y + 0.5 - Math.sin(pitch) * THIRD_PERSON_DIST,
        p.pos.z - scratch.fwd.z * THIRD_PERSON_DIST,
      )
      const camGround = Math.max(heightAt(world, scratch.camPos.x, scratch.camPos.z), SEA_LEVEL) + 0.6
      scratch.camPos.y = Math.max(scratch.camPos.y, camGround)
      camera.position.lerp(scratch.camPos, 1 - Math.pow(0.0001, dt))
      applyLook()
    }

    // --- face the character toward motion in third person ---
    if (!firstPerson && groupRef.current) {
      const g = groupRef.current
      g.position.set(p.pos.x, p.pos.y - EYE_HEIGHT, p.pos.z)
      const facing = scratch.move.lengthSq() > 0.01 ? Math.atan2(scratch.move.x, scratch.move.z) : yaw + Math.PI
      g.rotation.y += (((facing - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 10)
    }

    // --- publish the position so the sun can follow it ---
    if (playerPos) playerPos.current.set(p.pos.x, p.pos.y, p.pos.z)
  })

  return <>{!firstPerson && children && <group ref={groupRef}>{children}</group>}</>
}
