import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

// ===========================================================================
// Instanced props (rocks and trees).
//
// Both are drawn as a single InstancedMesh each, so hundreds of props cost just
// two draw calls. Matrices are computed once from the scatter data.
// ===========================================================================

const dummy = new THREE.Object3D()

export function Rocks({ props }) {
  const ref = useRef()
  const list = props.filter((p) => p.kind === 'rock')
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(0, p.rot, 0.15 * Math.sin(p.seed))
      dummy.scale.set(p.scale * 0.9, p.scale * 0.7, p.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [list])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, list.length)]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial color="#8a857c" roughness={0.95} flatShading />
    </instancedMesh>
  )
}

export function Trees({ props }) {
  const ref = useRef()
  const list = props.filter((p) => p.kind === 'tree')
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(0, p.rot, 0)
      dummy.scale.setScalar(p.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [list])
  // A simple two-part tree: a trunk and a blob of foliage, both instanced.
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, list.length)]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 1.6, 5]} />
        <meshStandardMaterial color="#5b3d24" roughness={1} flatShading />
      </instancedMesh>
      <Foliage list={list} />
    </>
  )
}

function Foliage({ list }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 1.9 * p.scale, p.z)
      dummy.rotation.set(0, p.rot, 0)
      dummy.scale.set(1.3 * p.scale, 1.6 * p.scale, 1.3 * p.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [list])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, list.length)]} castShadow>
      <icosahedronGeometry args={[0.85, 0]} />
      <meshStandardMaterial color="#3e7a3a" roughness={1} flatShading />
    </instancedMesh>
  )
}
