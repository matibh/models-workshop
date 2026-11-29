import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'

function LowPoly({ name, position, scale, material, rotation = [0, 0, 0], geometry = 'ico', detail = 0 }) {
  return (
    <mesh name={name} position={position} scale={scale} rotation={rotation} material={material} castShadow receiveShadow>
      {geometry === 'cone' ? <coneGeometry args={[1, 1, 5, 1]} /> : <icosahedronGeometry args={[1, detail]} />}
    </mesh>
  )
}

export default function SlimeBody({ skin }) {
  const p = skin.palette
  const m = useMemo(() => ({
    hide: new MeshStandardMaterial({ color: p.body, roughness: 0.82, flatShading: true }),
    ridge: new MeshStandardMaterial({ color: p.bodyLight, roughness: 0.9, flatShading: true }),
    shadow: new MeshStandardMaterial({ color: '#142619', roughness: 1, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#080d09', roughness: 1, flatShading: true }),
    eye: new MeshStandardMaterial({ color: p.eye, emissive: p.eye, emissiveIntensity: 1.8, roughness: 0.25 }),
    tongue: new MeshStandardMaterial({ color: p.tongue, roughness: 0.72, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#d7d0ae', roughness: 0.85, flatShading: true }),
    claw: new MeshStandardMaterial({ color: '#25251d', roughness: 0.9, flatShading: true }),
  }), [p])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <group name="SlimeBody">
        {/* Heavy, hunched torso and oversized, asymmetrical skull. */}
        <LowPoly name="SlimeTorso" position={[0, 1.02, 0]} scale={[0.43, 0.47, 0.34]} material={m.hide} detail={1} />
        <LowPoly position={[0, 1.18, 0.27]} scale={[0.25, 0.19, 0.08]} material={m.shadow} detail={0} />
        <group name="SlimeHead" position={[0, 1.72, 0]}>
          <LowPoly name="SlimeHeadShape" scale={[0.62, 0.59, 0.52]} material={m.hide} detail={1} />
          <LowPoly position={[-0.3, 0.31, 0.22]} scale={[0.2, 0.08, 0.12]} rotation={[0, 0, -0.2]} material={m.ridge} detail={0} />
          <LowPoly position={[0.46, -0.18, 0.12]} scale={[0.12, 0.2, 0.1]} material={m.hide} detail={0} />
          <LowPoly position={[-0.48, -0.24, 0.1]} scale={[0.1, 0.17, 0.1]} material={m.hide} detail={0} />
          {/* Deep brow and narrow, burning eyes. */}
          <LowPoly position={[-0.23, 0.06, 0.45]} scale={[0.17, 0.13, 0.07]} rotation={[0, 0, -0.18]} material={m.socket} detail={0} />
          <LowPoly position={[0.22, 0.04, 0.45]} scale={[0.17, 0.13, 0.07]} rotation={[0, 0, 0.18]} material={m.socket} detail={0} />
          <LowPoly position={[-0.23, 0.055, 0.51]} scale={[0.09, 0.045, 0.035]} rotation={[0, 0, -0.12]} material={m.eye} detail={0} />
          <LowPoly position={[0.22, 0.035, 0.51]} scale={[0.09, 0.045, 0.035]} rotation={[0, 0, 0.12]} material={m.eye} detail={0} />
          {/* Torn, open mouth, crooked fangs and a long tongue hanging out. */}
          <LowPoly position={[0, -0.22, 0.47]} scale={[0.27, 0.14, 0.075]} rotation={[0, 0, -0.08]} material={m.socket} detail={0} />
          <LowPoly position={[-0.16, -0.16, 0.53]} scale={[0.055, 0.12, 0.045]} rotation={[0, 0, 0.18]} material={m.tooth} geometry="cone" />
          <LowPoly position={[0.15, -0.17, 0.53]} scale={[0.05, 0.11, 0.04]} rotation={[0, 0, -0.18]} material={m.tooth} geometry="cone" />
          <group name="SlimeTongue" position={[0.02, -0.29, 0.53]} rotation={[0.22, 0, -0.08]}>
            <LowPoly position={[0, -0.18, 0]} scale={[0.09, 0.25, 0.045]} material={m.tongue} detail={0} />
            <LowPoly position={[0.025, -0.39, 0.005]} scale={[0.095, 0.18, 0.05]} rotation={[0, 0, 0.12]} material={m.tongue} detail={0} />
            <LowPoly position={[-0.025, -0.52, 0.005]} scale={[0.075, 0.12, 0.045]} rotation={[0, 0, -0.22]} material={m.tongue} detail={0} />
          </group>
        </group>

        {/* Long, dangling arms with clawed hands. */}
        <group name="SlimeArmL" position={[-0.43, 1.31, 0]}>
          <LowPoly position={[0, -0.27, 0]} scale={[0.19, 0.39, 0.19]} material={m.hide} detail={0} />
          <group name="SlimeElbowL" position={[0, -0.55, 0]}>
            <LowPoly position={[0, -0.2, 0]} scale={[0.15, 0.34, 0.15]} material={m.hide} detail={0} />
            <LowPoly position={[0, -0.43, 0.03]} scale={[0.17, 0.17, 0.17]} material={m.hide} detail={0} />
            <LowPoly position={[-0.09, -0.52, 0.13]} scale={[0.055, 0.14, 0.055]} rotation={[0, 0, -0.25]} material={m.claw} geometry="cone" />
            <LowPoly position={[0.08, -0.52, 0.13]} scale={[0.055, 0.14, 0.055]} rotation={[0, 0, 0.25]} material={m.claw} geometry="cone" />
          </group>
        </group>
        <group name="SlimeArmR" position={[0.43, 1.31, 0]}>
          <LowPoly position={[0, -0.27, 0]} scale={[0.19, 0.39, 0.19]} material={m.hide} detail={0} />
          <group name="SlimeElbowR" position={[0, -0.55, 0]}>
            <LowPoly position={[0, -0.2, 0]} scale={[0.15, 0.34, 0.15]} material={m.hide} detail={0} />
            <LowPoly position={[0, -0.43, 0.03]} scale={[0.17, 0.17, 0.17]} material={m.hide} detail={0} />
            <LowPoly position={[-0.08, -0.52, 0.13]} scale={[0.055, 0.14, 0.055]} rotation={[0, 0, -0.25]} material={m.claw} geometry="cone" />
            <LowPoly position={[0.09, -0.52, 0.13]} scale={[0.055, 0.14, 0.055]} rotation={[0, 0, 0.25]} material={m.claw} geometry="cone" />
          </group>
        </group>

        {/* Short, thick legs keep the creature top-heavy and zombie-like. */}
        <group name="SlimeLegL" position={[-0.22, 0.67, 0]}>
          <LowPoly position={[0, -0.1, 0]} scale={[0.2, 0.23, 0.2]} material={m.hide} detail={0} />
          <group name="SlimeKneeL" position={[0, -0.22, 0]}>
            <LowPoly position={[0, -0.08, 0]} scale={[0.15, 0.18, 0.15]} material={m.hide} detail={0} />
            <LowPoly position={[0, -0.2, 0.1]} scale={[0.19, 0.1, 0.25]} material={m.hide} detail={0} />
          </group>
        </group>
        <group name="SlimeLegR" position={[0.22, 0.67, 0]}>
          <LowPoly position={[0, -0.1, 0]} scale={[0.2, 0.23, 0.2]} material={m.hide} detail={0} />
          <group name="SlimeKneeR" position={[0, -0.22, 0]}>
            <LowPoly position={[0, -0.08, 0]} scale={[0.15, 0.18, 0.15]} material={m.hide} detail={0} />
            <LowPoly position={[0, -0.2, 0.1]} scale={[0.19, 0.1, 0.25]} material={m.hide} detail={0} />
          </group>
        </group>
      </group>
    </group>
  )
}
