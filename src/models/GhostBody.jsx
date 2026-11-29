export default function GhostBody({ skin }) {
  const p = skin.palette
  const spectral = { color: p.body, roughness: 0.72, metalness: 0.05, flatShading: true }
  const dark = { color: '#101923', roughness: 1, flatShading: true }
  const glow = { color: p.eye, emissive: p.eye, emissiveIntensity: 1.7, roughness: 0.25 }

  return (
    <group name={skin.id} userData={{ rig: 'ghost' }}>
      <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.4, 0.025, 5, 16]} />
        <meshBasicMaterial color={p.glow} transparent opacity={0.42} />
      </mesh>
      <group name="GhostBody">
        {/* Angular skull and ragged, pointed shroud: a hostile apparition, not a sheet. */}
        <mesh position={[0, 1.05, 0]} scale={[0.46, 0.49, 0.4]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} emissive={p.glow} emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, 0.52, -0.015]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.47, 0.96, 7, 1]} />
          <meshStandardMaterial {...spectral} transparent opacity={0.88} depthWrite={false} emissive={p.glow} emissiveIntensity={0.18} />
        </mesh>
        {/* Torn hem points. */}
        <mesh position={[-0.28, 0.16, 0.03]} rotation={[0, 0, 0.24]} scale={[0.14, 0.25, 0.14]}>
          <coneGeometry args={[1, 1, 5]} />
          <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.13, 0.04]} scale={[0.13, 0.29, 0.13]}>
          <coneGeometry args={[1, 1, 5]} />
          <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} />
        </mesh>
        <mesh position={[0.28, 0.16, 0.03]} rotation={[0, 0, -0.24]} scale={[0.14, 0.25, 0.14]}>
          <coneGeometry args={[1, 1, 5]} />
          <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} />
        </mesh>

        {/* Long, angular arms ending in sharp spectral claws. */}
        <group name="GhostArmL" position={[-0.35, 0.76, 0]}>
          <mesh position={[-0.12, -0.08, 0]} rotation={[0, 0, -0.38]} scale={[0.16, 0.34, 0.15]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} emissive={p.glow} emissiveIntensity={0.16} />
          </mesh>
          <mesh position={[-0.25, -0.29, 0.04]} rotation={[0, 0, 0.18]} scale={[0.09, 0.17, 0.09]}>
            <coneGeometry args={[1, 1, 5]} />
            <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[-0.31, -0.43, 0.09]} rotation={[0, 0, 0.18]} scale={[0.045, 0.14, 0.045]}>
            <coneGeometry args={[1, 1, 5]} />
            <meshBasicMaterial color={p.glow} transparent opacity={0.8} />
          </mesh>
        </group>
        <group name="GhostArmR" position={[0.35, 0.76, 0]}>
          <mesh position={[0.12, -0.08, 0]} rotation={[0, 0, 0.38]} scale={[0.16, 0.34, 0.15]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} emissive={p.glow} emissiveIntensity={0.16} />
          </mesh>
          <mesh position={[0.25, -0.29, 0.04]} rotation={[0, 0, -0.18]} scale={[0.09, 0.17, 0.09]}>
            <coneGeometry args={[1, 1, 5]} />
            <meshStandardMaterial {...spectral} transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[0.31, -0.43, 0.09]} rotation={[0, 0, -0.18]} scale={[0.045, 0.14, 0.045]}>
            <coneGeometry args={[1, 1, 5]} />
            <meshBasicMaterial color={p.glow} transparent opacity={0.8} />
          </mesh>
        </group>

        {/* Black eye pits and an open, screaming mouth. */}
        <mesh position={[-0.15, 1.08, 0.355]} rotation={[0, 0, -0.2]} scale={[1.1, 1.45, 0.45]}>
          <icosahedronGeometry args={[0.09, 0]} />
          <meshStandardMaterial color="#071018" roughness={1} flatShading />
        </mesh>
        <mesh position={[0.15, 1.08, 0.355]} rotation={[0, 0, 0.2]} scale={[1.1, 1.45, 0.45]}>
          <icosahedronGeometry args={[0.09, 0]} />
          <meshBasicMaterial color="#071018" />
        </mesh>
        <mesh position={[-0.15, 1.09, 0.395]} scale={[0.55, 0.6, 0.35]}>
          <icosahedronGeometry args={[0.05, 0]} />
          <meshStandardMaterial {...glow} />
        </mesh>
        <mesh position={[0.15, 1.09, 0.395]} scale={[0.55, 0.6, 0.35]}>
          <icosahedronGeometry args={[0.05, 0]} />
          <meshBasicMaterial {...glow} />
        </mesh>
        <mesh position={[0, 0.84, 0.37]} scale={[0.72, 1.35, 0.38]}>
          <icosahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial {...dark} />
        </mesh>
      </group>
    </group>
  )
}
