import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Grid, Text } from '@react-three/drei'
import * as THREE from 'three'
import { variants, layoutVariants } from './models/registry'
import { WeaponContext } from './models/weapon'
import ImportedGlb from './import/ImportedGlb'
import { readGlbFile, countRigJoints } from './import/glbLoader'
import Freelook from './Freelook'
import IdleAnimator from './IdleAnimator'
import WorldScene from './world/WorldScene'
import { makeWorld } from './world/terrain'
import { applyShadowFrustum } from './shadowFrustum'
import { exportCharacterGlb } from './export/exportGltf'

function SelectionRing({ radius, color = '#00ff88' }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
      <ringGeometry args={[radius - 0.03, radius, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} side={2} />
    </mesh>
  )
}

// Smoothly moves the orbit camera so the selected model is framed head-on
// (camera in front, on +Z, looking toward -Z).
function Scene({ variants, selected, freelook, onLockChange, anim, weapon, armor, replay, onExportRef, batchRootsRef }) {
  const controlsRef = useRef()
  const lightRef = useRef()
  const shadowTargetRef = useRef()
  const sel = variants.find((v) => v.id === selected)
  const rootRef = useRef()

  useEffect(() => {
    if (onExportRef) onExportRef.current = rootRef
  }, [onExportRef])

  // animate toward the focus each frame when a new selection is pending
  const animRef = useRef(null)
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    const [x, , z] = sel.position
    // per-variant framing: the giants need the camera further back and higher
    const { dist = 5.2, y = 1.7, targetY = 1.4 } = sel.cam ?? {}
    animRef.current = {
      t: 0,
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(x, targetY, z),
      fromCam: controls.object.position.clone(),
      toCam: new THREE.Vector3(x, y, z + dist),
    }
  }, [sel])

  useFocusAnimation(animRef, controlsRef, freelook)

  // The shadow frustum has to be pushed into the projection matrix by hand
  // (see src/shadowFrustum.js): ±5 units around the character, depth 10..30
  // for the light sitting 19 units away at [8, 14, 10]. A giant asks for more
  // through `shadowHalf`, or the shadow gets a straight cut across the floor.
  useLayoutEffect(() => {
    const half = sel.shadowHalf ?? 5
    applyShadowFrustum(lightRef.current, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
      near: 10,
      far: 30,
    })
  }, [sel])

  // The key light follows the selected character so the shadow map stays
  // small and sharp wherever the camera goes.
  useEffect(() => {
    if (lightRef.current && shadowTargetRef.current) {
      lightRef.current.target = shadowTargetRef.current
    }
  }, [])

  useFrame(() => {
    const l = lightRef.current
    const t = shadowTargetRef.current
    if (!l || !t) return
    const [x, , z] = sel.position
    t.position.set(x, 0, z)
    t.updateMatrixWorld()
    l.position.set(x + 8, 14, z + 10)
  })

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight
        ref={lightRef}
        position={[8, 14, 10]}
        intensity={2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.008}
      />
      <object3D ref={shadowTargetRef} />
      <directionalLight position={[-5, 5, -7]} intensity={1} />
      <directionalLight position={[0, 4, -6]} intensity={1.1} />
      <directionalLight position={[-6, 3, 5]} intensity={0.5} />

      <Grid
        position={[0, 0.006, 0]}
        cellSize={1}
        cellCount={60}
        cellThickness={1}
        sectionSize={5}
        sectionThickness={2}
        opacity={0.3}
        colorCenterLine="#00ff88"
        colorGrid="#444"
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#1a1f2e" roughness={0.9} metalness={0.1} />
      </mesh>

      {variants.map((v, i) => {
        const { Component } = v
        const isSelected = selected === v.id
        return (
          <group key={v.id} position={v.position} name={v.id} visible={!v.hidden}>
            <WeaponContext.Provider value={weapon}>
              {/* The animator caches the joint refs once, so it has to remount
                  when a piece of equipment adds or removes joints (the
                  articulated shoulder lames, PauldronL/R). */}
              <IdleAnimator
                key={`${weapon}:${v.armorable ? `${armor.chest ? 1 : 0}${armor.helm ? 1 : 0}` : ''}`}
                seed={i}
                mode={isSelected ? anim : 'idle'}
                replay={replay}
                onRoot={(g) => {
                  if (batchRootsRef) batchRootsRef.current[v.id] = g
                  if (isSelected && rootRef.current !== g) rootRef.current = g
                }}
              >
                <Component position={[0, 0, 0]} skin={v.skin} gltf={v.gltf} armor={v.armorable ? armor : null} />
              </IdleAnimator>
            </WeaponContext.Provider>
            {isSelected && <SelectionRing radius={v.ringRadius} />}
            <Text
              position={[0, v.tagY, 0]}
              fontSize={0.12}
              color={isSelected ? '#00ff88' : '#cfe9dd'}
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.006}
              outlineColor="#04140c"
            >
              {v.name}
            </Text>
          </group>
        )
      })}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!freelook}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={2}
        maxDistance={60}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2}
      />

      <Freelook enabled={freelook} onLockChange={onLockChange} />
    </>
  )
}

