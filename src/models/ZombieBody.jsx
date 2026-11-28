import { MeshStandardMaterial } from 'three'
import { useMemo } from 'react'
import WeaponMount from './WeaponMount'
import { DEFAULT_SKIN } from './skins'

// ===========================================================================
// ZOMBIE BODY — the standard rig, rebuilt as a rotting corpse.
//
// Same joints as StandardBody (LegL, KneeL, ArmL, ElbowL, Head...) so the
// animator, the ground lock and the GLB export keep working untouched. The
// detail is all geometry: exposed bone, rib cage, stitched face, torn tunic,
// asymmetric arms and bare feet with toes. Muted, desaturated palette so it
// reads as a real corpse instead of a green toy.
// ===========================================================================

function B({ size, pos, rot, mat }) {
  return (
    <mesh position={pos} rotation={rot} castShadow receiveShadow material={mat}>
      <boxGeometry args={size} />
    </mesh>
  )
}

export default function ZombieBody({ position = [0, 0, 0], skin = DEFAULT_SKIN }) {
  const m = useMemo(() => {
    const p = skin.palette
    const std = (color, opts = {}) =>
      new MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0.02, ...opts })
    return {
      skin: std(p.skin, { roughness: 0.86 }),
      skinShade: std(p.skinShade, { roughness: 0.88 }),
      skinDark: std(p.skinDark || p.skinShade),
      skinLite: std(p.skinLite || p.skin),
      hair: std(p.hair, { roughness: 1 }),
      hairShade: std(p.hairShade, { roughness: 1 }),
      shirt: std(p.shirt, { roughness: 1 }),
      shirtShade: std(p.shirtShade, { roughness: 1 }),
      pants: std(p.pants, { roughness: 1 }),
      pantsShade: std(p.pantsShade, { roughness: 1 }),
      boot: std(p.boot),
      bootSole: std(p.bootSole),
      dark: std(p.dark),
      blood: std(p.blood || p.wound || p.accent, { roughness: 0.55 }),
      wound: std(p.wound || p.accent, { roughness: 0.7 }),
      bone: std(p.bone || '#d6cbaa', { roughness: 0.7 }),
      boneShade: std(p.boneShade || '#ab9f7d', { roughness: 0.75 }),
      tooth: std(p.tooth || '#e6dcbe', { roughness: 0.55 }),
      eye: new MeshStandardMaterial({
        color: '#2a0a06',
        emissive: '#ff4a1c',
        emissiveIntensity: 1.7,
        flatShading: true,
      }),
      eyeDim: new MeshStandardMaterial({
        color: '#2a0a06',
        emissive: '#ff4a1c',
        emissiveIntensity: 0.55,
        flatShading: true,
      }),
    }
  }, [skin])

  const leg = (s) => {
    const x = 0.25 * s
    const torn = s > 0
    return (
      <group key={`leg${s}`} name={s < 0 ? 'LegL' : 'LegR'} position={[x, 1.0, 0]}>
        <B size={[0.32, 0.53, 0.36]} pos={[0, -0.365, 0]} mat={m.pants} />
        {/* torn trouser cuff on the right thigh */}
        {torn && (
          <>
            <B size={[0.3, 0.14, 0.34]} pos={[0.02, -0.58, 0]} mat={m.pantsShade} />
            <B size={[0.3, 0.24, 0.32]} pos={[0.02, -0.72, 0.01]} mat={m.skin} />
            <B size={[0.12, 0.1, 0.03]} pos={[0.1, -0.7, 0.17]} mat={m.wound} />
          </>
        )}
        <group name={s < 0 ? 'KneeL' : 'KneeR'} position={[0, -0.48, 0]}>
          {torn ? (
            <>
              {/* bare shin coming out of the ragged trouser */}
              <B size={[0.3, 0.3, 0.32]} pos={[0, -0.24, 0.01]} mat={m.skin} />
              <B size={[0.32, 0.08, 0.35]} pos={[0, -0.38, 0.02]} mat={m.skinShade} />
              {/* gouge down the shin */}
              <B size={[0.06, 0.16, 0.03]} pos={[0.09, -0.22, 0.18]} mat={m.wound} />
              {/* dirty ankle wrap */}
              <B size={[0.33, 0.07, 0.37]} pos={[0, -0.42, 0.02]} mat={m.shirtShade} />
            </>
          ) : (
            <>
              <B size={[0.3, 0.3, 0.34]} pos={[0, -0.24, 0]} mat={m.pants} />
              {/* ragged hem above the ankle */}
              <B size={[0.31, 0.06, 0.35]} pos={[0, -0.4, 0.02]} mat={m.pantsShade} />
              <B size={[0.3, 0.05, 0.08]} pos={[0, -0.44, 0.17]} mat={m.shirtShade} />
            </>
          )}
          {/* bare foot */}
          <B size={[0.32, 0.14, 0.4]} pos={[0, -0.45, 0.05]} mat={m.skin} />
          <B size={[0.34, 0.05, 0.44]} pos={[0, -0.53, 0.06]} mat={m.skinShade} />
          {/* toes */}
          <B size={[0.07, 0.06, 0.09]} pos={[-0.1, -0.47, 0.27]} mat={m.skin} />
          <B size={[0.07, 0.06, 0.08]} pos={[-0.02, -0.47, 0.28]} mat={m.skin} />
          <B size={[0.06, 0.05, 0.07]} pos={[0.06, -0.47, 0.27]} mat={m.skinShade} />
          <B size={[0.05, 0.05, 0.06]} pos={[0.13, -0.47, 0.25]} mat={m.skinShade} />
        </group>
      </group>
    )
  }

  const arm = (s) => {
    const x = 0.64 * s
    const tornSleeve = s < 0
    return (
      <group key={`arm${s}`} name={s < 0 ? 'ArmL' : 'ArmR'} position={[x, 1.86, 0]}>
        {tornSleeve ? (
          <>
            <B size={[0.4, 0.4, 0.4]} pos={[0, -0.31, 0]} mat={m.shirt} />
            {/* sleeve torn open at the bottom */}
            <B size={[0.38, 0.1, 0.38]} pos={[0.01 * s, -0.53, 0]} mat={m.shirtShade} />
            <B size={[0.3, 0.08, 0.3]} pos={[0.02 * s, -0.58, 0.02]} mat={m.skinShade} />
          </>
        ) : (
          <>
            {/* sleeve ripped off: bare shoulder */}
            <B size={[0.38, 0.42, 0.38]} pos={[0, -0.31, 0]} mat={m.skin} />
            <B size={[0.4, 0.08, 0.4]} pos={[0, -0.5, 0]} mat={m.shirtShade} />
          </>
        )}
        <group name={s < 0 ? 'ElbowL' : 'ElbowR'} position={[0, -0.66, 0]}>
          <B size={[0.35, 0.38, 0.37]} pos={[0, 0, 0]} mat={m.skin} />
          {/* elbow wound / exposed joint */}
          <B size={[0.12, 0.1, 0.05]} pos={[0.14 * s, 0.02, 0.19]} mat={m.wound} />
          <B size={[0.05, 0.06, 0.05]} pos={[0.14 * s, 0.02, 0.22]} mat={m.bone} />
          {/* forearm: dirty cloth wrap on the right arm */}
          {!tornSleeve && (
            <>
              <B size={[0.37, 0.08, 0.39]} pos={[0, -0.12, 0]} mat={m.shirtShade} />
              <B size={[0.37, 0.06, 0.39]} pos={[0, -0.22, 0]} mat={m.shirtShade} />
            </>
          )}
          <B size={[0.34, 0.24, 0.38]} pos={[0.01 * s, -0.32, 0.02]} mat={m.skin} />
          {/* hand */}
          <B size={[0.32, 0.16, 0.4]} pos={[0.02 * s, -0.46, 0.04]} mat={m.skin} />
          {tornSleeve ? (
            <>
              {/* three fingers, one of them bone */}
              <B size={[0.07, 0.12, 0.07]} pos={[-0.08, -0.56, 0.2]} mat={m.skinShade} />
              <B size={[0.07, 0.12, 0.07]} pos={[0.01, -0.56, 0.21]} mat={m.skinShade} />
              <B size={[0.06, 0.13, 0.06]} pos={[0.1, -0.55, 0.19]} mat={m.bone} />
              <B size={[0.06, 0.1, 0.07]} pos={[-0.14, -0.52, 0.04]} mat={m.skinShade} />
            </>
          ) : (
            <>
              {/* two fingers left on the other hand */}
              <B size={[0.07, 0.12, 0.07]} pos={[-0.05, -0.56, 0.21]} mat={m.skinShade} />
              <B size={[0.07, 0.12, 0.07]} pos={[0.06, -0.56, 0.2]} mat={m.skinShade} />
              <B size={[0.06, 0.09, 0.06]} pos={[-0.12, -0.53, 0.05]} mat={m.skinShade} />
            </>
          )}
          <WeaponMount side={s > 0 ? 'R' : 'L'} />
        </group>
      </group>
    )
  }

  const f = skin.features || {}
  return (
    <group position={position} name={skin.id}>
      {leg(-1)}
      {leg(1)}

      {/* hips: torn trousers */}
      <B size={[0.74, 0.38, 0.5]} pos={[0, 1.14, 0]} mat={m.pants} />
      <B size={[0.38, 0.24, 0.46]} pos={[-0.19, 0.98, 0]} mat={m.pants} />
      <B size={[0.38, 0.24, 0.46]} pos={[0.19, 0.98, 0]} mat={m.pants} />
      <B size={[0.4, 0.12, 0.48]} pos={[-0.19, 0.88, 0]} mat={m.pantsShade} />
      <B size={[0.4, 0.12, 0.48]} pos={[0.19, 0.88, 0]} mat={m.pantsShade} />
      {/* torn cloth flap on the left hip */}
      <B size={[0.16, 0.24, 0.04]} pos={[-0.3, 1.02, 0.25]} mat={m.pantsShade} />
      <B size={[0.1, 0.16, 0.03]} pos={[-0.12, 0.96, 0.26]} mat={m.pantsShade} />

      {/* belt, buckle hanging loose */}
      <B size={[0.72, 0.1, 0.48]} pos={[0, 1.29, 0]} mat={m.boot} />
      <B size={[0.12, 0.09, 0.05]} pos={[0.06, 1.27, 0.25]} mat={m.bootSole} />
      <B size={[0.1, 0.14, 0.04]} pos={[0.18, 1.2, 0.24]} mat={m.bootSole} />

      {/* torso: rotten tunic over a corpse */}
      <B size={[0.7, 0.26, 0.46]} pos={[0, 1.44, 0]} mat={m.shirt} />
      <B size={[0.88, 0.36, 0.54]} pos={[0, 1.72, 0]} mat={m.shirt} />
      <B size={[0.9, 0.06, 0.56]} pos={[0, 1.9, 0]} mat={m.shirtShade} />

      {/* ragged hem: uneven strips, some torn away */}
      <B size={[0.16, 0.12, 0.03]} pos={[-0.28, 1.32, 0.24]} mat={m.shirtShade} />
      <B size={[0.14, 0.2, 0.03]} pos={[-0.1, 1.3, 0.24]} mat={m.shirt} />
      <B size={[0.16, 0.09, 0.03]} pos={[0.1, 1.33, 0.24]} mat={m.shirtShade} />
      <B size={[0.12, 0.16, 0.03]} pos={[0.28, 1.31, 0.24]} mat={m.shirt} />
      <B size={[0.2, 0.18, 0.03]} pos={[-0.22, 1.33, -0.24]} mat={m.shirtShade} />

      {/* torn hole on the chest: exposed rib cage */}
      <B size={[0.28, 0.24, 0.03]} pos={[-0.2, 1.67, 0.275]} mat={m.wound} />
      <B size={[0.22, 0.04, 0.03]} pos={[-0.2, 1.59, 0.29]} mat={m.bone} />
      <B size={[0.24, 0.04, 0.03]} pos={[-0.2, 1.65, 0.29]} mat={m.bone} />
      <B size={[0.2, 0.04, 0.03]} pos={[-0.21, 1.71, 0.29]} mat={m.bone} />
      {/* a rib snapped and sticking out */}
      <B size={[0.16, 0.035, 0.03]} pos={[-0.26, 1.62, 0.3]} rot={[0, 0, 0.5]} mat={m.boneShade} />

      {/* second tear on the flank + dried blood trail */}
      <B size={[0.16, 0.16, 0.03]} pos={[0.26, 1.56, 0.26]} mat={m.skin} />
      <B size={[0.09, 0.34, 0.03]} pos={[0.1, 1.57, 0.275]} mat={m.blood} />
      <B size={[0.04, 0.12, 0.03]} pos={[-0.02, 1.48, 0.27]} mat={m.blood} />

      {/* shoulders: one bare, one still under the tunic */}
      <B size={[0.42, 0.26, 0.46]} pos={[-0.58, 1.82, 0]} mat={m.skin} />
      <B size={[0.42, 0.26, 0.46]} pos={[0.58, 1.82, 0]} mat={m.shirt} />
      <B size={[0.44, 0.05, 0.48]} pos={[0.58, 1.94, 0]} mat={m.shirtShade} />
      {/* shoulder wound. Decals sit clearly proud of the shoulder face
          (z = 0.23): a decal flush with it z-fights and shimmers. */}
      <B size={[0.14, 0.12, 0.04]} pos={[-0.58, 1.9, 0.255]} mat={m.wound} />
      {/* bruises scattered over the exposed shoulder */}
      <B size={[0.1, 0.08, 0.03]} pos={[-0.66, 1.76, 0.25]} mat={m.skinDark} />
      <B size={[0.07, 0.1, 0.03]} pos={[-0.5, 1.79, 0.252]} mat={m.skinDark} />

      {arm(-1)}
      {arm(1)}

      {/* neck: thick, slumped forward and mostly hidden by the jaw */}
      <B size={[0.38, 0.36, 0.38]} pos={[0, 2.0, -0.03]} mat={m.skinShade} />
      <B size={[0.34, 0.06, 0.36]} pos={[0, 1.9, -0.03]} mat={m.wound} />
      {/* nape: fills the step between the skull and the shoulders */}
      <B size={[0.72, 0.32, 0.56]} pos={[0, 2.24, -0.14]} mat={m.skinShade} />

      <group name="Head" position={[0, 2.52, 0]}>
        {/* slouched: the whole face tilts a little on the neck */}
        <group rotation={[0.06, 0.1, 0.02]}>
          {/* skull, gaunt and narrower than a living head */}
          <B size={[0.94, 0.64, 0.9]} pos={[0, 0.08, 0]} mat={m.skin} />
          <B size={[0.9, 0.09, 0.08]} pos={[0, 0.24, 0.435]} mat={m.skinShade} />

          {/* crater where a chunk of skull is missing */}
          <B size={[0.34, 0.14, 0.34]} pos={[0.26, 0.4, -0.1]} mat={m.skinDark} />
          <B size={[0.24, 0.07, 0.28]} pos={[0.27, 0.43, -0.1]} mat={m.wound} />

          {/* exposed bone on the side of the skull: reads in profile, keeps
              the front of the face clean */}
          <B size={[0.06, 0.26, 0.22]} pos={[0.45, 0.0, 0.14]} mat={m.wound} />
          <B size={[0.06, 0.22, 0.18]} pos={[0.462, 0.0, 0.14]} rot={[0.04, 0, 0.05]} mat={m.bone} />

          {/* sunken eye sockets, one dimmer than the other */}
          <B size={[0.28, 0.21, 0.06]} pos={[-0.22, 0.04, 0.432]} mat={m.dark} />
          <B size={[0.28, 0.19, 0.06]} pos={[0.22, 0.02, 0.432]} mat={m.dark} />
          <B size={[0.1, 0.07, 0.06]} pos={[-0.22, 0.03, 0.452]} mat={m.eye} />
          <B size={[0.09, 0.06, 0.06]} pos={[0.22, 0.01, 0.452]} mat={m.eyeDim} />
          {/* hollows under the cheekbones */}
          <B size={[0.2, 0.1, 0.04]} pos={[-0.3, -0.14, 0.435]} mat={m.skinDark} />
          <B size={[0.18, 0.09, 0.04]} pos={[0.3, -0.15, 0.435]} mat={m.skinDark} />

          {/* no nose: a rotted hole */}
          <B size={[0.13, 0.11, 0.05]} pos={[0, -0.1, 0.43]} mat={m.dark} />
          <B size={[0.05, 0.05, 0.04]} pos={[-0.07, -0.12, 0.44]} mat={m.skinShade} />
          <B size={[0.05, 0.05, 0.04]} pos={[0.07, -0.12, 0.44]} mat={m.skinShade} />

          {/* cheekbone and stitched gash (left cheek, to balance the bone) */}
          <B size={[0.2, 0.09, 0.05]} pos={[0.31, -0.1, 0.4]} mat={m.skinShade} />
          <B size={[0.16, 0.11, 0.04]} pos={[-0.29, -0.1, 0.45]} mat={m.wound} />
          <B size={[0.12, 0.014, 0.03]} pos={[-0.29, -0.05, 0.458]} rot={[0, 0, 0.28]} mat={m.dark} />
          <B size={[0.12, 0.014, 0.03]} pos={[-0.29, -0.1, 0.458]} rot={[0, 0, 0.28]} mat={m.dark} />
          <B size={[0.12, 0.014, 0.03]} pos={[-0.29, -0.15, 0.458]} rot={[0, 0, 0.28]} mat={m.dark} />

          {/* jaw: offset, with the right side torn away */}
          <B size={[0.56, 0.14, 0.76]} pos={[0.03, -0.34, 0.02]} mat={m.skinShade} />
          <B size={[0.14, 0.12, 0.06]} pos={[0.26, -0.35, 0.39]} mat={m.wound} />
          <B size={[0.44, 0.1, 0.06]} pos={[0, -0.28, 0.425]} mat={m.dark} />
          {/* gums and the teeth that are left */}
          <B size={[0.48, 0.04, 0.05]} pos={[0, -0.32, 0.435]} mat={m.wound} />
          <B size={[0.07, 0.06, 0.05]} pos={[-0.16, -0.27, 0.44]} mat={m.tooth} />
          <B size={[0.07, 0.06, 0.05]} pos={[-0.05, -0.27, 0.445]} mat={m.tooth} />
          <B size={[0.07, 0.06, 0.05]} pos={[0.15, -0.27, 0.44]} mat={m.tooth} />
          <B size={[0.06, 0.05, 0.05]} pos={[0.22, -0.27, 0.43]} mat={m.boneShade} />
          {/* blood running from the mouth, stuck to the chin */}
          <B size={[0.05, 0.16, 0.03]} pos={[0.1, -0.4, 0.41]} mat={m.blood} />
          <B size={[0.035, 0.1, 0.03]} pos={[-0.04, -0.38, 0.412]} mat={m.blood} />

          {/* matted hair patches on a mostly bald scalp */}
          <B size={[0.26, 0.035, 0.32]} pos={[-0.24, 0.405, -0.02]} rot={[0, 0.18, 0]} mat={m.hair} />
          <B size={[0.2, 0.035, 0.24]} pos={[0.01, 0.405, 0.05]} rot={[0, -0.2, 0]} mat={m.hairShade} />
          <B size={[0.3, 0.16, 0.05]} pos={[-0.14, 0.16, -0.45]} mat={m.hairShade} />

          {/* ears: one whole, one chewed off */}
          <B size={[0.11, 0.2, 0.16]} pos={[-0.52, 0, 0]} mat={m.skin} />
          <B size={[0.1, 0.1, 0.13]} pos={[0.52, -0.02, 0]} mat={m.skinShade} />
          <B size={[0.06, 0.06, 0.04]} pos={[0.56, -0.02, 0.05]} mat={m.wound} />
        </group>
      </group>
      {f.moustache ? <B size={[0.3, 0.08, 0.06]} pos={[0, 2.16, 0.42]} mat={m.hairShade} /> : null}
    </group>
  )
}
