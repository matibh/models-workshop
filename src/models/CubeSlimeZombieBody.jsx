import { useMemo } from 'react'
import { MeshStandardMaterial, MeshPhysicalMaterial } from 'three'

function Cube({ name, position = [0, 0, 0], scale = [1, 1, 1], rotation, material }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  )
}

function Finger({ side, index, x, rotation, m }) {
  return (
    <group name={'CubeSlimeFinger' + side + index} position={[x, -0.13, 0.105]} rotation={[0, 0, rotation]}>
      <Cube name={'CubeSlimeFingerBase' + side + index} position={[0, -0.09, 0]} scale={[0.095, 0.19, 0.105]} material={m.green} />
      <Cube name={'CubeSlimeFingerMiddle' + side + index} position={[0, -0.225, 0.018]} rotation={[0.06, 0, rotation * -0.3]} scale={[0.085, 0.12, 0.09]} material={m.greenLight} />
      <Cube name={'CubeSlimeClaw' + side + index} position={[0, -0.31, 0.065]} rotation={[0.24, 0, rotation * -0.5]} scale={[0.07, 0.09, 0.075]} material={m.greenDark} />
    </group>
  )
}

function Drip({ name, position, length = 0.16, material }) {
  return (
    <group name={name} position={position}>
      <Cube position={[0, -length * 0.22, 0]} scale={[0.055, length * 0.58, 0.055]} material={material} />
      <mesh position={[0, -length * 0.58, 0]} rotation={[Math.PI, 0, 0]} material={material} castShadow receiveShadow>
        <coneGeometry args={[0.045, length * 0.48, 4, 1]} />
      </mesh>
    </group>
  )
}

function Arm({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={'CubeSlimeArm' + side} position={[sign * 0.45, 1.77, 0]}>
      <Cube position={[sign * 0.09, 0, 0]} scale={[0.32, 0.30, 0.34]} material={m.greenDark} />
      <Cube name={'CubeSlimeUpperArm' + side} position={[sign * 0.26, -0.055, 0]} rotation={[0, 0, -sign * 0.035]} scale={[0.53, 0.27, 0.29]} material={m.green} />
      <group name={'CubeSlimeElbow' + side} position={[sign * 0.51, -0.10, 0]}>
        <Cube scale={[0.27, 0.27, 0.29]} material={m.greenLight} />
        <Cube name={'CubeSlimeForearm' + side} position={[sign * 0.26, -0.125, 0.02]} rotation={[0, 0, -sign * 0.08]} scale={[0.53, 0.23, 0.255]} material={m.green} />
        <group name={'CubeSlimeHand' + side} position={[sign * 0.52, -0.245, 0.045]}>
          <Cube name={'CubeSlimePalm' + side} position={[sign * 0.015, -0.01, 0.02]} scale={[0.27, 0.25, 0.24]} material={m.greenLight} />
          <Finger side={side} index={1} x={sign * -0.105} rotation={sign * -0.17} m={m} />
          <Finger side={side} index={2} x={sign * 0.0} rotation={sign * 0.02} m={m} />
          <Finger side={side} index={3} x={sign * 0.105} rotation={sign * 0.19} m={m} />
        </group>
        <Drip name={'CubeSlimeDripArm' + side} position={[sign * 0.20, -0.28, 0.12]} length={0.18} material={m.drip} />
      </group>
    </group>
  )
}

