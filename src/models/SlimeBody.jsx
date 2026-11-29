import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'

// The slime is a creature made from a few large, readable masses.  The named
// groups are kept stable because the workshop animator addresses them directly.
function Box({ name, position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Facet({ position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.5, 0]} />
    </mesh>
  )
}

function Eye({ position, material }) {
  return (
    <mesh position={position} scale={[0.105, 0.13, 0.07]} material={material} castShadow>
      <sphereGeometry args={[1, 8, 6]} />
    </mesh>
  )
}

function Taper({ position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} material={material} castShadow>
      <coneGeometry args={[0.5, 1, 5, 1]} />
    </mesh>
  )
}

function Arm({ side, m }) {
  const left = side === 'L'
  const s = left ? -1 : 1
  return (
    <group name={`SlimeArm${side}`} position={[s * 0.59, 1.48, 0]}>
      {/* Long, sloping upper arm: broad at the shoulder, narrow at the wrist. */}
      <mesh position={[s * 0.035, -0.34, 0]} rotation={[0, 0, -s * 0.08]} material={m.body} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.23, 0.72, 6, 1]} />
      </mesh>
      <Facet position={[s * 0.03, -0.13, 0.02]} scale={[0.23, 0.22, 0.22]} material={m.light} />
      <Facet position={[-s * 0.11, -0.5, 0.04]} scale={[0.14, 0.18, 0.13]} material={m.mid} />

      <group name={`SlimeElbow${side}`} position={[s * 0.06, -0.72, 0]}>
        <Facet position={[0, 0, 0]} scale={[0.2, 0.2, 0.2]} material={m.body} />
        {/* Forearm hangs lower than the elbow and ends in a wide goo palm. */}
        <mesh position={[s * 0.025, -0.28, 0.015]} rotation={[0, 0, s * 0.05]} material={m.body} castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.19, 0.58, 6, 1]} />
        </mesh>
        <Facet position={[0, -0.56, 0.06]} scale={[0.2, 0.18, 0.17]} material={m.mid} />
        <Facet position={[s * 0.035, -0.58, 0.13]} scale={[0.17, 0.14, 0.1]} material={m.light} />
        {/* Three thick tapered fingers; asymmetry makes the silhouette less mechanical. */}
        <Taper position={[-0.13, -0.77, 0.16]} scale={[0.13, 0.34, 0.12]} rotation={[0, 0, -0.12]} material={m.body} />
        <Taper position={[0, -0.82, 0.18]} scale={[0.14, 0.4, 0.13]} material={m.light} />
        <Taper position={[0.13, -0.75, 0.14]} scale={[0.12, 0.3, 0.11]} rotation={[0, 0, 0.16]} material={m.mid} />
        <Facet position={[-0.17, -0.63, 0.08]} scale={[0.08, 0.12, 0.09]} material={m.light} />
      </group>
    </group>
  )
}

