import { useMemo } from 'react'

export default function SlimeBody({ skin }) {
  const p = skin.palette
  const bodyMaterial = useMemo(() => ({
    color: p.body,
    roughness: 0.22,
    metalness: 0,
    transparent: true,
    opacity: 0.97,
    emissive: p.bodyLight,
    emissiveIntensity: 0.07,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  }), [p])

  return (
    <group name={skin.id} userData={{ rig: 'slime' }}>
      {/* A soft, irregular puddle makes its contact with the ground readable. */}
      <mesh position={[0, 0.045, 0]} scale={[1, 0.12, 0.88]} receiveShadow>
        <sphereGeometry args={[0.62, 12, 7]} />
        <meshStandardMaterial color={p.puddle} roughness={0.42} />
      </mesh>
      <mesh position={[-0.48, 0.035, 0.12]} scale={[1, 0.45, 0.78]}>
        <sphereGeometry args={[0.13, 8, 5]} />
        <meshStandardMaterial color={p.puddle} roughness={0.45} />
      </mesh>
      <mesh position={[0.47, 0.035, -0.12]} scale={[1, 0.45, 0.78]}>
        <sphereGeometry args={[0.11, 8, 5]} />
        <meshStandardMaterial color={p.puddle} roughness={0.45} />
      </mesh>

      <group name="SlimeBody">
        {/* Wide at the bottom and slightly pinched at the crown: a jelly blob, not a sphere. */}
        <mesh name="SlimeBlob" position={[0, 0.57, 0]} scale={[1.08, 0.88, 0.96]} castShadow receiveShadow>
          <sphereGeometry args={[0.61, 12, 9]} />
          <meshPhysicalMaterial {...bodyMaterial} flatShading />
        </mesh>

        {/* The crown highlight and small bubbles give the surface a wet, elastic read. */}
        <mesh position={[-0.23, 0.91, 0.34]} scale={[1.55, 0.62, 0.32]}>
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshBasicMaterial color={p.bodyLight} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0.32, 0.88, 0.26]} scale={[0.48, 0.48, 0.25]}>
          <sphereGeometry args={[0.055, 7, 5]} />
          <meshBasicMaterial color="#eaffcf" transparent opacity={0.78} />
        </mesh>
        <mesh position={[-0.45, 0.56, 0.1]}>
          <sphereGeometry args={[0.055, 7, 5]} />
          <meshPhysicalMaterial color={p.bodyLight} roughness={0.18} clearcoat={0.8} />
        </mesh>

        {/* Big expressive eyes: white sclera, dark pupils and tiny catchlights. */}
        <mesh position={[-0.205, 0.69, 0.505]}>
          <sphereGeometry args={[0.105, 10, 8]} />
          <meshBasicMaterial color="#f5ffe9" />
        </mesh>
        <mesh position={[0.205, 0.69, 0.505]}>
          <sphereGeometry args={[0.105, 10, 8]} />
          <meshBasicMaterial color="#f5ffe9" />
        </mesh>
        <mesh position={[-0.19, 0.685, 0.59]}>
          <sphereGeometry args={[0.052, 8, 6]} />
          <meshStandardMaterial color={p.eye} roughness={0.22} />
        </mesh>
        <mesh position={[0.22, 0.685, 0.59]}>
          <sphereGeometry args={[0.052, 8, 6]} />
          <meshStandardMaterial color={p.eye} roughness={0.22} />
        </mesh>
        <mesh position={[-0.207, 0.711, 0.632]}>
          <sphereGeometry args={[0.017, 6, 5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.203, 0.711, 0.632]}>
          <sphereGeometry args={[0.017, 6, 5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>

        {/* Soft cheek spots and a little open smile. */}
        <mesh position={[-0.34, 0.51, 0.49]} scale={[1, 0.65, 0.25]}>
          <sphereGeometry args={[0.065, 8, 6]} />
          <meshBasicMaterial color={p.cheek} transparent opacity={0.72} />
        </mesh>
        <mesh position={[0.34, 0.51, 0.49]} scale={[1, 0.65, 0.25]}>
          <sphereGeometry args={[0.065, 8, 6]} />
          <meshBasicMaterial color={p.cheek} transparent opacity={0.72} />
        </mesh>
        <mesh position={[0, 0.455, 0.555]} scale={[1, 0.78, 0.3]}>
          <sphereGeometry args={[0.083, 8, 6]} />
          <meshBasicMaterial color={p.mouth} />
        </mesh>
        <mesh position={[0, 0.414, 0.58]} scale={[1, 0.42, 0.24]}>
          <sphereGeometry args={[0.045, 8, 5]} />
          <meshBasicMaterial color={p.tongue} />
        </mesh>
      </group>
    </group>
  )
}
