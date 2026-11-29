import { useMemo } from 'react'
import { MeshStandardMaterial, MeshPhysicalMaterial } from 'three'

// Slime Zombie: an original voxel corpse overtaken by luminous slime.
// Every visible part is assembled from crisp BoxGeometry blocks.
function Block({ name, position = [0, 0, 0], scale = [1, 1, 1], material, rotation }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Eye({ name, position, rotation = 0, m, size = [0.29, 0.23, 0.06] }) {
  return (
    <group name={name} position={position} rotation={[0, 0, rotation]}>
      <Block position={[0, 0, 0]} scale={[size[0] + 0.07, size[1] + 0.07, 0.055]} material={m.rottenDark} />
      <Block position={[0, -0.005, 0.035]} scale={size} material={m.eyeGlow} />
      <Block position={[0.035, -0.012, 0.07]} scale={[0.085, 0.12, 0.035]} material={m.pupil} />
      <Block position={[-0.005, size[1] * 0.36, 0.065]} scale={[size[0] + 0.02, 0.075, 0.065]} material={m.slime} />
    </group>
  )
}

function Arm({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={'SlimeArm' + side} position={[sign * 0.66, 1.48, 0]}>
      <Block position={[sign * 0.04, -0.27, 0]} scale={[0.34, 0.58, 0.34]} material={m.slime} />
      <Block position={[sign * 0.04, -0.51, 0.02]} scale={[0.37, 0.12, 0.37]} material={m.rotten} />
      <group name={'SlimeElbow' + side} position={[sign * 0.04, -0.55, 0.02]}>
        <Block position={[0, -0.25, 0.015]} scale={[0.31, 0.52, 0.31]} material={m.rotten} />
        <Block position={[0, -0.53, 0.07]} scale={[0.36, 0.25, 0.38]} material={m.slimeDark} />
        <Block position={[sign * 0.11, -0.53, 0.09]} scale={[0.08, 0.12, 0.12]} material={m.slimeLight} />
      </group>
      {/* Dormant voxel fragments live outside the body pivot so death can scatter them. */}
      <Block name="SlimeDeathChunk1" position={[-0.38, 1.92, 0.42]} scale={[0.001, 0.001, 0.001]} material={m.slimeLight} />
      <Block name="SlimeDeathChunk2" position={[0.34, 1.84, 0.38]} scale={[0.001, 0.001, 0.001]} material={m.slimeDark} />
      <Block name="SlimeDeathChunk3" position={[-0.2, 1.08, 0.42]} scale={[0.001, 0.001, 0.001]} material={m.slime} />
      <Block name="SlimeDeathChunk4" position={[0.28, 0.92, -0.18]} scale={[0.001, 0.001, 0.001]} material={m.rottenLight} />
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  const toes = [-0.22, 0, 0.22]
  return (
    <group name={'SlimeLeg' + side} position={[sign * 0.32, 0.62, 0]}>
      <Block position={[0, -0.14, 0]} scale={[0.29, 0.3, 0.31]} material={m.rotten} />
      <group name={'SlimeKnee' + side} position={[0, -0.29, 0]}>
        <Block position={[0, -0.12, 0]} scale={[0.25, 0.25, 0.27]} material={m.slimeDark} />
        {/* Neutral ankle pivot is at Y=.14: the sole sits exactly on Y=0. */}
        <group name={'SlimeFoot' + side} position={[0, -0.19, 0]}>
          <Block name={'SlimeFootBlock' + side} position={[0, 0, 0.1]} scale={[0.65, 0.28, 0.85]} material={m.slime} />
          {toes.map((x, index) => (
            <Block
              key={index}
              name={'SlimeToe' + side + (index + 1)}
              position={[x, 0.02, 0.54]}
              scale={[0.2, 0.22, 0.32]}
              material={index === 1 ? m.slimeLight : m.slime}
            />
          ))}
          <Block position={[0, -0.115, 0.1]} scale={[0.61, 0.045, 0.79]} material={m.rottenDark} />
        </group>
      </group>
    </group>
  )
}

export default function SlimeZombieBody({ skin }) {
  const m = useMemo(() => ({
    slime: new MeshPhysicalMaterial({ color: '#79DC43', roughness: 0.36, clearcoat: 0.18, clearcoatRoughness: 0.4, flatShading: true }),
    slimeLight: new MeshPhysicalMaterial({ color: '#B0F46A', roughness: 0.3, clearcoat: 0.2, flatShading: true }),
    slimeDark: new MeshStandardMaterial({ color: '#477D2C', roughness: 0.72, flatShading: true }),
    rotten: new MeshStandardMaterial({ color: '#71813B', roughness: 0.9, flatShading: true }),
    rottenDark: new MeshStandardMaterial({ color: '#34452B', roughness: 0.95, flatShading: true }),
    rottenLight: new MeshStandardMaterial({ color: '#9BA34B', roughness: 0.85, flatShading: true }),
    wound: new MeshStandardMaterial({ color: '#283D25', roughness: 1, flatShading: true }),
    eyeGlow: new MeshStandardMaterial({ color: '#D7ED4A', emissive: '#788A1D', emissiveIntensity: 0.32, roughness: 0.35, flatShading: true }),
    pupil: new MeshStandardMaterial({ color: '#111A10', roughness: 0.65, flatShading: true }),
    mouth: new MeshStandardMaterial({ color: '#160F12', roughness: 1, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#D6D5A0', roughness: 0.85, flatShading: true }),
  }), [])

  return (
    <group name="SlimeZombieRoot" userData={{ rig: 'slime', skinId: skin?.id ?? 'slime_zombie', normalizedHeight: 2.4 }}>
      <group name="SlimeBody">
        {/* Compact infected torso, tucked directly under the oversized skull. */}
        <Block name="SlimeTorso" position={[0, 1.05, 0]} scale={[1.02, 0.78, 0.72]} material={m.rotten} />
        <Block position={[0, 1.28, 0.372]} scale={[0.56, 0.24, 0.045]} material={m.slimeDark} />
        <Block position={[-0.17, 1.28, 0.4]} scale={[0.22, 0.045, 0.025]} material={m.rottenLight} />
        <Block position={[0.12, 0.92, 0.375]} scale={[0.18, 0.23, 0.04]} material={m.wound} />
        <Block position={[0.12, 0.92, 0.4]} scale={[0.08, 0.14, 0.025]} material={m.slimeLight} />
        <Block position={[-0.48, 1.08, 0.08]} scale={[0.13, 0.22, 0.16]} material={m.slimeDark} />
        <Block position={[0.46, 0.88, -0.12]} scale={[0.16, 0.18, 0.2]} material={m.rottenDark} />
        {/* Chunky square slime growths, not spherical droplets. */}
        <Block position={[-0.5, 1.47, 0.2]} scale={[0.18, 0.16, 0.18]} material={m.slimeLight} />
        <Block position={[0.49, 0.69, 0.2]} scale={[0.13, 0.19, 0.16]} material={m.slime} />
        <Block position={[-0.28, 0.65, -0.34]} scale={[0.2, 0.12, 0.18]} material={m.slimeDark} />

        {/* Huge square head: roughly half the character's total height. */}
        <group name="SlimeHead" position={[0, 1.72, 0]}>
          <Block name="SlimeHeadShape" position={[0, 0.02, 0]} scale={[1.25, 1.2, 1.08]} material={m.slime} />
          {/* Rotten pixels and chipped cubic growths around the skull. */}
          <Block position={[-0.55, 0.46, 0.43]} scale={[0.18, 0.14, 0.13]} material={m.rotten} />
          <Block position={[0.53, -0.34, 0.43]} scale={[0.16, 0.22, 0.12]} material={m.slimeDark} />
          <Block position={[0.38, 0.57, -0.18]} scale={[0.2, 0.12, 0.2]} material={m.rottenDark} />
          <Block position={[-0.63, -0.08, 0.08]} scale={[0.08, 0.28, 0.32]} material={m.rottenDark} />
          {/* Asymmetric tri-eye layout: one high central eye, two offset lower eyes. */}
          <Eye name="SlimeEyeL" position={[-0.34, 0.2, 0.548]} rotation={-0.1} m={m} size={[0.27, 0.21, 0.06]} />
          <Eye name="SlimeEyeC" position={[0.08, 0.43, 0.548]} rotation={0.06} m={m} size={[0.25, 0.2, 0.06]} />
          <Eye name="SlimeEyeR" position={[0.39, 0.08, 0.548]} rotation={0.13} m={m} size={[0.3, 0.22, 0.06]} />
          {/* Jagged dark mouth, skewed jaw and square broken teeth. */}
          <group position={[0.02, -0.34, 0.55]} rotation={[0, 0, -0.09]}>
            <Block position={[0, 0, 0.025]} scale={[0.62, 0.22, 0.07]} material={m.mouth} />
            <Block position={[-0.28, 0.055, 0.035]} scale={[0.12, 0.12, 0.08]} material={m.mouth} />
            <Block position={[0.25, -0.04, 0.04]} scale={[0.14, 0.12, 0.08]} material={m.mouth} />
            <Block position={[-0.18, 0.1, 0.075]} scale={[0.09, 0.1, 0.04]} material={m.tooth} />
            <Block position={[0.08, 0.105, 0.075]} scale={[0.11, 0.09, 0.04]} material={m.tooth} />
            <Block position={[0.22, -0.09, 0.075]} scale={[0.08, 0.1, 0.04]} material={m.tooth} />
          </group>
          {/* Infected scars and raised slime plates. */}
          <Block position={[-0.56, -0.48, 0.45]} scale={[0.12, 0.2, 0.08]} material={m.rottenDark} />
          <Block position={[0.58, 0.36, 0.34]} scale={[0.12, 0.18, 0.14]} material={m.slimeLight} />
        </group>

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
