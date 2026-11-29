import StandardBody from './StandardBody'
import FemaleBody from './FemaleBody'
import ZombieBody from './ZombieBody'
import SkeletonBody from './SkeletonBody'
import SkeletonKnight from './SkeletonKnight'
import GolemBody from './GolemBody'
import NewGolemBody from './NewGolemBody'
import TreeBody from './TreeBody'
import CactusBody from './CactusBody'
import PineBody from './PineBody'
import StumpBody from './StumpBody'
import VeinBody from './VeinBody'
import RockPileBody from './RockPileBody'
import ChestBody from './ChestBody'
import DragonBody from './DragonBody'
import WolfBody from './WolfBody'
import BigWolfBody from './BigWolfBody'
import SlimeBody from './SlimeBody'
import SlimeZombieBody from './SlimeZombieBody'
import CubeSlimeZombieBody from './CubeSlimeZombieBody'
import GhostBody from './GhostBody'
import {
  SKINS,
  SKELETON_SKIN,
  SKELETON_KNIGHT_SKIN,
  GOLEM_SKIN,
  NEW_GOLEM_SKIN,
  DRAGON_SKIN,
  WOLF_SKIN,
  BIG_WOLF_SKIN,
  SLIME_SKIN,
  SLIME_ZOMBIE_SKIN,
  CUBE_SLIME_ZOMBIE_SKIN,
  GHOST_SKIN,
  TREE_SKIN,
  CACTUS_SKIN,
  PINE_SKIN,
  STUMP_SKIN,
  IRON_VEIN_SKIN,
  GOLD_VEIN_SKIN,
  RUBBLE_SKIN,
  CAIRN_SKIN,
  BOULDER_SKIN,
  CHEST_SKIN,
} from './skins'

// Registry of selectable characters.
//
// There is ONE body (StandardBody) and a list of skins. Every character is
// that same body with a different palette and a few accessory pieces, so all
// of them share the same joints (LegL, KneeL, ArmL, ElbowL, Head...), the same
// ground lock and the same GLB export.
//
// Bodies that are not dressings of the recruit (like the skeleton) bring their
// own component but must keep the same joint names, otherwise the animations,
// the ground lock and the export would not find their parts.
//
// Each entry carries layout metadata so the scene can place models side by
// side in a single row, draw a selection ring at the feet and float a name tag
// above the head.
const SPACING = 2.6
export { SPACING }

const defs = SKINS.map((skin) => ({
  id: skin.id,
  name: skin.id,
  Component:
    skin.id === 'zombie' ? ZombieBody : skin.id.startsWith('recruit_female') ? FemaleBody : StandardBody,
  skin,
  // Every dressing of the recruit body can wear the plate harness (./armor.js).
  // The zombie is a corpse: the plate would hide all of its detail. A skin can
  // opt out explicitly (`armorable: false`) when the harness is not cut for its
  // build; the king is wider than the standard chest.
  armorable: skin.armorable ?? skin.id !== 'zombie',
  ringRadius: skin.ringRadius ?? 0.6,
  tagY: skin.tagY ?? 3.0,
  // Layout overrides for a body that is wider, taller or needs its own framing
  // (the giants, the props and now the king).
  slot: skin.slot,
  cam: skin.cam,
  // The 50 colour ways of the male and the 50 of the female are an export
  // sheet, not something to inspect in the workshop: keep them mounted (the
  // "Descargar 100 bases" batch needs their joints) but out of the row and the
  // selector. The plain `base` / `recruit_female` stay visible.
  hidden: /^(?:base|recruit_female)\d+$/.test(skin.id),
}))

