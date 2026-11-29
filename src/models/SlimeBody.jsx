import { useMemo } from 'react'
import {
  CapsuleGeometry,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three'

// A small amount of deterministic sculpting gives the slime an authored,
// asymmetrical silhouette without introducing external assets or a new rig.
function makeGooGeometry(seed = 0, widthSegments = 20, heightSegments = 14) {
  const geometry = new SphereGeometry(1, widthSegments, heightSegments)
  const position = geometry.attributes.position

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const angle = Math.atan2(z, x)
    const latitude = Math.asin(Math.max(-1, Math.min(1, y)))
    const sideRipple = Math.sin(angle * 3 + seed) * Math.cos(latitude * 3.5 - seed) * 0.035
    const fineRipple = Math.sin(angle * 7 - seed * 1.7 + latitude * 2) * 0.012
    const radial = 1 + sideRipple + fineRipple
    const lopsided = Math.sin(angle * 2 + seed) * (1 - y * y) * 0.035

    position.setXYZ(
      i,
      x * radial + lopsided,
      y + Math.sin(angle * 2.4 + seed) * (1 - y * y) * 0.025,
      z * radial,
    )
  }

  geometry.computeVertexNormals()
  return geometry
}

function Goo({ seed = 0, position, scale, material, rotation = [0, 0, 0], name }) {
  const geometry = useMemo(() => makeGooGeometry(seed), [seed])
  return (
    <mesh name={name} geometry={geometry} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow />
  )
}

function Orb({ position, scale = [1, 1, 1], material }) {
  return (
    <mesh position={position} scale={scale} material={material} castShadow>
      <sphereGeometry args={[1, 16, 12]} />
    </mesh>
  )
}

function Fang({ position, scale = [1, 1, 1], material, rotation = [0, 0, Math.PI] }) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} material={material} castShadow>
      <coneGeometry args={[0.5, 1, 8, 1]} />
    </mesh>
  )
}

function Arm({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={`SlimeArm${side}`} position={[sign * 0.55, 1.38, 0]}>
      <mesh position={[sign * 0.035, -0.31, 0]} rotation={[0, 0, -sign * 0.08]} material={m.skin} castShadow receiveShadow>
        <capsuleGeometry args={[0.175, 0.48, 5, 10]} />
      </mesh>
      <Goo seed={side === 'L' ? 2 : 3} position={[sign * 0.04, -0.13, 0.025]} scale={[0.22, 0.2, 0.21]} material={m.highlight} />
      <Goo seed={side === 'L' ? 4 : 5} position={[-sign * 0.1, -0.47, 0.02]} scale={[0.145, 0.17, 0.14]} material={m.mid} />

      <group name={`SlimeElbow${side}`} position={[sign * 0.045, -0.58, 0]}>
        <Goo seed={side === 'L' ? 6 : 7} position={[0, 0, 0]} scale={[0.19, 0.19, 0.18]} material={m.skin} />
        <mesh position={[sign * 0.025, -0.24, 0.015]} rotation={[0, 0, sign * 0.045]} material={m.skin} castShadow receiveShadow>
          <capsuleGeometry args={[0.125, 0.38, 5, 9]} />
        </mesh>
        <Goo seed={side === 'L' ? 8 : 9} position={[0, -0.48, 0.045]} scale={[0.205, 0.17, 0.17]} material={m.mid} />
        <Goo seed={side === 'L' ? 10 : 11} position={[sign * 0.035, -0.53, 0.105]} scale={[0.17, 0.12, 0.11]} material={m.highlight} />
        {/* Fingers taper like stretched gel, with rounded ends rather than hard claws. */}
        <mesh position={[-0.13, -0.69, 0.14]} rotation={[0.08, 0, -0.13]} material={m.skin} castShadow>
          <capsuleGeometry args={[0.052, 0.19, 4, 7]} />
        </mesh>
        <mesh position={[0, -0.73, 0.17]} material={m.skin} castShadow>
          <capsuleGeometry args={[0.058, 0.24, 4, 7]} />
        </mesh>
        <mesh position={[0.13, -0.68, 0.13]} rotation={[-0.05, 0, 0.15]} material={m.skin} castShadow>
          <capsuleGeometry args={[0.05, 0.18, 4, 7]} />
        </mesh>
        <Goo seed={side === 'L' ? 12 : 13} position={[-0.17, -0.59, 0.07]} scale={[0.07, 0.12, 0.08]} material={m.highlight} />
        <Goo seed={side === 'L' ? 14 : 15} position={[0.16, -0.58, 0.06]} scale={[0.07, 0.11, 0.08]} material={m.mid} />
        {/* A tiny hanging strand sells the wet, elastic material. */}
        <mesh position={[sign * 0.17, -0.76, -0.035]} material={m.highlight} castShadow>
          <capsuleGeometry args={[0.022, 0.12, 3, 6]} />
        </mesh>
      </group>
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={`SlimeLeg${side}`} position={[sign * 0.245, 0.64, 0]}>
      <mesh position={[0, -0.07, 0]} material={m.skin} castShadow receiveShadow>
        <capsuleGeometry args={[0.145, 0.18, 4, 8]} />
      </mesh>
      <Goo seed={side === 'L' ? 16 : 17} position={[sign * 0.04, -0.17, 0.02]} scale={[0.16, 0.13, 0.16]} material={m.highlight} />
      <group name={`SlimeKnee${side}`} position={[0, -0.2, 0]}>
        <mesh position={[0, -0.08, 0]} material={m.skin} castShadow>
          <capsuleGeometry args={[0.13, 0.16, 4, 8]} />
        </mesh>
        <Goo seed={side === 'L' ? 18 : 19} position={[0, -0.2, 0.1]} scale={[0.22, 0.13, 0.31]} material={m.skin} />
        <Goo seed={side === 'L' ? 20 : 21} position={[sign * 0.1, -0.14, 0.25]} scale={[0.075, 0.06, 0.09]} material={m.highlight} />
      </group>
    </group>
  )
}

