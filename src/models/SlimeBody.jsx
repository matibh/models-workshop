import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'

// Minecraft-inspired voxel slime: crisp cubic silhouette, stepped pixels and
// a simple readable face. Rig group names stay compatible with the animator.
function Block({ position = [0, 0, 0], scale = [1, 1, 1], material, rotation = [0, 0, 0], name }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Arm({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={`SlimeArm${side}`} position={[sign * 0.57, 1.38, 0]}>
      <Block position={[0, -0.28, 0]} scale={[0.3, 0.62, 0.32]} material={m.skin} />
      <Block position={[sign * 0.015, -0.57, 0.015]} scale={[0.34, 0.18, 0.35]} material={m.highlight} />
      <group name={`SlimeElbow${side}`} position={[sign * 0.025, -0.62, 0]}>
        <Block position={[0, -0.22, 0]} scale={[0.29, 0.52, 0.3]} material={m.skin} />
        <Block position={[0, -0.49, 0.035]} scale={[0.4, 0.23, 0.38]} material={m.mid} />
        <Block position={[-0.145, -0.7, 0.12]} scale={[0.09, 0.25, 0.1]} material={m.skin} />
        <Block position={[0, -0.73, 0.16]} scale={[0.1, 0.3, 0.1]} material={m.highlight} />
        <Block position={[0.145, -0.69, 0.12]} scale={[0.09, 0.24, 0.1]} material={m.skin} />
        <Block position={[sign * 0.17, -0.53, -0.06]} scale={[0.08, 0.15, 0.08]} material={m.dark} />
      </group>
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={`SlimeLeg${side}`} position={[sign * 0.25, 0.65, 0]}>
      <Block position={[0, -0.07, 0]} scale={[0.29, 0.3, 0.31]} material={m.skin} />
      <group name={`SlimeKnee${side}`} position={[0, -0.2, 0]}>
        <Block position={[0, -0.08, 0]} scale={[0.3, 0.28, 0.32]} material={m.mid} />
        <Block position={[0, -0.23, 0.13]} scale={[0.43, 0.18, 0.52]} material={m.skin} />
        <Block position={[sign * 0.13, -0.13, 0.27]} scale={[0.1, 0.07, 0.12]} material={m.highlight} />
      </group>
    </group>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    skin: new MeshStandardMaterial({ color: '#79c83d', roughness: 0.42, flatShading: true }),
    highlight: new MeshStandardMaterial({ color: '#b8ed69', roughness: 0.38, flatShading: true }),
    mid: new MeshStandardMaterial({ color: '#559f32', roughness: 0.48, flatShading: true }),
    dark: new MeshStandardMaterial({ color: '#285322', roughness: 0.72, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#173018', roughness: 0.8, flatShading: true }),
    eye: new MeshStandardMaterial({ color: '#ffdf42', emissive: '#bd8c12', emissiveIntensity: 0.65, roughness: 0.3, flatShading: true }),
    pupil: new MeshStandardMaterial({ color: '#17200d', roughness: 0.5, flatShading: true }),
    mouth: new MeshStandardMaterial({ color: '#172017', roughness: 0.9, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#eee4c5', roughness: 0.5, flatShading: true }),
    tongue: new MeshStandardMaterial({ color: '#c94356', roughness: 0.42, flatShading: true }),
  }), [])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* Main cubic torso with stepped slime pixels. */}
        <Block name="SlimeTorso" position={[0, 1.02, 0]} scale={[1.18, 1.12, 0.88]} material={m.skin} />
        <Block position={[0, 0.72, 0.035]} scale={[1.28, 0.42, 0.94]} material={m.mid} />
        <Block position={[-0.37, 1.39, 0.02]} scale={[0.34, 0.25, 0.91]} material={m.highlight} />
        <Block position={[0.38, 1.34, -0.02]} scale={[0.28, 0.22, 0.9]} material={m.mid} />
        <Block position={[-0.48, 0.94, 0.46]} scale={[0.2, 0.22, 0.08]} material={m.highlight} />
        <Block position={[0.46, 0.83, 0.46]} scale={[0.18, 0.18, 0.08]} material={m.dark} />
        <Block position={[0, 1.05, 0.49]} scale={[0.22, 0.25, 0.08]} material={m.highlight} />

        <group name="SlimeHead" position={[0, 1.9, 0]}>
          {/* Oversized square head, slightly stepped at the crown and cheeks. */}
          <Block name="SlimeHeadShape" position={[0, 0.08, 0]} scale={[1.32, 1.22, 1.08]} material={m.skin} />
          <Block position={[-0.52, 0.58, 0.02]} scale={[0.28, 0.2, 0.92]} material={m.highlight} />
          <Block position={[0.48, 0.57, -0.015]} scale={[0.3, 0.18, 0.9]} material={m.mid} />
          <Block position={[-0.62, -0.2, 0.08]} scale={[0.16, 0.32, 0.86]} material={m.mid} />
          <Block position={[0.62, -0.18, 0.06]} scale={[0.16, 0.28, 0.84]} material={m.highlight} />
          {/* Square recessed eye sockets and pixel-yellow eyes. */}
          <Block position={[-0.27, 0.16, 0.55]} scale={[0.31, 0.3, 0.08]} material={m.socket} />
          <Block position={[0.27, 0.16, 0.55]} scale={[0.31, 0.3, 0.08]} material={m.socket} />
          <Block position={[-0.27, 0.16, 0.605]} scale={[0.2, 0.2, 0.07]} material={m.eye} />
          <Block position={[0.27, 0.16, 0.605]} scale={[0.2, 0.2, 0.07]} material={m.eye} />
          <Block position={[-0.25, 0.16, 0.65]} scale={[0.07, 0.16, 0.035]} material={m.pupil} />
          <Block position={[0.29, 0.16, 0.65]} scale={[0.07, 0.16, 0.035]} material={m.pupil} />
          {/* Heavy angled brows give the cube face a hostile expression. */}
          <Block position={[-0.27, 0.38, 0.59]} scale={[0.38, 0.1, 0.1]} rotation={[0, 0, 0.16]} material={m.dark} />
          <Block position={[0.27, 0.38, 0.59]} scale={[0.38, 0.1, 0.1]} rotation={[0, 0, -0.16]} material={m.dark} />
          {/* Wide square mouth with chunky pixel teeth. */}
          <Block position={[0, -0.27, 0.56]} scale={[0.65, 0.3, 0.09]} material={m.mouth} />
          <Block position={[-0.2, -0.17, 0.625]} scale={[0.12, 0.12, 0.06]} material={m.tooth} />
          <Block position={[0.18, -0.17, 0.625]} scale={[0.12, 0.12, 0.06]} material={m.tooth} />
          <Block position={[0, -0.39, 0.625]} scale={[0.13, 0.08, 0.06]} material={m.tooth} />
          <group name="SlimeTongue" position={[0.05, -0.4, 0.63]}>
            <Block position={[0, -0.08, 0]} scale={[0.16, 0.2, 0.07]} material={m.tongue} />
            <Block position={[0.04, -0.2, 0.015]} scale={[0.14, 0.09, 0.07]} material={m.tongue} />
          </group>
          {/* Small square drips around the silhouette. */}
          <Block position={[-0.58, -0.48, 0.1]} scale={[0.13, 0.22, 0.18]} material={m.highlight} />
          <Block position={[0.57, -0.43, 0.08]} scale={[0.12, 0.18, 0.16]} material={m.mid} />
          <Block position={[0.42, 0.72, -0.42]} scale={[0.18, 0.16, 0.16]} material={m.highlight} />
        </group>

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
