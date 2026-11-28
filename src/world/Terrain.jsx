import { useMemo } from 'react'
import * as THREE from 'three'
import { heightAt, WORLD_SIZE, SEA_LEVEL } from './terrain.js'

// ===========================================================================
// Terrain mesh.
//
// A single displaced plane grid. Vertices are pushed to `heightAt`, and each
// vertex is tinted by height so beaches (sand), lowlands (grass), slopes (rock)
// and peaks (snow) read clearly. One draw call, no textures -> cheap to explore.
// ===========================================================================

const SEGMENTS = 320 // grid resolution across WORLD_SIZE
const SAND = new THREE.Color('#d9c184')
const GRASS = new THREE.Color('#4f8f43')
const DARK_GRASS = new THREE.Color('#3a6b34')
const ROCK = new THREE.Color('#7a756c')
const SNOW = new THREE.Color('#eef2f5')
const SEABED = new THREE.Color('#3b5b6b')

// Blend the terrain palette for a given height / slope.
function colorAt(y, slope, out) {
  if (y <= SEA_LEVEL) {
    const t = THREE.MathUtils.clamp((SEA_LEVEL - y) / 4, 0, 1)
    out.copy(SAND).lerp(SEABED, t)
    return out
  }
  if (y < 1.2) {
    out.copy(SAND)
  } else if (y < 4) {
    out.copy(SAND).lerp(GRASS, THREE.MathUtils.clamp((y - 1.2) / 2.8, 0, 1))
  } else if (y < 12) {
    out.copy(GRASS).lerp(DARK_GRASS, THREE.MathUtils.clamp((y - 4) / 8, 0, 1))
  } else if (y < 20) {
    out.copy(DARK_GRASS).lerp(ROCK, THREE.MathUtils.clamp((y - 12) / 8, 0, 1))
  } else {
    out.copy(ROCK).lerp(SNOW, THREE.MathUtils.clamp((y - 20) / 6, 0, 1))
  }
  // Steep faces turn rocky regardless of height.
  if (slope > 0.55) out.lerp(ROCK, THREE.MathUtils.clamp((slope - 0.55) / 0.35, 0, 1) * 0.8)
  return out
}

export default function Terrain({ world }) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS)
    geo.rotateX(-Math.PI / 2) // XZ plane
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const c = new THREE.Color()
    const step = WORLD_SIZE / SEGMENTS

    // 1) displace to the heightfield
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      pos.setY(i, heightAt(world, x, z))
    }
    // 2) tint by height + local slope
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = pos.getY(i)
      const hx = heightAt(world, x + step, z) - heightAt(world, x - step, z)
      const hz = heightAt(world, x, z + step) - heightAt(world, x, z - step)
      const slope = Math.min(1, Math.hypot(hx, hz) / (2 * step))
      colorAt(y, slope, c)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
  }, [world])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors flatShading={false} roughness={0.95} metalness={0.02} />
    </mesh>
  )
}
