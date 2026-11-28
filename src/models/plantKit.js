import { Color, Float32BufferAttribute, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Shared helpers for the selectable plant props (oak, cactus, pine).
// Each plant is a handful of primitives merged into one or two meshes.

export function placed(geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz)
  if (rx) geo.rotateX(rx)
  if (ry) geo.rotateY(ry)
  if (rz) geo.rotateZ(rz)
  if (x || y || z) geo.translate(x, y, z)
  return geo
}

export function paint(geo, colorAt) {
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const c = new Color()
  for (let i = 0; i < pos.count; i++) {
    colorAt(c, pos.getX(i), pos.getY(i), pos.getZ(i))
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

export function hex(hexColor) {
  return new Color(hexColor)
}

export function lerpColor(out, a, b, t) {
  return out.copy(a).lerp(b, t)
}

export function familyMat(opts = {}) {
  return new MeshStandardMaterial({
    roughness: 0.95,
    metalness: 0,
    vertexColors: true,
    flatShading: true,
    ...opts,
  })
}

// BoxGeometry is indexed; IcosahedronGeometry in this Three build is not.
// mergeGeometries refuses that mix, so everything is flattened first and UVs
// are dropped (these props are vertex-coloured, they never sample a map).
function forMerge(g) {
  const src = g.index ? g.toNonIndexed() : g
  src.deleteAttribute('uv')
  src.deleteAttribute('uv1')
  src.deleteAttribute('uv2')
  if (src !== g) g.dispose()
  return src
}

export function mergeAndDispose(parts) {
  const ready = parts.map(forMerge)
  const geo = mergeGeometries(ready, false)
  ready.forEach((g) => g.dispose())
  if (!geo) throw new Error('mergeGeometries failed')
  return geo
}
