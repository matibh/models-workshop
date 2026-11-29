export default function GhostBody({ skin }) {
  const p = skin.palette
  // Fully opaque materials: the silhouette must read clearly even in a bright scene.
  const spectral = { color: p.body, roughness: 0.88, metalness: 0, flatShading: true }
  const shadow = { color: '#14212b', roughness: 1, flatShading: true }
  const glow = { color: p.eye, emissive: p.eye, emissiveIntensity: 3.2, roughness: 0.18 }

  return (
    <group name={skin.id} userData={{ rig: 'ghost' }}>
      <group name="GhostBody">
        {/* Solid, pale-blue angular shroud with a broad readable silhouette. */}
        <mesh position={[0, 0.77, 0]} scale={[0.56, 0.72, 0.43]} castShadow receiveShadow>
          <coneGeometry args={[0.72, 1.45, 6, 1]} />
          <meshStandardMaterial {...spectral} />
        </mesh>
        <mesh position={[0, 1.22, 0.015]} scale={[0.49, 0.48, 0.42]} castShadow receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial {...spectral} />
        </mesh>
        {/* Thick jagged hem points, not transparent wisps. */}
        <mesh position={[-0.32, 0.16, 0.04]} rotation={[0, 0, 0.2]} scale={[0.16, 0.3, 0.16]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial {...spectral} />
        </mesh>
        <mesh position={[0, 0.12, 0.05]} scale={[0.16, 0.34, 0.16]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial {...spectral} />
        </mesh>
        <mesh position={[0.32, 0.16, 0.04]} rotation={[0, 0, -0.2]} scale={[0.16, 0.3, 0.16]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial {...spectral} />
        </mesh>

        {/* Long, solid arms held out like a threatening apparition. */}
        <group name="GhostArmL" position={[-0.43, 0.92, 0]}>
          <mesh position={[-0.13, -0.08, 0]} rotation={[0, 0, -0.42]} scale={[0.19, 0.42, 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial {...spectral} />
          </mesh>
          <mesh position={[-0.29, -0.3, 0.04]} rotation={[0, 0, 0.18]} scale={[0.13, 0.2, 0.14]}>
            <coneGeometry args={[1, 1, 4]} />
            <meshStandardMaterial {...spectral} />
          </mesh>
          <mesh position={[-0.34, -0.47, 0.1]} rotation={[0, 0, 0.18]} scale={[0.06, 0.18, 0.06]}>
            <coneGeometry args={[1, 1, 4]} />
            <meshStandardMaterial color={p.glow} emissive={p.glow} emissiveIntensity={1.1} />
          </mesh>
        </group>
        <group name="GhostArmR" position={[0.43, 0.92, 0]}>
          <mesh position={[0.13, -0.08, 0]} rotation={[0, 0, 0.42]} scale={[0.19, 0.42, 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial {...spectral} />
          </mesh>
          <mesh position={[0.29, -0.3, 0.04]} rotation={[0, 0, -0.18]} scale={[0.13, 0.2, 0.14]}>
            <coneGeometry args={[1, 1, 4]} />
            <meshStandardMaterial {...spectral} />
          </mesh>
          <mesh position={[0.34, -0.47, 0.1]} rotation={[0, 0, -0.18]} scale={[0.06, 0.18, 0.06]}>
            <coneGeometry args={[1, 1, 4]} />
            <meshStandardMaterial color={p.glow} emissive={p.glow} emissiveIntensity={1.1} />
          </mesh>
        </group>

        {/* Deep eye sockets, bright cyan eyes and a large black scream. */}
        <mesh position={[-0.17, 1.25, 0.385]} rotation={[0, 0, -0.16]} scale={[0.18, 0.23, 0.07]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial {...shadow} />
        </mesh>
        <mesh position={[0.17, 1.25, 0.385]} rotation={[0, 0, 0.16]} scale={[0.18, 0.23, 0.07]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial {...shadow} />
        </mesh>
        <mesh position={[-0.17, 1.25, 0.445]} scale={[0.095, 0.09, 0.045]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial {...glow} />
        </mesh>
        <mesh position={[0.17, 1.25, 0.445]} scale={[0.095, 0.09, 0.045]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial {...glow} />
        </mesh>
        <mesh position={[0, 0.98, 0.39]} scale={[0.16, 0.24, 0.07]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#101820" roughness={1} />
        </mesh>
      </group>
    </group>
  )
}
