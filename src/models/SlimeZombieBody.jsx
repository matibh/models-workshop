import { useMemo } from 'react'
import {
  BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Vector3,
} from 'three'

// Continuous faceted slime creature. Front of the character is +Z.
function pushTriangle(positions, colors, a, b, c, base, index) {
  const shade = 0.88 + ((index * 17 + 7) % 13) / 100
  for (const p of [a, b, c]) {
    positions.push(p[0], p[1], p[2])
    colors.push(base.r * shade, base.g * shade, base.b * shade)
  }
}
function finishGeometry(positions, colors) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
function createFacetedForm(rings, segments, colorHex, seed = 0) {
  const base = new Color(colorHex)
  const vertices = rings.map(([y, rx, rz, cz, phase = 0], r) =>
    Array.from({ length: segments }, (_, i) => {
      const a = (i / segments) * Math.PI * 2 + phase
      const irregular = 1 + 0.035 * Math.sin(i * 2.17 + r * 1.41 + seed)
      return [Math.cos(a) * rx * irregular, y, cz + Math.sin(a) * rz * irregular]
    })
  )
  const positions = [], colors = []
  let face = seed * 11
  for (let r = 0; r < vertices.length - 1; r++) {
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments
      const a = vertices[r][i], b = vertices[r][n], c = vertices[r + 1][i], d = vertices[r + 1][n]
      if ((r + i + seed) % 2) {
        pushTriangle(positions, colors, a, c, b, base, face++)
        pushTriangle(positions, colors, b, c, d, base, face++)
      } else {
        pushTriangle(positions, colors, a, d, b, base, face++)
        pushTriangle(positions, colors, a, c, d, base, face++)
      }
    }
  }
  const bottom = [0, rings[0][0], rings[0][3]]
  const last = rings[rings.length - 1]
  const top = [0, last[0], last[3]]
  for (let i = 0; i < segments; i++) {
    const n = (i + 1) % segments
    pushTriangle(positions, colors, bottom, vertices[0][i], vertices[0][n], base, face++)
    pushTriangle(positions, colors, top, vertices[vertices.length - 1][n], vertices[vertices.length - 1][i], base, face++)
  }
  return finishGeometry(positions, colors)
}
function createFacetedIco(colorHex, seed = 0, detail = 1) {
  let g = new IcosahedronGeometry(1, detail)
  if (g.index) g = g.toNonIndexed()
  const pos = g.attributes.position, base = new Color(colorHex), colors = []
  for (let i = 0; i < pos.count; i += 3) {
    const shade = 0.86 + (((i / 3) * 19 + seed * 7) % 17) / 100
    for (let v = 0; v < 3; v++) {
      const k = i + v, x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k)
      const warp = 1 + 0.045 * Math.sin(x * 8 + seed) * Math.cos(y * 7 - z * 5)
      pos.setXYZ(k, x * warp, y * warp, z * warp)
      colors.push(base.r * shade, base.g * shade, base.b * shade)
    }
  }
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
const norm = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n) }
const sub = (a, b) => a.map((v, i) => v - b[i])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
function createCurvedTube(points, radii, colorHex) {
  const base = new Color(colorHex)
  const rings = points.map((p, i) => {
    const tangent = norm(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)]))
    let a = norm(cross(tangent, [0, 0, 1]))
    if (Math.hypot(...a) < 0.2) a = norm(cross(tangent, [0, 1, 0]))
    const b = norm(cross(tangent, a))
    return Array.from({ length: 7 }, (_, j) => {
      const angle = (j / 7) * Math.PI * 2
      return [
        p[0] + (a[0] * Math.cos(angle) + b[0] * Math.sin(angle)) * radii[i],
        p[1] + (a[1] * Math.cos(angle) + b[1] * Math.sin(angle)) * radii[i] * 0.82,
        p[2] + (a[2] * Math.cos(angle) + b[2] * Math.sin(angle)) * radii[i],
      ]
    })
  })
  const positions = [], colors = []
  let face = 2
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < 7; i++) {
      const n = (i + 1) % 7
      pushTriangle(positions, colors, rings[r][i], rings[r][n], rings[r + 1][i], base, face++)
      pushTriangle(positions, colors, rings[r][n], rings[r + 1][n], rings[r + 1][i], base, face++)
    }
  }
  return finishGeometry(positions, colors)
}
const UP = new Vector3(0, 1, 0)
function LimbSegment({ name, start, end, radiusStart, radiusEnd, material }) {
  const direction = new Vector3(end[0] - start[0], end[1] - start[1], end[2] - start[2])
  const length = direction.length()
  const quaternion = new Quaternion().setFromUnitVectors(UP, direction.clone().normalize())
  const position = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2]
  return (
    <mesh name={name} position={position} quaternion={quaternion} scale={[1, length, 1]} material={material} castShadow receiveShadow>
      <cylinderGeometry args={[radiusEnd, radiusStart, 1, 6, 1, false]} />
    </mesh>
  )
}
function SlimeDrip({ name, position, length = 0.2, material }) {
  return (
    <group name={name} position={position}>
      <mesh position={[0, -length * 0.34, 0]} rotation={[Math.PI, 0, 0]} material={material} castShadow>
        <coneGeometry args={[0.048, length * 0.78, 5, 1]} />
      </mesh>
      <mesh position={[0, -length * 0.66, 0]} scale={[0.047, 0.064, 0.047]} material={material} castShadow>
        <icosahedronGeometry args={[1, 1]} />
      </mesh>
    </group>
  )
}
function Arm({ side, m, g }) {
  const sign = side === 'L' ? -1 : 1
  const wrist = [sign * 0.36, -0.54, 0.02]
  const fingers = [
    { start: [sign * -0.15, -0.12, 0.08], mid: [sign * -0.20, -0.33, 0.16], tip: [sign * -0.17, -0.56, 0.25] },
    { start: [sign * -0.035, -0.15, 0.10], mid: [sign * -0.03, -0.39, 0.18], tip: [sign * 0.02, -0.64, 0.28] },
    { start: [sign * 0.09, -0.13, 0.08], mid: [sign * 0.18, -0.34, 0.16], tip: [sign * 0.24, -0.55, 0.23] },
    { start: [sign * 0.15, -0.035, 0.04], mid: [sign * 0.30, -0.18, 0.10], tip: [sign * 0.39, -0.37, 0.17] },
  ]
  return (
    <group name={'SlimeArm' + side} position={[sign * 0.48, 1.96, 0]}>
      <mesh geometry={g.small} position={[sign * 0.06, -0.015, 0]} scale={[0.27, 0.24, 0.28]} material={m.bodySurface} castShadow receiveShadow />
      <LimbSegment name={'SlimeUpperArm' + side} start={[0, 0, 0]} end={[sign * 0.62, -0.14, 0.02]} radiusStart={0.22} radiusEnd={0.17} material={m.skinSolid} />
      <group name={'SlimeElbow' + side} position={[sign * 0.62, -0.14, 0.02]}>
        <mesh geometry={g.small} scale={[0.18, 0.18, 0.19]} material={m.skinSolid} castShadow receiveShadow />
        <LimbSegment name={'SlimeForearm' + side} start={[0, 0, 0]} end={wrist} radiusStart={0.17} radiusEnd={0.105} material={m.skinSolid} />
        <group name={'SlimeWrist' + side} position={wrist}>
          <mesh geometry={g.small} scale={[0.12, 0.12, 0.13]} material={m.skinSolid} castShadow receiveShadow />
          <group name={'SlimeHand' + side} position={[0, -0.035, 0.035]}>
            <mesh geometry={g.small} position={[sign * 0.015, -0.075, 0.045]} scale={[0.22, 0.22, 0.17]} material={m.skinSolid} castShadow receiveShadow />
            <mesh geometry={g.small} position={[sign * -0.075, -0.13, 0.10]} scale={[0.075, 0.08, 0.075]} material={m.skinLight} castShadow receiveShadow />
            <mesh geometry={g.small} position={[sign * 0.055, -0.13, 0.10]} scale={[0.075, 0.08, 0.075]} material={m.skinSolid} castShadow receiveShadow />
            {fingers.map((finger, i) => (
              <group key={i} name={'SlimeClaw' + side + (i + 1)}>
                <LimbSegment name={'SlimeFingerBase' + side + (i + 1)} start={finger.start} end={finger.mid} radiusStart={i === 3 ? 0.075 : 0.082} radiusEnd={0.058} material={m.skinSolid} />
                <mesh geometry={g.small} position={finger.mid} scale={[0.064, 0.068, 0.064]} material={m.skinLight} castShadow receiveShadow />
                <LimbSegment name={'SlimeFingerTip' + side + (i + 1)} start={finger.mid} end={finger.tip} radiusStart={0.058} radiusEnd={0.0035} material={m.skinSolid} />
              </group>
            ))}
          </group>
        </group>
        <SlimeDrip name={'SlimeDripArm' + side} position={[sign * 0.18, -0.31, 0.12]} length={0.18} material={m.drip} />
      </group>
    </group>
  )
}
function Leg({ side, m, g }) {
  const sign = side === 'L' ? -1 : 1
  const knee = [sign * 0.06, -0.34, 0.03]
  const ankle = [sign * 0.15, side === 'L' ? -0.42 : -0.39, 0.13]
  const toes = [-0.19, 0, 0.19]
  return (
    <group name={'SlimeLeg' + side} position={[sign * 0.28, 0.94, -0.02]}>
      <LimbSegment name={'SlimeThigh' + side} start={[0, 0, 0]} end={knee} radiusStart={0.17} radiusEnd={0.145} material={m.skinSolid} />
      <group name={'SlimeKnee' + side} position={knee}>
        <mesh geometry={g.small} scale={[0.15, 0.15, 0.16]} material={m.skinSolid} castShadow receiveShadow />
        <LimbSegment name={'SlimeShin' + side} start={[0, 0, 0]} end={ankle} radiusStart={0.14} radiusEnd={0.12} material={m.skinSolid} />
        <group name={'SlimeFoot' + side} position={ankle}>
          <mesh geometry={g.small} position={[0, -0.015, 0.13]} scale={[0.31, 0.145, 0.29]} material={m.skinSolid} castShadow receiveShadow />
          {toes.map((x, i) => (
            <mesh key={i} name={'SlimeToe' + side + (i + 1)} geometry={g.small}
              position={[x, -0.035, 0.36 - Math.abs(x) * 0.12]} scale={[0.125, 0.12, 0.205]}
              material={i === 1 ? m.skinLight : m.skinSolid} castShadow receiveShadow />
          ))}
        </group>
      </group>
    </group>
  )
}