const extraDefs = [
  {
    id: SKELETON_SKIN.id,
    name: SKELETON_SKIN.id,
    Component: SkeletonBody,
    skin: SKELETON_SKIN,
    ringRadius: 0.6,
    tagY: 3.5,
  },
  {
    id: SKELETON_KNIGHT_SKIN.id,
    name: SKELETON_KNIGHT_SKIN.id,
    Component: SkeletonKnight,
    skin: SKELETON_KNIGHT_SKIN,
    ringRadius: 0.7,
    tagY: 4.15,
  },
  {
    id: GOLEM_SKIN.id,
    name: GOLEM_SKIN.id,
    Component: GolemBody,
    skin: GOLEM_SKIN,
    ringRadius: 1.3,
    tagY: 5.9,
    // twice as wide as the others: his fists need room on both sides
    slot: 6.6,
    // the camera has to back off for a giant, or he is cropped
    cam: { dist: 10.3, y: 3.9, targetY: 2.85 },
    shadowHalf: 6.5,
  },
  {
    id: NEW_GOLEM_SKIN.id,
    name: NEW_GOLEM_SKIN.id,
    Component: NewGolemBody,
    skin: NEW_GOLEM_SKIN,
    // squatter than the old golem: the fists hang wide, so the ring has to grow
    ringRadius: 2.65,
    tagY: 4.9,
    slot: 7.4,
    cam: { dist: 9.8, y: 3.4, targetY: 2.35 },
    shadowHalf: 6.5,
  },
  {
    id: DRAGON_SKIN.id,
    name: DRAGON_SKIN.id,
    Component: DragonBody,
    skin: DRAGON_SKIN,
    ringRadius: 2.6,
    tagY: 7.2,
    // the biggest thing in the row: wings plus a long tail need the space
    slot: 10.4,
    cam: { dist: 14.5, y: 5.6, targetY: 3.3 },
    // its shadow is far wider than the ±5 frustum the characters use
    shadowHalf: 8.5,
  },
  {
    id: WOLF_SKIN.id,
    name: WOLF_SKIN.name,
    Component: WolfBody,
    skin: WOLF_SKIN,
    // Not a dressing of the recruit: the animator dispatches to wolfPose.js.
    rig: 'wolf',
    ringRadius: 0.9,
    tagY: 1.95,
    slot: 3.4,
    cam: { dist: 4.8, y: 1.5, targetY: 0.85 },
  },
  {
    id: BIG_WOLF_SKIN.id,
    name: 'Big Wolf',
    Component: BigWolfBody,
    skin: BIG_WOLF_SKIN,
    rig: 'wolf',
    ringRadius: 1.25,
    tagY: 2.25,
    slot: 4.5,
    cam: { dist: 6.2, y: 2.0, targetY: 1.0 },
    shadowHalf: 5.5,
  },
  {
    id: SLIME_SKIN.id,
    name: SLIME_SKIN.name,
    Component: SlimeBody,
    skin: SLIME_SKIN,
    rig: 'slime',
    ringRadius: 0.9,
    tagY: 2.18,
    slot: 3.4,
    cam: { dist: 5.2, y: 2.1, targetY: 1.0 },
  },
  {
    id: SLIME_ZOMBIE_SKIN.id,
    name: SLIME_ZOMBIE_SKIN.name,
    Component: SlimeZombieBody,
    skin: SLIME_ZOMBIE_SKIN,
    rig: 'slime',
    ringRadius: 1.95,
    tagY: 3.48,
    slot: 5.2,
    cam: { dist: 7.6, y: 2.75, targetY: 1.65 },
  },
  {
    id: CUBE_SLIME_ZOMBIE_SKIN.id,
    name: CUBE_SLIME_ZOMBIE_SKIN.name,
    Component: CubeSlimeZombieBody,
    skin: CUBE_SLIME_ZOMBIE_SKIN,
    rig: 'cubeSlime',
    ringRadius: 1.9,
    tagY: 3.05,
    slot: 5.3,
    cam: { dist: 7.0, y: 2.5, targetY: 1.45 },
  },
  {
    id: GHOST_SKIN.id,
    name: GHOST_SKIN.name,
    Component: GhostBody,
    skin: GHOST_SKIN,
    rig: 'ghost',
    ringRadius: 0.72,
    tagY: 1.75,
    slot: 3.0,
    cam: { dist: 4.7, y: 1.7, targetY: 0.85 },
  },
  {
    id: TREE_SKIN.id,
    name: TREE_SKIN.id,
    Component: TreeBody,
    skin: TREE_SKIN,
    staticProp: true,
    ringRadius: 1.35,
    tagY: 5.05,
    slot: 5.2,
    cam: { dist: 9.2, y: 3.2, targetY: 2.4 },
  },
  {
    id: CACTUS_SKIN.id,
    name: CACTUS_SKIN.id,
    Component: CactusBody,
    skin: CACTUS_SKIN,
    staticProp: true,
    ringRadius: 1.05,
    tagY: 3.55,
    slot: 3.4,
    cam: { dist: 6.4, y: 2.15, targetY: 1.55 },
  },
  {
    id: PINE_SKIN.id,
    name: PINE_SKIN.id,
    Component: PineBody,
    skin: PINE_SKIN,
    staticProp: true,
    ringRadius: 1.15,
    tagY: 6.85,
    slot: 4.0,
    cam: { dist: 11.2, y: 4.15, targetY: 3.15 },
  },
  {
    id: STUMP_SKIN.id,
    name: STUMP_SKIN.id,
    Component: StumpBody,
    skin: STUMP_SKIN,
    staticProp: true,
    ringRadius: 0.85,
    tagY: 1.55,
    slot: 3.2,
    cam: { dist: 5.2, y: 1.45, targetY: 0.7 },
  },
  {
    id: IRON_VEIN_SKIN.id,
    name: IRON_VEIN_SKIN.id,
    Component: VeinBody,
    skin: IRON_VEIN_SKIN,
    staticProp: true,
    ringRadius: 1.05,
    tagY: 1.85,
    slot: 3.5,
    cam: { dist: 5.6, y: 1.55, targetY: 0.75 },
  },
  {
    id: GOLD_VEIN_SKIN.id,
    name: GOLD_VEIN_SKIN.id,
    Component: VeinBody,
    skin: GOLD_VEIN_SKIN,
    staticProp: true,
    ringRadius: 1.05,
    tagY: 1.85,
    slot: 3.5,
    cam: { dist: 5.6, y: 1.55, targetY: 0.75 },
  },
  {
    id: CHEST_SKIN.id,
    name: CHEST_SKIN.id,
    Component: ChestBody,
    skin: CHEST_SKIN,
    staticProp: true,
    ringRadius: 1.0,
    tagY: 1.62,
    slot: 3.6,
    cam: { dist: 4.4, y: 1.35, targetY: 0.6 },
  },
  {
    id: RUBBLE_SKIN.id,
    name: RUBBLE_SKIN.id,
    Component: RockPileBody,
    skin: RUBBLE_SKIN,
    staticProp: true,
    ringRadius: 1.35,
    tagY: 1.6,
    slot: 4.4,
    cam: { dist: 6.6, y: 1.9, targetY: 0.7 },
  },
  {
    id: CAIRN_SKIN.id,
    name: CAIRN_SKIN.id,
    Component: RockPileBody,
    skin: CAIRN_SKIN,
    staticProp: true,
    ringRadius: 1.45,
    tagY: 2.15,
    slot: 4.8,
    cam: { dist: 7.0, y: 2.25, targetY: 0.95 },
  },
  {
    id: BOULDER_SKIN.id,
    name: BOULDER_SKIN.id,
    Component: RockPileBody,
    skin: BOULDER_SKIN,
    staticProp: true,
    ringRadius: 1.6,
    tagY: 2.15,
    slot: 5.2,
    cam: { dist: 7.6, y: 2.35, targetY: 0.95 },
  },
]

// Lays a list of characters out in a single centred row. Every character takes
// a slot (2.6 by default, more for the giants), so nobody overlaps. Hidden
// entries take no slot: they all stack on one point, invisible, only kept
// mounted so the batch export can find them.
export function layoutVariants(list) {
  const slots = list.map((d) => (d.hidden ? 0 : Math.max(SPACING, d.slot ?? SPACING)))
  const total = slots.reduce((sum, w) => sum + w, 0)
  let edge = -total / 2
  return list.map((d, i) => {
    const centre = edge + slots[i] / 2
    edge += slots[i]
    return { ...d, position: [centre, 0, 0] }
  })
}

export const variants = layoutVariants(
  [...defs, ...extraDefs].map((d) => ({ ...d, kind: 'procedural', name: d.id }))
)
