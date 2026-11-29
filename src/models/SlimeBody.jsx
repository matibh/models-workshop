import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'

// Deliberately chunky voxel-like pieces: flat faces, hard corners, no rounded blobs.
function Block({ name, position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Spike({ position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} material={material} castShadow>
      <coneGeometry args={[0.5, 1, 4, 1]} />
    </mesh>
  )
}

export default function SlimeBody({ skin }) {
  const p = skin.palette
  const m = useMemo(() => ({
    hide: new MeshStandardMaterial({ color: p.body, roughness: 0.92, flatShading: true }),
    ridge: new MeshStandardMaterial({ color: p.bodyLight, roughness: 1, flatShading: true }),
    shadow: new MeshStandardMaterial({ color: '#172316', roughness: 1, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#080b07', roughness: 1, flatShading: true }),
    eye: new MeshStandardMaterial({ color: p.eye, emissive: p.eye, emissiveIntensity: 2.6, roughness: 0.2 }),
    tongue: new MeshStandardMaterial({ color: p.tongue, roughness: 0.85, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#e0d6b8', roughness: 0.9, flatShading: true }),
    claw: new MeshStandardMaterial({ color: '#25251d', roughness: 1, flatShading: true }),
  }), [p])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* Squared, heavy torso and oversized rectangular head. */}
        <Block name="SlimeTorso" position={[0, 1.02, 0]} scale={[0.78, 0.78, 0.62]} material={m.hide} />
        <Block position={[0, 1.18, 0.325]} scale={[0.46, 0.28, 0.035]} material={m.shadow} />
        <Block position={[-0.2, 1.4, 0.22]} scale={[0.2, 0.09, 0.12]} rotation={[0, 0, -0.12]} material={m.ridge} />

        <group name="SlimeHead" position={[0, 1.78, 0]}>
          <Block name="SlimeHeadShape" scale={[1.12, 0.92, 0.92]} material={m.hide} />
          <Block position={[-0.34, 0.42, 0.2]} scale={[0.42, 0.16, 0.24]} rotation={[0, 0, -0.1]} material={m.ridge} />
          <Block position={[0.46, -0.22, 0.08]} scale={[0.16, 0.32, 0.2]} rotation={[0, 0, -0.15]} material={m.hide} />
          {/* Recessed sockets and narrow glowing eyes. */}
          <Block position={[-0.23, 0.08, 0.475]} scale={[0.27, 0.2, 0.055]} rotation={[0, 0, -0.14]} material={m.socket} />
          <Block position={[0.23, 0.08, 0.475]} scale={[0.27, 0.2, 0.055]} rotation={[0, 0, 0.14]} material={m.socket} />
          <Block position={[-0.23, 0.075, 0.51]} scale={[0.15, 0.055, 0.035]} material={m.eye} />
          <Block position={[0.23, 0.075, 0.51]} scale={[0.15, 0.055, 0.035]} material={m.eye} />
          {/* Wide black maw, jagged fangs and a long tongue hanging outside. */}
          <Block position={[0, -0.25, 0.48]} scale={[0.52, 0.23, 0.07]} material={m.socket} />
          <Spike position={[-0.18, -0.18, 0.535]} scale={[0.1, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Spike position={[0.18, -0.18, 0.535]} scale={[0.1, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <group name="SlimeTongue" position={[0.02, -0.35, 0.55]} rotation={[0.18, 0, -0.06]}>
            <Block position={[0, -0.15, 0]} scale={[0.16, 0.3, 0.08]} material={m.tongue} />
            <Block position={[0.02, -0.39, 0]} scale={[0.2, 0.22, 0.08]} rotation={[0, 0, 0.08]} material={m.tongue} />
            <Block position={[-0.02, -0.55, 0]} scale={[0.17, 0.14, 0.08]} rotation={[0, 0, -0.18]} material={m.tongue} />
          </group>
        </group>

        {/* Long blocky arms with oversized clawed hands. */}
        <group name="SlimeArmL" position={[-0.52, 1.34, 0]}>
          <Block position={[0, -0.25, 0]} scale={[0.28, 0.48, 0.3]} material={m.hide} />
          <group name="SlimeElbowL" position={[0, -0.52, 0]}>
            <Block position={[0, -0.18, 0]} scale={[0.25, 0.38, 0.26]} material={m.hide} />
            <Block position={[-0.02, -0.43, 0.05]} scale={[0.3, 0.22, 0.3]} material={m.hide} />
            <Spike position={[-0.1, -0.57, 0.14]} scale={[0.09, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0.1, -0.57, 0.14]} scale={[0.09, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
          </group>
        </group>
        <group name="SlimeArmR" position={[0.52, 1.34, 0]}>
          <Block position={[0, -0.25, 0]} scale={[0.28, 0.48, 0.3]} material={m.hide} />
          <group name="SlimeElbowR" position={[0, -0.52, 0]}>
            <Block position={[0, -0.18, 0]} scale={[0.25, 0.38, 0.26]} material={m.hide} />
            <Block position={[0.02, -0.43, 0.05]} scale={[0.3, 0.22, 0.3]} material={m.hide} />
            <Spike position={[-0.1, -0.57, 0.14]} scale={[0.09, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0.1, -0.57, 0.14]} scale={[0.09, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
          </group>
        </group>

        {/* Very short, thick legs: unmistakable zombie-like proportions. */}
        <group name="SlimeLegL" position={[-0.24, 0.66, 0]}>
          <Block position={[0, -0.08, 0]} scale={[0.31, 0.25, 0.32]} material={m.hide} />
          <group name="SlimeKneeL" position={[0, -0.2, 0]}>
            <Block position={[0, -0.08, 0]} scale={[0.26, 0.2, 0.27]} material={m.hide} />
            <Block position={[0, -0.19, 0.1]} scale={[0.34, 0.13, 0.4]} material={m.hide} />
          </group>
        </group>
        <group name="SlimeLegR" position={[0.24, 0.66, 0]}>
          <Block position={[0, -0.08, 0]} scale={[0.31, 0.25, 0.32]} material={m.hide} />
          <group name="SlimeKneeR" position={[0, -0.2, 0]}>
            <Block position={[0, -0.08, 0]} scale={[0.26, 0.2, 0.27]} material={m.hide} />
            <Block position={[0, -0.19, 0.1]} scale={[0.34, 0.13, 0.4]} material={m.hide} />
          </group>
        </group>
      </group>
    </group>
  )
}
