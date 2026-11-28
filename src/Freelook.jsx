import { useEffect, useRef } from 'react'
import { PointerLockControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// ===========================================================================
// Freelook (noclip) movement for the workshop viewer.
//
// Hold WASD to move relative to the camera facing, Space/Ctrl for up-down,
// Shift to sprint. Mouse look comes from PointerLockControls (click the canvas
// to capture the cursor, Esc to release). Movement is "noclip": no collision,
// the camera simply translates through space.
// ===========================================================================

const SPEED = 6
const SPRINT = 2.5
const VERTICAL_SPEED = 4

export default function Freelook({ enabled, onLockChange }) {
  const controlsRef = useRef()
  const keys = useRef({})
  const velocity = useRef(new THREE.Vector3())
  const { camera } = useThree()

  useEffect(() => {
    if (!enabled) return
    const down = (e) => {
      keys.current[e.code] = true
    }
    const up = (e) => {
      keys.current[e.code] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [enabled])

  // Reset held keys whenever the mode toggles so nothing sticks.
  useEffect(() => {
    if (!enabled) keys.current = {}
  }, [enabled])

  useFrame((_, dt) => {
    if (!enabled) return
    const k = keys.current
    const forward = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0)
    const strafe = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0)
    const lift = (k.Space ? 1 : 0) - (k.ControlLeft || k.ControlRight ? 1 : 0)

    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    dir.y = 0
    if (dir.lengthSq() > 0) dir.normalize()
    const right = new THREE.Vector3().crossVectors(dir, camera.up).normalize()

    const target = new THREE.Vector3()
    target.addScaledVector(dir, forward)
    target.addScaledVector(right, strafe)
    if (target.lengthSq() > 0) target.normalize()
    const speed = (k.ShiftLeft || k.ShiftRight ? SPEED * SPRINT : SPEED)
    target.multiplyScalar(speed)

    // smooth the planar velocity a touch, vertical is direct
    const damp = 1 - Math.pow(0.0015, dt)
    velocity.current.x += (target.x - velocity.current.x) * damp
    velocity.current.z += (target.z - velocity.current.z) * damp
    velocity.current.y = lift * VERTICAL_SPEED

    camera.position.addScaledVector(velocity.current, dt)
  })

  return (
    <PointerLockControls
      ref={controlsRef}
      enabled={enabled}
      onLock={() => onLockChange?.(true)}
      onUnlock={() => onLockChange?.(false)}
    />
  )
}
