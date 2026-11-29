import { MeshPhysicalMaterial } from 'three'
import { useMemo } from 'react'

function Orb({ name, position, scale, material, rotation = [0, 0, 0] }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} castShadow receiveShadow material={material}>
      <sphereGeometry args={[1, 12, 10]} />
    </mesh>
  )
}

export default function SlimeBody({ skin }) {
  const p = skin.palette
  const m = useMemo(() => ({
    body: new MeshPhysicalMaterial({
      color: p.body,
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.62,
      clearcoatRoughness: 0.2,
      flatShading: true,
    }),
    light: new MeshPhysicalMaterial({
      color: p.bodyLight,
      roughness: 0.24,
      clearcoat: 0.75,
      flatShading: true,
    }),
    shade: new MeshPhysicalMaterial({
      color: '#3b9e32',
      roughness: 0.42,
      flatShading: true,
    }),
    socket: new MeshPhysicalMaterial({
      color: '#183021',
      roughness: 0.5,
      flatShading: true,
    }),
    eye: new MeshPhysicalMaterial({
      color: '#09160f',
      roughness: 0.18,
      clearcoat: 0.8,
    }),
    tooth: new MeshPhysicalMaterial({
      color: '#e3e6bb',
      roughness: 0.48,
    }),
  }), [p])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      {/* One continuous humanoid silhouette: oversized head, compact torso,
          long hanging arms and short, sturdy legs. */}
      <group name="SlimeBody">
        {/* Short torso. It overlaps the head, shoulders and hips so the
            creature reads as one formed slime rather than separate parts. */}
        <Orb name="SlimeTorso" position={[0, 1.02, 0]} scale={[0.43, 0.48, 0.35]} material={m.body} />
        <Orb position={[0, 1.18, 0.285]} scale={[0.22, 0.19, 0.075]} material={m.light} />
        <Orb position={[-0.22, 0.96, 0.305]} scale={[0.075, 0.12, 0.035]} material={m.shade} />
        <Orb position={[0.24, 1.04, 0.29]} scale={[0.06, 0.1, 0.035]} material={m.shade} />

        {/* Large, slightly lopsided head. */}
        <group name="SlimeHead" position={[0, 1.72, 0]}>
          <Orb name="SlimeHeadShape" position={[0, 0, 0]} scale={[0.59, 0.57, 0.51]} material={m.body} />
          <Orb position={[-0.27, 0.31, 0.22]} scale={[0.19, 0.055, 0.11]} rotation={[0, 0, -0.18]} material={m.light} />
          <Orb position={[0.42, -0.16, 0.1]} scale={[0.12, 0.22, 0.1]} rotation={[0, 0, -0.18]} material={m.body} />
          <Orb position={[-0.46, -0.24, 0.09]} scale={[0.085, 0.16, 0.09]} rotation={[0, 0, 0.22]} material={m.body} />

          {/* Deep-set uneven eyes: hostile, not cute. */}
          <Orb position={[-0.215, 0.045, 0.451]} scale={[0.135, 0.105, 0.055]} rotation={[0, 0, -0.12]} material={m.socket} />
          <Orb position={[0.205, 0.025, 0.456]} scale={[0.13, 0.1, 0.055]} rotation={[0, 0, 0.12]} material={m.socket} />
          <Orb position={[-0.205, 0.045, 0.496]} scale={[0.055, 0.063, 0.035]} material={m.eye} />
          <Orb position={[0.215, 0.025, 0.5]} scale={[0.05, 0.06, 0.035]} material={m.eye} />
          <Orb position={[-0.222, 0.075, 0.526]} scale={[0.016, 0.02, 0.012]} material={m.light} />
          <Orb position={[0.198, 0.055, 0.53]} scale={[0.014, 0.018, 0.012]} material={m.light} />

          {/* Crooked mouth with two small blunt teeth. */}
          <Orb position={[0.02, -0.205, 0.475]} scale={[0.19, 0.075, 0.045]} rotation={[0, 0, -0.08]} material={m.socket} />
          <Orb position={[-0.085, -0.16, 0.51]} scale={[0.035, 0.052, 0.025]} rotation={[0, 0, 0.15]} material={m.tooth} />
          <Orb position={[0.105, -0.235, 0.515]} scale={[0.03, 0.045, 0.022]} rotation={[0, 0, -0.1]} material={m.tooth} />
        </group>

        {/* Long arms hang almost to the knees. Each side has a shoulder pivot,
            an elbow pivot and a chunky hand for clear readable animation. */}
        <group name="SlimeArmL" position={[-0.43, 1.31, 0]}>
          <Orb position={[0, -0.27, 0]} scale={[0.2, 0.37, 0.2]} material={m.body} />
          <group name="SlimeElbowL" position={[0, -0.55, 0]}>
            <Orb position={[0, -0.2, 0]} scale={[0.155, 0.34, 0.16]} material={m.body} />
            <Orb position={[-0.015, -0.43, 0.035]} scale={[0.18, 0.17, 0.18]} material={m.body} />
            <Orb position={[-0.09, -0.48, 0.12]} scale={[0.065, 0.12, 0.075]} rotation={[0, 0, -0.2]} material={m.body} />
            <Orb position={[0.085, -0.48, 0.12]} scale={[0.065, 0.11, 0.075]} rotation={[0, 0, 0.2]} material={m.body} />
          </group>
          <Orb position={[-0.11, -0.32, 0.13]} scale={[0.045, 0.09, 0.035]} material={m.light} />
        </group>
        <group name="SlimeArmR" position={[0.43, 1.31, 0]}>
          <Orb position={[0, -0.27, 0]} scale={[0.2, 0.37, 0.2]} material={m.body} />
          <group name="SlimeElbowR" position={[0, -0.55, 0]}>
            <Orb position={[0, -0.2, 0]} scale={[0.155, 0.34, 0.16]} material={m.body} />
            <Orb position={[0.015, -0.43, 0.035]} scale={[0.18, 0.17, 0.18]} material={m.body} />
            <Orb position={[-0.085, -0.48, 0.12]} scale={[0.065, 0.11, 0.075]} rotation={[0, 0, -0.2]} material={m.body} />
            <Orb position={[0.09, -0.48, 0.12]} scale={[0.065, 0.12, 0.075]} rotation={[0, 0, 0.2]} material={m.body} />
          </group>
          <Orb position={[0.11, -0.32, 0.13]} scale={[0.045, 0.09, 0.035]} material={m.light} />
        </group>

        {/* Stubby legs with wide feet. The legs are deliberately much shorter
            than the arms to exaggerate the top-heavy monster silhouette. */}
        <group name="SlimeLegL" position={[-0.22, 0.67, 0]}>
          <Orb position={[0, -0.105, 0]} scale={[0.2, 0.23, 0.2]} material={m.body} />
          <group name="SlimeKneeL" position={[0, -0.22, 0]}>
            <Orb position={[0, -0.09, 0]} scale={[0.15, 0.19, 0.16]} material={m.body} />
            <Orb position={[-0.01, -0.22, 0.105]} scale={[0.19, 0.105, 0.27]} material={m.body} />
          </group>
        </group>
        <group name="SlimeLegR" position={[0.22, 0.67, 0]}>
          <Orb position={[0, -0.105, 0]} scale={[0.2, 0.23, 0.2]} material={m.body} />
          <group name="SlimeKneeR" position={[0, -0.22, 0]}>
            <Orb position={[0, -0.09, 0]} scale={[0.15, 0.19, 0.16]} material={m.body} />
            <Orb position={[0.01, -0.22, 0.105]} scale={[0.19, 0.105, 0.27]} material={m.body} />
          </group>
        </group>
      </group>
    </group>
  )
}
