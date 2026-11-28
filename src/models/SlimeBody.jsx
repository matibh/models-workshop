import { useMemo } from 'react'

export default function SlimeBody({ skin }) {
  const p = skin.palette
  const bodyMaterial = useMemo(() => ({
    color: p.body,
    roughness: 0.28,
    metalness: 0.02,
  }), [p])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <cylinderGeometry args={[0.58, 0.64, 0.09, 12]} />
        <meshStandardMaterial color={p.puddle} roughness={0.55} />
      </mesh>

      <group name="SlimeBody">
        <mesh name="SlimeBlob" position={[0, 0.54, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.56, 10, 8]} />
          <meshStandardMaterial {...bodyMaterial} flatShading />
        </mesh>
        <mesh position={[0, 0.98, -0.02]} castShadow>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshStandardMaterial color={p.bodyLight} roughness={0.3} />
        </mesh>

        {/* Face points toward +Z, matching the rest of the workshop models. */}
        <mesh position={[-0.19, 0.66, 0.455]}>
          <sphereGeometry args={[0.075, 8, 6]} />
          <meshStandardMaterial color={p.eye} roughness={0.24} />
        </mesh>
        <mesh position={[0.19, 0.66, 0.455]}>
          <sphereGeometry args={[0.075, 8, 6]} />
          <meshStandardMaterial color={p.eye} roughness={0.24} />
        </mesh>
        <mesh position={[-0.207, 0.684, 0.515]}>
          <sphereGeometry args={[0.022, 6, 5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.173, 0.684, 0.515]}>
          <sphereGeometry args={[0.022, 6, 5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.43, 0.52]}>
          <boxGeometry args={[0.14, 0.035, 0.025]} />
          <meshStandardMaterial color={p.mouth} />
        </mesh>
      </group>
    </group>
  )
}
