export default function GhostBody({ skin }) {
  const p = skin.palette

  return (
    <group name={skin.id} userData={{ rig: 'ghost' }}>
      <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.34, 0.025, 5, 14]} />
        <meshBasicMaterial color={p.glow} transparent opacity={0.55} />
      </mesh>

      <group name="GhostBody">
        <mesh position={[0, 0.92, 0]} castShadow>
          <sphereGeometry args={[0.47, 10, 8]} />
          <meshStandardMaterial color={p.body} roughness={0.34} metalness={0.02} emissive={p.glow} emissiveIntensity={0.12} flatShading />
        </mesh>
        <mesh position={[0, 0.43, -0.015]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.43, 0.86, 10, 1]} />
          <meshStandardMaterial color={p.body} roughness={0.38} emissive={p.glow} emissiveIntensity={0.1} flatShading />
        </mesh>
        <mesh position={[-0.25, 0.2, 0]}>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshStandardMaterial color={p.body} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.13, 0.015]}>
          <sphereGeometry args={[0.17, 8, 6]} />
          <meshStandardMaterial color={p.body} roughness={0.4} />
        </mesh>
        <mesh position={[0.25, 0.2, 0]}>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshStandardMaterial color={p.body} roughness={0.4} />
        </mesh>

        <mesh position={[-0.155, 1.0, 0.405]}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshBasicMaterial color={p.eye} />
        </mesh>
        <mesh position={[0.155, 1.0, 0.405]}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshBasicMaterial color={p.eye} />
        </mesh>
        <mesh position={[0, 0.82, 0.445]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshBasicMaterial color={p.eye} />
        </mesh>
      </group>
    </group>
  )
}
