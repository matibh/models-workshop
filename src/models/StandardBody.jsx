import { MeshStandardMaterial } from 'three'
import { useEffect, useMemo } from 'react'
import WeaponMount from './WeaponMount'
import Boxes from './Boxes'
import { armorPlates, disposeArmor } from './armor'
import { DEFAULT_SKIN } from './skins'

// ===========================================================================
// STANDARD BODY — one rig, many skins.
//
// This is THE body of the project: a blocky chibi voxel police recruit. Every
// character is this same body with a different palette (and a few accessory
// pieces), so the animations, the ground lock and the GLB export all target a
// single skeleton.
//
// The skin only changes colours and the optional pieces declared in its
// `features` (see ./skins.js). The joint groups (LegL, KneeL, ArmL, ElbowL,
// Head...) are always the same, which is what the animator binds to.
//
// `armor` is EQUIPMENT, not part of the skin: `{ chest, helm }`, two pieces
// that mount on the same joints and can be worn independently. The cuirass
// covers the whole torso (front, back, flanks and a pauldron on each shoulder,
// in place of the shirt's pads); the great helm takes over the head covers
// (hair, cap, cowl...) while it is on. Nothing else changes: the body keeps its
// sleeves, hands, belt and boots.
// ===========================================================================

function B({ size, pos, mat }) {
  return (
    <mesh position={pos} castShadow receiveShadow material={mat}>
      <boxGeometry args={size} />
    </mesh>
  )
}

