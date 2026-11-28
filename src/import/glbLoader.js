import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Joints the procedural animator looks for.
export const RIG_JOINTS = [
  'LegL', 'LegR', 'KneeL', 'KneeR',
  'ArmL', 'ArmR', 'ElbowL', 'ElbowR',
  'Head',
]

// Parses a .glb file into { scene, animations }.
export function parseGlb(arrayBuffer) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader()
    loader.parse(arrayBuffer, '', resolve, reject)
  })
}

// Reads a File as an ArrayBuffer and parses it.
export function readGlbFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => parseGlb(reader.result).then(resolve, reject)
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo'))
    reader.readAsArrayBuffer(file)
  })
}

// How many of the standard joints the model has (a rough "is it riggable" test).
export function countRigJoints(scene) {
  return RIG_JOINTS.filter((n) => scene.getObjectByName(n)).length
}

// Scale + offset that put the model on the floor, centred and at the standard
// height. The transform is applied to inner groups, never to the animator
// root (which the animator resets every frame).
export function fitTransform(scene, targetHeight = 2.6) {
  scene.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(scene)
  if (box.isEmpty()) return { scale: 1, offset: new THREE.Vector3() }
  const size = box.getSize(new THREE.Vector3())
  const height = size.y || 1
  const center = box.getCenter(new THREE.Vector3())
  return {
    scale: targetHeight / height,
    offset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
  }
}
