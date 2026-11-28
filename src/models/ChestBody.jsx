import { useEffect, useMemo } from 'react'
import { BoxGeometry, CylinderGeometry, MeshStandardMaterial, OctahedronGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { familyMat, hex, lerpColor, mergeAndDispose, paint, placed } from './plantKit.js'

// ===========================================================================
// ARCANE CHEST — a medieval treasure chest with an arched lid, iron banding,
// a gem-set lock and glowing runes. Four merged meshes by material (wood,
// dark wood grooves, iron, gold, magic glow), so the whole prop costs five
// draw calls while still reading as a hand-built hero prop.
// ===========================================================================

function box(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, bevel = 0.012) {
  const b = Math.min(bevel, w * 0.24, h * 0.24, d * 0.24)
  return placed(new RoundedBoxGeometry(w, h, d, 1, b), { x, y, z, rx, ry, rz })
}

// Half-cylinder arch, flat side down, running along X. Used for the lid and for
// the iron straps that hug it.
function arch(radius, length, x, y, z, open = false) {
  const g = new CylinderGeometry(radius, radius, length, 14, 1, open, 0, Math.PI)
  g.rotateZ(Math.PI / 2)
  g.translate(x, y, z)
  return g
}

export default function ChestBody({ position = [0, 0, 0], skin }) {
  const p = skin.palette

  const { wood, dark, iron, gold, glow, mats } = useMemo(() => {
    const woodParts = []
    const darkParts = []
    const ironParts = []
    const goldParts = []
    const glowParts = []

    // ---- wooden carcass -------------------------------------------------
    woodParts.push(box(1.5, 0.78, 0.92, 0, 0.39, 0, 0, 0, 0, 0.035))
    // arched lid
    woodParts.push(arch(0.46, 1.5, 0, 0.78, 0))
    // a thin lip so the lid reads as a separate piece
    woodParts.push(box(1.54, 0.06, 0.96, 0, 0.77, 0, 0, 0, 0, 0.02))

    // plank grooves on the front and back
    for (const z of [0.468, -0.468]) {
      for (const x of [-0.66, -0.22, 0.22, 0.66]) {
        darkParts.push(new BoxGeometry(0.018, 0.6, 0.012).translate(x, 0.4, z))
      }
    }
    // shadow line under the lid
    darkParts.push(new BoxGeometry(1.44, 0.02, 0.02).translate(0, 0.735, 0.468))

    // ---- iron work ------------------------------------------------------
    // plinth and feet
    ironParts.push(box(1.6, 0.1, 1, 0, 0.05, 0, 0, 0, 0, 0.02))
    for (const x of [-0.66, 0.66]) {
      for (const z of [-0.38, 0.38]) {
        ironParts.push(box(0.2, 0.09, 0.2, x, 0.06, z, 0, 0, 0, 0.02))
      }
    }

    // two straps: over the lid and down the front / back
    for (const x of [-0.42, 0.42]) {
      ironParts.push(arch(0.468, 0.12, x, 0.78, 0, true))
      ironParts.push(box(0.12, 0.76, 0.06, x, 0.39, 0.47, 0, 0, 0, 0.012))
      ironParts.push(box(0.12, 0.76, 0.06, x, 0.39, -0.47, 0, 0, 0, 0.012))
      // rivets
      for (const y of [0.2, 0.42, 0.64]) {
        ironParts.push(box(0.05, 0.05, 0.02, x, y, 0.5, 0, 0, 0, 0.006))
      }
    }

    // corner brackets
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ironParts.push(box(0.09, 0.42, 0.05, 0.7 * sx, 0.44, 0.47 * sz, 0, 0, 0, 0.01))
        ironParts.push(box(0.26, 0.09, 0.05, 0.61 * sx, 0.64, 0.47 * sz, 0, 0, 0, 0.01))
        ironParts.push(box(0.06, 0.06, 0.02, 0.7 * sx, 0.3, 0.5 * sz, 0, 0, 0, 0.006))
      }
    }

    // lock plate, hasp and hinges
    ironParts.push(box(0.32, 0.4, 0.06, 0, 0.62, 0.48, 0, 0, 0, 0.015))
    ironParts.push(box(0.22, 0.1, 0.08, 0, 0.8, 0.45, 0, 0, 0, 0.012))
    ironParts.push(box(0.08, 0.16, 0.02, 0, 0.58, 0.52, 0, 0, 0, 0.006))
    for (const x of [-0.45, 0.45]) {
      ironParts.push(box(0.22, 0.12, 0.06, x, 0.75, -0.47, 0, 0, 0, 0.012))
    }

    // ---- gold trim ------------------------------------------------------
    // rims at both ends of the arch
    for (const x of [-0.74, 0.74]) goldParts.push(arch(0.474, 0.07, x, 0.78, 0, true))
    goldParts.push(box(1.52, 0.05, 0.04, 0, 0.745, 0.468, 0, 0, 0, 0.008))
    goldParts.push(box(1.52, 0.05, 0.04, 0, 0.745, -0.468, 0, 0, 0, 0.008))
    // crest running along the spine of the lid
    goldParts.push(box(1.44, 0.035, 0.06, 0, 1.238, 0, 0, 0, 0, 0.008))
    // gold collars at the top of the front straps
    for (const x of [-0.42, 0.42]) {
      goldParts.push(box(0.14, 0.05, 0.07, x, 0.735, 0.47, 0, 0, 0, 0.008))
      goldParts.push(box(0.14, 0.05, 0.07, x, 0.735, -0.47, 0, 0, 0, 0.008))
    }
    // corner studs on the brackets
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        goldParts.push(box(0.06, 0.06, 0.03, 0.7 * sx, 0.64, 0.49 * sz, 0, 0, 0, 0.012))
      }
    }
    // crown jewel on top of the lid
    const crown = new OctahedronGeometry(0.15, 0)
    crown.scale(1, 1.15, 1)
    crown.translate(0, 1.28, 0)
    goldParts.push(crown)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      goldParts.push(box(0.05, 0.05, 0.05, Math.cos(a) * 0.2, 1.24, Math.sin(a) * 0.2, 0, a, 0, 0.008))
    }
    // bezel around the lock gem
    goldParts.push(box(0.2, 0.04, 0.03, 0, 0.7, 0.52, 0, 0, 0, 0.008))
    goldParts.push(box(0.2, 0.04, 0.03, 0, 0.54, 0.52, 0, 0, 0, 0.008))
    goldParts.push(box(0.04, 0.2, 0.03, -0.08, 0.62, 0.52, 0, 0, 0, 0.008))
    goldParts.push(box(0.04, 0.2, 0.03, 0.08, 0.62, 0.52, 0, 0, 0, 0.008))

    // ---- magic ----------------------------------------------------------
    // light bleeding through the lid seam, both front and back
    for (const z of [0.487, -0.487]) {
      glowParts.push(box(1.46, 0.026, 0.02, 0, 0.728, z, 0, 0, 0, 0.004))
    }
    // the crown jewel is a gem, not solid gold
    const crownGem = new OctahedronGeometry(0.11, 0)
    crownGem.scale(1, 1.25, 1)
    crownGem.translate(0, 1.33, 0)
    glowParts.push(crownGem)
    // gem on the lock
    const gem = new OctahedronGeometry(0.075, 0)
    gem.scale(1, 1.35, 0.7)
    gem.translate(0, 0.62, 0.55)
    glowParts.push(gem)
    // runes on the front planks: little angular sigils, two per side
    const rune = (x, y, w, h, rz = 0) =>
      glowParts.push(box(w, h, 0.02, x, y, 0.478, 0, 0, rz, 0.004))
    for (const sx of [-1, 1]) {
      const cx = 0.52 * sx
      // tall stem with an angular arm and a foot
      rune(cx, 0.62, 0.03, 0.2)
      rune(cx - 0.06 * sx, 0.68, 0.09, 0.028)
      rune(cx + 0.07 * sx, 0.56, 0.03, 0.1, 0.5 * sx)
      rune(cx, 0.5, 0.11, 0.028)
      // lower sigil: a diamond and a tick
      rune(cx, 0.29, 0.055, 0.055, 0.785)
      rune(cx, 0.29, 0.055, 0.055, -0.785)
      rune(cx - 0.1 * sx, 0.2, 0.1, 0.026)
      rune(cx - 0.145 * sx, 0.24, 0.026, 0.08)
    }
    // small rune marks on the lid face, following the arch
    for (const sx of [-1, 1]) {
      glowParts.push(box(0.035, 0.13, 0.02, 0.26 * sx, 0.98, 0.365, -0.85, 0, 0, 0.004))
      glowParts.push(box(0.11, 0.03, 0.02, 0.245 * sx, 0.905, 0.442, -0.85, 0, 0, 0.004))
      glowParts.push(box(0.035, 0.07, 0.02, 0.185 * sx, 0.9, 0.446, -0.85, 0, 0, 0.004))
    }

    const woodCol = hex(p.wood)
    const woodDark = hex(p.woodDark)
    const woodLite = hex(p.woodLite || p.wood)
    const ironCol = hex(p.iron)
    const ironShade = hex(p.ironShade)
    const goldCol = hex(p.gold)
    const goldShade = hex(p.goldShade)

    const mats = {
      wood: familyMat({ roughness: 0.8, metalness: 0.04 }),
      dark: familyMat({ roughness: 0.95, metalness: 0.05, vertexColors: false, color: p.woodDark }),
      iron: familyMat({ roughness: 0.5, metalness: 0.55 }),
      gold: familyMat({ roughness: 0.3, metalness: 0.55, emissive: p.gold, emissiveIntensity: 0.26 }),
      glow: new MeshStandardMaterial({
        color: '#07242e',
        emissive: '#39d8ff',
        emissiveIntensity: 0.95,
        flatShading: true,
      }),
    }

    return {
      wood: paint(mergeAndDispose(woodParts), (c, x, y) => {
        // Vertical planks: alternate bands get a little lighter / darker, and a
        // fast sine breaks the flat colour into wood grain.
        const band = Math.floor((x + 1.2) * 3.4)
        const grain = 0.5 + 0.5 * Math.sin(x * 27 + y * 9)
        lerpColor(c, woodDark, woodCol, Math.min(1, 0.5 + y * 0.34))
        c.offsetHSL(0, 0, (band % 2 ? 0.018 : -0.028) + (grain - 0.5) * 0.055)
        c.lerp(woodLite, Math.max(0, y - 0.95) * 0.55)
        if (y < 0.12) c.lerp(woodDark, 0.35)
      }),
      dark: mergeAndDispose(darkParts),
      iron: paint(mergeAndDispose(ironParts), (c, x, y) => {
        lerpColor(c, ironShade, ironCol, Math.min(1, 0.35 + y * 0.5))
        c.offsetHSL(x * 0.01, 0, 0)
        // warm bounce on the top of the straps
        if (y > 0.9) c.offsetHSL(0, 0, 0.05)
      }),
      gold: paint(mergeAndDispose(goldParts), (c, x, y) => {
        lerpColor(c, goldShade, goldCol, Math.min(1, 0.45 + y * 0.4))
        c.offsetHSL(0, 0, 0.02 + Math.sin(x * 40) * 0.02)
      }),
      glow: mergeAndDispose(glowParts),
      mats,
    }
  }, [p])

  useEffect(
    () => () => {
      wood.dispose()
      dark.dispose()
      iron.dispose()
      gold.dispose()
      glow.dispose()
      Object.values(mats).forEach((m) => m.dispose())
    },
    [wood, dark, iron, gold, glow, mats],
  )

  return (
    <group position={position} name={skin.id} userData={{ staticProp: true }}>
      <mesh name="ChestWood" geometry={wood} material={mats.wood} castShadow receiveShadow />
      <mesh name="ChestGrooves" geometry={dark} material={mats.dark} castShadow receiveShadow />
      <mesh name="ChestIron" geometry={iron} material={mats.iron} castShadow receiveShadow />
      <mesh name="ChestGold" geometry={gold} material={mats.gold} castShadow />
      <mesh name="ChestGlow" geometry={glow} material={mats.glow} />
    </group>
  )
}