function Leg({ side, m }) {
  const sign = side === 'L' ? -1 : 1
  return (
    <group name={'CubeSlimeLeg' + side} position={[sign * 0.22, 0.63, -0.045]}>
      <Cube name={'CubeSlimeThigh' + side} position={[0, -0.065, 0]} scale={[0.25, 0.26, 0.28]} material={m.greenDark} />
      <group name={'CubeSlimeKnee' + side} position={[0, -0.17, 0]}>
        <Cube scale={[0.23, 0.20, 0.25]} material={m.greenLight} />
        <Cube name={'CubeSlimeShin' + side} position={[0, -0.14, 0]} scale={[0.22, 0.28, 0.24]} material={m.green} />
        <group name={'CubeSlimeFoot' + side} position={[0, -0.35, 0]}>
          <Cube name={'CubeSlimeFootBase' + side} position={[0, -0.02, 0.115]} scale={[0.40, 0.18, 0.48]} material={m.greenLight} />
          <Cube name={'CubeSlimeToe' + side + '1'} position={[-0.13, -0.02, 0.315]} scale={[0.13, 0.18, 0.24]} material={m.green} />
          <Cube name={'CubeSlimeToe' + side + '2'} position={[0, -0.015, 0.34]} scale={[0.13, 0.19, 0.27]} material={m.greenLight} />
          <Cube name={'CubeSlimeToe' + side + '3'} position={[0.13, -0.02, 0.315]} scale={[0.13, 0.18, 0.24]} material={m.green} />
        </group>
      </group>
    </group>
  )
}

