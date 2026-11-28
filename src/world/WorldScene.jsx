import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, SEA_LEVEL, isLand } from './terrain.js'
import Terrain from './Terrain.jsx'
import Ocean from './Ocean.jsx'
import { Rocks, Trees } from './Props.jsx'
import WorldPlayer from './WorldPlayer.jsx'
import { scatterProps } from './scatter.js'
import { applyShadowFrustum } from '../shadowFrustum'

// ===========================================================================
// World scene: sky, sun, terrain, ocean, scattered props and the FPS/TPS player.
// Everything derives from a single `world` (a seed) so it can be regenerated.
// ===========================================================================

// Find a dry spot near the island centre to spawn the player.
function findSpawn(world) {
  if (isLand(world, 0, 0)) return { x: 0, z: 0 }
  for (let r = 6; r <= 400; r += 12) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      if (isLand(world, x, z) && heightAt(world, x, z) > SEA_LEVEL + 1) return { x, z }
    }
  }
  return { x: 0, z: 0 }
}

export default function WorldScene({ world, firstPerson, onLockChange, onLockLost, onMoveState, children }) {
  const spawn = useMemo(() => findSpawn(world), [world])
  const { props, obstacles } = useMemo(() => scatterProps(world), [world])

  // The sun follows the player so the shadow map can stay small and sharp.
  // A huge shadow camera (the island is 1200 units wide) turned every texel
  // into a smear and made the shadows crawl and flicker.
  const lightRef = useRef()
  const targetRef = useRef()
  const playerPos = useRef(new THREE.Vector3(spawn.x, 0, spawn.z))

  useEffect(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.target = targetRef.current
    }
  }, [])

  // The shadow frustum has to be written into the projection matrix by hand
  // (see src/shadowFrustum.js): the sun sits ~115 units away, so the map only
  // needs to cover the area around the player, not the whole island.
  useEffect(() => {
    applyShadowFrustum(lightRef.current, {
      left: -30,
      right: 30,
      top: 30,
      bottom: -30,
      near: 60,
      far: 180,
    })
  }, [])

  useFrame(() => {
    const light = lightRef.current
    const target = targetRef.current
    if (!light || !target) return
    const p = playerPos.current
    target.position.set(p.x, p.y - 1.7, p.z)
    target.updateMatrixWorld()
    light.position.set(p.x + 60, p.y + 90, p.z + 40)
  })

  return (
    <>
      <color attach="background" args={['#8fc4e8']} />
      <fog attach="fog" args={['#bcdcf0', 350, 1700]} />

      <hemisphereLight args={['#cfe9ff', '#4a4436', 0.9]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        ref={lightRef}
        position={[60, 90, 40]}
        intensity={2.1}
        color="#fff2da"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <object3D ref={targetRef} />

      <Terrain world={world} />
      <Ocean />
      <Rocks props={props} />
      <Trees props={props} />

      <WorldPlayer
        world={world}
        spawn={spawn}
        obstacles={obstacles}
        firstPerson={firstPerson}
        onLockChange={onLockChange}
        onLockLost={onLockLost}
        onMoveState={onMoveState}
        playerPos={playerPos}
      >
        {children}
      </WorldPlayer>
    </>
  )
}