export default function SlimeZombieBody({ skin }) {
  const g = useMemo(() => ({
    head: createFacetedForm([
      [-0.62, 0.29, 0.34, 0.075, 0.08], [-0.48, 0.46, 0.43, 0.06, 0.02],
      [-0.20, 0.60, 0.50, 0.045, 0.015], [0.15, 0.66, 0.52, 0.015, -0.025],
      [0.43, 0.60, 0.48, -0.015, -0.04], [0.61, 0.40, 0.37, -0.025, -0.02],
      [0.68, 0.20, 0.23, -0.015, 0.02],
    ], 10, '#91D43A', 3),
    torso: createFacetedForm([
      [-0.48, 0.21, 0.24, 0.015, 0], [-0.30, 0.32, 0.29, 0.015, 0.02],
      [0.02, 0.39, 0.30, 0.005, -0.02], [0.28, 0.46, 0.31, -0.025, -0.05],
      [0.43, 0.38, 0.29, -0.035, 0.02], [0.50, 0.25, 0.23, -0.045, 0.05],
    ], 9, '#609D32', 7),
    pants: createFacetedForm([
      [-0.27, 0.33, 0.30, 0.01, 0.03], [-0.15, 0.43, 0.34, 0.005, -0.02],
      [0.10, 0.43, 0.34, -0.005, 0.015], [0.24, 0.36, 0.30, -0.01, 0.04],
    ], 9, '#49363A', 5),
    small: createFacetedIco('#78BB39', 9, 1),
    darkPatch: createFacetedIco('#426C2D', 4, 0),
    tongue: createCurvedTube([
      [0, 0, 0], [0.025, -0.16, 0.09], [0.11, -0.39, 0.20],
      [0.23, -0.63, 0.31], [0.29, -0.85, 0.35], [0.27, -1.00, 0.38],
    ], [0.155, 0.16, 0.14, 0.115, 0.075, 0.035], '#E56A58'),
  }), [])

  const m = useMemo(() => ({
    bodySurface: new MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.77, metalness: 0, flatShading: true }),
    pantsSurface: new MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.98, metalness: 0, flatShading: true }),
    tongueSurface: new MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.56, metalness: 0, flatShading: true }),
    skinSolid: new MeshPhysicalMaterial({ color: '#83C83B', roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.62, flatShading: true }),
    skinLight: new MeshStandardMaterial({ color: '#A5DF4B', roughness: 0.58, flatShading: true }),
    socket: new MeshStandardMaterial({ color: '#314723', roughness: 0.95, flatShading: true }),
    eye: new MeshPhysicalMaterial({ color: '#E8FF4D', emissive: '#C9FF24', emissiveIntensity: 1.8, roughness: 0.26, clearcoat: 0.16, flatShading: true }),
    mouth: new MeshStandardMaterial({ color: '#100D13', roughness: 1, flatShading: true }),
    lip: new MeshStandardMaterial({ color: '#62992F', roughness: 0.7, flatShading: true }),
    tooth: new MeshStandardMaterial({ color: '#D7D88B', roughness: 0.82, flatShading: true }),
    drip: new MeshPhysicalMaterial({ color: '#9BEA38', roughness: 0.3, clearcoat: 0.34, clearcoatRoughness: 0.28, flatShading: true }),
    pantsDetail: new MeshStandardMaterial({ color: '#30252B', roughness: 1, flatShading: true }),
  }), [])

  return (
    <group name="SlimeZombieRoot" userData={{ rig: 'slime', skinId: skin?.id ?? 'slime_zombie', normalizedHeight: 3.2 }}>
      <group name="SlimeBody">
        <mesh name="SlimeTorso" geometry={g.torso} position={[0, 1.49, 0]} material={m.bodySurface} castShadow receiveShadow />
        <mesh geometry={g.darkPatch} position={[-0.31, 1.55, 0.255]} scale={[0.105, 0.15, 0.055]} material={m.socket} />
        <mesh geometry={g.darkPatch} position={[0.28, 1.31, 0.265]} scale={[0.09, 0.12, 0.05]} material={m.socket} />
        <mesh geometry={g.small} position={[-0.41, 1.68, 0.02]} scale={[0.11, 0.09, 0.13]} material={m.skinLight} />
        <mesh geometry={g.small} position={[0.39, 1.35, -0.12]} scale={[0.12, 0.10, 0.13]} material={m.skinSolid} />

        <group name="SlimeHead" position={[0, 2.55, 0]}>
          <mesh name="SlimeHeadShape" geometry={g.head} material={m.bodySurface} castShadow receiveShadow />
          <group name="SlimeEyeL" position={[-0.31, 0.16, 0.445]} rotation={[0.02, -0.06, -0.12]}>
            <mesh geometry={g.small} scale={[0.255, 0.215, 0.125]} material={m.socket} castShadow />
            <mesh geometry={g.small} position={[0.005, 0.005, 0.075]} scale={[0.158, 0.142, 0.075]} material={m.eye} />
            <LimbSegment name="SlimeEyeRimL" start={[-0.20, 0.105, 0.025]} end={[0.18, 0.10, 0.025]} radiusStart={0.052} radiusEnd={0.042} material={m.skinSolid} />
          </group>
          <group name="SlimeEyeR" position={[0.32, 0.075, 0.45]} rotation={[0.01, 0.08, 0.16]}>
            <mesh geometry={g.small} scale={[0.205, 0.185, 0.115]} material={m.socket} castShadow />
            <mesh geometry={g.small} position={[-0.005, 0.004, 0.073]} scale={[0.127, 0.116, 0.072]} material={m.eye} />
            <LimbSegment name="SlimeEyeRimR" start={[-0.16, 0.09, 0.02]} end={[0.15, 0.075, 0.02]} radiusStart={0.045} radiusEnd={0.04} material={m.skinSolid} />
          </group>
          <LimbSegment name="SlimeBrowL" start={[-0.59, 0.34, 0.43]} end={[-0.11, 0.43, 0.46]} radiusStart={0.09} radiusEnd={0.07} material={m.skinSolid} />
          <LimbSegment name="SlimeBrowR" start={[0.10, 0.40, 0.46]} end={[0.57, 0.24, 0.40]} radiusStart={0.075} radiusEnd={0.085} material={m.skinSolid} />

          <mesh geometry={g.small} position={[0.025, -0.36, 0.405]} scale={[0.405, 0.475, 0.17]} material={m.mouth} castShadow />
          <mesh position={[0.025, -0.36, 0.565]} rotation={[0, 0, 0.02]} scale={[0.92, 1.16, 0.78]} material={m.lip} castShadow receiveShadow>
            <torusGeometry args={[0.43, 0.062, 5, 12]} />
          </mesh>
          <mesh position={[-0.23, -0.105, 0.61]} rotation={[0, 0, Math.PI + 0.08]} material={m.tooth} castShadow>
            <coneGeometry args={[0.105, 0.27, 4, 1]} />
          </mesh>
          <mesh position={[-0.015, -0.075, 0.625]} rotation={[0, 0, Math.PI - 0.12]} material={m.tooth} castShadow>
            <coneGeometry args={[0.085, 0.22, 4, 1]} />
          </mesh>
          <mesh position={[0.235, -0.14, 0.60]} rotation={[0, 0, Math.PI - 0.2]} material={m.tooth} castShadow>
            <coneGeometry args={[0.095, 0.25, 4, 1]} />
          </mesh>
          <group name="SlimeJaw" position={[0.025, -0.69, 0.48]}>
            <mesh geometry={g.small} scale={[0.34, 0.135, 0.145]} material={m.skinSolid} castShadow receiveShadow />
            <mesh position={[-0.16, 0.10, 0.14]} rotation={[0, 0, 0.12]} material={m.tooth}>
              <coneGeometry args={[0.075, 0.18, 4, 1]} />
            </mesh>
            <mesh position={[0.17, 0.09, 0.14]} rotation={[0, 0, -0.10]} material={m.tooth}>
              <coneGeometry args={[0.06, 0.15, 4, 1]} />
            </mesh>
          </group>
          <group name="SlimeTongue" position={[0.04, -0.40, 0.615]}>
            <mesh name="SlimeTongueMesh" geometry={g.tongue} material={m.tongueSurface} castShadow receiveShadow />
            <SlimeDrip name="SlimeDripTongue" position={[0.27, -0.96, 0.38]} length={0.15} material={m.drip} />
          </group>
          <mesh geometry={g.darkPatch} position={[-0.50, -0.18, 0.43]} scale={[0.105, 0.12, 0.055]} material={m.socket} />
          <mesh geometry={g.darkPatch} position={[0.48, 0.48, 0.20]} scale={[0.095, 0.12, 0.08]} material={m.socket} />
          <mesh geometry={g.small} position={[0.55, -0.36, 0.30]} scale={[0.10, 0.17, 0.09]} material={m.skinLight} />
        </group>

        <group name="SlimePants" position={[0, 1.02, 0]}>
          <mesh name="SlimePantsShape" geometry={g.pants} material={m.pantsSurface} castShadow receiveShadow />
          <mesh geometry={g.darkPatch} position={[-0.28, -0.12, 0.29]} scale={[0.17, 0.11, 0.055]} material={m.pantsDetail} />
          <mesh geometry={g.darkPatch} position={[0.20, 0.02, 0.30]} scale={[0.12, 0.10, 0.06]} material={m.pantsDetail} />
          <mesh position={[-0.27, -0.29, 0.20]} rotation={[0, 0, Math.PI + 0.18]} material={m.pantsDetail}>
            <coneGeometry args={[0.15, 0.34, 5, 1]} />
          </mesh>
          <mesh position={[0.02, -0.30, 0.28]} rotation={[0, 0, Math.PI + 0.02]} material={m.pantsDetail}>
            <coneGeometry args={[0.16, 0.31, 5, 1]} />
          </mesh>
          <mesh position={[0.29, -0.27, 0.18]} rotation={[0, 0, Math.PI - 0.20]} material={m.pantsDetail}>
            <coneGeometry args={[0.14, 0.30, 5, 1]} />
          </mesh>
        </group>

        <Arm side="L" m={m} g={g} />
        <Arm side="R" m={m} g={g} />
        <Leg side="L" m={m} g={g} />
        <Leg side="R" m={m} g={g} />
        <SlimeDrip name="SlimeDripTorsoL" position={[-0.35, 1.50, 0.24]} length={0.19} material={m.drip} />
        <SlimeDrip name="SlimeDripTorsoR" position={[0.37, 1.43, 0.18]} length={0.15} material={m.drip} />
        <SlimeDrip name="SlimeDripWaist" position={[0.12, 1.18, 0.31]} length={0.13} material={m.drip} />
        <mesh name="SlimeDeathChunk1" geometry={g.small} position={[-0.30, 2.06, 0.32]} scale={[0.001, 0.001, 0.001]} material={m.skinLight} />
        <mesh name="SlimeDeathChunk2" geometry={g.small} position={[0.32, 1.83, 0.30]} scale={[0.001, 0.001, 0.001]} material={m.skinSolid} />
        <mesh name="SlimeDeathChunk3" geometry={g.small} position={[-0.24, 1.12, 0.33]} scale={[0.001, 0.001, 0.001]} material={m.drip} />
        <mesh name="SlimeDeathChunk4" geometry={g.small} position={[0.28, 0.93, -0.16]} scale={[0.001, 0.001, 0.001]} material={m.skinLight} />
      </group>
    </group>
  )
}