// Drives the camera transition while an animation is pending.
function useFocusAnimation(animRef, controlsRef, freelook) {
  useEffect(() => {
    let raf
    let last = performance.now()
    const step = () => {
      const now = performance.now()
      const dt = Math.min(0.25, (now - last) / 1000)
      last = now
      const a = animRef.current
      const controls = controlsRef.current
      if (a && controls && !freelook) {
        // Time based, not frame based: the tumbleweed frame rate of a hidden
        // tab must not stretch the move into a minute.
        a.t = Math.min(1, (a.t ?? 0) + dt / 0.55)
        const e = a.t * a.t * (3 - 2 * a.t) // smoothstep
        controls.target.lerpVectors(a.fromTarget, a.toTarget, e)
        controls.object.position.lerpVectors(a.fromCam, a.toCam, e)
        controls.update()
        if (a.t >= 1) animRef.current = null
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [animRef, controlsRef, freelook])
}

function App() {
  const defaultVariant = variants.find((v) => v.id === 'recruit_female') ?? variants[0]
  const [selected, setSelected] = useState(defaultVariant.id)
  const [freelook, setFreelook] = useState(false)
  const [locked, setLocked] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [anim, setAnim] = useState('idle')
  const [animOpen, setAnimOpen] = useState(false)
  const [imported, setImported] = useState(null)
  const [importMsg, setImportMsg] = useState('')
  const fileRef = useRef(null)
  const [weapon, setWeapon] = useState('sword')
  const [weaponOpen, setWeaponOpen] = useState(false)
  // Equipment: the breastplate and the great helm (see models/armor.js) are
  // two independent pieces, not part of the skin.
  const [chestEquipped, setChestEquipped] = useState(true)
  const [helmEquipped, setHelmEquipped] = useState(true)
  const armor = useMemo(
    () => ({ chest: chestEquipped, helm: helmEquipped }),
    [chestEquipped, helmEquipped],
  )
  const [replay, setReplay] = useState(0)
  const [worldMode, setWorldMode] = useState(false)
  const [firstPerson, setFirstPerson] = useState(true)
  const [seed, setSeed] = useState(() => (Math.random() * 1e9) | 0)
  const [moveState, setMoveState] = useState('idle')
  const world = useMemo(() => makeWorld(seed), [seed])
  const worldAnim = moveState === 'run' ? 'sprintArmed' : moveState === 'walk' ? 'walk' : 'idle'
  const exportRootRef = useRef(null)
  const batchRootsRef = useRef({})
  const [exporting, setExporting] = useState(false)

  const animations = [
    { id: 'idle', name: 'idle' },
    { id: 'walk', name: 'walk' },
    { id: 'walkRelax', name: 'walkRelax' },
    { id: 'walkGolem', name: 'walkGolem' },
    { id: 'march', name: 'march' },
    { id: 'sprint', name: 'sprint' },
    { id: 'sprintArmed', name: 'sprintArmed' },
    { id: 'attack', name: 'attack' },
    { id: 'thrust', name: 'thrust' },
    { id: 'slash', name: 'slash' },
    { id: 'golpeGolem', name: 'golpeGolem' },
    { id: 'disparo', name: 'disparo' },
    { id: 'disparoM4', name: 'disparoM4' },
    { id: 'disparoRailgun', name: 'disparoRailgun' },
  ]

  const weapons = [
    { id: 'sword', name: 'sword' },
    { id: 'axe', name: 'axe' },
    { id: 'bow', name: 'bow' },
    { id: 'm4', name: 'm4a1' },
    { id: 'railgun', name: 'railgun' },
    { id: 'none', name: 'none' },
  ]

  // Quadrupeds have their own clip set (see anim/wolfPose.js): the humanoid
  // moves would all fold back to idle on a wolf rig.
  const wolfAnimations = [
    { id: 'wolfIdle', name: 'idle' },
    { id: 'wolfWalk', name: 'caminar' },
    { id: 'wolfRun', name: 'correr' },
    { id: 'wolfBite', name: 'mordida' },
    { id: 'wolfHowl', name: 'aullido' },
  ]
  const slimeAnimations = [
    { id: 'slimeIdle', name: 'idle' },
    { id: 'slimeWalk', name: 'caminar' },
    { id: 'slimeHop', name: 'saltar' },
    { id: 'slimeAttack', name: 'embestida' },
    { id: 'slimeHit', name: 'recibir daño' },
    { id: 'slimeDeath', name: 'muerte' },
  ]
  const cubeSlimeAnimations = [
    { id: 'cubeSlimeIdle', name: 'idle' },
    { id: 'cubeSlimeWalk', name: 'caminar' },
    { id: 'cubeSlimeRun', name: 'correr' },
    { id: 'cubeSlimeAttack', name: 'ataque' },
    { id: 'cubeSlimeJump', name: 'salto' },
  ]
  const ghostAnimations = [
    { id: 'ghostFloat', name: 'flotar' },
    { id: 'ghostGlide', name: 'deslizar' },
    { id: 'ghostScare', name: 'asustar' },
  ]

  // The imported .glb joins the character row as one more entry.
  const allVariants = useMemo(() => {
    if (!imported) return variants
    return layoutVariants([
      ...variants,
      {
        id: 'imported',
        name: imported.name,
        Component: ImportedGlb,
        gltf: imported.gltf,
        rigJoints: imported.rigJoints,
        kind: 'glb',
        ringRadius: 0.6,
        tagY: 3.0,
      },
    ])
  }, [imported])

  // The animation menu follows the selected rig: a wolf gets the quadruped
  // clips, everyone else the humanoid ones.
  const selectedVariant = allVariants.find((v) => v.id === selected)
  const animList = selectedVariant?.rig === 'wolf'
    ? wolfAnimations
    : selectedVariant?.rig === 'cubeSlime'
      ? cubeSlimeAnimations
      : selectedVariant?.rig === 'slime'
        ? slimeAnimations
        : selectedVariant?.rig === 'ghost'
        ? ghostAnimations
        : animations

  const onImportFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const gltf = await readGlbFile(file)
      const joints = countRigJoints(gltf.scene)
      const clips = gltf.animations?.length || 0
      setImported({
        gltf,
        name: `GLB · ${file.name}`,
        rigJoints: joints,
      })
      setSelected('imported')
      setImportMsg(
        joints >= 4
          ? `GLB cargado: se anima con el sistema procedural (${joints} articulaciones).`
          : clips
            ? `GLB cargado: sin articulaciones estándar, se reproduce su clip (${clips}).`
            : 'GLB cargado: sin articulaciones ni clips, se queda en pose fija.'
      )
    } catch (err) {
      console.error(err)
      setImportMsg(`No se pudo leer el GLB: ${err?.message || 'archivo inválido'}`)
    }
  }
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas
        camera={{ position: [defaultVariant.position[0], 1.7, defaultVariant.position[2] + 5.2], fov: 50 }}
        shadows={{ type: THREE.PCFShadowMap }}
        // preserveDrawingBuffer keeps the last frame readable from canvas
        // .toDataURL(), which is how the workshop captures stills.
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        onCreated={(state) => {
          state.gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        }}
        onClick={() => {
          if (!worldMode) setReplay((r) => r + 1)
        }}
      >
        {worldMode ? (
          <WorldScene
            world={world}
            firstPerson={firstPerson}
            onLockChange={setLocked}
            onLockLost={() => {}}
            onMoveState={setMoveState}
          >
            {allVariants
              .filter((v) => v.id === selected)
              .map((v) => {
                const { Component } = v
                return (
                  <WeaponContext.Provider key={v.id} value={weapon}>
                      <group scale={0.45}>
                        <IdleAnimator seed={0} mode={worldAnim} replay={replay}>
                          <Component position={[0, 0, 0]} skin={v.skin} gltf={v.gltf} armor={v.armorable ? armor : null} />
                        </IdleAnimator>
                      </group>
                  </WeaponContext.Provider>
                )
              })}
          </WorldScene>
        ) : (
          <Scene variants={allVariants} selected={selected} freelook={freelook} onLockChange={setLocked} anim={anim} weapon={weapon} armor={armor} replay={replay} onExportRef={exportRootRef} batchRootsRef={batchRootsRef} />
        )}
      </Canvas>

      {/* Bottom-left dropdown menu with all skins */}
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: 12,
          fontFamily: 'system-ui, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 8,
        }}
      >
        {worldMode && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', maxWidth: 360 }}>
            <button
              onClick={() => setSeed((Math.random() * 1e9) | 0)}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                color: '#cfe9dd',
                background: 'rgba(20,28,38,0.9)',
                border: '1px solid rgba(0,255,136,0.5)',
              }}
            >
              Nueva isla (seed {seed})
            </button>
            <button
              onClick={() => setFirstPerson((f) => !f)}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                color: firstPerson ? '#04140c' : '#cfe9dd',
                background: firstPerson ? '#ffb020' : 'rgba(20,28,38,0.9)',
                border: '1px solid rgba(255,176,32,0.5)',
              }}
            >
              {firstPerson ? '1ª persona' : '3ª persona'}
            </button>
            <button
              onClick={() => setWorldMode(false)}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                color: '#cfe9dd',
                background: 'rgba(20,28,38,0.9)',
                border: '1px solid rgba(120,180,255,0.5)',
              }}
            >
              Volver al workshop
            </button>
          </div>
        )}

        {!worldMode && menuOpen && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              padding: 6,
              borderRadius: 10,
              background: 'rgba(14,20,28,0.92)',
              border: '1px solid rgba(0,255,136,0.3)',
              maxHeight: '55vh',
              overflowY: 'auto',
              minWidth: 190,
            }}
          >
            {allVariants.filter((v) => !v.hidden).map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  setSelected(v.id)
                  // Wolf and humanoid clips do not overlap: land on the idle
                  // of the rig that was just selected.
                  if (v.rig === 'wolf') setAnim('wolfIdle')
                  else if (v.rig === 'slime') setAnim('slimeIdle')
                  else if (v.rig === 'cubeSlime') setAnim('cubeSlimeIdle')
                  else if (v.rig === 'ghost') setAnim('ghostFloat')
                  else if (anim.startsWith('wolf') || anim.startsWith('slime') || anim.startsWith('cubeSlime') || anim.startsWith('ghost')) setAnim('idle')
                  setMenuOpen(false)
                }}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  textAlign: 'left',
                  whiteSpace: 'nowrap',
                  color: selected === v.id ? '#04140c' : '#cfe9dd',
                  background: selected === v.id ? '#00ff88' : 'transparent',
                  border: '1px solid ' + (selected === v.id ? '#00ff88' : 'rgba(0,255,136,0.25)'),
                }}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}

        {!worldMode && animOpen && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              padding: 6,
              borderRadius: 10,
              background: 'rgba(14,20,28,0.92)',
              border: '1px solid rgba(255,176,32,0.35)',
              minWidth: 180,
            }}
          >
            {animList.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  setAnim(a.id)
                  // A one-shot restarts from the top even when its mode is
                  // already selected (the clip has long since settled).
                  if (
                    a.id === 'attack' ||
                    a.id === 'thrust' ||
                    a.id === 'slash' ||
                    a.id === 'golpeGolem' ||
                    a.id === 'disparo' ||
                    a.id === 'disparoM4' ||
                    a.id === 'disparoRailgun' ||
                    a.id === 'wolfBite' ||
                    a.id === 'wolfHowl' ||
                    a.id === 'slimeAttack' ||
                    a.id === 'cubeSlimeAttack' ||
                    a.id === 'cubeSlimeJump' ||
                    a.id === 'ghostScare'
                  ) {
                    setReplay((r) => r + 1)
                  }
                  setAnimOpen(false)
                }}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  textAlign: 'left',
                  whiteSpace: 'nowrap',
                  color: anim === a.id ? '#04140c' : '#cfe9dd',
                  background: anim === a.id ? '#ffb020' : 'transparent',
                  border: '1px solid ' + (anim === a.id ? '#ffb020' : 'rgba(255,176,32,0.25)'),
                }}
              >
                {a.name}
              </button>
            ))}
          </div>
        )}

        {!worldMode && !['wolf', 'slime', 'ghost'].includes(selectedVariant?.rig) && weaponOpen && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              padding: 6,
              borderRadius: 10,
              background: 'rgba(14,20,28,0.92)',
              border: '1px solid rgba(120,180,255,0.35)',
              minWidth: 180,
            }}
          >
            {weapons.map((w) => (
              <button
                key={w.id}
                onClick={() => {
                  setWeapon(w.id)
                  // The bow, the M4 and the railgun each have a signature clip:
                  // play it on equip, and leave it when another weapon takes
                  // the hand.
                  if (w.id === 'bow') {
                    setAnim('disparo')
                    setReplay((r) => r + 1)
                  } else if (w.id === 'm4') {
                    setAnim('disparoM4')
                    setReplay((r) => r + 1)
                  } else if (w.id === 'railgun') {
                    setAnim('disparoRailgun')
                    setReplay((r) => r + 1)
                  } else if (
                    anim === 'disparo' ||
                    anim === 'disparoM4' ||
                    anim === 'disparoRailgun'
                  ) {
                    setAnim('idle')
                  }
                  setWeaponOpen(false)
                }}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  textAlign: 'left',
                  whiteSpace: 'nowrap',
                  color: weapon === w.id ? '#04140c' : '#cfe9dd',
                  background: weapon === w.id ? '#78b4ff' : 'transparent',
                  border: '1px solid ' + (weapon === w.id ? '#78b4ff' : 'rgba(120,180,255,0.25)'),
                }}
              >
                {w.name}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          {!worldMode && (
            <>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: '#cfe9dd',
              background: 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(0,255,136,0.4)',
            }}
          >
            Skin: {allVariants.find((v) => v.id === selected)?.name} {menuOpen ? '▾' : '▴'}
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: '#cfe9dd',
              background: 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(180,120,255,0.5)',
            }}
          >
            Importar GLB
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".glb,model/gltf-binary"
            onChange={onImportFile}
            style={{ display: 'none' }}
          />
          {imported && (
            <button
              onClick={() => {
                setImported(null)
                setImportMsg('')
                setSelected('recruit')
              }}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                color: '#ffb020',
                background: 'rgba(20,28,38,0.9)',
                border: '1px solid rgba(255,176,32,0.5)',
              }}
            >
              Quitar GLB
            </button>
          )}


          <button
            onClick={() => setAnimOpen((o) => !o)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: '#cfe9dd',
              background: 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(255,176,32,0.5)',
            }}
          >
            Animación: {animList.find((a) => a.id === anim)?.name} {animOpen ? '▾' : '▴'}
          </button>

          {/* Enemy creatures and quadrupeds do not use the humanoid weapon inventory. */}
          {!['wolf', 'slime', 'ghost'].includes(selectedVariant?.rig) && (
            <button
              onClick={() => setWeaponOpen((o) => !o)}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                color: '#cfe9dd',
                background: 'rgba(20,28,38,0.9)',
                border: '1px solid rgba(120,180,255,0.5)',
              }}
            >
              Inventario: {weapons.find((w) => w.id === weapon)?.name} {weaponOpen ? '▾' : '▴'}
            </button>
          )}

          {allVariants.find((v) => v.id === selected)?.armorable && (
            <>
              <button
                onClick={() => setChestEquipped((c) => !c)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  color: chestEquipped ? '#04140c' : '#cfe9dd',
                  background: chestEquipped ? '#d8c15a' : 'rgba(20,28,38,0.9)',
                  border: '1px solid rgba(216,193,90,0.6)',
                }}
              >
                Pechera: {chestEquipped ? 'equipada' : 'sin equipar'}
              </button>
              <button
                onClick={() => setHelmEquipped((h) => !h)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  color: helmEquipped ? '#04140c' : '#cfe9dd',
                  background: helmEquipped ? '#d8c15a' : 'rgba(20,28,38,0.9)',
                  border: '1px solid rgba(216,193,90,0.6)',
                }}
              >
                Casco: {helmEquipped ? 'equipado' : 'sin equipar'}
              </button>
            </>
          )}

          <button
            onClick={() => setFreelook((f) => !f)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: freelook ? '#04140c' : '#cfe9dd',
              background: freelook ? '#ffb020' : 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(255,176,32,0.5)',
            }}
          >
            {freelook ? 'Freelook: ON' : 'Freelook: OFF'}
          </button>

          <button
            disabled={exporting}
            onClick={async () => {
              const sel = allVariants.find((v) => v.id === selected)
              const group = exportRootRef.current?.current
              if (!group) return
              if (sel?.id === 'imported' && (sel.rigJoints || 0) < 4) {
                setImportMsg('El GLB importado no tiene las articulaciones estándar: no se pueden exportar animaciones.')
                return
              }
              setExporting(true)
              try {
                // Live scene snapshot: whatever is selected (recruit_female
                // includes the updated hair). Same official filename every time.
                await exportCharacterGlb(group, { fps: 30, seed: 0, name: `${sel?.id || 'character'}-animations.glb` })
              } catch (e) {
                console.error(e)
              } finally {
                setExporting(false)
              }
            }}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: exporting ? 'wait' : 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: exporting ? '#8aa' : '#cfe9dd',
              background: 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(180,120,255,0.5)',
              opacity: exporting ? 0.6 : 1,
            }}
          >
            {exporting ? 'Exportando...' : 'Exportar GLB'}
          </button>

          <button
            disabled={exporting}
            onClick={async () => {
              const sheet = allVariants
                .filter((v) => {
                  const base = v.id.match(/^base(\d+)$/)
                  const fem = v.id.match(/^recruit_female(\d+)$/)
                  const n = base ? +base[1] : fem ? +fem[1] : 0
                  return n >= 1 && n <= 50
                })
                .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
              if (!sheet.length) return
              setExporting(true)
              try {
                for (let i = 0; i < sheet.length; i++) {
                  const v = sheet[i]
                  setImportMsg(`Descargando ${i + 1}/${sheet.length}: ${v.id}-animations.glb`)
                  const group = batchRootsRef.current[v.id]
                  if (!group) continue
                  await exportCharacterGlb(group, { fps: 30, seed: 0, name: `${v.id}-animations.glb` })
                  await new Promise((r) => setTimeout(r, 280))
                }
                setImportMsg(`Listo: ${sheet.length} GLB (base1–50 y recruit_female1–50). Si el navegador bloqueó descargas, permití varias y repetí.`)
              } catch (e) {
                console.error(e)
                setImportMsg(`Falló el lote: ${e?.message || 'error al exportar'}`)
              } finally {
                setExporting(false)
              }
            }}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: exporting ? 'wait' : 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: exporting ? '#8aa' : '#cfe9dd',
              background: 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(255,140,80,0.55)',
              opacity: exporting ? 0.6 : 1,
            }}
          >
            {exporting ? 'Exportando lote...' : 'Descargar 100 bases'}
          </button>
            </>
          )}

          <button
            onClick={() => {
              setFreelook(false)
              setWorldMode(true)
            }}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: '#04140c',
              background: '#00ff88',
              border: '1px solid #00ff88',
            }}
          >
            Explorar isla
          </button>
        </div>

        {importMsg && (
          <div
            style={{
              marginTop: 8,
              maxWidth: 340,
              fontFamily: 'system-ui, sans-serif',
              fontSize: 11,
              lineHeight: 1.5,
              color: '#e8f6ef',
              background: 'rgba(20,28,38,0.9)',
              border: '1px solid rgba(180,120,255,0.4)',
              borderRadius: 8,
              padding: '6px 10px',
            }}
          >
            {importMsg}
          </div>
        )}
      </div>


      {worldMode && (
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            fontFamily: 'system-ui, sans-serif',
            fontSize: 12,
            lineHeight: 1.6,
            textAlign: 'center',
            color: '#11202b',
            background: 'rgba(255,255,255,0.75)',
            border: '1px solid rgba(0,0,0,0.15)',
            borderRadius: 8,
            padding: '8px 14px',
            pointerEvents: 'none',
          }}
        >
          {locked
            ? 'WASD mover · Shift correr · Space saltar · mouse mirar · Esc liberar'
            : 'Click en la escena para capturar el cursor'}
        </div>
      )}

      {freelook && (
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
            fontFamily: 'system-ui, sans-serif',
            fontSize: 12,
            lineHeight: 1.6,
            color: '#cfe9dd',
            background: 'rgba(20,28,38,0.85)',
            border: '1px solid rgba(255,176,32,0.4)',
            borderRadius: 8,
            padding: '10px 14px',
            pointerEvents: 'none',
          }}
        >
          {locked
            ? 'WASD mover · Space/Ctrl subir/bajar · Shift correr · mouse mirar · Esc salir'
            : 'Click en la escena para capturar el cursor'}
        </div>
      )}
    </div>
  )
}

export default App

