import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { fitTransform } from './glbLoader'

// ===========================================================================
// GLB IMPORT
//
// Drops a .glb file into the workshop. The model is fitted to the scene (feet
// on the floor, centred, standard height) and added to the character row.
//
// Two ways it can be animated:
//   * if the model carries the standard joint names (LegL, KneeL, ArmL,
//     ElbowL, Head...) it is driven by the procedural animator, exactly like
//     the built-in characters (the ground lock included);
//   * if it has no such joints but ships its own clips, those clips are
//     played back instead.
// ===========================================================================

// Height of the standard body, so an imported model shows up at the same size.
const TARGET_HEIGHT = 2.6

export default function ImportedGlb({ gltf, position = [0, 0, 0], playClips = true }) {
  const scene = gltf.scene

  const fit = useMemo(() => fitTransform(scene, TARGET_HEIGHT), [scene])

  // Playback of the clips the file ships with (used when the model has no
  // standard joints to drive).
  const mixer = useMemo(() => {
    const clips = gltf.animations || []
    if (!playClips || !clips.length) return null
    const m = new THREE.AnimationMixer(scene)
    const action = m.clipAction(clips[0])
    action.setLoop(THREE.LoopRepeat, Infinity)
    action.play()
    return m
  }, [gltf, scene, playClips])

  useFrame((_, delta) => {
    if (mixer) mixer.update(delta)
  })

  useEffect(() => () => {
    if (mixer) {
      mixer.stopAll()
      mixer.uncacheRoot(scene)
    }
  }, [mixer, scene])

  return (
    <group position={position}>
      <group scale={fit.scale}>
        <group position={fit.offset}>
          <primitive object={scene} />
        </group>
      </group>
    </group>
  )
}
