import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'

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
  const m = useMemo(() => ({
    hide: new MeshStandardMaterial({ color: '#91ce4b', roughness: 0.86, flatShading: true }),
    ridge: new MeshStandardMaterial({ color: '#c4ed72', roughness: 0.9, flatShading: true }),
    mid: new MeshStandardMaterial({ color: '#72ad3c', roughness: 0.95, flatShading: true }),
    dark: new MeshStandardMaterial({ color: '#42652b', roughness: 1, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#10170b', roughness: 1, flatShading: true }),
    eye: new MeshStandardMaterial({ color: '#fff06a', emissive: '#d5c82c', emissiveIntensity: 1.8, roughness: 0.2 }),
    tongue: new MeshStandardMaterial({ color: '#c94458', roughness: 0.82, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#f1e7c9', roughness: 0.9, flatShading: true }),
    claw: new MeshStandardMaterial({ color: '#35412b', roughness: 1, flatShading: true }),
  }), [])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* Broad hunched torso, with layered lime-green planes for a richer low-poly read. */}
        <Block name="SlimeTorso" position={[0, 1.02, 0]} scale={[0.82, 0.82, 0.66]} material={m.hide} />
        <Block position={[0, 1.25, 0.337]} scale={[0.48, 0.3, 0.035]} material={m.dark} />
        <Block position={[0, 1.18, 0.365]} scale={[0.34, 0.16, 0.025]} material={m.ridge} />
        <Block position={[-0.29, 1.39, 0.23]} scale={[0.23, 0.11, 0.14]} rotation={[0, 0, -0.16]} material={m.ridge} />
        <Block position={[0.31, 0.9, 0.29]} scale={[0.16, 0.22, 0.06]} rotation={[0, 0, 0.18]} material={m.dark} />
        <Block position={[-0.35, 0.83, 0.28]} scale={[0.13, 0.17, 0.06]} rotation={[0, 0, -0.2]} material={m.mid} />
        <Block position={[0.18, 1.49, 0.18]} scale={[0.22, 0.09, 0.12]} rotation={[0, 0, 0.2]} material={m.ridge} />
        <Spike position={[-0.34, 1.53, -0.02]} scale={[0.12, 0.24, 0.12]} rotation={[0, 0, -0.45]} material={m.ridge} />
        <Spike position={[0.34, 1.48, -0.02]} scale={[0.1, 0.2, 0.1]} rotation={[0, 0, 0.4]} material={m.mid} />

        <group name="SlimeHead" position={[0, 1.8, 0]}>
          {/* Oversized squared skull with stepped cheek and brow planes. */}
          <Block name="SlimeHeadShape" scale={[1.12, 0.94, 0.94]} material={m.hide} />
          <Block position={[0, -0.34, 0.18]} scale={[0.86, 0.28, 0.72]} material={m.mid} />
          <Block position={[-0.34, 0.43, 0.19]} scale={[0.42, 0.16, 0.24]} rotation={[0, 0, -0.1]} material={m.ridge} />
          <Block position={[0.39, 0.4, 0.17]} scale={[0.34, 0.12, 0.2]} rotation={[0, 0, 0.14]} material={m.mid} />
          <Block position={[0.48, -0.22, 0.08]} scale={[0.16, 0.32, 0.2]} rotation={[0, 0, -0.15]} material={m.ridge} />
          <Block position={[-0.48, -0.28, 0.25]} scale={[0.12, 0.2, 0.08]} rotation={[0, 0, 0.2]} material={m.ridge} />
          <Spike position={[-0.48, 0.48, 0.08]} scale={[0.12, 0.2, 0.12]} rotation={[0, 0, -0.35]} material={m.mid} />
          <Spike position={[0.48, 0.48, 0.02]} scale={[0.1, 0.18, 0.1]} rotation={[0, 0, 0.45]} material={m.ridge} />
          {/* Deep sockets, angled brows and bright toxic-yellow eyes. */}
          <Block position={[-0.23, 0.08, 0.475]} scale={[0.29, 0.22, 0.055]} rotation={[0, 0, -0.16]} material={m.socket} />
          <Block position={[0.23, 0.08, 0.475]} scale={[0.29, 0.22, 0.055]} rotation={[0, 0, 0.16]} material={m.socket} />
          <Block position={[-0.23, 0.2, 0.49]} scale={[0.34, 0.09, 0.08]} rotation={[0, 0, 0.17]} material={m.dark} />
          <Block position={[0.23, 0.2, 0.49]} scale={[0.34, 0.09, 0.08]} rotation={[0, 0, -0.17]} material={m.dark} />
          <Block position={[-0.23, 0.075, 0.51]} scale={[0.16, 0.055, 0.035]} material={m.eye} />
          <Block position={[0.23, 0.075, 0.51]} scale={[0.16, 0.055, 0.035]} material={m.eye} />
          {/* Wide jagged maw, ivory fangs and long red tongue. */}
          <Block position={[0, -0.25, 0.48]} scale={[0.56, 0.25, 0.07]} material={m.socket} />
          <Block position={[0, -0.39, 0.47]} scale={[0.42, 0.06, 0.06]} material={m.dark} />
          <Spike position={[-0.2, -0.17, 0.535]} scale={[0.11, 0.22, 0.09]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Spike position={[0.16, -0.17, 0.535]} scale={[0.09, 0.17, 0.08]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Spike position={[0.31, -0.29, 0.535]} scale={[0.08, 0.16, 0.08]} material={m.tooth} />
          <group name="SlimeTongue" position={[0.02, -0.35, 0.56]} rotation={[0.18, 0, -0.06]}>
            <Block position={[0, -0.15, 0]} scale={[0.17, 0.3, 0.08]} material={m.tongue} />
            <Block position={[0.02, -0.39, 0]} scale={[0.2, 0.22, 0.08]} rotation={[0, 0, 0.08]} material={m.tongue} />
            <Block position={[-0.02, -0.55, 0]} scale={[0.17, 0.14, 0.08]} rotation={[0, 0, -0.18]} material={m.tongue} />
          </group>
        </group>

        {/* Long heavy arms, now with brighter slime highlights and chunky claws. */}
        <group name="SlimeArmL" position={[-0.55, 1.36, 0]}>
          <Block position={[0, -0.2, 0]} scale={[0.38, 0.48, 0.36]} rotation={[0, 0, -0.12]} material={m.hide} />
          <Block position={[-0.12, -0.42, 0.12]} scale={[0.12, 0.18, 0.08]} material={m.ridge} />
          <group name="SlimeElbowL" position={[0, -0.52, 0]}>
            <Block position={[0, -0.18, 0]} scale={[0.28, 0.4, 0.29]} rotation={[0, 0, 0.08]} material={m.hide} />
            <Block position={[-0.02, -0.43, 0.05]} scale={[0.34, 0.24, 0.32]} material={m.dark} />
            <Block position={[-0.02, -0.4, 0.09]} scale={[0.27, 0.17, 0.29]} material={m.mid} />
            <Spike position={[-0.12, -0.59, 0.17]} scale={[0.1, 0.22, 0.1]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0.08, -0.59, 0.17]} scale={[0.1, 0.2, 0.1]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0.19, -0.48, 0.08]} scale={[0.08, 0.16, 0.08]} rotation={[0, 0, -0.8]} material={m.claw} />
          </group>
        </group>
        <group name="SlimeArmR" position={[0.55, 1.36, 0]}>
          <Block position={[0, -0.2, 0]} scale={[0.38, 0.48, 0.36]} rotation={[0, 0, 0.12]} material={m.hide} />
          <Block position={[0.12, -0.42, 0.12]} scale={[0.12, 0.18, 0.08]} material={m.ridge} />
          <group name="SlimeElbowR" position={[0, -0.52, 0]}>
            <Block position={[0, -0.18, 0]} scale={[0.28, 0.4, 0.29]} rotation={[0, 0, -0.08]} material={m.hide} />
            <Block position={[0.02, -0.43, 0.05]} scale={[0.34, 0.24, 0.32]} material={m.dark} />
            <Block position={[0.02, -0.4, 0.09]} scale={[0.27, 0.17, 0.29]} material={m.mid} />
            <Spike position={[-0.08, -0.59, 0.17]} scale={[0.1, 0.2, 0.1]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0.12, -0.59, 0.17]} scale={[0.1, 0.22, 0.1]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[-0.19, -0.48, 0.08]} scale={[0.08, 0.16, 0.08]} rotation={[0, 0, 0.8]} material={m.claw} />
          </group>
        </group>

        {/* Short thick legs and oversized feet maintain the shambling silhouette. */}
        <group name="SlimeLegL" position={[-0.25, 0.66, 0]}>
          <Block position={[0, -0.08, 0]} scale={[0.34, 0.27, 0.34]} material={m.hide} />
          <group name="SlimeKneeL" position={[0, -0.2, 0]}>
            <Block position={[0, -0.08, 0]} scale={[0.29, 0.22, 0.29]} material={m.dark} />
            <Block position={[0, -0.19, 0.1]} scale={[0.38, 0.14, 0.43]} material={m.hide} />
            <Block position={[-0.1, -0.12, 0.28]} scale={[0.12, 0.1, 0.16]} material={m.ridge} />
          </group>
        </group>
        <group name="SlimeLegR" position={[0.25, 0.66, 0]}>
          <Block position={[0, -0.08, 0]} scale={[0.34, 0.27, 0.34]} material={m.hide} />
          <group name="SlimeKneeR" position={[0, -0.2, 0]}>
            <Block position={[0, -0.08, 0]} scale={[0.29, 0.22, 0.29]} material={m.dark} />
            <Block position={[0, -0.19, 0.1]} scale={[0.38, 0.14, 0.43]} material={m.hide} />
            <Block position={[0.1, -0.12, 0.28]} scale={[0.12, 0.1, 0.16]} material={m.ridge} />
          </group>
        </group>
      </group>
    </group>
  )
}