export default function SlimeBody({ skin }) {
  const m = useMemo(() => ({
    skin: new MeshPhysicalMaterial({
      color: '#78c843',
      roughness: 0.27,
      metalness: 0.015,
      clearcoat: 0.9,
      clearcoatRoughness: 0.16,
      transmission: 0.035,
      thickness: 0.45,
    }),
    highlight: new MeshPhysicalMaterial({
      color: '#c9f58a',
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      emissive: '#416d1d',
      emissiveIntensity: 0.12,
    }),
    mid: new MeshPhysicalMaterial({
      color: '#4c9d32',
      roughness: 0.34,
      clearcoat: 0.78,
      clearcoatRoughness: 0.2,
    }),
    shadow: new MeshStandardMaterial({ color: '#244a25', roughness: 0.88, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#111b12', roughness: 0.95 }),
    eye: new MeshPhysicalMaterial({
      color: '#ffd84d',
      emissive: '#d99b12',
      emissiveIntensity: 1.5,
      roughness: 0.19,
      clearcoat: 1,
    }),
    pupil: new MeshStandardMaterial({ color: '#171b0c', roughness: 0.24 }),
    glint: new MeshBasicMaterial({ color: '#fff8c9' }),
    mouth: new MeshStandardMaterial({ color: '#160f19', roughness: 0.95 }),
    gum: new MeshStandardMaterial({ color: '#6f283e', roughness: 0.72 }),
    tooth: new MeshPhysicalMaterial({ color: '#f3e8c8', roughness: 0.28, clearcoat: 0.8 }),
    tongue: new MeshPhysicalMaterial({ color: '#c83f5a', roughness: 0.24, clearcoat: 0.95 }),
    core: new MeshPhysicalMaterial({
      color: '#c8fa62',
      emissive: '#8acb29',
      emissiveIntensity: 0.7,
      roughness: 0.22,
      clearcoat: 1,
    }),
  }), [])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* Main mass: compact shoulders, heavy belly and a forward hunch. */}
        <Goo name="SlimeTorso" seed={31} position={[0, 1.02, -0.015]} scale={[0.69, 0.72, 0.52]} material={m.skin} />
        <Goo seed={32} position={[0, 0.76, 0.015]} scale={[0.54, 0.36, 0.46]} material={m.mid} />
        <Goo seed={33} position={[-0.34, 1.25, 0.015]} scale={[0.29, 0.29, 0.36]} material={m.skin} />
        <Goo seed={34} position={[0.35, 1.22, 0.005]} scale={[0.28, 0.27, 0.34]} material={m.mid} />
        <Goo seed={35} position={[0, 1.06, 0.39]} scale={[0.22, 0.25, 0.105]} material={m.core} />
        <Goo seed={36} position={[0, 1.08, 0.47]} scale={[0.1, 0.14, 0.045]} material={m.highlight} />
        {/* Raised surface folds and droplets catch the key light. */}
        <Goo seed={37} position={[-0.45, 1.38, 0.03]} scale={[0.16, 0.18, 0.18]} material={m.highlight} />
        <Goo seed={38} position={[0.43, 1.37, -0.05]} scale={[0.14, 0.16, 0.17]} material={m.mid} />
        <Goo seed={39} position={[-0.47, 0.83, 0.16]} scale={[0.11, 0.17, 0.1]} material={m.highlight} />
        <Goo seed={40} position={[0.44, 0.91, 0.13]} scale={[0.1, 0.15, 0.09]} material={m.mid} />
        <Goo seed={41} position={[-0.29, 1.57, -0.08]} scale={[0.13, 0.19, 0.13]} material={m.highlight} rotation={[0, 0, -0.42]} />
        <Goo seed={42} position={[0.34, 1.53, -0.1]} scale={[0.11, 0.16, 0.12]} material={m.mid} rotation={[0, 0, 0.38]} />

        {/* Oversized head with a brow ridge and a lower jaw, no rectangular stack. */}
        <group name="SlimeHead" position={[0, 1.88, 0]}>
          <Goo name="SlimeHeadShape" seed={51} position={[0, 0.06, 0]} scale={[0.68, 0.65, 0.59]} material={m.skin} />
          <Goo seed={52} position={[-0.46, 0.15, 0.02]} scale={[0.18, 0.25, 0.22]} material={m.highlight} />
          <Goo seed={53} position={[0.45, 0.12, 0]} scale={[0.18, 0.24, 0.2]} material={m.mid} />
          <Goo seed={54} position={[0, -0.34, 0.17]} scale={[0.43, 0.22, 0.42]} material={m.mid} />
          <Goo seed={55} position={[-0.25, 0.57, -0.08]} scale={[0.28, 0.11, 0.23]} material={m.highlight} />
          <Goo seed={56} position={[0.42, 0.43, -0.12]} scale={[0.12, 0.14, 0.15]} material={m.mid} />
          {/* Two stretched drips on the cheeks. */}
          <mesh position={[-0.48, -0.2, 0.27]} rotation={[0, 0, -0.12]} material={m.highlight} castShadow>
            <capsuleGeometry args={[0.045, 0.16, 4, 8]} />
          </mesh>
          <mesh position={[0.49, -0.23, 0.22]} rotation={[0, 0, 0.15]} material={m.mid} castShadow>
            <capsuleGeometry args={[0.04, 0.13, 4, 8]} />
          </mesh>

          {/* Recessed orbital cavities. One eye is slightly larger and lower. */}
          <Goo seed={57} position={[-0.235, 0.105, 0.485]} scale={[0.205, 0.17, 0.105]} material={m.socket} />
          <Goo seed={58} position={[0.235, 0.08, 0.49]} scale={[0.19, 0.16, 0.1]} material={m.socket} />
          <Goo seed={59} position={[-0.25, 0.25, 0.48]} scale={[0.27, 0.09, 0.12]} rotation={[0, 0, 0.13]} material={m.mid} />
          <Goo seed={60} position={[0.24, 0.22, 0.48]} scale={[0.25, 0.085, 0.11]} rotation={[0, 0, -0.17]} material={m.skin} />
          <Orb position={[-0.235, 0.105, 0.565]} scale={[0.115, 0.13, 0.09]} material={m.eye} />
          <Orb position={[0.235, 0.08, 0.565]} scale={[0.105, 0.12, 0.085]} material={m.eye} />
          <Orb position={[-0.235, 0.1, 0.645]} scale={[0.035, 0.105, 0.025]} material={m.pupil} />
          <Orb position={[0.235, 0.075, 0.642]} scale={[0.032, 0.095, 0.025]} material={m.pupil} />
          <Orb position={[-0.27, 0.15, 0.65]} scale={[0.025, 0.025, 0.014]} material={m.glint} />
          <Orb position={[0.2, 0.12, 0.646]} scale={[0.02, 0.022, 0.012]} material={m.glint} />

          {/* Mouth cavity sits behind the lips, giving the bite real depth. */}
          <Goo seed={61} position={[0, -0.25, 0.49]} scale={[0.32, 0.19, 0.085]} material={m.mouth} />
          <Goo seed={62} position={[0, -0.39, 0.48]} scale={[0.29, 0.09, 0.1]} material={m.gum} />
          <Fang position={[-0.205, -0.18, 0.55]} scale={[0.09, 0.19, 0.085]} material={m.tooth} />
          <Fang position={[0.19, -0.17, 0.55]} scale={[0.095, 0.17, 0.09]} material={m.tooth} />
          <Fang position={[0.015, -0.36, 0.565]} scale={[0.065, 0.12, 0.06]} rotation={[0, 0, 0]} material={m.tooth} />
          <group name="SlimeTongue" position={[0.05, -0.37, 0.57]} rotation={[0.08, 0, -0.1]}>
            <Goo seed={63} position={[0, -0.09, 0.015]} scale={[0.105, 0.18, 0.07]} material={m.tongue} />
            <Goo seed={64} position={[0.025, -0.22, 0.045]} scale={[0.1, 0.085, 0.055]} material={m.tongue} />
          </group>
          {/* A few small slime nodules break the outline without making it spiky. */}
          <Goo seed={65} position={[-0.59, 0.4, -0.02]} scale={[0.075, 0.11, 0.09]} material={m.highlight} />
          <Goo seed={66} position={[0.58, 0.36, -0.06]} scale={[0.07, 0.1, 0.085]} material={m.mid} />
        </group>

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />
      </group>
    </group>
  )
}
