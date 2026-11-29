import { useMemo } from 'react'
import { MeshPhysicalMaterial } from 'three'

// Original voxel slime: one dominant head block, an integrated compact
// lower body, two tiny legs and two short side blocks. All visible geometry
// is box-based; the legacy joint names are retained for animation and GLB.
function Block({ name, position = [0, 0, 0], scale = [1, 1, 1], material }) {
  return (
    <mesh
      name={name}
      position={position}
      scale={scale}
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
    <group name={'SlimeArm' + side} position={[sign * 0.66, 0.57, 0]}>
      {/* One short rectangular appendage. No wrist, palm or fingers. */}
      <Block
        name={'SlimeArmBlock' + side}
        position={[sign * 0.09, -0.18, 0]}
        scale={[0.22, 0.38, 0.25]}
        material={m.skin}
      />
      <group name={'SlimeElbow' + side} position={[sign * 0.09, -0.38, 0]} />
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  const toes = [-0.225, 0, 0.225]
  return (
    // The upper leg is a short shin. The ankle/foot pivot carries the full foot.
    <group name={'SlimeLeg' + side} position={[sign * 0.3, 0.34, 0]}>
      <Block
        name={'SlimeLegBlock' + side}
        position={[0, -0.06, -0.02]}
        scale={[0.25, 0.12, 0.28]}
        material={m.mid}
      />
      <group name={'SlimeKnee' + side} position={[0, -0.12, 0]}>
        {/* Ankle compensation keeps the long foot sole parallel to the floor. */}
        <group name={'SlimeFoot' + side} position={[0, -0.08, 0]}>
          <Block
            name={'SlimeFootBlock' + side}
            position={[sign * 0.1, 0, 0.22]}
            scale={[0.65, 0.28, 0.85]}
            material={m.skin}
          />
          {/* Exactly three chunky square toes, separated and facing +Z. */}
          {toes.map((x, index) => (
            <Block
              key={index}
              name={'SlimeToe' + side + (index + 1)}
              position={[sign * 0.1 + x, -0.03, 0.79]}
              scale={[0.2, 0.22, 0.32]}
              material={index === 1 ? m.light : m.skin}
            />
          ))}
        </group>
      </group>
    </group>
  )
}

function Eye({ side, m }) {
  const centered = side === 'C'
  const sign = side === 'L' ? -1 : side === 'R' ? 1 : 0
  const inward = side === 'L' ? 0.035 : side === 'R' ? -0.035 : 0
  const rotation = side === 'L' ? -0.075 : side === 'R' ? 0.09 : 0
  const x = centered ? 0 : sign * 0.32
  const y = centered ? 1.14 : 0.91
  return (
    <group
      name={'SlimeEye' + side}
      position={[x, y, 0.6]}
      rotation={[0, 0, rotation]}
    >
      {/* Dark square socket, slime-yellow iris and compact dark pupil. */}
      <Block position={[0, 0, 0.022]} scale={[0.285, 0.205, 0.045]} material={m.darkGreen} />
      <Block position={[0, -0.005, 0.05]} scale={[0.225, 0.145, 0.025]} material={m.yellow} />
      <Block position={[inward, -0.012, 0.071]} scale={[0.072, 0.105, 0.02]} material={m.eye} />
      {/* Heavy upper lid keeps the sly Fitty-like expression. */}
      <Block position={[-sign * 0.008, 0.067, 0.065]} scale={[0.255, 0.065, 0.05]} material={m.skin} />
    </group>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    skin: new MeshPhysicalMaterial({
      color: '#79DC43',
      roughness: 0.32,
      metalness: 0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.32,
      flatShading: true,
    }),
    light: new MeshPhysicalMaterial({
      color: '#A3F46A',
      roughness: 0.3,
      clearcoat: 0.16,
      flatShading: true,
    }),
    mid: new MeshPhysicalMaterial({
      color: '#59BD35',
      roughness: 0.37,
      clearcoat: 0.12,
      flatShading: true,
    }),
    darkGreen: new MeshPhysicalMaterial({
      color: '#347F28',
      roughness: 0.46,
      flatShading: true,
    }),
    eye: new MeshPhysicalMaterial({
      color: '#142718',
      roughness: 0.4,
      flatShading: true,
    }),
    yellow: new MeshPhysicalMaterial({
      color: '#D9EF48',
      emissive: '#687B18',
      emissiveIntensity: 0.1,
      roughness: 0.28,
      flatShading: true,
    }),
    mouth: new MeshPhysicalMaterial({
      color: '#172018',
      roughness: 0.65,
      flatShading: true,
    }),
    tooth: new MeshPhysicalMaterial({
      color: '#E9F4A2',
      roughness: 0.42,
      flatShading: true,
    }),
  }), [])

  return (
    // The unscaled model is 1.90 units high. A 2/1.9 vertical normalization
    // gives the requested 2-unit envelope while retaining the exact part ratios.
    <group
      name="SlimeRoot"
      scale={[1, 2 / 1.9, 1]}
      userData={{ rig: 'slime', skinId: skin?.id ?? 'slime', normalizedHeight: 2 }}
    >
      {/* This is the legacy animation pivot for the complete creature. */}
      <group name="SlimeBody">
        {/* Head: 1.45 × 1.40 × 1.20. Its lower face joins the torso directly. */}
        <group name="SlimeHead" position={[0, 0.5, 0]}>
          <Block
            name="SlimeHeadShape"
            position={[0, 0.7, 0]}
            scale={[1.45, 1.4, 1.2]}
            material={m.skin}
          />

          {/* Small, slightly mismatched eyes with drooping block eyelids. */}
          <Eye side="L" m={m} />
          <Eye side="R" m={m} />
          <Eye side="C" m={m} />

          {/* Crooked pixel mouth: stepped black opening and two square teeth. */}
          <group position={[0.025, 0.43, 0.6]} rotation={[0, 0, -0.065]}>
            <Block position={[0, 0, 0.026]} scale={[0.43, 0.145, 0.045]} material={m.mouth} />
            <Block position={[-0.205, 0.035, 0.026]} scale={[0.105, 0.095, 0.045]} material={m.mouth} />
            <Block position={[0.19, -0.025, 0.026]} scale={[0.105, 0.095, 0.045]} material={m.mouth} />
            <Block position={[-0.105, 0.052, 0.055]} scale={[0.065, 0.055, 0.018]} material={m.tooth} />
            <Block position={[0.105, 0.045, 0.055]} scale={[0.06, 0.05, 0.018]} material={m.tooth} />
          </group>

          {/* A few flat color pixels; they stay inside the square silhouette. */}
          <Block position={[-0.655, 0.28, 0.604]} scale={[0.09, 0.12, 0.018]} material={m.light} />
          <Block position={[0.66, 0.24, 0.604]} scale={[0.075, 0.14, 0.018]} material={m.mid} />
          <Block position={[-0.53, 1.27, 0.25]} scale={[0.12, 0.07, 0.13]} material={m.mid} />
          <Block position={[0.54, 1.27, -0.2]} scale={[0.11, 0.07, 0.14]} material={m.light} />
        </group>

        {/* Compact, integrated lower body: 1.05 × 0.30 × 0.85. */}
        <Block
          name="SlimeTorso"
          position={[0, 0.35, 0]}
          scale={[1.05, 0.3, 0.85]}
          material={m.skin}
        />
        <Block position={[-0.28, 0.34, 0.43]} scale={[0.13, 0.07, 0.018]} material={m.light} />
        <Block position={[0.31, 0.27, 0.43]} scale={[0.12, 0.06, 0.018]} material={m.mid} />

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
