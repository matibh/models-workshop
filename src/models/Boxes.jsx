// Renders a compiled joint's meshes (see ./boxkit.js). The shells keep the
// outline flag so the GLB exporter can tell them apart from real geometry.
export default function Boxes({ meshes }) {
  return meshes.map((mesh, i) => (
    <mesh
      key={i}
      name={mesh.outline ? 'outline' : undefined}
      userData={mesh.outline ? { outline: true } : undefined}
      geometry={mesh.geometry}
      material={mesh.material}
      castShadow={!mesh.outline}
      receiveShadow={!mesh.outline}
    />
  ))
}
