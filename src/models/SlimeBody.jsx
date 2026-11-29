import { useMemo } from 'react'
import { MeshPhysicalMaterial } from 'three'

// Minecraft-style Slime: a single oversized voxel head, a tiny torso,
// short block limbs and no hands. Legacy joint names remain for the animator.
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
    <group name={`SlimeArm${side}`} position={[sign * 0.42, 0.77, 0]}>
      {/* One uninterrupted rectangular arm. It ends in a flat cube face:
          deliberately no wrist, palm, hand, glove or fingers. */}
      <Block
        name={`SlimeArmBlock${side}`}
        position={[sign * 0.115, -0.24, 0]}
        scale={[0.26, 0.48, 0.3]}
        material={m.skin}
      />
      {/* Empty compatibility pivot; the silhouette remains one simple block. */}
      <group name={`SlimeElbow${side}`} position={[sign * 0.115, -0.48, 0]} />
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    {/* Hip pivot at the top of the short leg; the cube extends down to the floor. */}
    <group name={`SlimeLeg${side}`} position={[sign * 0.205, 0.3, 0]}>
      {/* Extremely short independent leg: 0.24 × 0.30 × 0.30.
          Its lower face rests exactly on Y = 0. */}
      <Block
        name={`SlimeLegBlock${side}`}
        position={[0, -0.15, 0]}
        scale={[0.24, 0.3, 0.3]}
        material={m.mid}
      />
      {/* Named knee pivot at the lower endpoint for existing animation/GLB tracks. */}
      <group name={`SlimeKnee${side}`} position={[0, -0.3, 0]} />
    </group>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    skin: new MeshPhysicalMaterial({
      color: '#79DC43',
      roughness: 0.34,
      metalness: 0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      flatShading: true,
    }),
    light: new MeshPhysicalMaterial({
      color: '#A3F46A',
      roughness: 0.3,
      clearcoat: 0.14,
      flatShading: true,
    }),
    mid: new MeshPhysicalMaterial({
      color: '#59BD35',
      roughness: 0.38,
      clearcoat: 0.12,
      flatShading: true,
    }),
    darkGreen: new MeshPhysicalMaterial({
      color: '#347F28',
      roughness: 0.48,
      flatShading: true,
    }),
    eye: new MeshPhysicalMaterial({
      color: '#142718',
      roughness: 0.42,
      flatShading: true,
    }),
    yellow: new MeshPhysicalMaterial({
      color: '#E8F34C',
      emissive: '#82951C',
      emissiveIntensity: 0.12,
      roughness: 0.3,
      flatShading: true,
    }),
    mouth: new MeshPhysicalMaterial({
      color: '#101910',
      roughness: 0.7,
      flatShading: true,
    }),
  }), [])

  return (
    <group name="SlimeRoot" userData={{ rig: 'slime', skinId: skin?.id ?? 'slime', normalizedHeight: 2.15 }}>
      {/* Root/body pivot stays at floor level for ground contact. */}
      <group name="SlimeBody">
        {/* Tiny torso: 0.85 × 0.50 × 0.70, Y = 0.30..0.80. */}
        <Block
          name="SlimeTorso"
          position={[0, 0.55, 0]}
          scale={[0.85, 0.5, 0.7]}
          material={m.skin}
        />
        {/* Sparse color variation integrated into the torso's front plane. */}
        <Block position={[-0.23, 0.62, 0.355]} scale={[0.18, 0.12, 0.018]} material={m.light} />
        <Block position={[0.2, 0.43, 0.355]} scale={[0.16, 0.1, 0.018]} material={m.darkGreen} />

        {/* Giant 1.65 × 1.35 × 1.35 head: Y = 0.80..2.15. */}
        <group name="SlimeHead" position={[0, 0.8, 0]}>
          <Block
            name="SlimeHeadShape"
            position={[0, 0.675, 0]}
            scale={[1.65, 1.35, 1.35]}
            material={m.skin}
          />
          {/* Two dark square eyes, mirrored around the centre line. */}
          <Block position={[-0.39, 0.76, 0.682]} scale={[0.25, 0.23, 0.035]} material={m.eye} />
          <Block position={[0.39, 0.76, 0.682]} scale={[0.25, 0.23, 0.035]} material={m.eye} />
          {/* Small yellow pixels inside the dark eyes, not human-style eyeballs. */}
          <Block position={[-0.34, 0.79, 0.704]} scale={[0.065, 0.065, 0.018]} material={m.yellow} />
          <Block position={[0.44, 0.79, 0.704]} scale={[0.065, 0.065, 0.018]} material={m.yellow} />
          {/* Single rectangular black mouth; no teeth or lips. */}
          <Block position={[0, 0.43, 0.685]} scale={[0.52, 0.17, 0.04]} material={m.mouth} />

          {/* Tiny integrated green surface pixels, kept within the cube outline. */}
          <Block position={[-0.72, 0.28, 0.675]} scale={[0.12, 0.12, 0.025]} material={m.light} />
          <Block position={[0.7, 0.22, 0.675]} scale={[0.1, 0.14, 0.025]} material={m.mid} />
          <Block position={[-0.6, 1.27, 0.22]} scale={[0.16, 0.08, 0.18]} material={m.mid} />
          <Block position={[0.59, 1.27, -0.2]} scale={[0.14, 0.08, 0.18]} material={m.light} />
        </group>

        {/* Short side blocks: they emerge from the tiny torso under the head. */}
        <Arm side="L" m={m} />
        <Arm side="R" m={m} />

        {/* Two tiny separate feet/legs; no extra humanoid anatomy. */}
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