// The head: skull, face and every head piece the skin asks for. `plate` is the
// compiled helm, mounted on this very joint. With the helm on, the skins' own
// head covers (hair, cap, cowl, quills...) are left out: they would poke
// through the plate, and the helm replaces them.
function Head({ m, f, plate, helm }) {
  const masked = f.mask === 'web' || (!helm && (f.cowl || f.helm))
  const zombie = !!f.zombie
  return (
    <group name="Head" position={[0, 2.52, 0]}>
      {/* skull + jaw. The jaw front sits 1.5cm ahead of the skull front so no
          two faces ever end up coplanar (that is what makes voxels flicker).
          Every face piece below is placed on its own depth plane. */}
      {!zombie ? (
        <>
          <B size={[0.98, 0.90, 0.92]} pos={[0, 0, 0]} mat={m.skin} />
          <B size={[0.80, 0.16, 0.85]} pos={[0, -0.36, 0.05]} mat={m.skinShade} />
        </>
      ) : (
        <>
          {/* low poly rotting head */}
          <B size={[0.98, 0.72, 0.92]} pos={[0, 0.08, 0]} mat={m.skin} />
          <B size={[0.6, 0.16, 0.84]} pos={[0, -0.32, 0.04]} mat={m.skinShade} />
          {/* missing chunk of skull */}
          <B size={[0.52, 0.32, 0.52]} pos={[0.24, 0.32, -0.14]} mat={m.skinShade} />
          <B size={[0.4, 0.22, 0.4]} pos={[0.28, 0.3, -0.18]} mat={m.wound || m.skinShade} />
        </>
      )}

      {f.mask === 'web' && (
        <>
          {/* full face mask */}
          <B size={[1.0, 0.92, 0.98]} pos={[0, 0, 0]} mat={m.skin} />
          {/* web lines */}
          <B size={[0.04, 0.05, 0.04]} pos={[0, 0.1, 0.485]} mat={m.dark} />
          <B size={[0.04, 0.1, 0.06]} pos={[0, 0.3, 0.47]} mat={m.dark} />
          {/* big lenses */}
          <B size={[0.3, 0.24, 0.05]} pos={[-0.22, 0.02, 0.47]} mat={m.dark} />
          <B size={[0.3, 0.24, 0.05]} pos={[0.22, 0.02, 0.47]} mat={m.dark} />
          <B size={[0.24, 0.18, 0.04]} pos={[-0.22, 0.02, 0.5]} mat={m.eyeWhite} />
          <B size={[0.24, 0.18, 0.04]} pos={[0.22, 0.02, 0.5]} mat={m.eyeWhite} />
        </>
      )}

      {!helm && f.cowl && (
        <>
          {/* dark hood over the head */}
          <B size={[1.02, 0.94, 0.98]} pos={[0, 0, 0]} mat={m.shirt} />
          <B size={[0.9, 0.16, 0.06]} pos={[0, -0.24, 0.48]} mat={m.dark} />
          {/* pointed ears */}
          <B size={[0.18, 0.34, 0.12]} pos={[-0.34, 0.56, -0.02]} mat={m.shirt} />
          <B size={[0.18, 0.34, 0.12]} pos={[0.34, 0.56, -0.02]} mat={m.shirt} />
          {/* white eye slits */}
          <B size={[0.22, 0.09, 0.03]} pos={[-0.22, 0.05, 0.49]} mat={m.eyeWhite} />
          <B size={[0.22, 0.09, 0.03]} pos={[0.22, 0.05, 0.49]} mat={m.eyeWhite} />
        </>
      )}

      {!helm && f.helm && (
        <>
          {/* helmet shell + visor */}
          <B size={[1.04, 0.86, 0.98]} pos={[0, 0.12, 0]} mat={m.shirt} />
          <B size={[0.82, 0.26, 0.06]} pos={[0, 0.02, 0.49]} mat={m.accent} />
          <B size={[1.0, 0.16, 0.94]} pos={[0, -0.35, 0.04]} mat={m.shirtShade} />
          {/* chin guard (sits in front of the jaw) */}
          <B size={[0.5, 0.2, 0.42]} pos={[0, -0.3, 0.31]} mat={m.shirtShade} />
        </>
      )}

      {!masked && (
        <>
          {/* brows */}
          {!zombie && <B size={[0.24, 0.07, 0.04]} pos={[-0.22, 0.135, 0.47]} mat={m.hairShade} />}
          {!zombie && <B size={[0.24, 0.07, 0.04]} pos={[0.22, 0.135, 0.47]} mat={m.hairShade} />}

          {/* eyes */}
          {!zombie ? (
            <>
              <B size={[0.2, 0.14, 0.03]} pos={[-0.22, -0.02, 0.465]} mat={m.eyeWhite} />
              <B size={[0.2, 0.14, 0.03]} pos={[0.22, -0.02, 0.465]} mat={m.eyeWhite} />
              <B size={[0.1, 0.12, 0.03]} pos={[-0.21, -0.02, 0.48]} mat={m.dark} />
              <B size={[0.1, 0.12, 0.03]} pos={[0.21, -0.02, 0.48]} mat={m.dark} />
            </>
          ) : (
            <>
              {/* glowing eyes */}
              <B size={[0.22, 0.16, 0.06]} pos={[-0.22, -0.01, 0.46]} mat={m.wound || m.skinShade} />
              <B size={[0.22, 0.16, 0.06]} pos={[0.22, -0.01, 0.46]} mat={m.wound || m.skinShade} />
              <B size={[0.14, 0.12, 0.08]} pos={[-0.21, -0.01, 0.48]} mat={new MeshStandardMaterial({ color: '#6b1510', emissive: '#ff1f0f', emissiveIntensity: 2.8, flatShading: true })} />
              <B size={[0.14, 0.12, 0.08]} pos={[0.21, -0.01, 0.48]} mat={new MeshStandardMaterial({ color: '#6b1510', emissive: '#ff1f0f', emissiveIntensity: 2.8, flatShading: true })} />
            </>
          )}

          {/* nose + mouth */}
          {!zombie ? (
            <>
              <B size={[0.1, 0.12, 0.06]} pos={[0, -0.16, 0.48]} mat={m.skinShade} />
              <B size={[0.18, 0.05, 0.06]} pos={[0, -0.32, 0.49]} mat={m.dark} />
            </>
          ) : (
            <>
              <B size={[0.12, 0.12, 0.06]} pos={[0, -0.12, 0.48]} mat={m.skinShade} />
              {/* torn mouth */}
              <B size={[0.26, 0.1, 0.08]} pos={[0, -0.36, 0.48]} mat={m.wound || m.skinShade} />
              <B size={[0.3, 0.08, 0.08]} pos={[0, -0.44, 0.48]} mat={m.wound || m.skinShade} />
              <B size={[0.1, 0.12, 0.08]} pos={[-0.1, -0.38, 0.48]} mat={m.wound || m.skinShade} />
              <B size={[0.1, 0.12, 0.08]} pos={[0.1, -0.38, 0.48]} mat={m.wound || m.skinShade} />
            </>
          )}
        </>
      )}

      {f.moustache && (
        <B size={[0.36, 0.09, 0.09]} pos={[0, -0.24, 0.485]} mat={m.hairShade} />
      )}

      {f.beard && !zombie && (
        <>
          <B size={[0.74, 0.26, 0.1]} pos={[0, -0.4, 0.46]} mat={m.hair} />
          <B size={[0.6, 0.2, 0.08]} pos={[0, -0.52, 0.46]} mat={m.hairShade} />
        </>
      )}

      {f.longBeard && !zombie && (
        <>
          {/* A full wizard beard: moustache, jaw band and three hanging locks,
              the middle one furthest forward and longest. It lives on the Head
              joint, so it turns with the face; every box overlaps its neighbour
              (never shares a face) to stay free of z-fighting. */}
          <B size={[0.44, 0.1, 0.1]} pos={[0, -0.27, 0.5]} mat={m.hair} />
          <B size={[0.6, 0.28, 0.26]} pos={[0, -0.45, 0.38]} mat={m.hair} />
          {/* cheeks: tie the jaw band into the sideburns */}
          <B size={[0.14, 0.24, 0.14]} pos={[-0.34, -0.38, 0.44]} mat={m.hairShade} />
          <B size={[0.14, 0.24, 0.14]} pos={[0.34, -0.38, 0.44]} mat={m.hairShade} />
          {/* the locks, at different depths so the light gives the beard volume
              and the silhouette tapers instead of reading as a flat bib */}
          <B size={[0.2, 0.6, 0.22]} pos={[-0.18, -0.85, 0.41]} mat={m.hairShade} />
          <B size={[0.26, 0.72, 0.24]} pos={[0, -0.95, 0.43]} mat={m.hair} />
          <B size={[0.2, 0.6, 0.22]} pos={[0.18, -0.85, 0.41]} mat={m.hairShade} />
          <B size={[0.2, 0.2, 0.22]} pos={[0, -1.36, 0.43]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.ears && (
        <>
          <B size={[0.16, 0.3, 0.2]} pos={[-0.56, -0.02, 0]} mat={m.skin} />
          <B size={[0.16, 0.3, 0.2]} pos={[0.56, -0.02, 0]} mat={m.skin} />
        </>
      )}

      {!helm && f.quills && (
        <>
          {/* quills sticking out of the back of the head */}
          <B size={[0.18, 0.4, 0.5]} pos={[-0.2, 0.3, -0.6]} mat={m.hair} />
          <B size={[0.18, 0.4, 0.5]} pos={[0.2, 0.3, -0.6]} mat={m.hair} />
          <B size={[0.18, 0.34, 0.44]} pos={[0, 0.52, -0.62]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.hair === 'short' && (
        <>
          {/* cap sits on the crown and reaches the hairline; no fringe cubes
              (they read as a second pair of brows and z-fight the face) */}
          <B size={[1.02, 0.16, 1.0]} pos={[0, 0.5, 0]} mat={m.hair} />
          <B size={[1.0, 0.52, 0.16]} pos={[0, 0.2, -0.45]} mat={m.hair} />
          <B size={[0.12, 0.46, 0.88]} pos={[-0.46, 0.19, 0]} mat={m.hairShade} />
          <B size={[0.12, 0.46, 0.88]} pos={[0.46, 0.19, 0]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.hair === 'spiky' && (
        <>
          {/* spiky hair */}
          <B size={[1.0, 0.2, 0.94]} pos={[0, 0.46, 0]} mat={m.hair} />
          <B size={[0.9, 0.46, 0.16]} pos={[0, 0.21, -0.44]} mat={m.hair} />
          <B size={[0.2, 0.5, 0.2]} pos={[-0.3, 0.66, -0.04]} mat={m.hair} />
          <B size={[0.2, 0.66, 0.2]} pos={[-0.06, 0.74, -0.04]} mat={m.hair} />
          <B size={[0.2, 0.56, 0.2]} pos={[0.17, 0.7, -0.04]} mat={m.hairShade} />
          <B size={[0.18, 0.44, 0.2]} pos={[0.375, 0.6, -0.04]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.hair === 'tufts' && (
        <>
          {/* two little tufts on a bald head */}
          <B size={[0.1, 0.18, 0.1]} pos={[-0.26, 0.52, 0]} mat={m.hair} />
          <B size={[0.1, 0.24, 0.1]} pos={[0.2, 0.55, 0]} mat={m.hair} />
        </>
      )}

      {!helm && f.hair === 'long' && (
        <>
          {/* Crown sits on the skull and stays behind the face plane (z 0.46),
              so no hair face ever shares a wall with the forehead. */}
          <B size={[1.04, 0.28, 0.86]} pos={[0, 0.44, -0.12]} mat={m.hair} />
          {/* Back of the skull, then the nape, then a drape over the shoulders:
              each layer is a touch narrower than the one above, so the mass
              tapers instead of ending in one hard slab. */}
          <B size={[0.92, 0.6, 0.3]} pos={[0, 0.12, -0.42]} mat={m.hair} />
          <B size={[0.86, 0.5, 0.3]} pos={[0, -0.3, -0.42]} mat={m.hair} />
          {/* darker side bands: the back mass is wide, and these give it the
              look of strands instead of one smooth slab */}
          <B size={[0.12, 0.58, 0.32]} pos={[-0.44, 0.12, -0.42]} mat={m.hairShade} />
          <B size={[0.12, 0.58, 0.32]} pos={[0.44, 0.12, -0.42]} mat={m.hairShade} />
          <B size={[0.12, 0.46, 0.32]} pos={[-0.41, -0.3, -0.42]} mat={m.hairShade} />
          <B size={[0.12, 0.46, 0.32]} pos={[0.41, -0.3, -0.42]} mat={m.hairShade} />
          {/* fills the underside of the skull behind the neck */}
          <B size={[0.9, 0.18, 0.34]} pos={[0, -0.5, -0.4]} mat={m.hairShade} />
          {/* back corners, filling the gap behind each ear */}
          <B size={[0.26, 0.72, 0.42]} pos={[-0.44, 0.06, -0.36]} mat={m.hair} />
          <B size={[0.26, 0.72, 0.42]} pos={[0.44, 0.06, -0.36]} mat={m.hair} />
          {/* side sheets, stopping short of the face */}
          <B size={[0.22, 0.7, 0.72]} pos={[-0.54, 0.08, -0.14]} mat={m.hair} />
          <B size={[0.22, 0.7, 0.72]} pos={[0.54, 0.08, -0.14]} mat={m.hair} />
          {/* long sides past the jaw, toward the shoulders */}
          <B size={[0.22, 0.78, 0.46]} pos={[-0.54, -0.48, -0.14]} mat={m.hair} />
          <B size={[0.22, 0.78, 0.46]} pos={[0.54, -0.48, -0.14]} mat={m.hair} />
          <B size={[0.2, 0.6, 0.34]} pos={[-0.52, -0.92, -0.22]} mat={m.hairShade} />
          <B size={[0.2, 0.6, 0.34]} pos={[0.52, -0.92, -0.22]} mat={m.hairShade} />
          {/* front locks, outside the skull in X and behind the face in Z */}
          <B size={[0.18, 0.5, 0.14]} pos={[-0.54, -0.08, 0.34]} mat={m.hairShade} />
          <B size={[0.18, 0.5, 0.14]} pos={[0.54, -0.08, 0.34]} mat={m.hairShade} />
          <B size={[0.16, 0.4, 0.14]} pos={[-0.54, -0.46, 0.28]} mat={m.hairShade} />
          <B size={[0.16, 0.4, 0.14]} pos={[0.54, -0.46, 0.28]} mat={m.hairShade} />
          {/* the same locks carry on over the shoulders, in front of the chest,
              so the long hair also reads from the front */}
          <B size={[0.16, 0.36, 0.14]} pos={[-0.54, -0.84, 0.3]} mat={m.hairShade} />
          <B size={[0.16, 0.36, 0.14]} pos={[0.54, -0.84, 0.3]} mat={m.hairShade} />
          {/* mane down the spine: tight overlapping strands that start inside the
              nape and end at different heights, so it reads as hair and never
              leaves a slit to the background */}
          <B size={[0.26, 0.62, 0.26]} pos={[-0.17, -0.79, -0.46]} mat={m.hairShade} />
          <B size={[0.3, 0.8, 0.28]} pos={[0, -0.87, -0.5]} mat={m.hair} />
          <B size={[0.26, 0.62, 0.26]} pos={[0.17, -0.79, -0.46]} mat={m.hairShade} />
          <B size={[0.22, 0.22, 0.24]} pos={[0, -1.33, -0.5]} mat={m.hairShade} />
        </>
      )}

      {!helm && f.cap && (
        <>
          {/* cap with a brim */}
          <B size={[1.04, 0.2, 0.98]} pos={[0, 0.48, -0.01]} mat={m.shirt} />
          <B size={[0.96, 0.52, 0.14]} pos={[0, 0.2, -0.44]} mat={m.shirtShade} />
          <B size={[0.9, 0.08, 0.5]} pos={[0, 0.43, 0.5]} mat={m.shirtShade} />
          <B size={[0.2, 0.2, 0.2]} pos={[0, 0.56, 0.32]} mat={m.accent} />
        </>
      )}

      {f.fat && !zombie && (
        <>
          {/* heavy jaw: a double chin tucked under the skull. It is wider than
              the beard, so the exposed corners read as jowls. */}
          <B size={[0.86, 0.18, 0.84]} pos={[0, -0.47, 0.07]} mat={m.skinShade} />
        </>
      )}

      {!helm && f.crown && (
        <>
          {/* open crown: a four-sided gold band that clears the hair, five
              points around it and a jewel on each face. Everything overlaps the
              band, so no face is coplanar with another. */}
          <B size={[1.0, 0.18, 0.1]} pos={[0, 0.62, 0.48]} mat={m.trim} />
          <B size={[1.0, 0.18, 0.1]} pos={[0, 0.62, -0.48]} mat={m.trim} />
          <B size={[0.1, 0.18, 0.86]} pos={[-0.5, 0.62, 0]} mat={m.trim} />
          <B size={[0.1, 0.18, 0.86]} pos={[0.5, 0.62, 0]} mat={m.trim} />
          {/* points: one tall at the front, two on each side of the band */}
          <B size={[0.18, 0.34, 0.16]} pos={[0, 0.84, 0.48]} mat={m.trim} />
          <B size={[0.16, 0.26, 0.16]} pos={[-0.34, 0.8, 0.48]} mat={m.trim} />
          <B size={[0.16, 0.26, 0.16]} pos={[0.34, 0.8, 0.48]} mat={m.trim} />
          <B size={[0.16, 0.26, 0.16]} pos={[-0.34, 0.8, -0.48]} mat={m.trim} />
          <B size={[0.16, 0.26, 0.16]} pos={[0.34, 0.8, -0.48]} mat={m.trim} />
          {/* jewels: front, back and both sides */}
          <B size={[0.12, 0.12, 0.05]} pos={[0, 0.62, 0.545]} mat={m.gem} />
          <B size={[0.12, 0.12, 0.05]} pos={[0, 0.62, -0.545]} mat={m.gem} />
          <B size={[0.05, 0.12, 0.12]} pos={[-0.565, 0.62, 0]} mat={m.gem} />
          <B size={[0.05, 0.12, 0.12]} pos={[0.565, 0.62, 0]} mat={m.gem} />
        </>
      )}

      {plate ? <Boxes meshes={plate} /> : null}
    </group>
  )
}

function StandardBody({ position = [0, 0, 0], skin = DEFAULT_SKIN, armor = null }) {
  const f = skin.features || {}
  const chest = !!armor?.chest
  const helm = !!armor?.helm
  // `fat` is a build, not a scale: the standard boxes are widened and the chest
  // grows a belly, while every joint keeps its name and pivot, so the animator,
  // the ground lock and the export still bind to the same rig.
  const w = (std, heavy) => (f.fat ? heavy : std)
  // Equipment, not skin: each piece is compiled when it is equipped and freed
  // when it comes off, so nothing is left in the scene or in memory. The two
  // pieces are independent: turning one off does not recompile the other.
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
      trim: std(p.trim || p.accent),
      gem: std(p.gem || p.accent),
      blood: std(p.blood || p.accent),
      wound: std(p.wound || p.skinShade),
    }
  }, [skin])

  const leg = (s) => {
    const x = w(0.25, 0.3) * s
    return (
      <group key={`leg${s}`} name={s < 0 ? 'LegL' : 'LegR'} position={[x, 1.0, 0]}>
        <B size={[w(0.32, 0.42), 0.53, w(0.36, 0.46)]} pos={[0, -0.365, 0]} mat={m.pants} />
        <group name={s < 0 ? 'KneeL' : 'KneeR'} position={[0, -0.48, 0]}>
          <B size={[w(0.3, 0.4), 0.3, w(0.34, 0.44)]} pos={[0, -0.24, 0]} mat={m.pants} />
          {!f.zombie ? (
            <>
              <B size={[w(0.37, 0.47), 0.06, w(0.49, 0.57)]} pos={[0, -0.49, 0.07]} mat={m.bootSole} />
              <B size={[w(0.35, 0.45), 0.16, w(0.46, 0.54)]} pos={[0, -0.39, 0.07]} mat={m.boot} />
              <B size={[w(0.35, 0.45), 0.24, w(0.37, 0.45)]} pos={[0, -0.23, 0.03]} mat={m.boot} />
              <B size={[w(0.37, 0.47), 0.06, w(0.39, 0.47)]} pos={[0, -0.13, 0.03]} mat={m.bootSole} />
            </>
          ) : (
            <>
              <B size={[0.32, 0.24, 0.36]} pos={[0, -0.24, 0.03]} mat={m.skin} />
              <B size={[0.3, 0.08, 0.34]} pos={[0, -0.36, 0.05]} mat={m.skinShade} />
            </>
          )}
        </group>
      </group>
    )
  }

  const arm = (s) => {
    const x = w(0.64, 0.72) * s
    return (
      <group key={`arm${s}`} name={s < 0 ? 'ArmL' : 'ArmR'} position={[x, 1.86, 0]}>
        <B size={[w(0.4, 0.46), 0.42, w(0.4, 0.46)]} pos={[0, -0.31, 0]} mat={m.shirt} />
        <group name={s < 0 ? 'ElbowL' : 'ElbowR'} position={[0, -0.66, 0]}>
          <B size={[w(0.36, 0.42), 0.38, w(0.38, 0.44)]} pos={[0, 0, 0]} mat={m.shirt} />
          <B size={[w(0.38, 0.42), 0.32, w(0.44, 0.48)]} pos={[0.04 * s, -0.36, 0.02]} mat={m.skin} />

          <WeaponMount side={s > 0 ? 'R' : 'L'} />
        </group>
      </group>
    )
  }

  const beltMat = f.belt === 'accent' ? m.accent : m.boot

  return (
    <group position={position} name={skin.id} scale={f.scale ?? 1}>
      {leg(-1)}
      {leg(1)}

      {/* Pants: hip block only (thigh/shin are animated on the legs) */}
      <B size={[w(0.74, 1.0), 0.38, w(0.5, 0.64)]} pos={[0, 1.14, 0]} mat={m.pants} />
      <B size={[w(0.38, 0.48), 0.24, w(0.46, 0.58)]} pos={[-w(0.19, 0.26), 0.98, 0]} mat={m.pants} />
      <B size={[w(0.38, 0.48), 0.24, w(0.46, 0.58)]} pos={[w(0.19, 0.26), 0.98, 0]} mat={m.pants} />
      <B size={[w(0.4, 0.5), 0.12, w(0.48, 0.6)]} pos={[-w(0.19, 0.26), 0.88, 0]} mat={m.pantsShade} />
      <B size={[w(0.4, 0.5), 0.12, w(0.48, 0.6)]} pos={[w(0.19, 0.26), 0.88, 0]} mat={m.pantsShade} />
      {f.zombie && (
        <>
        </>
      )}

      {/* Belt */}
      <B size={[w(0.72, 1.02), w(0.1, 0.14), w(0.48, 0.66)]} pos={[0, 1.29, 0]} mat={beltMat} />

      {/* Shirt: waist into broad chest. `fat` adds the belly that hangs over
          the belt; it is the widest thing on the body from the front, while
          the back stays flat under the cape. */}
      {!f.zombie ? (
        <>
          <B size={[w(0.68, 0.96), 0.36, w(0.44, 0.6)]} pos={[0, 1.45, 0]} mat={m.shirt} />
          <B size={[w(0.9, 1.14), 0.4, w(0.54, 0.68)]} pos={[0, 1.77, 0]} mat={m.shirt} />
          <B size={[w(0.46, 0.58), 0.08, w(0.46, 0.58)]} pos={[0, 1.98, -0.01]} mat={m.shirtShade} />
          {f.fat && <B size={[1.16, 0.42, 0.92]} pos={[0, 1.58, 0.14]} mat={m.shirt} />}
          {f.fat && <B size={[1.1, 0.07, 0.9]} pos={[0, 1.37, 0.17]} mat={m.shirtShade} />}
        </>
      ) : (
        <>
          <B size={[0.68, 0.22, 0.44]} pos={[0, 1.36, 0]} mat={m.skin} />
          <B size={[0.88, 0.26, 0.52]} pos={[0, 1.68, 0]} mat={m.skin} />
        </>
      )}

      {/* Chest piece: tactical vest, overall bib or belly plate */}
      {f.vest !== false && !f.zombie && (
        <>
          <B size={[0.64, 0.42, 0.2]} pos={[0, 1.72, 0.26]} mat={m.vest} />
          <B size={[0.62, 0.1, 0.2]} pos={[0, 1.85, 0.28]} mat={m.boot} />
        </>
      )}

      {f.badge !== false && !f.zombie && (
        <>
          <B size={[0.1, 0.12, 0.04]} pos={[-0.2, 1.68, 0.37]} mat={m.accent} />
          <B size={[0.1, 0.12, 0.04]} pos={[0.2, 1.68, 0.37]} mat={m.boot} />
        </>
      )}

      {f.tie && (
        <B size={[0.12, 0.5, 0.06]} pos={[0, 1.66, 0.38]} mat={m.accent} />
      )}

      {f.tattoo && (
        <B size={[0.16, 0.6, 0.05]} pos={[0.14, 1.72, 0.28]} mat={m.accent} />
      )}

      {f.kilt && (
        <>
          <B size={[0.72, 0.24, 0.5]} pos={[0, 1.0, 0]} mat={m.vest} />
          <B size={[0.76, 0.08, 0.54]} pos={[0, 0.89, 0]} mat={m.shirtShade} />
        </>
      )}

      {f.cape && (
        <>
          <B size={[0.94, 1.2, 0.08]} pos={[0, 1.6, -0.34]} mat={m.shirtShade} />
          <B size={[0.96, 0.12, 0.1]} pos={[0, 2.16, -0.34]} mat={m.shirt} />
        </>
      )}

      {/* Shoulders: the shirt's pads. The cuirass brings its own pauldrons and
          replaces them, so they are left out while the chest piece is on. */}
      {!chest && (
        <>
          {!f.zombie ? (
            <>
              <B size={[w(0.5, 0.58), 0.36, w(0.54, 0.62)]} pos={[-w(0.6, 0.68), 1.86, 0]} mat={m.shirt} />
              <B size={[w(0.5, 0.58), 0.36, w(0.54, 0.62)]} pos={[w(0.6, 0.68), 1.86, 0]} mat={m.shirt} />
              <B size={[w(0.3, 0.36), 0.12, w(0.52, 0.6)]} pos={[-w(0.58, 0.66), 2.04, 0]} mat={m.shirt} />
              <B size={[w(0.3, 0.36), 0.12, w(0.52, 0.6)]} pos={[w(0.58, 0.66), 2.04, 0]} mat={m.shirt} />
            </>
          ) : (
            <>
              <B size={[0.42, 0.26, 0.46]} pos={[-0.58, 1.82, 0]} mat={m.skin} />
              <B size={[0.42, 0.26, 0.46]} pos={[0.58, 1.82, 0]} mat={m.skin} />
            </>
          )}
        </>
      )}

      {/* Torso plate: the breastplate, mounted on the root joint */}
      {plates?.torso ? <Boxes meshes={plates.torso} /> : null}

      {/* Shoulder lames: the only articulated part of the cuirass. They sit on
          their own joints at the shoulder pivot and are turned part of the way
          with the upper arm (see followPauldrons in anim/pose.js). */}
      {plates?.PauldronL ? (
        <group name="PauldronL" position={[-0.64, 1.86, 0]}>
          <Boxes meshes={plates.PauldronL} />
        </group>
      ) : null}
      {plates?.PauldronR ? (
        <group name="PauldronR" position={[0.64, 1.86, 0]}>
          <Boxes meshes={plates.PauldronR} />
        </group>
      ) : null}

      {arm(-1)}
      {arm(1)}

      {f.royalCape && (
        <>
          {/* Ermine mantle: a white collar over the shoulders with dark tails,
              a cape down the back (gold edge) and the chain and medallion on
              the chest. The collar rides proud of the robe, so it reads from
              the front as well as from behind. */}
          <B size={[1.32, 0.28, 0.86]} pos={[0, 1.93, -0.01]} mat={m.vest} />
          <B size={[0.08, 0.08, 0.05]} pos={[-0.42, 1.93, 0.43]} mat={m.dark} />
          <B size={[0.08, 0.08, 0.05]} pos={[-0.14, 1.93, 0.43]} mat={m.dark} />
          <B size={[0.08, 0.08, 0.05]} pos={[0.14, 1.93, 0.43]} mat={m.dark} />
          <B size={[0.08, 0.08, 0.05]} pos={[0.42, 1.93, 0.43]} mat={m.dark} />
          <B size={[0.18, 0.18, 0.08]} pos={[-0.52, 1.93, 0.43]} mat={m.trim} />
          <B size={[0.18, 0.18, 0.08]} pos={[0.52, 1.93, 0.43]} mat={m.trim} />

          <B size={[1.08, 1.5, 0.12]} pos={[0, 1.33, -0.46]} mat={m.shirt} />
          <B size={[1.14, 0.34, 0.14]} pos={[0, 0.68, -0.48]} mat={m.shirt} />
          <B size={[1.18, 0.09, 0.12]} pos={[0, 0.53, -0.43]} mat={m.trim} />
          <B size={[0.08, 1.5, 0.14]} pos={[-0.53, 1.33, -0.455]} mat={m.trim} />
          <B size={[0.08, 1.5, 0.14]} pos={[0.53, 1.33, -0.455]} mat={m.trim} />

          {/* belt buckle and the chain of office, hung below the fur */}
          <B size={[0.3, 0.26, 0.06]} pos={[0, 1.29, 0.33]} mat={m.trim} />
          <B size={[0.16, 0.16, 0.06]} pos={[0, 1.29, 0.36]} mat={m.gem} />
          <B size={[0.5, 0.07, 0.07]} pos={[0, 1.72, 0.61]} mat={m.trim} />
          <B size={[0.22, 0.22, 0.06]} pos={[0, 1.6, 0.61]} mat={m.trim} />
          <B size={[0.12, 0.12, 0.04]} pos={[0, 1.6, 0.65]} mat={m.gem} />
        </>
      )}

      {/* Short neck */}
      <B size={[w(0.34, 0.46), 0.16, w(0.34, 0.46)]} pos={[0, 2.0, -0.02]} mat={m.skinShade} />

      <Head m={m} f={f} plate={plates?.Head} helm={helm} />
    </group>
  )
}

export default StandardBody
