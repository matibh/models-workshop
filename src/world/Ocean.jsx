import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SEA_LEVEL } from './terrain.js'

// ===========================================================================
// Ocean.
//
// A single large plane extending far past the island so the sea always reaches
// the horizon. It sits at sea level with a very light swell so it doesn't look
// frozen, and is semi-transparent so the shore blends naturally.
// ===========================================================================

const OCEAN_SIZE = 4000 // reaches far past the island, out to the horizon

export default function Ocean() {
  const ref = useRef()
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(OCEAN_SIZE, OCEAN_SIZE, 64, 64)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [])

  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    mesh.position.y = SEA_LEVEL + Math.sin(clock.getElapsedTime() * 0.6) * 0.02
  })

  return (
    <mesh ref={ref} geometry={geometry} position={[0, SEA_LEVEL, 0]} renderOrder={1}>
      <meshStandardMaterial color="#1a6aa8" transparent opacity={0.86} roughness={0.15} metalness={0.5} />
    </mesh>
  )
}
