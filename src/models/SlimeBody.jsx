import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'

function Block({ name, position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Blob({ position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.5, 0]} />
    </mesh>
  )
}

function Orb({ position, scale, material }) {
  return (
    <mesh position={position} scale={scale} material={material} castShadow>
      <sphereGeometry args={[0.5, 8, 6]} />
    </mesh>
  )
}

function Spike({ position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} material={material} castShadow>
      <coneGeometry args={[0.5, 1, 5, 1]} />
    </mesh>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    hide: new MeshStandardMaterial({ color: '#91d34b', roughness: 0.72, flatShading: true }),
    ridge: new MeshStandardMaterial({ color: '#c8f477', roughness: 0.7, flatShading: true }),
    mid: new MeshStandardMaterial({ color: '#69b83d', roughness: 0.82, flatShading: true }),
    dark: new MeshStandardMaterial({ color: '#3d702e', roughness: 0.95, flatShading: true }),
    shade: new MeshStandardMaterial({ color: '#294c25', roughness: 1, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#11190d', roughness: 1, flatShading: true }),
    eye: new MeshStandardMaterial({ color: '#fff071', emissive: '#dbc72c', emissiveIntensity: 1.55, roughness: 0.18 }),
    pupil: new MeshStandardMaterial({ color: '#20220c', roughness: 0.32 }),
    tongue: new MeshStandardMaterial({ color: '#d3485d', roughness: 0.66, flatShading: true }),
    tongueLight: new MeshStandardMaterial({ color: '#f0787d', roughness: 0.62, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#f5e9c8', roughness: 0.82, flatShading: true }),
    claw: new MeshStandardMaterial({ color: '#47732c', roughness: 0.92, flatShading: true }),
  }), [])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* A hunched, broad torso with uneven goo bulges instead of a clean cube. */}
        <Block name="SlimeTorso" position={[0, 1.02, 0]} scale={[0.84, 0.86, 0.68]} material={m.hide} />
        <Blob position={[-0.34, 1.31, 0.02]} scale={[0.28, 0.3, 0.34]} material={m.mid} />
        <Blob position={[0.34, 1.25, 0.02]} scale={[0.3, 0.28, 0.32]} material={m.hide} />
        <Block position={[0, 1.18, 0.35]} scale={[0.49, 0.38, 0.045]} material={m.mid} />
        <Block position={[0, 1.19, 0.38]} scale={[0.34, 0.23, 0.035]} material={m.ridge} />
        <Block position={[-0.23, 1.02, 0.386]} scale={[0.1, 0.27, 0.025]} rotation={[0, 0, 0.12]} material={m.dark} />
        <Block position={[0.02, 0.98, 0.39]} scale={[0.08, 0.2, 0.025]} rotation={[0, 0, -0.08]} material={m.dark} />
        <Block position={[0.24, 1.04, 0.386]} scale={[0.1, 0.25, 0.025]} rotation={[0, 0, -0.12]} material={m.dark} />
        <Blob position={[-0.39, 0.78, 0.25]} scale={[0.15, 0.24, 0.13]} material={m.ridge} rotation={[0, 0, -0.25]} />
        <Blob position={[0.37, 0.88, 0.28]} scale={[0.14, 0.2, 0.12]} material={m.mid} rotation={[0, 0, 0.24]} />
        <Blob position={[-0.43, 1.46, -0.02]} scale={[0.2, 0.18, 0.24]} material={m.ridge} />
        <Blob position={[0.43, 1.42, -0.02]} scale={[0.2, 0.16, 0.23]} material={m.mid} />
        {/* A few raised ridges and hanging drops break up the flat silhouette. */}
        <Spike position={[-0.31, 1.55, -0.02]} scale={[0.13, 0.25, 0.13]} rotation={[0, 0, -0.42]} material={m.ridge} />
        <Spike position={[0.32, 1.52, -0.04]} scale={[0.11, 0.2, 0.11]} rotation={[0, 0, 0.38]} material={m.mid} />
        <Blob position={[-0.42, 0.63, 0.15]} scale={[0.09, 0.16, 0.1]} material={m.ridge} />
        <Blob position={[0.43, 0.69, 0.12]} scale={[0.08, 0.13, 0.09]} material={m.ridge} />

        <group name="SlimeHead" position={[0, 1.83, 0]}>
          {/* Oversized square head, slightly lopsided and chipped at the crown. */}
          <Block name="SlimeHeadShape" scale={[1.18, 1.04, 0.98]} material={m.hide} />
          <Blob position={[-0.47, 0.35, 0.02]} scale={[0.2, 0.27, 0.32]} material={m.ridge} rotation={[0, 0, -0.24]} />
          <Blob position={[0.48, 0.3, -0.02]} scale={[0.19, 0.24, 0.29]} material={m.mid} rotation={[0, 0, 0.2]} />
          <Block position={[-0.36, 0.49, 0.2]} scale={[0.38, 0.13, 0.22]} rotation={[0, 0, -0.12]} material={m.ridge} />
          <Block position={[0.38, 0.43, 0.18]} scale={[0.31, 0.12, 0.2]} rotation={[0, 0, 0.16]} material={m.mid} />
          <Spike position={[-0.47, 0.5, 0.04]} scale={[0.12, 0.21, 0.12]} rotation={[0, 0, -0.42]} material={m.mid} />
          <Spike position={[0.49, 0.46, 0.02]} scale={[0.1, 0.17, 0.1]} rotation={[0, 0, 0.48]} material={m.ridge} />
          <Blob position={[0.02, 0.56, -0.37]} scale={[0.27, 0.14, 0.2]} material={m.dark} />

          {/* Deep, uneven eye sockets, glowing eyes and narrow vertical pupils. */}
          <Block position={[-0.26, 0.1, 0.493]} scale={[0.34, 0.29, 0.055]} rotation={[0, 0, -0.15]} material={m.socket} />
          <Block position={[0.25, 0.07, 0.493]} scale={[0.33, 0.27, 0.055]} rotation={[0, 0, 0.14]} material={m.socket} />
          <Block position={[-0.25, 0.27, 0.51]} scale={[0.4, 0.1, 0.08]} rotation={[0, 0, 0.2]} material={m.dark} />
          <Block position={[0.25, 0.24, 0.51]} scale={[0.37, 0.1, 0.08]} rotation={[0, 0, -0.18]} material={m.dark} />
          <Orb position={[-0.25, 0.09, 0.55]} scale={[0.15, 0.16, 0.1]} material={m.eye} />
          <Orb position={[0.25, 0.06, 0.55]} scale={[0.14, 0.15, 0.1]} material={m.eye} />
          <Block position={[-0.25, 0.09, 0.641]} scale={[0.045, 0.12, 0.025]} material={m.pupil} />
          <Block position={[0.25, 0.06, 0.641]} scale={[0.04, 0.11, 0.025]} material={m.pupil} />
          <Blob position={[-0.42, -0.03, 0.48]} scale={[0.09, 0.12, 0.06]} material={m.ridge} />
          <Blob position={[0.42, -0.06, 0.48]} scale={[0.09, 0.12, 0.06]} material={m.mid} />

          {/* Torn-open mouth with an offset jaw, irregular fangs and a loose tongue. */}
          <Block position={[0, -0.28, 0.49]} scale={[0.62, 0.29, 0.075]} material={m.socket} />
          <Block position={[0.02, -0.45, 0.48]} scale={[0.5, 0.1, 0.09]} rotation={[0, 0, -0.04]} material={m.dark} />
          <Spike position={[-0.23, -0.18, 0.55]} scale={[0.105, 0.2, 0.085]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Spike position={[-0.04, -0.17, 0.56]} scale={[0.075, 0.14, 0.07]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Spike position={[0.18, -0.18, 0.55]} scale={[0.1, 0.19, 0.08]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Spike position={[0.28, -0.37, 0.55]} scale={[0.07, 0.13, 0.07]} material={m.tooth} />
          <group name="SlimeTongue" position={[0.05, -0.42, 0.57]} rotation={[0.16, 0, -0.09]}>
            <Block position={[0, -0.11, 0]} scale={[0.16, 0.22, 0.07]} material={m.tongue} />
            <Block position={[0.025, -0.27, 0.015]} scale={[0.19, 0.18, 0.075]} rotation={[0, 0, 0.12]} material={m.tongue} />
            <Blob position={[0.035, -0.37, 0.025]} scale={[0.1, 0.09, 0.07]} material={m.tongueLight} />
          </group>
        </group>

        {/* Long, drooping arms. Joint groups and names stay compatible with the rig. */}
        <group name="SlimeArmL" position={[-0.56, 1.37, 0]}>
          <Block position={[0, -0.19, 0]} scale={[0.39, 0.48, 0.37]} rotation={[0, 0, -0.14]} material={m.hide} />
          <Blob position={[-0.12, -0.36, 0.12]} scale={[0.14, 0.19, 0.13]} material={m.ridge} />
          <Blob position={[0.11, -0.4, -0.03]} scale={[0.15, 0.2, 0.15]} material={m.mid} />
          <group name="SlimeElbowL" position={[0, -0.52, 0]}>
            <Block position={[0, -0.18, 0]} scale={[0.3, 0.4, 0.3]} rotation={[0, 0, 0.1]} material={m.hide} />
            <Blob position={[-0.04, -0.38, 0.06]} scale={[0.22, 0.2, 0.2]} material={m.mid} />
            <Block position={[-0.02, -0.42, 0.08]} scale={[0.31, 0.16, 0.27]} material={m.dark} />
            <Blob position={[-0.02, -0.42, 0.12]} scale={[0.23, 0.12, 0.2]} material={m.ridge} />
            <Blob position={[-0.02, -0.59, 0.12]} scale={[0.2, 0.17, 0.18]} material={m.hide} />
            <Spike position={[-0.17, -0.66, 0.18]} scale={[0.095, 0.22, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0, -0.7, 0.2]} scale={[0.1, 0.25, 0.1]} rotation={[0, 0, Math.PI]} material={m.ridge} />
            <Spike position={[0.16, -0.64, 0.17]} scale={[0.09, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Blob position={[-0.19, -0.53, -0.03]} scale={[0.1, 0.15, 0.11]} material={m.ridge} />
          </group>
        </group>

        <group name="SlimeArmR" position={[0.56, 1.37, 0]}>
          <Block position={[0, -0.19, 0]} scale={[0.39, 0.48, 0.37]} rotation={[0, 0, 0.14]} material={m.hide} />
          <Blob position={[0.12, -0.36, 0.12]} scale={[0.14, 0.19, 0.13]} material={m.ridge} />
          <Blob position={[-0.11, -0.4, -0.03]} scale={[0.15, 0.2, 0.15]} material={m.mid} />
          <group name="SlimeElbowR" position={[0, -0.52, 0]}>
            <Block position={[0, -0.18, 0]} scale={[0.3, 0.4, 0.3]} rotation={[0, 0, -0.1]} material={m.hide} />
            <Blob position={[0.04, -0.38, 0.06]} scale={[0.22, 0.2, 0.2]} material={m.mid} />
            <Block position={[0.02, -0.42, 0.08]} scale={[0.31, 0.16, 0.27]} material={m.dark} />
            <Blob position={[0.02, -0.42, 0.12]} scale={[0.23, 0.12, 0.2]} material={m.ridge} />
            <Blob position={[0.02, -0.59, 0.12]} scale={[0.2, 0.17, 0.18]} material={m.hide} />
            <Spike position={[-0.16, -0.64, 0.17]} scale={[0.09, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Spike position={[0.02, -0.7, 0.2]} scale={[0.1, 0.25, 0.1]} rotation={[0, 0, Math.PI]} material={m.ridge} />
            <Spike position={[0.17, -0.66, 0.18]} scale={[0.095, 0.22, 0.09]} rotation={[0, 0, Math.PI]} material={m.claw} />
            <Blob position={[0.19, -0.53, -0.03]} scale={[0.1, 0.15, 0.11]} material={m.ridge} />
          </group>
        </group>

        {/* Short, sturdy legs and broad feet keep the low, shambling stance. */}
        <group name="SlimeLegL" position={[-0.25, 0.66, 0]}>
          <Block position={[0, -0.08, 0]} scale={[0.35, 0.3, 0.35]} material={m.hide} />
          <Blob position={[-0.08, -0.18, 0.03]} scale={[0.16, 0.16, 0.16]} material={m.ridge} />
          <group name="SlimeKneeL" position={[0, -0.2, 0]}>
            <Block position={[0, -0.08, 0]} scale={[0.3, 0.22, 0.3]} material={m.dark} />
            <Block position={[0, -0.2, 0.1]} scale={[0.4, 0.15, 0.43]} material={m.hide} />
            <Blob position={[-0.12, -0.15, 0.27]} scale={[0.1, 0.09, 0.1]} material={m.ridge} />
            <Blob position={[0.12, -0.15, 0.27]} scale={[0.09, 0.08, 0.09]} material={m.mid} />
          </group>
        </group>
        <group name="SlimeLegR" position={[0.25, 0.66, 0]}>
          <Block position={[0, -0.08, 0]} scale={[0.35, 0.3, 0.35]} material={m.hide} />
          <Blob position={[0.08, -0.18, 0.03]} scale={[0.16, 0.16, 0.16]} material={m.mid} />
          <group name="SlimeKneeR" position={[0, -0.2, 0]}>
            <Block position={[0, -0.08, 0]} scale={[0.3, 0.22, 0.3]} material={m.dark} />
            <Block position={[0, -0.2, 0.1]} scale={[0.4, 0.15, 0.43]} material={m.hide} />
            <Blob position={[-0.12, -0.15, 0.27]} scale={[0.09, 0.08, 0.09]} material={m.mid} />
            <Blob position={[0.12, -0.15, 0.27]} scale={[0.1, 0.09, 0.1]} material={m.ridge} />
          </group>
        </group>
      </group>
    </group>
  )
}