export default function CubeSlimeZombieBody({ skin }) {
  const m = useMemo(() => ({
    green: new MeshStandardMaterial({ color: '#83D52B', roughness: 0.68, flatShading: true }),
    greenLight: new MeshPhysicalMaterial({ color: '#A1E83B', roughness: 0.43, clearcoat: 0.12, clearcoatRoughness: 0.5, flatShading: true }),
    greenMid: new MeshStandardMaterial({ color: '#65AA25', roughness: 0.72, flatShading: true }),
    greenDark: new MeshStandardMaterial({ color: '#355D20', roughness: 0.88, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#263B1A', roughness: 0.92, flatShading: true }),
    eye: new MeshPhysicalMaterial({ color: '#F6FF24', emissive: '#DFFF00', emissiveIntensity: 1.9, roughness: 0.25, clearcoat: 0.2, flatShading: true }),
    mouth: new MeshStandardMaterial({ color: '#080B08', roughness: 1, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#E7E99B', roughness: 0.78, flatShading: true }),
    tongue: new MeshStandardMaterial({ color: '#E85D47', roughness: 0.55, flatShading: true }),
    tongueDark: new MeshStandardMaterial({ color: '#9F382F', roughness: 0.7, flatShading: true }),
    pants: new MeshStandardMaterial({ color: '#44302C', roughness: 0.98, flatShading: true }),
    pantsLight: new MeshStandardMaterial({ color: '#594037', roughness: 0.96, flatShading: true }),
    drip: new MeshPhysicalMaterial({ color: '#A1E83B', roughness: 0.34, clearcoat: 0.24, flatShading: true }),
  }), [])

  return (
    <group name="CubeSlimeZombieRoot" scale={[1, 1.1, 1]} userData={{ rig: 'cubeSlime', skinId: skin?.id ?? 'cube_slime_zombie', normalizedHeight: 3.0 }}>
      <group name="CubeSlimeBody">
        {/* Compact green torso, layered shoulders and blocky slime stains. */}
        <group name="CubeSlimeTorso" position={[0, 1.35, 0]} rotation={[0.08, 0, 0]}>
          <Cube name="CubeSlimeChest" scale={[0.74, 0.68, 0.55]} material={m.greenMid} />
          <Cube name="CubeSlimeBelly" position={[0, -0.16, 0.20]} scale={[0.78, 0.43, 0.40]} material={m.green} />
          <Cube position={[0, -0.16, 0.415]} scale={[0.48, 0.23, 0.055]} material={m.greenLight} />
          <Cube position={[0, 0.20, 0.255]} scale={[0.50, 0.26, 0.045]} material={m.green} />
          <Cube position={[-0.30, 0.28, 0.08]} rotation={[0, 0, -0.12]} scale={[0.17, 0.25, 0.21]} material={m.greenDark} />
          <Cube position={[0.30, 0.17, -0.05]} rotation={[0, 0, 0.12]} scale={[0.18, 0.27, 0.20]} material={m.greenLight} />
          <Cube position={[-0.22, -0.22, 0.26]} scale={[0.12, 0.10, 0.035]} material={m.greenDark} />
          <Cube position={[0.23, -0.17, 0.26]} scale={[0.16, 0.13, 0.035]} material={m.greenLight} />
        </group>

        {/* Wide, stepped cubic skull. The original slime silhouette is head-heavy. */}
        <group name="CubeSlimeHead" position={[0, 2.12, 0]}>
          <Cube name="CubeSlimeHeadMain" scale={[1.12, 1.00, 0.92]} material={m.green} />
          <Cube position={[0, 0.48, -0.015]} scale={[0.88, 0.20, 0.91]} material={m.greenLight} />
          <Cube position={[-0.51, 0.18, 0.02]} scale={[0.12, 0.58, 0.83]} material={m.greenMid} />
          <Cube position={[0.52, 0.12, 0.025]} scale={[0.12, 0.51, 0.82]} material={m.greenLight} />
          <Cube position={[-0.36, -0.46, 0.17]} scale={[0.34, 0.16, 0.55]} material={m.greenMid} />
          <Cube position={[0.37, -0.47, 0.14]} scale={[0.31, 0.15, 0.56]} material={m.green} />
          <Cube position={[-0.12, 0.55, 0.20]} scale={[0.22, 0.10, 0.24]} material={m.greenMid} />

          {/* Two square emissive eyes sunk into dark sockets. */}
          <group name="CubeSlimeEyeL" position={[-0.29, 0.15, 0.49]}>
            <Cube scale={[0.28, 0.25, 0.10]} material={m.socket} />
            <Cube position={[0, -0.005, 0.062]} scale={[0.185, 0.17, 0.055]} material={m.eye} />
            <Cube position={[0, 0.11, 0.06]} scale={[0.30, 0.075, 0.08]} material={m.greenDark} />
          </group>
          <group name="CubeSlimeEyeR" position={[0.29, 0.15, 0.49]}>
            <Cube scale={[0.28, 0.25, 0.10]} material={m.socket} />
            <Cube position={[0, -0.005, 0.062]} scale={[0.185, 0.17, 0.055]} material={m.eye} />
            <Cube position={[0, 0.11, 0.06]} scale={[0.30, 0.075, 0.08]} material={m.greenDark} />
          </group>

          {/* Deep rectangular mouth cavity, framed by a thick green lip. */}
          <Cube name="CubeSlimeMouthCavity" position={[0, -0.27, 0.49]} scale={[0.68, 0.46, 0.13]} material={m.mouth} />
          <Cube position={[0, -0.035, 0.56]} scale={[0.72, 0.075, 0.13]} material={m.greenDark} />
          <Cube position={[-0.355, -0.26, 0.56]} scale={[0.075, 0.43, 0.13]} material={m.greenMid} />
          <Cube position={[0.355, -0.26, 0.56]} scale={[0.075, 0.43, 0.13]} material={m.greenLight} />

          {/* Four triangular upper teeth, including two dominant fangs. */}
          <mesh position={[-0.23, -0.065, 0.625]} rotation={[Math.PI, 0, 0]} material={m.tooth} castShadow>
            <coneGeometry args={[0.09, 0.23, 4, 1]} />
          </mesh>
          <mesh position={[-0.06, -0.07, 0.625]} rotation={[Math.PI, 0, 0]} material={m.tooth} castShadow>
            <coneGeometry args={[0.065, 0.15, 4, 1]} />
          </mesh>
          <mesh position={[0.12, -0.06, 0.625]} rotation={[Math.PI, 0, 0]} material={m.tooth} castShadow>
            <coneGeometry args={[0.07, 0.18, 4, 1]} />
          </mesh>
          <mesh position={[0.27, -0.07, 0.625]} rotation={[Math.PI, 0, 0]} material={m.tooth} castShadow>
            <coneGeometry args={[0.085, 0.22, 4, 1]} />
          </mesh>

          {/* Hinged lower jaw and two upturned lower teeth. */}
          <group name="CubeSlimeJaw" position={[0, -0.49, 0.49]}>
            <Cube name="CubeSlimeLowerJaw" scale={[0.70, 0.16, 0.18]} material={m.greenMid} />
            <mesh position={[-0.20, 0.12, 0.08]} material={m.tooth} castShadow>
              <coneGeometry args={[0.07, 0.15, 4, 1]} />
            </mesh>
            <mesh position={[0.20, 0.12, 0.08]} material={m.tooth} castShadow>
              <coneGeometry args={[0.07, 0.15, 4, 1]} />
            </mesh>
          </group>

          {/* Extremely long stepped red tongue, built from solid 3D blocks. */}
          <group name="CubeSlimeTongue" position={[0.04, -0.35, 0.62]}>
            <Cube name="CubeSlimeTongueBase" position={[0, -0.10, 0.07]} rotation={[0.10, 0, -0.04]} scale={[0.20, 0.22, 0.19]} material={m.tongue} />
            <Cube name="CubeSlimeTongueSegment1" position={[0.035, -0.31, 0.22]} rotation={[0.10, 0, -0.10]} scale={[0.19, 0.28, 0.18]} material={m.tongue} />
            <Cube name="CubeSlimeTongueSegment2" position={[0.11, -0.56, 0.38]} rotation={[0.12, 0, -0.22]} scale={[0.17, 0.30, 0.16]} material={m.tongue} />
            <Cube name="CubeSlimeTongueSegment3" position={[0.19, -0.81, 0.51]} rotation={[0.18, 0, -0.16]} scale={[0.14, 0.25, 0.14]} material={m.tongueDark} />
            <Cube name="CubeSlimeTongueTip" position={[0.22, -0.99, 0.57]} rotation={[0.22, 0, -0.10]} scale={[0.11, 0.15, 0.12]} material={m.tongue} />
            <Drip name="CubeSlimeDripTongue" position={[0.22, -1.06, 0.62]} length={0.16} material={m.drip} />
          </group>
        </group>

        {/* Torn brown shorts, with jagged hanging cloth panels and no accessories. */}
        <group name="CubeSlimePants" position={[0, 0.94, 0]}>
          <Cube name="CubeSlimePantsWaist" scale={[0.70, 0.31, 0.49]} material={m.pants} />
          <Cube position={[-0.25, -0.16, 0.245]} rotation={[0.04, 0, -0.08]} scale={[0.23, 0.18, 0.055]} material={m.pantsLight} />
          <Cube position={[0.20, -0.17, 0.245]} rotation={[0.03, 0, 0.09]} scale={[0.25, 0.16, 0.055]} material={m.pantsLight} />
          <Cube position={[-0.30, -0.27, 0.15]} rotation={[0, 0, -0.18]} scale={[0.16, 0.16, 0.22]} material={m.pants} />
          <Cube position={[0.02, -0.29, 0.18]} rotation={[0, 0, 0.05]} scale={[0.20, 0.20, 0.22]} material={m.pantsLight} />
          <Cube position={[0.29, -0.26, 0.16]} rotation={[0, 0, 0.17]} scale={[0.14, 0.17, 0.20]} material={m.pants} />
        </group>

        <Arm side="L" m={m} />
        <Arm side="R" m={m} />
        <Leg side="L" m={m} />
        <Leg side="R" m={m} />

        {/* Small blocky slime drops placed on the arms and waistline. */}
        <Drip name="CubeSlimeDripTorsoL" position={[-0.39, 1.51, 0.20]} length={0.16} material={m.drip} />
        <Drip name="CubeSlimeDripTorsoR" position={[0.39, 1.44, 0.18]} length={0.14} material={m.drip} />
        <Drip name="CubeSlimeDripWaist" position={[0.12, 1.09, 0.28]} length={0.13} material={m.drip} />
      </group>
    </group>
  )
}
