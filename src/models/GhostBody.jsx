export default function GhostBody({ skin }) {
  const p = skin.palette

  return (
    <group name={skin.id} userData={{ rig: 'ghost' }}>
      {/* A faint floor halo keeps the hover height readable without a hard shadow. */}
      <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.39, 0.026, 6, 18]} />
        <meshBasicMaterial color={p.glow} transparent opacity={0.48} />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.48, 0.55, 18]} />
        <meshBasicMaterial color={p.glow} transparent opacity={0.16} side={2} />
      </mesh>

      <group name="GhostBody">
        {/* Rounded head flowing into a tapered spectral robe. */}
        <mesh position={[0, 0.94, 0]} castShadow>
          <sphereGeometry args={[0.45, 12, 9]} />
          <meshPhysicalMaterial
            color={p.body}
            roughness={0.25}
            metalness={0}
            transparent
            opacity={0.9}
            depthWrite={false}
            clearcoat={0.78}
            clearcoatRoughness={0.18}
            emissive={p.glow}
            emissiveIntensity={0.18}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.47, -0.015]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.44, 0.88, 12, 2]} />
          <meshPhysicalMaterial
            color={p.body}
            roughness={0.3}
            transparent
            opacity={0.86}
            depthWrite={false}
            clearcoat={0.6}
            emissive={p.glow}
            emissiveIntensity={0.14}
            flatShading
          />
        </mesh>

        {/* Three rounded points form a readable, wavy ghost tail. */}
        <mesh position={[-0.28, 0.18, 0.015]} scale={[1, 0.86, 0.94]}>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshPhysicalMaterial color={p.body} transparent opacity={0.88} depthWrite={false} emissive={p.glow} emissiveIntensity={0.1} />
        </mesh>
        <mesh position={[0, 0.12, 0.035]} scale={[1.06, 0.95, 0.96]}>
          <sphereGeometry args={[0.17, 8, 6]} />
          <meshPhysicalMaterial color={p.body} transparent opacity={0.9} depthWrite={false} emissive={p.glow} emissiveIntensity={0.1} />
        </mesh>
        <mesh position={[0.28, 0.18, 0.015]} scale={[1, 0.86, 0.94]}>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshPhysicalMaterial color={p.body} transparent opacity={0.88} depthWrite={false} emissive={p.glow} emissiveIntensity={0.1} />
        </mesh>

        {/* Drifting arms are separate pivots, so their motion can be baked into GLB too. */}
        <group name="GhostArmL" position={[-0.36, 0.68, 0.015]}>
          <mesh position={[-0.08, -0.055, 0]} rotation={[0, 0, -0.32]} scale={[1.35, 0.8, 1]}>
            <sphereGeometry args={[0.15, 8, 6]} />
            <meshPhysicalMaterial color={p.body} transparent opacity={0.9} depthWrite={false} emissive={p.glow} emissiveIntensity={0.12} />
          </mesh>
          <mesh position={[-0.19, -0.09, 0.035]}>
            <sphereGeometry args={[0.105, 8, 6]} />
            <meshPhysicalMaterial color={p.body} transparent opacity={0.92} depthWrite={false} />
          </mesh>
        </group>
        <group name="GhostArmR" position={[0.36, 0.68, 0.015]}>
          <mesh position={[0.08, -0.055, 0]} rotation={[0, 0, 0.32]} scale={[1.35, 0.8, 1]}>
            <sphereGeometry args={[0.15, 8, 6]} />
            <meshPhysicalMaterial color={p.body} transparent opacity={0.9} depthWrite={false} emissive={p.glow} emissiveIntensity={0.12} />
          </mesh>
          <mesh position={[0.19, -0.09, 0.035]}>
            <sphereGeometry args={[0.105, 8, 6]} />
            <meshPhysicalMaterial color={p.body} transparent opacity={0.92} depthWrite={false} />
          </mesh>
        </group>

        {/* Dark eye sockets with luminous pupils make the face visible at game distance. */}
        <mesh position={[-0.155, 0.99, 0.39]}>
          <sphereGeometry args={[0.082, 9, 7]} />
          <meshBasicMaterial color={p.eyeSocket} />
        </mesh>
        <mesh position={[0.155, 0.99, 0.39]}>
          <sphereGeometry args={[0.082, 9, 7]} />
          <meshBasicMaterial color={p.eyeSocket} />
        </mesh>
        <mesh position={[-0.145, 1.0, 0.458]}>
          <sphereGeometry args={[0.034, 8, 6]} />
          <meshBasicMaterial color={p.eye} />
        </mesh>
        <mesh position={[0.165, 1.0, 0.458]}>
          <sphereGeometry args={[0.034, 8, 6]} />
          <meshBasicMaterial color={p.eye} />
        </mesh>
        <mesh position={[0, 0.79, 0.425]} scale={[0.8, 1.25, 0.34]}>
          <sphereGeometry args={[0.065, 8, 6]} />
          <meshBasicMaterial color={p.eyeSocket} />
        </mesh>
        <mesh position={[0.018, 0.815, 0.45]} scale={[0.56, 0.5, 0.3]}>
          <sphereGeometry args={[0.035, 7, 5]} />
          <meshBasicMaterial color={p.glow} />
        </mesh>
      </group>
    </group>
  )
}
