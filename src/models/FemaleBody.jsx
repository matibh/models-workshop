import { MeshStandardMaterial } from 'three'
import { useEffect, useMemo } from 'react'
import WeaponMount from './WeaponMount'
import Boxes from './Boxes'
import { armorPlates, disposeArmor } from './armor'
import { DEFAULT_SKIN } from './skins'

// ===========================================================================
// FEMALE BODY — same rig, feminine proportions.
//
// Keeps the exact same joint group names (LegL/R, KneeL/R, ArmL/R, ElbowL/R,
// Head) so animations, ground lock, armor and GLB export all still work.
// ===========================================================================

function B({ size, pos, mat }) {
  return (
    <mesh position={pos} castShadow receiveShadow material={mat}>
      <boxGeometry args={size} />
    </mesh>
  )
}

function Head({ m, f, plate, helm }) {
  const masked = f.mask === 'web' || (!helm && (f.cowl || f.helm))
  const zombie = !!f.zombie
  // polygonOffset pulls the glow slightly toward the camera so it can never
  // z-fight with the head/hair it sits on.
  const glow = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#bfa46a',
        emissive: '#f0c75e',
        emissiveIntensity: 1.6,
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [],
  )
  return (
    <group name="Head" position={[0, 2.48, 0]}>
      {!zombie ? (
        <>
          <B size={[0.92, 0.88, 0.88]} pos={[0, 0, 0]} mat={m.skin} />
          {/* tiny chin shade, kept low so it never reads as a beard */}
          <B size={[0.4, 0.06, 0.5]} pos={[0, -0.45, 0.12]} mat={m.skinShade} />
        </>
      ) : (
        <>
          <B size={[0.92, 0.7, 0.88]} pos={[0, 0.08, 0]} mat={m.skin} />
          <B size={[0.58, 0.16, 0.8]} pos={[0, -0.32, 0.04]} mat={m.skinShade} />
          <B size={[0.5, 0.3, 0.5]} pos={[0.22, 0.32, -0.12]} mat={m.skinShade} />
          <B size={[0.38, 0.2, 0.38]} pos={[0.26, 0.3, -0.16]} mat={m.wound || m.skinShade} />
        </>
      )}

      {f.mask === 'web' && (
        <>
          <B size={[0.94, 0.9, 0.94]} pos={[0, 0, 0]} mat={m.skin} />
          <B size={[0.04, 0.05, 0.04]} pos={[0, 0.1, 0.465]} mat={m.dark} />
          <B size={[0.04, 0.1, 0.06]} pos={[0, 0.3, 0.455]} mat={m.dark} />
          <B size={[0.28, 0.22, 0.05]} pos={[-0.2, 0.02, 0.455]} mat={m.dark} />
          <B size={[0.28, 0.22, 0.05]} pos={[0.2, 0.02, 0.455]} mat={m.dark} />
          <B size={[0.22, 0.16, 0.04]} pos={[-0.2, 0.02, 0.485]} mat={m.eyeWhite} />
          <B size={[0.22, 0.16, 0.04]} pos={[0.2, 0.02, 0.485]} mat={m.eyeWhite} />
        </>
      )}

      {!helm && f.cowl && (
        <>
          <B size={[0.96, 0.92, 0.94]} pos={[0, 0, 0]} mat={m.shirt} />
          <B size={[0.86, 0.14, 0.06]} pos={[0, -0.24, 0.465]} mat={m.dark} />
          <B size={[0.16, 0.32, 0.12]} pos={[-0.32, 0.54, -0.02]} mat={m.shirt} />
          <B size={[0.16, 0.32, 0.12]} pos={[0.32, 0.54, -0.02]} mat={m.shirt} />
          <B size={[0.2, 0.08, 0.03]} pos={[-0.2, 0.05, 0.475]} mat={m.eyeWhite} />
          <B size={[0.2, 0.08, 0.03]} pos={[0.2, 0.05, 0.475]} mat={m.eyeWhite} />
        </>
      )}

      {!helm && f.helm && (
        <>
          <B size={[0.98, 0.84, 0.94]} pos={[0, 0.12, 0]} mat={m.shirt} />
          <B size={[0.78, 0.24, 0.06]} pos={[0, 0.02, 0.475]} mat={m.accent} />
          <B size={[0.94, 0.14, 0.9]} pos={[0, -0.35, 0.04]} mat={m.shirtShade} />
          <B size={[0.48, 0.18, 0.4]} pos={[0, -0.3, 0.3]} mat={m.shirtShade} />
        </>
      )}

      {!masked && (
        <>
          {!zombie && <B size={[0.22, 0.06, 0.04]} pos={[-0.2, 0.13, 0.455]} mat={m.hairShade} />}
          {!zombie && <B size={[0.22, 0.06, 0.04]} pos={[0.2, 0.13, 0.455]} mat={m.hairShade} />}

          {!zombie ? (
            <>
              <B size={[0.16, 0.12, 0.03]} pos={[-0.19, -0.02, 0.445]} mat={m.eyeWhite} />
              <B size={[0.16, 0.12, 0.03]} pos={[0.19, -0.02, 0.445]} mat={m.eyeWhite} />
              <B size={[0.08, 0.1, 0.03]} pos={[-0.18, -0.02, 0.46]} mat={m.dark} />
              <B size={[0.08, 0.1, 0.03]} pos={[0.18, -0.02, 0.46]} mat={m.dark} />
              <B size={[0.16, 0.03, 0.03]} pos={[-0.19, 0.05, 0.455]} mat={m.hairShade} />
              <B size={[0.16, 0.03, 0.03]} pos={[0.19, 0.05, 0.455]} mat={m.hairShade} />
              <B size={[0.04, 0.15, 0.06]} pos={[-0.32, -0.02, 0.49]} mat={glow} />
              <B size={[0.04, 0.15, 0.06]} pos={[0.32, -0.02, 0.49]} mat={glow} />
            </>
          ) : (
            <>
              <B size={[0.2, 0.14, 0.06]} pos={[-0.2, -0.01, 0.445]} mat={m.wound || m.skinShade} />
              <B size={[0.2, 0.14, 0.06]} pos={[0.2, -0.01, 0.445]} mat={m.wound || m.skinShade} />
              <B size={[0.12, 0.1, 0.08]} pos={[-0.19, -0.01, 0.465]} mat={new MeshStandardMaterial({ color: '#6b1510', emissive: '#ff1f0f', emissiveIntensity: 2.6, flatShading: true })} />
              <B size={[0.12, 0.1, 0.08]} pos={[0.19, -0.01, 0.465]} mat={new MeshStandardMaterial({ color: '#6b1510', emissive: '#ff1f0f', emissiveIntensity: 2.6, flatShading: true })} />
            </>
          )}

          {!zombie ? (
            <>
              <B size={[0.08, 0.1, 0.06]} pos={[0, -0.16, 0.46]} mat={m.skinShade} />
              {/* lipstick */}
              <B size={[0.14, 0.04, 0.07]} pos={[0, -0.3, 0.475]} mat={new MeshStandardMaterial({ color: '#c46a6a', flatShading: true, roughness: 0.9, metalness: 0 })} />
              <B size={[0.1, 0.03, 0.07]} pos={[0, -0.33, 0.48]} mat={new MeshStandardMaterial({ color: '#b85a5a', flatShading: true, roughness: 0.9, metalness: 0 })} />
            </>
          ) : (
            <>
              <B size={[0.11, 0.12, 0.06]} pos={[0, -0.12, 0.46]} mat={m.skinShade} />
              <B size={[0.24, 0.09, 0.08]} pos={[0, -0.36, 0.46]} mat={m.wound || m.skinShade} />
              <B size={[0.28, 0.07, 0.08]} pos={[0, -0.44, 0.46]} mat={m.wound || m.skinShade} />
              <B size={[0.09, 0.11, 0.08]} pos={[-0.09, -0.38, 0.46]} mat={m.wound || m.skinShade} />
              <B size={[0.09, 0.11, 0.08]} pos={[0.09, -0.38, 0.46]} mat={m.wound || m.skinShade} />
            </>
          )}
        </>
      )}

      {f.moustache && (
        <B size={[0.34, 0.08, 0.09]} pos={[0, -0.24, 0.465]} mat={m.hairShade} />
      )}

      {f.beard && !zombie && (
        <>
          <B size={[0.7, 0.24, 0.1]} pos={[0, -0.4, 0.44]} mat={m.hairShade} />
          <B size={[0.56, 0.18, 0.08]} pos={[0, -0.52, 0.44]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.ears && (
        <>
          <B size={[0.14, 0.28, 0.18]} pos={[-0.52, -0.02, 0]} mat={m.skin} />
          <B size={[0.14, 0.28, 0.18]} pos={[0.52, -0.02, 0]} mat={m.skin} />
        </>
      )}

      {!helm && f.quills && (
        <>
          <B size={[0.16, 0.38, 0.48]} pos={[-0.18, 0.28, -0.56]} mat={m.hair} />
          <B size={[0.16, 0.38, 0.48]} pos={[0.18, 0.28, -0.56]} mat={m.hair} />
          <B size={[0.16, 0.32, 0.42]} pos={[0, 0.5, -0.58]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.hair === 'short' && (
        <>
          <B size={[0.96, 0.16, 0.92]} pos={[0, 0.46, -0.01]} mat={m.hair} />
          <B size={[0.94, 0.48, 0.14]} pos={[0, 0.2, -0.43]} mat={m.hair} />
          <B size={[0.1, 0.42, 0.84]} pos={[-0.43, 0.19, 0]} mat={m.hairShade} />
          <B size={[0.1, 0.42, 0.84]} pos={[0.43, 0.19, 0]} mat={m.hairShade} />
          <B size={[0.32, 0.14, 0.1]} pos={[-0.16, 0.33, 0.43]} mat={m.hair} />
          <B size={[0.28, 0.09, 0.1]} pos={[0.18, 0.36, 0.43]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.hair === 'spiky' && (
        <>
          <B size={[0.94, 0.18, 0.9]} pos={[0, 0.44, 0]} mat={m.hair} />
          <B size={[0.84, 0.42, 0.14]} pos={[0, 0.21, -0.42]} mat={m.hair} />
          <B size={[0.18, 0.46, 0.18]} pos={[-0.28, 0.64, -0.04]} mat={m.hair} />
          <B size={[0.18, 0.62, 0.18]} pos={[-0.06, 0.72, -0.04]} mat={m.hair} />
          <B size={[0.18, 0.52, 0.18]} pos={[0.16, 0.68, -0.04]} mat={m.hairShade} />
          <B size={[0.16, 0.4, 0.18]} pos={[0.35, 0.58, -0.04]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.hair === 'tufts' && (
        <>
          <B size={[0.09, 0.16, 0.09]} pos={[-0.24, 0.5, 0]} mat={m.hair} />
          <B size={[0.09, 0.22, 0.09]} pos={[0.18, 0.53, 0]} mat={m.hair} />
        </>
      )}

      {!helm && f.hair === 'tied' && (
        <>
          {/* skull cover: cap sits ON the crown and reaches the hairline
              (z 0.40), so the top of the head is hair, not bare skin */}
          <B size={[1.02, 0.16, 0.96]} pos={[0, 0.5, 0]} mat={m.hair} />
          <B size={[0.94, 0.42, 0.26]} pos={[0, 0.22, -0.42]} mat={m.hair} />
          <B size={[0.2, 0.42, 0.76]} pos={[-0.5, 0.2, -0.08]} mat={m.hair} />
          <B size={[0.2, 0.42, 0.76]} pos={[0.5, 0.2, -0.08]} mat={m.hair} />
          <B size={[0.22, 0.38, 0.26]} pos={[-0.4, 0.2, -0.34]} mat={m.hair} />
          <B size={[0.22, 0.38, 0.26]} pos={[0.4, 0.2, -0.34]} mat={m.hair} />
          {/* high tie, on the crown-back — not the nape */}
          <B size={[0.32, 0.2, 0.24]} pos={[0, 0.42, -0.5]} mat={m.hair} />
          <B size={[0.18, 0.07, 0.1]} pos={[0, 0.4, -0.42]} mat={m.hairShade} />
          {/* tail: leaves high and back, then hangs straight down */}
          <group position={[0, 0.4, -0.54]} rotation={[0.35, 0, 0]}>
            <B size={[0.24, 0.22, 0.18]} pos={[0, -0.1, 0]} mat={m.hair} />
            <group position={[0, -0.22, 0]} rotation={[-0.5, 0, 0]}>
              <B size={[0.26, 0.44, 0.2]} pos={[0, -0.22, 0]} mat={m.hair} />
              <B size={[0.22, 0.38, 0.16]} pos={[0, -0.58, 0.02]} mat={m.hairShade} />
            </group>
          </group>
        </>
      )}

      {!helm && f.hair === 'long' && (
        <>
          {/* crown sits ON the skull, pulled back of the face plane (head
              front is z 0.44) so the forehead never shares a wall with hair */}
          <B size={[1.04, 0.28, 0.82]} pos={[0, 0.44, -0.12]} mat={m.hair} />
          {/* nape / back of the head */}
          <B size={[1.02, 0.78, 0.34]} pos={[0, 0.06, -0.42]} mat={m.hair} />
          <B size={[0.98, 0.42, 0.3]} pos={[0, -0.36, -0.44]} mat={m.hair} />
          {/* back-corner fill behind each ear */}
          <B size={[0.26, 0.78, 0.38]} pos={[-0.44, 0.04, -0.36]} mat={m.hair} />
          <B size={[0.26, 0.78, 0.38]} pos={[0.44, 0.04, -0.36]} mat={m.hair} />
          {/* side sheets: stop before the face plane */}
          <B size={[0.24, 0.72, 0.72]} pos={[-0.54, 0.08, -0.14]} mat={m.hair} />
          <B size={[0.24, 0.72, 0.72]} pos={[0.54, 0.08, -0.14]} mat={m.hair} />
          {/* long sides past the jaw, toward the shoulders */}
          <B size={[0.24, 0.78, 0.46]} pos={[-0.54, -0.48, -0.12]} mat={m.hair} />
          <B size={[0.24, 0.78, 0.46]} pos={[0.54, -0.48, -0.12]} mat={m.hair} />
          <B size={[0.22, 0.62, 0.34]} pos={[-0.52, -0.92, -0.2]} mat={m.hairShade} />
          <B size={[0.22, 0.62, 0.34]} pos={[0.52, -0.92, -0.2]} mat={m.hairShade} />
          {/* front-side locks: outside the skull in X, short of the face in Z */}
          <B size={[0.14, 0.5, 0.14]} pos={[-0.56, -0.08, 0.32]} mat={m.hairShade} />
          <B size={[0.14, 0.5, 0.14]} pos={[0.56, -0.08, 0.32]} mat={m.hairShade} />
          <B size={[0.13, 0.42, 0.14]} pos={[-0.56, -0.44, 0.22]} mat={m.hairShade} />
          <B size={[0.13, 0.42, 0.14]} pos={[0.56, -0.44, 0.22]} mat={m.hairShade} />
          {/* long back, down the spine */}
          <B size={[0.9, 0.58, 0.28]} pos={[0, -0.72, -0.46]} mat={m.hair} />
          <B size={[0.78, 0.52, 0.24]} pos={[0, -1.12, -0.44]} mat={m.hairShade} />
          <B size={[0.64, 0.38, 0.22]} pos={[0, -1.42, -0.42]} mat={m.hairShade} />
          <B size={[0.2, 0.7, 0.22]} pos={[-0.38, -0.88, -0.36]} mat={m.hairShade} />
          <B size={[0.2, 0.7, 0.22]} pos={[0.38, -0.88, -0.36]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.cap && (
        <>
          <B size={[0.98, 0.18, 0.94]} pos={[0, 0.46, -0.01]} mat={m.shirt} />
          <B size={[0.9, 0.48, 0.12]} pos={[0, 0.2, -0.42]} mat={m.shirtShade} />
          <B size={[0.86, 0.07, 0.48]} pos={[0, 0.41, 0.48]} mat={m.shirtShade} />
          <B size={[0.18, 0.18, 0.18]} pos={[0, 0.54, 0.3]} mat={m.accent} />
        </>
      )}

      {plate ? <Boxes meshes={plate} /> : null}
    </group>
  )
}

function FemaleBody({ position = [0, 0, 0], skin = DEFAULT_SKIN, armor = null }) {
  const f = skin.features || {}
  const chest = !!armor?.chest
  const helm = !!armor?.helm
  const plates = useMemo(
    () => (chest || helm ? armorPlates(skin.palette, { chest, helm }) : null),
    [chest, helm, skin],
  )
  useEffect(() => {
    if (!plates) return undefined
    return () => disposeArmor(plates)
  }, [plates])

  const m = useMemo(() => {
    const std = (color) =>
      new MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0.05 })
    const p = skin.palette
    return {
      skin: std(p.skin),
      skinShade: std(p.skinShade),
      hair: std(p.hair),
      hairShade: std(p.hairShade),
      shirt: std(p.shirt),
      shirtShade: std(p.shirtShade),
      pants: std(p.pants),
      pantsShade: std(p.pantsShade),
      vest: std(p.vest),
      boot: std(p.boot),
      bootSole: std(p.bootSole),
      dark: std(p.dark),
      eyeWhite: std(p.eyeWhite),
      accent: std(p.accent),
      blood: std(p.blood || p.accent),
      wound: std(p.wound || p.skinShade),
    }
  }, [skin])

  const leg = (s) => {
    const x = 0.22 * s
    return (
      <group key={`leg${s}`} name={s < 0 ? 'LegL' : 'LegR'} position={[x, 0.98, 0]}>
        {/* bare thigh */}
        <B size={[0.3, 0.5, 0.34]} pos={[0, -0.355, 0]} mat={m.skin} />
        {/* short pants */}
        <B size={[0.36, 0.24, 0.4]} pos={[0, -0.16, 0]} mat={m.pants} />
        <B size={[0.38, 0.07, 0.42]} pos={[0, -0.28, 0]} mat={m.pantsShade} />
        <group name={s < 0 ? 'KneeL' : 'KneeR'} position={[0, -0.46, 0]}>
          <B size={[0.26, 0.28, 0.3]} pos={[0, -0.24, 0]} mat={m.skin} />
          <B size={[0.33, 0.06, 0.45]} pos={[0, -0.49, 0.07]} mat={m.bootSole} />
          <B size={[0.31, 0.14, 0.42]} pos={[0, -0.39, 0.07]} mat={m.boot} />
          <B size={[0.31, 0.22, 0.33]} pos={[0, -0.23, 0.03]} mat={m.boot} />
          <B size={[0.33, 0.06, 0.35]} pos={[0, -0.13, 0.03]} mat={m.bootSole} />
        </group>
      </group>
    )
  }

  const arm = (s) => {
    const x = 0.55 * s
    return (
      <group key={`arm${s}`} name={s < 0 ? 'ArmL' : 'ArmR'} position={[x, 1.82, 0]}>
        {/* slim bare upper arm */}
        <B size={[0.26, 0.4, 0.26]} pos={[0, -0.28, 0]} mat={m.skin} />
        <group name={s < 0 ? 'ElbowL' : 'ElbowR'} position={[0, -0.62, 0]}>
          <B size={[0.23, 0.34, 0.23]} pos={[0, 0, 0]} mat={m.skin} />
          <B size={[0.25, 0.3, 0.32]} pos={[0.03 * s, -0.34, 0.02]} mat={m.skin} />
          <B size={[0.22, 0.07, 0.25]} pos={[0.03 * s, -0.18, 0.02]} mat={m.skinShade} />
          <WeaponMount side={s > 0 ? 'R' : 'L'} />
        </group>
      </group>
    )
  }

  const beltMat = f.belt === 'accent' ? m.accent : m.boot

  return (
    <group position={position} name={skin.id}>
      {leg(-1)}
      {leg(1)}

      {/* wider hips + short pants (single block = fewer polys) */}
      <B size={[0.76, 0.3, 0.48]} pos={[0, 1.14, 0]} mat={m.pants} />
      <B size={[0.8, 0.08, 0.5]} pos={[0, 1.06, 0]} mat={m.pantsShade} />
      <B size={[0.36, 0.2, 0.44]} pos={[-0.24, 0.99, 0]} mat={m.pants} />
      <B size={[0.36, 0.2, 0.44]} pos={[0.24, 0.99, 0]} mat={m.pants} />
      <B size={[0.34, 0.1, 0.44]} pos={[-0.26, 0.9, 0]} mat={m.pantsShade} />
      <B size={[0.34, 0.1, 0.44]} pos={[0.26, 0.9, 0]} mat={m.pantsShade} />

      <B size={[0.66, 0.1, 0.44]} pos={[0, 1.29, 0]} mat={beltMat} />

      {!f.zombie ? (
        <>
          {/* bodice */}
          <B size={[0.58, 0.3, 0.38]} pos={[0, 1.42, 0]} mat={m.shirt} />
          <B size={[0.8, 0.34, 0.48]} pos={[0, 1.74, 0]} mat={m.shirt} />
          <B size={[0.4, 0.08, 0.4]} pos={[0, 1.94, -0.01]} mat={m.shirtShade} />
          {/* bust — pushed forward so it reads clearly (no z-fight: the
              front face sits 0.10 in front of the chest block) */}
          <B size={[0.3, 0.26, 0.16]} pos={[-0.17, 1.7, 0.28]} mat={m.shirt} />
          <B size={[0.3, 0.26, 0.16]} pos={[0.17, 1.7, 0.28]} mat={m.shirt} />
          <B size={[0.32, 0.07, 0.14]} pos={[-0.17, 1.58, 0.27]} mat={m.shirtShade} />
          <B size={[0.32, 0.07, 0.14]} pos={[0.17, 1.58, 0.27]} mat={m.shirtShade} />
          <B size={[0.07, 0.2, 0.1]} pos={[0, 1.7, 0.3]} mat={m.skin} />
          {/* fitted waist */}
          <B size={[0.54, 0.24, 0.36]} pos={[0, 1.36, 0]} mat={m.shirtShade} />
        </>
      ) : (
        <>
          <B size={[0.64, 0.26, 0.42]} pos={[0, 1.4, 0]} mat={m.skin} />
          <B size={[0.84, 0.3, 0.48]} pos={[0, 1.72, 0]} mat={m.skin} />
          <B size={[0.2, 0.16, 0.18]} pos={[0.22, 1.62, 0.28]} mat={m.skinShade} />
          <B size={[0.14, 0.18, 0.12]} pos={[-0.14, 1.54, 0.32]} mat={m.skinShade} />
        </>
      )}

      {f.vest !== false && !f.zombie && (
        <>
          <B size={[0.58, 0.38, 0.18]} pos={[0, 1.7, 0.26]} mat={m.vest} />
          <B size={[0.56, 0.08, 0.18]} pos={[0, 1.83, 0.28]} mat={m.boot} />
        </>
      )}

      {f.badge !== false && !f.zombie && (
        <>
          <B size={[0.09, 0.1, 0.04]} pos={[-0.18, 1.66, 0.35]} mat={m.accent} />
          <B size={[0.09, 0.1, 0.04]} pos={[0.18, 1.66, 0.35]} mat={m.boot} />
        </>
      )}

      {f.tie && (
        <B size={[0.1, 0.46, 0.06]} pos={[0, 1.64, 0.36]} mat={m.accent} />
      )}

      {f.tattoo && (
        <B size={[0.14, 0.56, 0.05]} pos={[0.12, 1.7, 0.26]} mat={m.accent} />
      )}

      {f.kilt && (
        <>
          <B size={[0.68, 0.22, 0.46]} pos={[0, 1.0, 0]} mat={m.vest} />
          <B size={[0.72, 0.08, 0.5]} pos={[0, 0.89, 0]} mat={m.shirtShade} />
        </>
      )}

      {f.cape && (
        <>
          <B size={[0.88, 1.16, 0.08]} pos={[0, 1.58, -0.32]} mat={m.shirtShade} />
          <B size={[0.9, 0.12, 0.1]} pos={[0, 2.14, -0.32]} mat={m.shirt} />
        </>
      )}

      {!chest && (
        <>
          {!f.zombie ? (
            <>
              {/* bare shoulders — small deltoids, no extra shade boxes
                  (fewer pieces = fewer polys, no coplanar faces) */}
              <B size={[0.34, 0.3, 0.4]} pos={[-0.52, 1.85, 0]} mat={m.skin} />
              <B size={[0.34, 0.3, 0.4]} pos={[0.52, 1.85, 0]} mat={m.skin} />
            </>
          ) : (
            <>
              <B size={[0.38, 0.22, 0.42]} pos={[-0.52, 1.8, 0]} mat={m.skin} />
              <B size={[0.38, 0.22, 0.42]} pos={[0.52, 1.8, 0]} mat={m.skin} />
            </>
          )}
        </>
      )}

      {plates?.torso ? <Boxes meshes={plates.torso} /> : null}

      {plates?.PauldronL ? (
        <group name="PauldronL" position={[-0.58, 1.84, 0]}>
          <Boxes meshes={plates.PauldronL} />
        </group>
      ) : null}
      {plates?.PauldronR ? (
        <group name="PauldronR" position={[0.58, 1.84, 0]}>
          <Boxes meshes={plates.PauldronR} />
        </group>
      ) : null}

      {arm(-1)}
      {arm(1)}

      {/* neck: one clean block running from the chest up into the head,
          plus a shadow under the jaw. No face is shared with its
          neighbours, so nothing can z-fight. */}
      <B size={[0.34, 0.26, 0.36]} pos={[0, 1.96, 0.02]} mat={m.skin} />
      <B size={[0.3, 0.06, 0.08]} pos={[0, 2.0, 0.2]} mat={m.skinShade} />

      <Head m={m} f={f} plate={plates?.Head} helm={helm} />
    </group>
  )
}

export default FemaleBody