function Leg({ side, m }) {
  const left = side === 'L'
  const s = left ? -1 : 1
  return (
    <group name={`SlimeLeg${side}`} position={[s * 0.25, 0.68, 0]}>
      <mesh position={[0, -0.1, 0]} material={m.body} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.19, 0.31, 6, 1]} />
      </mesh>
      <Facet position={[s * 0.035, -0.2, 0.015]} scale={[0.18, 0.13, 0.18]} material={m.light} />
      <group name={`SlimeKnee${side}`} position={[0, -0.25, 0]}>
        <Facet position={[0, -0.04, 0]} scale={[0.17, 0.16, 0.17]} material={m.mid} />
        <Box position={[0, -0.17, 0.07]} scale={[0.34, 0.16, 0.42]} material={m.body} />
        <Facet position={[s * 0.08, -0.12, 0.24]} scale={[0.1, 0.08, 0.1]} material={m.light} />
        <Facet position={[-s * 0.09, -0.12, 0.24]} scale={[0.09, 0.07, 0.09]} material={m.mid} />
      </group>
    </group>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    body: new MeshStandardMaterial({ color: '#83ce43', roughness: 0.68, flatShading: true }),
    light: new MeshStandardMaterial({ color: '#c5f477', roughness: 0.62, flatShading: true }),
    mid: new MeshStandardMaterial({ color: '#5cae35', roughness: 0.78, flatShading: true }),
    dark: new MeshStandardMaterial({ color: '#315d2b', roughness: 0.9, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#14200f', roughness: 0.92, flatShading: true }),
    eye: new MeshStandardMaterial({ color: '#fff078', emissive: '#d9c52a', emissiveIntensity: 1.7, roughness: 0.18 }),
    pupil: new MeshStandardMaterial({ color: '#20250d', roughness: 0.35 }),
    mouth: new MeshStandardMaterial({ color: '#171b11', roughness: 1, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#f3e8ca', roughness: 0.78, flatShading: true }),
    core: new MeshStandardMaterial({ color: '#b9ed61', emissive: '#6b9e2c', emissiveIntensity: 0.18, roughness: 0.48 }),
  }), [])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* Compact, powerful body: a wide chest tapering into a soft belly. */}
        <Facet position={[0, 1.08, 0]} scale={[0.92, 0.76, 0.68]} material={m.body} />
        <Facet position={[0, 0.79, 0.02]} scale={[0.68, 0.43, 0.58]} material={m.mid} />
        <Facet position={[0, 1.36, -0.015]} scale={[0.82, 0.43, 0.62]} material={m.body} />
        <Facet position={[-0.38, 1.26, 0.02]} scale={[0.27, 0.28, 0.3]} material={m.light} />
        <Facet position={[0.39, 1.23, 0.02]} scale={[0.25, 0.24, 0.29]} material={m.mid} />
        {/* A luminous gel core visible beneath the translucent-looking surface. */}
        <Facet position={[0, 1.07, 0.34]} scale={[0.23, 0.29, 0.09]} material={m.core} />
        <Facet position={[0, 1.08, 0.405]} scale={[0.11, 0.17, 0.045]} material={m.light} />
        {/* Small surface ridges, not armor plates or clothing. */}
        <Taper position={[-0.36, 1.55, -0.03]} scale={[0.12, 0.23, 0.12]} rotation={[0, 0, -0.38]} material={m.light} />
        <Taper position={[0.36, 1.53, -0.04]} scale={[0.1, 0.19, 0.1]} rotation={[0, 0, 0.42]} material={m.mid} />
        <Facet position={[-0.43, 0.78, 0.13]} scale={[0.13, 0.18, 0.12]} material={m.light} />
        <Facet position={[0.42, 0.88, 0.1]} scale={[0.12, 0.16, 0.11]} material={m.mid} />

        {/* Huge head is the defining feature: broad, heavy and slightly uneven. */}
        <group name="SlimeHead" position={[0, 1.91, 0]}>
          <Facet name="SlimeHeadShape" position={[0, 0.08, 0]} scale={[1.28, 1.18, 1.12]} material={m.body} />
          <Box position={[0, -0.32, 0.16]} scale={[0.82, 0.28, 0.66]} material={m.mid} />
          <Facet position={[-0.49, 0.28, 0.03]} scale={[0.22, 0.3, 0.27]} material={m.light} />
          <Facet position={[0.5, 0.25, -0.015]} scale={[0.2, 0.27, 0.25]} material={m.mid} />
          {/* Crown folds and two hanging gel drips. */}
          <Facet position={[-0.24, 0.57, -0.08]} scale={[0.29, 0.14, 0.27]} material={m.light} />
          <Taper position={[-0.43, -0.18, 0.31]} scale={[0.11, 0.28, 0.1]} rotation={[0, 0, Math.PI]} material={m.light} />
          <Taper position={[0.43, -0.22, 0.3]} scale={[0.1, 0.22, 0.09]} rotation={[0, 0, Math.PI]} material={m.mid} />

          {/* Narrow, recessed eyes under heavy brows. */}
          <Box position={[-0.25, 0.12, 0.516]} scale={[0.34, 0.25, 0.06]} rotation={[0, 0, -0.12]} material={m.socket} />
          <Box position={[0.25, 0.1, 0.516]} scale={[0.34, 0.25, 0.06]} rotation={[0, 0, 0.16]} material={m.socket} />
          <Box position={[-0.25, 0.28, 0.53]} scale={[0.4, 0.11, 0.09]} rotation={[0, 0, 0.16]} material={m.dark} />
          <Box position={[0.25, 0.25, 0.53]} scale={[0.4, 0.11, 0.09]} rotation={[0, 0, -0.2]} material={m.dark} />
          <Eye position={[-0.25, 0.1, 0.56]} material={m.eye} />
          <Eye position={[0.25, 0.08, 0.56]} material={m.eye} />
          <Box position={[-0.25, 0.1, 0.625]} scale={[0.035, 0.12, 0.025]} material={m.pupil} />
          <Box position={[0.25, 0.08, 0.625]} scale={[0.035, 0.12, 0.025]} material={m.pupil} />

          {/* Wide crooked mouth with two unmistakable fangs. */}
          <Box position={[0, -0.28, 0.51]} scale={[0.56, 0.23, 0.075]} rotation={[0, 0, -0.035]} material={m.mouth} />
          <Box position={[0, -0.41, 0.49]} scale={[0.45, 0.075, 0.07]} material={m.dark} />
          <Taper position={[-0.19, -0.18, 0.56]} scale={[0.1, 0.2, 0.09]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Taper position={[0.2, -0.18, 0.56]} scale={[0.1, 0.18, 0.09]} rotation={[0, 0, Math.PI]} material={m.tooth} />
          <Taper position={[0.04, -0.37, 0.56]} scale={[0.07, 0.12, 0.07]} material={m.tooth} />
          {/* Keep the animated tongue pivot, but make the detail restrained. */}
          <group name="SlimeTongue" position={[0.02, -0.36, 0.57]}>
            <Facet position={[0, -0.08, 0]} scale={[0.09, 0.12, 0.06]} material={m.mid} />
          </group>
        </group>

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
