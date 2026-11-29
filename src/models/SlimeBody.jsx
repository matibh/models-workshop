import { useMemo } from 'react'
import { MeshPhysicalMaterial } from 'three'

// The Slime is authored on a strict 3-unit voxel grid. All joint groups are
// deliberately kept under their legacy names so the live animator and GLB
// baker continue to find the same pivots.
function Block({ position = [0, 0, 0], scale = [1, 1, 1], material, rotation = [0, 0, 0], name }) {
  return (
    <mesh
      name={name}
      position={position}
      scale={scale}
      rotation={rotation}
      material={material}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Arm({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={`SlimeArm${side}`} position={[sign * 0.68, 1.6, 0]}>
      {/* Shoulder pivot; the cap bridges the head/torso silhouette cleanly. */}
      <Block position={[0, -0.07, 0]} scale={[0.4, 0.22, 0.4]} material={m.highlight} />
      {/* Upper arm: 0.36 × 0.60 × 0.36. */}
      <Block position={[0, -0.3, 0]} scale={[0.36, 0.6, 0.36]} material={m.skin} />
      <Block position={[0, -0.43, 0.188]} scale={[0.2, 0.12, 0.025]} material={m.highlight} />
      <group name={`SlimeElbow${side}`} position={[0, -0.6, 0]}>
        {/* Square elbow overlaps both bones so there is no visible seam. */}
        <Block position={[0, -0.015, 0]} scale={[0.37, 0.17, 0.37]} material={m.mid} />
        {/* Forearm: 0.34 × 0.53 × 0.34. */}
        <Block position={[0, -0.265, 0]} scale={[0.34, 0.53, 0.34]} material={m.skin} />
        <Block position={[0, -0.39, 0.176]} scale={[0.19, 0.11, 0.025]} material={m.highlight} />
        {/* Large square palm: 0.42 × 0.35 × 0.42. */}
        <Block position={[0, -0.705, 0.015]} scale={[0.42, 0.35, 0.42]} material={m.mid} />
        {/* Three distinct voxel fingers, integrated into the front of the palm. */}
        <Block position={[-0.135, -0.76, 0.245]} scale={[0.09, 0.14, 0.09]} material={m.skin} />
        <Block position={[0, -0.77, 0.25]} scale={[0.09, 0.15, 0.09]} material={m.highlight} />
        <Block position={[0.135, -0.76, 0.245]} scale={[0.09, 0.14, 0.09]} material={m.skin} />
        {/* Thumb sits on the inner edge; mirrored with the hand. */}
        <Block position={[-sign * 0.205, -0.69, 0.12]} scale={[0.11, 0.2, 0.16]} material={m.highlight} />
      </group>
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={`SlimeLeg${side}`} position={[sign * 0.29, 0.87, 0]}>
      {/* Upper leg + lower leg form a continuous 0.65-unit limb. */}
      <Block position={[0, -0.165, 0]} scale={[0.36, 0.33, 0.4]} material={m.skin} />
      <Block position={[0, -0.22, 0.207]} scale={[0.2, 0.1, 0.025]} material={m.highlight} />
      <group name={`SlimeKnee${side}`} position={[0, -0.33, 0]}>
        <Block position={[0, -0.16, 0]} scale={[0.36, 0.32, 0.4]} material={m.mid} />
        <Block position={[0, -0.15, 0.207]} scale={[0.19, 0.1, 0.025]} material={m.highlight} />
        {/* Broad foot: 0.46 × 0.22 × 0.48; its underside is exactly Y = 0. */}
        <Block position={[0, -0.43, 0.1]} scale={[0.46, 0.22, 0.48]} material={m.skin} />
        <Block position={[0, -0.43, 0.345]} scale={[0.3, 0.1, 0.025]} material={m.dark} />
      </group>
    </group>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    skin: new MeshPhysicalMaterial({
      color: '#79DC43',
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.32,
      flatShading: true,
    }),
    highlight: new MeshPhysicalMaterial({
      color: '#A3F46A',
      roughness: 0.28,
      clearcoat: 0.2,
      clearcoatRoughness: 0.3,
      flatShading: true,
    }),
    mid: new MeshPhysicalMaterial({
      color: '#59BD35',
      roughness: 0.34,
      clearcoat: 0.14,
      clearcoatRoughness: 0.36,
      flatShading: true,
    }),
    dark: new MeshPhysicalMaterial({
      color: '#347F28',
      roughness: 0.52,
      flatShading: true,
    }),
    deep: new MeshPhysicalMaterial({
      color: '#1D4C1B',
      roughness: 0.66,
      flatShading: true,
    }),
    socket: new MeshPhysicalMaterial({
      color: '#102616',
      roughness: 0.7,
      flatShading: true,
    }),
    eye: new MeshPhysicalMaterial({
      color: '#E7F34A',
      emissive: '#849E18',
      emissiveIntensity: 0.18,
      roughness: 0.26,
      clearcoat: 0.25,
      flatShading: true,
    }),
    pupil: new MeshPhysicalMaterial({
      color: '#10190B',
      roughness: 0.42,
      flatShading: true,
    }),
    mouth: new MeshPhysicalMaterial({
      color: '#101C12',
      roughness: 0.85,
      flatShading: true,
    }),
    tooth: new MeshPhysicalMaterial({
      color: '#F0EBCB',
      roughness: 0.4,
      flatShading: true,
    }),
    tongue: new MeshPhysicalMaterial({
      color: '#D94863',
      roughness: 0.38,
      flatShading: true,
    }),
  }), [])

  return (
    <group name="SlimeRoot" userData={{ rig: 'slime', skinId: skin?.id ?? 'slime', normalizedHeight: 3 }}>
      {/* Body pivot is at floor level; this makes the static bounds exactly 3 units. */}
      <group name="SlimeBody">
        {/* Torso: 1.00 × 0.85 × 0.70, between Y = 0.84 and 1.69. */}
        <Block name="SlimeTorso" position={[0, 1.265, 0]} scale={[1, 0.85, 0.7]} material={m.skin} />
        {/* Controlled color blocking stays inside the torso's outer bounds. */}
        <Block position={[-0.29, 1.48, 0.365]} scale={[0.28, 0.16, 0.03]} material={m.highlight} />
        <Block position={[0.27, 1.42, 0.365]} scale={[0.3, 0.18, 0.03]} material={m.mid} />
        <Block position={[0, 1.14, 0.365]} scale={[0.38, 0.22, 0.03]} material={m.dark} />
        <Block position={[0, 1.14, 0.385]} scale={[0.18, 0.13, 0.018]} material={m.highlight} />
        <Block position={[-0.48, 1.05, 0.12]} scale={[0.04, 0.22, 0.32]} material={m.dark} />
        <Block position={[0.48, 1.05, -0.1]} scale={[0.04, 0.22, 0.3]} material={m.highlight} />

        {/* Head pivot is centered at Y = 2.325; cube bounds are 1.65–3.00. */}
        <group name="SlimeHead" position={[0, 2.325, 0]}>
          {/* Dominant 1.55 × 1.35 × 1.35 voxel head. */}
          <Block name="SlimeHeadShape" scale={[1.55, 1.35, 1.35]} material={m.skin} />
          {/* Subtle stepped crown and cheek planes; none exceed the head bounds. */}
          <Block position={[-0.48, 0.57, 0.625]} scale={[0.3, 0.12, 0.1]} material={m.highlight} />
          <Block position={[0.42, 0.57, 0.625]} scale={[0.28, 0.12, 0.1]} material={m.mid} />
          <Block position={[-0.68, -0.2, 0.53]} scale={[0.16, 0.28, 0.22]} material={m.mid} />
          <Block position={[0.68, -0.18, 0.53]} scale={[0.16, 0.26, 0.22]} material={m.highlight} />
          <Block position={[-0.55, 0.26, -0.68]} scale={[0.16, 0.22, 0.035]} material={m.dark} />
          <Block position={[0.55, 0.22, -0.68]} scale={[0.16, 0.2, 0.035]} material={m.mid} />

          {/* Recessed square sockets; paired eye blocks are perfectly symmetric. */}
          <Block position={[-0.34, 0.14, 0.69]} scale={[0.38, 0.32, 0.045]} material={m.socket} />
          <Block position={[0.34, 0.14, 0.69]} scale={[0.38, 0.32, 0.045]} material={m.socket} />
          <Block position={[-0.34, 0.14, 0.719]} scale={[0.25, 0.23, 0.035]} material={m.eye} />
          <Block position={[0.34, 0.14, 0.719]} scale={[0.25, 0.23, 0.035]} material={m.eye} />
          <Block position={[-0.34, 0.14, 0.744]} scale={[0.085, 0.18, 0.025]} material={m.pupil} />
          <Block position={[0.34, 0.14, 0.744]} scale={[0.085, 0.18, 0.025]} material={m.pupil} />
          {/* Heavy brows frame the eyes without obscuring their symmetry. */}
          <Block position={[-0.34, 0.39, 0.704]} scale={[0.42, 0.105, 0.09]} rotation={[0, 0, 0.13]} material={m.dark} />
          <Block position={[0.34, 0.39, 0.704]} scale={[0.42, 0.105, 0.09]} rotation={[0, 0, -0.13]} material={m.dark} />
          {/* Wide rectangular mouth, block teeth and a compact tongue. */}
          <Block position={[0, -0.31, 0.694]} scale={[0.64, 0.26, 0.045]} material={m.mouth} />
          <Block position={[-0.2, -0.22, 0.724]} scale={[0.13, 0.105, 0.035]} material={m.tooth} />
          <Block position={[0.19, -0.22, 0.724]} scale={[0.13, 0.105, 0.035]} material={m.tooth} />
          <Block position={[0, -0.405, 0.724]} scale={[0.14, 0.07, 0.035]} material={m.tooth} />
          <group name="SlimeTongue" position={[0.02, -0.405, 0.735]}>
            <Block position={[0, -0.055, 0]} scale={[0.15, 0.13, 0.035]} material={m.tongue} />
            <Block position={[0.035, -0.14, 0.006]} scale={[0.12, 0.08, 0.035]} material={m.tongue} />
          </group>
          {/* Tiny square pigment flecks give the slime its own identity. */}
          <Block position={[-0.54, -0.48, 0.65]} scale={[0.12, 0.1, 0.04]} material={m.highlight} />
          <Block position={[0.53, -0.48, 0.65]} scale={[0.12, 0.1, 0.04]} material={m.dark} />
          <Block position={[0.13, 0.62, 0.66]} scale={[0.16, 0.08, 0.03]} material={m.highlight} />
        </group>

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
