// ===========================================================================
// SKINS — one body, many dressings.
//
// The project has a single rig (the Police Recruit body). Every character is
// the SAME body with a different palette plus a few accessory pieces, so the
// animations, the ground lock and the GLB export work for all of them.
//
// All designs are original chibi-voxel interpretations of the archetype they
// evoke. No copyrighted character design is reproduced.
// ===========================================================================

// Palette keys used by the body:
//   skin / skinShade   head + hands (+ bare torso)
//   hair / hairShade   hair, brows, accessory trim
//   shirt / shirtShade torso and upper arms
//   pants / pantsShade hips and legs
//   vest               chest piece (tactical vest / belly plate / overall bib)
//   boot / bootSole    boots
//   dark               eyes, mouth, thin trim lines
//   eyeWhite           eye whites
//   accent             badges, belt, emblem, visor
//   steel / steelShade / steelDark   plate harness (see ./armor.js)
//   trim               gold on the harness and the royal regalia (defaults to `accent`)
//   gem                jewels in the crown and the belt buckle (defaults to `accent`)
//
// Feature flags (all optional):
//   vest        draw the chest piece            (default true)
//   belt        belt colour: 'accent' or 'boot'   (default 'boot')
//   badge       draw the two small chest badges   (default true)
//   hair        'short' | 'long' | 'tied' | 'spiky' | 'tufts' | 'none'
//   mask        'web'  (full face mask with big lenses)
//   cowl        dark hood with pointed ears
//   helm        helmet with a visor
//   cap         cap with a brim
//   quills      spiky quills sticking out of the head
//   ears        big round ears
//   beard       short beard
//   longBeard   full beard down the chest (the wizard's)
//   moustache   moustache
//   cape        cape behind the body
//   royalCape   ermine collar, long cape, gold chain and medallion (the king's)
//   crown       open gold crown with points and gems
//   fat         heavy build: wider hips, chest, arms and legs plus a belly
//   scale       uniform scale of the whole body (the king is taller)
//   tie         shirt tie
//   tattoo      red stripe on the chest
//   kilt        leather skirt over the hips

// ===========================================================================
// BASE VARIANTS — the plain `base` body in 50 different colour ways.
//
// They are the SAME skin with a new shirt/pants/hair/skin set, so instead of
// 50 copy-pasted objects each entry only lists the colours that actually
// change and every shade colour is derived from its base colour.
//
// `n` is the number shown on the reference sheet, which is also the number in
// the id (`base1` ... `base50`), so the sheet and the selector line up.
// ===========================================================================

const SKIN_L = '#e0b183' // light skin
const SKIN_D = '#7a4b2a' // dark skin
const SKIN_F = '#e7b88c' // female light
const SKIN_M = '#c48a58' // medium
const HAIR_B = '#6b4a25' // brown hair
const HAIR_K = '#2a1c12' // near-black hair
const HAIR_Y = '#c9a227' // blond hair
const HAIR_R = '#8a2a1c' // auburn
const HAIR_C = '#c46a28' // copper
const HAIR_S = '#d4b07a' // sandy
const HAIR_G = '#6a6560' // grey

// Darken a #rrggbb colour by `k` (0..1). Used for every shade colour so a
// variant never has to spell them out by hand.
function shade(hex, k = 0.82) {
  const n = parseInt(hex.slice(1), 16)
  const c = (v) => Math.round(v * k).toString(16).padStart(2, '0')
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`
}

// One row of the sheet: only the colours that differ from the plain `base`.
function variant(n, { skin = SKIN_L, hair = HAIR_B, shirt, pants, ...rest }) {
  return {
    id: `base${n}`,
    name: `Base ${n}`,
    palette: {
      skin,
      skinShade: shade(skin, 0.86),
      hair,
      hairShade: shade(hair, 0.8),
      shirt,
      shirtShade: shade(shirt, 0.82),
      pants,
      pantsShade: shade(pants, 0.82),
      vest: '#ffffff',
      boot: '#1c1c1c',
      bootSole: '#0e0e0e',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#d8c15a',
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#d8c15a',
      ...rest,
    },
    features: { hair: 'short', vest: false, badge: false },
  }
}

// The reference sheet: 50 rows. Rows 13-22 and 32-36 were not on the sheet, so
// they are new combinations picked to sit in between their neighbours.
const BASE_VARIANTS = [
  variant(1, { shirt: '#2e5b32', pants: '#c3ab7d' }),
  variant(2, { skin: SKIN_D, hair: HAIR_K, shirt: '#c0392b', pants: '#26314f' }),
  variant(3, { shirt: '#2b6cb0', pants: '#1f2a44' }),
  variant(4, { skin: SKIN_D, hair: HAIR_K, shirt: '#d97706', pants: '#2b5f8f' }),
  variant(5, { shirt: '#e6c020', pants: '#6b7a2e' }),
  variant(6, { shirt: '#7b3fa0', pants: '#d4a017' }),
  variant(7, { shirt: '#5b9bd5', pants: '#d97706' }),
  variant(8, { skin: SKIN_D, hair: HAIR_K, shirt: '#e07b1f', pants: '#1f7a7a' }),
  variant(9, { hair: HAIR_Y, shirt: '#2f5a2f', pants: '#d9c020' }),
  variant(10, { shirt: '#e78fb3', pants: '#6b7a2e' }),
  variant(11, { shirt: '#b39ddb', pants: '#d4a017' }),
  variant(12, { shirt: '#7fd4c1', pants: '#9cc98a' }),
  variant(13, { shirt: '#2a9d8f', pants: '#e9d8a6' }),
  variant(14, { shirt: '#e76f51', pants: '#26314f' }),
  variant(15, { shirt: '#7ec8e3', pants: '#7a5230' }),
  variant(16, { shirt: '#8c2f39', pants: '#c3ab7d' }),
  variant(17, { shirt: '#a3c644', pants: '#3a3f45' }),
  variant(18, { shirt: '#40c4b0', pants: '#5a2a4a' }),
  variant(19, { shirt: '#d8c9a3', pants: '#2f5a3a' }),
  variant(20, { shirt: '#5a6b7a', pants: '#d97706' }),
  variant(21, { shirt: '#c2185b', pants: '#6b6b6b' }),
  variant(22, { shirt: '#67c2c2', pants: '#7a1f3d' }),
  variant(23, { shirt: '#7fd4c1', pants: '#c96f4a' }),
  variant(24, { shirt: '#ef8fb5', pants: '#c2185b' }),
  variant(25, { shirt: '#f0a08a', pants: '#6b7a2e' }),
  variant(26, { shirt: '#b5532a', pants: '#6b4a2f' }),
  variant(27, { shirt: '#ef9a8a', pants: '#6b7a2e' }),
  variant(28, { shirt: '#e88fa8', pants: '#c3ab7d' }),
  variant(29, { shirt: '#6f7a3a', pants: '#6b4a2f' }),
  variant(30, { shirt: '#4a4f55', pants: '#c3ab7d' }),
  variant(31, { shirt: '#b39ddb', pants: '#c3ab7d' }),
  variant(32, { shirt: '#26786f', pants: '#d9c9a0' }),
  variant(33, { shirt: '#a63a2a', pants: '#3a5a7a' }),
  variant(34, { shirt: '#f0d98a', pants: '#33373b' }),
  variant(35, { shirt: '#3aa676', pants: '#b5532a' }),
  variant(36, { shirt: '#3f3d8f', pants: '#6b7a2e' }),
  variant(37, { skin: SKIN_D, shirt: '#e0a088', pants: '#c3ab7d' }),
  variant(38, { shirt: '#7fd4c1', pants: '#1f7a7a' }),
  variant(39, { shirt: '#ef8fb5', pants: '#6b7a2e' }),
  variant(40, { shirt: '#2e5b32', pants: '#c3ab7d' }),
  variant(41, { skin: SKIN_D, hair: HAIR_K, shirt: '#2c4a7a', pants: '#b5532a' }),
  variant(42, { shirt: '#2b7fd0', pants: '#1f7a7a' }),
  variant(43, { shirt: '#d9a017', pants: '#1f7a7a' }),
  variant(44, { shirt: '#c0392b', pants: '#3a7a3a' }),
  variant(45, { shirt: '#2f5a2f', pants: '#b5332a' }),
  variant(46, { shirt: '#e08a6a', pants: '#c3ab7d' }),
  variant(47, { shirt: '#6b7a2e', pants: '#c3ab7d' }),
  variant(48, { shirt: '#3a3f45', pants: '#c3ab7d' }),
  variant(49, { shirt: '#6b7a6b', pants: '#c3ab7d' }),
  variant(50, { shirt: '#f2f2f2', pants: '#c3ab7d' }),
]

// Same sheet as the male `base` rows, but on FemaleBody with tied hair.
// Extra hair / skin mixes so the 50 are not a copy-paste of the men's palettes.
function femaleVariant(n, { skin = SKIN_F, hair = HAIR_B, shirt, pants, ...rest }) {
  return {
    id: `recruit_female${n}`,
    name: `recruit_female${n}`,
    palette: {
      skin,
      skinShade: shade(skin, 0.86),
      hair,
      hairShade: shade(hair, 0.8),
      shirt,
      shirtShade: shade(shirt, 0.82),
      pants,
      pantsShade: shade(pants, 0.82),
      vest: '#2a2a2e',
      boot: '#1c1c1c',
      bootSole: '#0e0e0e',
      dark: '#17130f',
      eyeWhite: '#f6f0e8',
      accent: '#d8c15a',
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#d8c15a',
      ...rest,
    },
    features: { hair: 'tied', vest: false, badge: false },
  }
}

const FEMALE_VARIANTS = [
  femaleVariant(1, { hair: HAIR_B, shirt: '#2e5b32', pants: '#c3ab7d' }),
  femaleVariant(2, { skin: SKIN_D, hair: HAIR_K, shirt: '#c0392b', pants: '#26314f' }),
  femaleVariant(3, { hair: HAIR_Y, shirt: '#2b6cb0', pants: '#1f2a44' }),
  femaleVariant(4, { skin: SKIN_D, hair: HAIR_K, shirt: '#d97706', pants: '#2b5f8f' }),
  femaleVariant(5, { hair: HAIR_C, shirt: '#e6c020', pants: '#6b7a2e' }),
  femaleVariant(6, { hair: HAIR_R, shirt: '#7b3fa0', pants: '#d4a017' }),
  femaleVariant(7, { hair: HAIR_S, shirt: '#5b9bd5', pants: '#d97706' }),
  femaleVariant(8, { skin: SKIN_D, hair: HAIR_K, shirt: '#e07b1f', pants: '#1f7a7a' }),
  femaleVariant(9, { hair: HAIR_Y, shirt: '#2f5a2f', pants: '#d9c020' }),
  femaleVariant(10, { hair: HAIR_R, shirt: '#e78fb3', pants: '#6b7a2e' }),
  femaleVariant(11, { hair: HAIR_B, shirt: '#b39ddb', pants: '#d4a017' }),
  femaleVariant(12, { hair: HAIR_S, shirt: '#7fd4c1', pants: '#9cc98a' }),
  femaleVariant(13, { skin: SKIN_M, hair: HAIR_K, shirt: '#2a9d8f', pants: '#e9d8a6' }),
  femaleVariant(14, { hair: HAIR_C, shirt: '#e76f51', pants: '#26314f' }),
  femaleVariant(15, { hair: HAIR_Y, shirt: '#7ec8e3', pants: '#7a5230' }),
  femaleVariant(16, { hair: HAIR_K, shirt: '#8c2f39', pants: '#c3ab7d' }),
  femaleVariant(17, { hair: HAIR_B, shirt: '#a3c644', pants: '#3a3f45' }),
  femaleVariant(18, { hair: HAIR_R, shirt: '#40c4b0', pants: '#5a2a4a' }),
  femaleVariant(19, { skin: SKIN_M, hair: HAIR_S, shirt: '#d8c9a3', pants: '#2f5a3a' }),
  femaleVariant(20, { hair: HAIR_G, shirt: '#5a6b7a', pants: '#d97706' }),
  femaleVariant(21, { hair: HAIR_K, shirt: '#c2185b', pants: '#6b6b6b' }),
  femaleVariant(22, { hair: HAIR_C, shirt: '#67c2c2', pants: '#7a1f3d' }),
  femaleVariant(23, { hair: HAIR_Y, shirt: '#7fd4c1', pants: '#c96f4a' }),
  femaleVariant(24, { hair: HAIR_R, shirt: '#ef8fb5', pants: '#c2185b' }),
  femaleVariant(25, { skin: SKIN_M, hair: HAIR_B, shirt: '#f0a08a', pants: '#6b7a2e' }),
  femaleVariant(26, { hair: HAIR_K, shirt: '#b5532a', pants: '#6b4a2f' }),
  femaleVariant(27, { hair: HAIR_S, shirt: '#ef9a8a', pants: '#6b7a2e' }),
  femaleVariant(28, { hair: HAIR_C, shirt: '#e88fa8', pants: '#c3ab7d' }),
  femaleVariant(29, { hair: HAIR_B, shirt: '#6f7a3a', pants: '#6b4a2f' }),
  femaleVariant(30, { hair: HAIR_G, shirt: '#4a4f55', pants: '#c3ab7d' }),
  femaleVariant(31, { hair: HAIR_Y, shirt: '#b39ddb', pants: '#c3ab7d' }),
  femaleVariant(32, { skin: SKIN_D, hair: HAIR_S, shirt: '#26786f', pants: '#d9c9a0' }),
  femaleVariant(33, { hair: HAIR_R, shirt: '#a63a2a', pants: '#3a5a7a' }),
  femaleVariant(34, { hair: HAIR_K, shirt: '#f0d98a', pants: '#33373b' }),
  femaleVariant(35, { hair: HAIR_C, shirt: '#3aa676', pants: '#b5532a' }),
  femaleVariant(36, { hair: HAIR_B, shirt: '#3f3d8f', pants: '#6b7a2e' }),
  femaleVariant(37, { skin: SKIN_D, hair: HAIR_Y, shirt: '#e0a088', pants: '#c3ab7d' }),
  femaleVariant(38, { hair: HAIR_S, shirt: '#7fd4c1', pants: '#1f7a7a' }),
  femaleVariant(39, { hair: HAIR_R, shirt: '#ef8fb5', pants: '#6b7a2e' }),
  femaleVariant(40, { hair: HAIR_B, shirt: '#2e5b32', pants: '#c3ab7d' }),
  femaleVariant(41, { skin: SKIN_D, hair: HAIR_K, shirt: '#2c4a7a', pants: '#b5532a' }),
  femaleVariant(42, { hair: HAIR_Y, shirt: '#2b7fd0', pants: '#1f7a7a' }),
  femaleVariant(43, { hair: HAIR_C, shirt: '#d9a017', pants: '#1f7a7a' }),
  femaleVariant(44, { hair: HAIR_K, shirt: '#c0392b', pants: '#3a7a3a' }),
  femaleVariant(45, { hair: HAIR_R, shirt: '#2f5a2f', pants: '#b5332a' }),
  femaleVariant(46, { skin: SKIN_M, hair: HAIR_S, shirt: '#e08a6a', pants: '#c3ab7d' }),
  femaleVariant(47, { hair: HAIR_G, shirt: '#6b7a2e', pants: '#c3ab7d' }),
  femaleVariant(48, { hair: HAIR_B, shirt: '#3a3f45', pants: '#c3ab7d' }),
  femaleVariant(49, { hair: HAIR_K, shirt: '#6b7a6b', pants: '#c3ab7d' }),
  femaleVariant(50, { hair: HAIR_Y, shirt: '#f2f2f2', pants: '#c3ab7d' }),
]

// Female Recruit — first in the list, uses FemaleBody
const FEMALE_RECRUIT = {
  id: 'recruit_female',
  name: 'Policía Mujer',
  palette: {
    skin: '#e7b88c',
    skinShade: '#d49f6e',
    hair: '#5a3a22',
    hairShade: '#3f2717',
    shirt: '#3a4d6b',
    shirtShade: '#2b3a52',
    pants: '#2b3448',
    pantsShade: '#202737',
    vest: '#2a2a2e',
    boot: '#1c1c1c',
    bootSole: '#0e0e0e',
    dark: '#17130f',
    eyeWhite: '#f6f0e8',
    accent: '#d8c15a',
    steel: '#aab6c6',
    steelShade: '#86929f',
    steelDark: '#5a6472',
    trim: '#d8c15a',
  },
  features: { hair: 'tied', vest: false, badge: false },
}

export const SKINS = [
  FEMALE_RECRUIT,
  ...FEMALE_VARIANTS,
  {
    id: 'recruit',
    name: 'Police Recruit',
    palette: {
      skin: '#e0b183',
      skinShade: '#c99263',
      hair: '#6b4a25',
      hairShade: '#523719',
      shirt: '#33405c',
      shirtShade: '#27324a',
      pants: '#2c3550',
      pantsShade: '#222a40',
      vest: '#2a2a2e',
      boot: '#1c1c1c',
      bootSole: '#0e0e0e',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#d8c15a',
      // The plate harness the recruit can equip (./armor.js): cool gunmetal
      // plates so the navy uniform still reads underneath, gold trim on top.
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#d8c15a',
    },
    features: { hair: 'short', vest: true },
  },

  {
    id: 'base',
    name: 'Base',
    palette: {
      skin: '#e0b183',
      skinShade: '#c99263',
      hair: '#6b4a25',
      hairShade: '#523719',
      shirt: '#3a5f3a',
      shirtShade: '#2f4d2f',
      pants: '#b9a07a',
      pantsShade: '#9c8662',
      vest: '#ffffff',
      boot: '#1c1c1c',
      bootSole: '#0e0e0e',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#d8c15a',
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#d8c15a',
    },
    features: { hair: 'short', vest: false, badge: false },
  },

  // The plain warrior: the same base body and the same simple shapes, dressed
  // as the default fighter of the island. A mail shirt under a leather
  // cuirass, leather skirt and a red sash: the gear a common soldier would
  // own, no heraldry and no plate. It is the skin the armour set is meant to
  // go over later.
  {
    id: 'warrior',
    name: 'Guerrero',
    palette: {
      skin: '#e0b183',
      skinShade: '#c99263',
      hair: '#4a2f18',
      hairShade: '#38220f',
      // mail: cool grey sleeves and shoulders
      shirt: '#9aa1ab',
      shirtShade: '#70767f',
      // leather trousers
      pants: '#5a4632',
      pantsShade: '#443424',
      // leather cuirass
      vest: '#7d4f2c',
      boot: '#2b2117',
      bootSole: '#191309',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      // the red sash and belt
      accent: '#a3242a',
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#d8c15a',
    },
    features: { hair: 'short', vest: true, badge: false, belt: 'accent' },
  },

  // The wizard: an old conjurer with long grey hair and a beard down to the
  // belt. Deep indigo robes with gold trim over a plum under-robe; no armour,
  // no heraldry, and any weapon the workshop puts in his hand.
  {
    id: 'wizard',
    name: 'Hechicero',
    palette: {
      skin: '#d9b78f',
      skinShade: '#bb9670',
      // canas: pale grey, almost white
      hair: '#d8d4c9',
      hairShade: '#9c968a',
      // indigo robe
      shirt: '#3b2f63',
      shirtShade: '#2b2249',
      pants: '#332a56',
      pantsShade: '#262043',
      // plum under-robe panel
      vest: '#4a3a78',
      boot: '#241d38',
      bootSole: '#14101f',
      dark: '#17131f',
      eyeWhite: '#f2ede4',
      // gold sash and trim
      accent: '#d9b24c',
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#d9b24c',
    },
    features: { hair: 'long', longBeard: true, vest: true, badge: false, belt: 'accent' },
  },

  // The king: a head taller than the recruit and a lot wider. The height is a
  // uniform scale on the body group (the rig, the animations, the ground lock
  // and the GLB export all keep working); the girth is real geometry (`fat`),
  // because the plate harness is cut for the standard chest and would sink
  // into a belly. Crimson robe, ermine and gold, and an open crown.
  {
    id: 'king',
    name: 'Rey',
    palette: {
      skin: '#e3b489',
      skinShade: '#c49067',
      hair: '#4b3521',
      hairShade: '#33230f',
      // crimson velvet robe
      shirt: '#8e1b2c',
      shirtShade: '#6d1122',
      pants: '#5b1420',
      pantsShade: '#450f19',
      // ermine (only used by the collar)
      vest: '#efe9da',
      boot: '#2a1c14',
      bootSole: '#19100b',
      dark: '#1a120e',
      eyeWhite: '#f2ede4',
      // gold: belt, chain, crown
      accent: '#d9b24c',
      steel: '#aab6c6',
      steelShade: '#86929f',
      steelDark: '#5a6472',
      trim: '#f2d27a',
      gem: '#b02a35',
    },
    features: {
      hair: 'short',
      vest: false,
      badge: false,
      belt: 'accent',
      beard: true,
      fat: true,
      scale: 1.18,
      crown: true,
      royalCape: true,
    },
    // The plate harness is cut for the standard chest: on the king it would
    // sink into the belly and hide the regalia, so he does not wear it.
    armorable: false,
    // Layout hints read by ./registry.js: he is wider than a recruit and his
    // crown sits above 4 units, so the ring, the tag and the camera follow.
    slot: 3.0,
    ringRadius: 0.82,
    tagY: 4.3,
    cam: { dist: 6.4, y: 2.2, targetY: 1.9 },
  },

  ...BASE_VARIANTS,

  {
    id: 'spider',
    name: 'Héroe Telaraña',
    palette: {
      skin: '#c0272d',
      skinShade: '#9a1c22',
      hair: '#c0272d',
      hairShade: '#9a1c22',
      shirt: '#c0272d',
      shirtShade: '#9a1c22',
      pants: '#1f3d7a',
      pantsShade: '#16305f',
      vest: '#c0272d',
      boot: '#c0272d',
      bootSole: '#9a1c22',
      dark: '#2a1010',
      eyeWhite: '#f2ede4',
      accent: '#2a1010',
    },
    features: { mask: 'web', hair: 'none', vest: true, badge: false },
  },

  {
    id: 'dad',
    name: 'Padre Amarillo',
    palette: {
      skin: '#f2c837',
      skinShade: '#d9ab21',
      hair: '#8a6a2a',
      hairShade: '#6b4a25',
      shirt: '#f4f1e8',
      shirtShade: '#ddd8ca',
      pants: '#3a5a9a',
      pantsShade: '#2c4680',
      vest: '#f4f1e8',
      boot: '#2a2a2a',
      bootSole: '#161616',
      dark: '#17130f',
      eyeWhite: '#ffffff',
      accent: '#f2c837',
    },
    features: { hair: 'tufts', vest: false, badge: false },
  },

  {
    id: 'ash',
    name: 'Guerrero de Ceniza',
    palette: {
      skin: '#cfc6bd',
      skinShade: '#b3a89d',
      hair: '#b3a89d',
      hairShade: '#8f7a48',
      shirt: '#cfc6bd',
      shirtShade: '#b3a89d',
      pants: '#6b4a2f',
      pantsShade: '#523719',
      vest: '#6b4a2f',
      boot: '#2a2622',
      bootSole: '#171412',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#a3242a',
    },
    features: { hair: 'none', vest: false, badge: false, beard: true, tattoo: true, kilt: true },
  },

  {
    id: 'fighter',
    name: 'Luchador Naranja',
    palette: {
      skin: '#f0c090',
      skinShade: '#d09a68',
      hair: '#1b1b22',
      hairShade: '#11111a',
      shirt: '#e8721c',
      shirtShade: '#c45e14',
      pants: '#e8721c',
      pantsShade: '#c45e14',
      vest: '#1f3d7a',
      boot: '#2b3a6b',
      bootSole: '#1b1b22',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#1f3d7a',
    },
    features: { hair: 'spiky', vest: false, badge: false, belt: 'accent' },
  },

  {
    id: 'vigilante',
    name: 'Vigilante Nocturno',
    palette: {
      skin: '#d8b48a',
      skinShade: '#b58f68',
      hair: '#1a1a1a',
      hairShade: '#101010',
      shirt: '#2b2f3a',
      shirtShade: '#1d2028',
      pants: '#23262f',
      pantsShade: '#171a20',
      vest: '#2b2f3a',
      boot: '#14161c',
      bootSole: '#0a0b0f',
      dark: '#0a0a0a',
      eyeWhite: '#f2ede4',
      accent: '#d8c15a',
    },
    features: { cowl: true, hair: 'none', vest: true, badge: false, belt: 'accent', cape: true },
  },

  {
    id: 'ogre',
    name: 'Ogro del Pantano',
    palette: {
      skin: '#6f9a4a',
      skinShade: '#58793a',
      hair: '#3a2a18',
      hairShade: '#2a1e10',
      shirt: '#d9d2c0',
      shirtShade: '#b8b09c',
      pants: '#4a3520',
      pantsShade: '#382714',
      vest: '#6b4a2f',
      boot: '#3a2a18',
      bootSole: '#2a1e10',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#6f9a4a',
    },
    features: { hair: 'none', vest: true, badge: false, ears: true },
  },

  {
    id: 'plumber',
    name: 'Fontanero de Gorra Roja',
    palette: {
      skin: '#f0b98a',
      skinShade: '#d1966a',
      hair: '#4a2f18',
      hairShade: '#38220f',
      shirt: '#e03a2f',
      shirtShade: '#b62a21',
      pants: '#1f4fa8',
      pantsShade: '#16357a',
      vest: '#1f4fa8',
      boot: '#6b4326',
      bootSole: '#4a2d18',
      dark: '#17130f',
      eyeWhite: '#ffffff',
      accent: '#d8c15a',
    },
    features: { cap: true, moustache: true, hair: 'none', vest: true, badge: true },
  },

  {
    id: 'speedster',
    name: 'Erizo Azul',
    palette: {
      skin: '#2a6fd6',
      skinShade: '#1f52a8',
      hair: '#2a6fd6',
      hairShade: '#1f52a8',
      shirt: '#2a6fd6',
      shirtShade: '#1f52a8',
      pants: '#2a6fd6',
      pantsShade: '#1f52a8',
      vest: '#f0d0a0',
      boot: '#e03a2f',
      bootSole: '#b02a21',
      dark: '#17130f',
      eyeWhite: '#ffffff',
      accent: '#e8e8e8',
    },
    features: { quills: true, hair: 'none', vest: true, badge: false },
  },

  {
    id: 'sergeant',
    name: 'Sargento Verde',
    palette: {
      skin: '#4a5a34',
      skinShade: '#3a4828',
      hair: '#3a4828',
      hairShade: '#2a351c',
      shirt: '#55663c',
      shirtShade: '#43522f',
      pants: '#3f4d2c',
      pantsShade: '#33401f',
      vest: '#4a5a34',
      boot: '#26261f',
      bootSole: '#17170f',
      dark: '#17130f',
      eyeWhite: '#cfe3ff',
      accent: '#d8a83c',
    },
    features: { helm: true, hair: 'none', vest: true, badge: false },
  },

  {
    id: 'enforcer',
    name: 'Matón de Traje Negro',
    palette: {
      skin: '#d8b48a',
      skinShade: '#b58f68',
      hair: '#241c14',
      hairShade: '#140f0a',
      shirt: '#f0f0f0',
      shirtShade: '#d8d8d8',
      pants: '#16161a',
      pantsShade: '#0e0e12',
      vest: '#16161a',
      boot: '#101012',
      bootSole: '#0a0a0c',
      dark: '#17130f',
      eyeWhite: '#f2ede4',
      accent: '#101012',
    },
    features: { hair: 'short', vest: true, badge: false, beard: true, tie: true },
  },

  {
    id: 'zombie',
    name: 'Zombie',
    palette: {
      skin: '#93a06b',
      skinShade: '#75825a',
      skinDark: '#59663f',
      skinLite: '#aab884',
      hair: '#2b2519',
      hairShade: '#1a1610',
      shirt: '#6b6247',
      shirtShade: '#4d4732',
      pants: '#3b352b',
      pantsShade: '#28241c',
      vest: '#3a3a22',
      boot: '#1a150f',
      bootSole: '#0f0b08',
      dark: '#120d0a',
      eyeWhite: '#d9d3b0',
      accent: '#7a2013',
      wound: '#551710',
      blood: '#5e1209',
      bone: '#d6cbaa',
      boneShade: '#ab9f7d',
      tooth: '#e6dcbe',
    },
    features: { hair: 'none', vest: false, badge: false, zombie: true },
  },
]

export const DEFAULT_SKIN = SKINS[0]

// The skeleton is NOT a dressing of the recruit: it is a different body, so
// its palette lives apart from the SKINS list above.
//
// Palette keys used by the skeleton body:
//   bone      skull, long bones, ribs, teeth
//   boneShade jaw, vertebrae, joints, pelvis wings
//   boneDark  recessed bone (orbital plates, crevices) — fake ambient occlusion
//   dark      eye sockets and nasal cavity
//   enamel    teeth: glossier and brighter than the bone around them
//   glow      eye light inside the sockets (emissive)
//   steel / steelShade / steelDark  armour plates (knights only)
//   trim      gold trim on the armour
export const SKELETON_SKIN = {
  id: 'skeleton',
  name: 'Esqueleto',
  palette: {
    bone: '#efe6d0',
    boneShade: '#cdc0a4',
    boneDark: '#a2957a',
    dark: '#191410',
    enamel: '#f7f2e4',
    glow: '#ff2f16',
    steel: '#b6ada0',
    steelShade: '#8b8276',
    steelDark: '#5a534a',
    trim: '#b0703f',
  },
}

// A bigger, armoured copy of the skeleton: same bones and same rig, plus the
// helmet and the plates. Its bone is a touch greyer, the way old armour dulls
// the bone around it.
export const SKELETON_KNIGHT_SKIN = {
  id: 'skeleton-knight',
  name: 'Caballero Esqueleto',
  palette: {
    bone: '#e9dfc7',
    boneShade: '#c6b99c',
    boneDark: '#9a8d72',
    dark: '#15110e',
    enamel: '#f4eedf',
    glow: '#ff3a1e',
    steel: '#b6ada0',
    steelShade: '#8b8276',
    steelDark: '#5a534a',
    trim: '#b0703f',
  },
}

// The stone golem: a giant, so it brings its own body (./GolemBody.jsx) but the
// same rig. Palette keys:
//   stone / stoneShade / stoneDark   the rock, in three greys
//   moss / mossShade                 moss growing on the top surfaces
//   dark                             cracks, mouth, gaps between plates
//   glow                             the eyes (emissive)
export const GOLEM_SKIN = {
  id: 'golem',
  name: 'Golem de Piedra',
  palette: {
    stone: '#8f918c',
    stoneShade: '#767872',
    stoneDark: '#575952',
    moss: '#5f6b3f',
    mossShade: '#4b5532',
    dark: '#22241f',
    glow: '#ffb347',
  },
}

// The new golem: a second stone giant, squatter and wider (./NewGolemBody.jsx).
// Same rig as the old one, but cooler granite with a warmer core in the eyes:
//   stone / stoneShade / stoneDark   the rock, in three greys
//   moss / mossShade                 moss growing on the sky-facing blocks
//   dark                             grooves, cracks, mouth
//   dirt                             grime packed around the soles and fists
//   glow                             the eyes (emissive)
export const NEW_GOLEM_SKIN = {
  id: 'new_golem',
  name: 'Golem Voxel',
  palette: {
    stone: '#8b8b85',
    stoneShade: '#6e6e68',
    stoneDark: '#4a4a45',
    moss: '#5b6a3d',
    mossShade: '#45512e',
    dark: '#1b1d19',
    dirt: '#5c574b',
    glow: '#ffc15a',
  },
}

// The dragon: a giant quadruped, so it brings its own body (./DragonBody.jsx)
// with the humanoid joints remapped onto four legs. Smaug's colours: a hide of
// dark copper scales, a bronze belly, bone horns and ember eyes. Palette keys:
//   scale / scaleShade / scaleDark   hide, in three tones (darkest = spines)
//   belly / bellyShade               throat and belly plates
//   horn / claw                      horns, fangs, claws and the tail blade
//   membrane / membraneShade         wing membranes
//   dark                             mouth interior, nostrils
//   eye / glow                       the eyes and the embers in the mouth
export const DRAGON_SKIN = {
  id: 'dragon',
  name: 'Dragón',
  palette: {
    scale: '#63331f',
    scaleShade: '#46200f',
    scaleDark: '#28100a',
    belly: '#a07b41',
    bellyShade: '#75562b',
    horn: '#9c8560',
    claw: '#e7dcbc',
    membrane: '#7d2a1b',
    membraneShade: '#561a10',
    dark: '#120705',
    eye: '#2a0d05',
    glow: '#ff8a1e',
  },
}

// A quadruped, not a dressing of the recruit (see models/WolfBody.jsx). The
// body is a wolf built on its own four-leg rig, so this palette only has to
// describe fur and the face. Palette keys:
//   fur / furShade / furDark      back, flanks and saddle
//   belly / bellyShade            chest, underside, muzzle and inner ears
//   leg / legShade                lower legs and paws
//   nose / claw                   nose leather and claws
//   mouth / tongue                mouth cavity and tongue
//   eye                           iris (it also glows a hair, so it reads at
//                                 workshop distance)
export const SLIME_ZOMBIE_SKIN = {
  id: 'slime_zombie',
  name: 'Slime Zombie',
  palette: {
    body: '#79DC43',
    bodyLight: '#B0F46A',
    bodyDark: '#477D2C',
    rotten: '#71813B',
    rottenDark: '#34452B',
    eye: '#D7ED4A',
  },
}

export const CUBE_SLIME_ZOMBIE_SKIN = {
  id: 'cube_slime_zombie',
  name: 'Cube Slime Zombie',
  palette: {
    body: '#83D52B',
    bodyLight: '#A1E83B',
    bodyMid: '#65AA25',
    bodyDark: '#355D20',
    eye: '#F6FF24',
    tongue: '#E85D47',
    pants: '#44302C',
  },
}

export const SLIME_SKIN = {
  id: 'slime',
  name: 'Slime',
  palette: {
    body: '#527b35',
    bodyLight: '#89a94c',
    puddle: '#263d20',
    eye: '#ffe14a',
    mouth: '#080b07',
    tongue: '#b52e45',
    cheek: '#63343a',
  },
}

export const GHOST_SKIN = {
  id: 'ghost',
  name: 'Ghost',
  palette: {
    body: '#b9e5ed',
    glow: '#39d9ff',
    eye: '#00efff',
    eyeSocket: '#101923',
  },
}

export const WOLF_SKIN = {
  id: 'wolf',
  name: 'Lobo',
  palette: {
    fur: '#6d727c',
    furShade: '#4c515a',
    furDark: '#33373f',
    belly: '#c6c0b0',
    bellyShade: '#a29a88',
    leg: '#3f434b',
    legShade: '#2b2e35',
    nose: '#14161a',
    claw: '#1d2025',
    mouth: '#2a1518',
    tongue: '#a34a4a',
    eye: '#e2a52b',
  },
}

// Heavier palette variant used by the Big Wolf elite enemy.
export const BIG_WOLF_SKIN = {
  ...WOLF_SKIN,
  id: 'big_wolf',
  name: 'Big Wolf',
  palette: {
    ...WOLF_SKIN.palette,
    fur: '#55545a',
    furShade: '#39383f',
    furDark: '#25242a',
    belly: '#b6aa9b',
    bellyShade: '#918477',
    leg: '#34333a',
    legShade: '#242329',
    eye: '#ff9b32',
  },
}

// A selectable prop, not a dressing of the recruit. Palette keys:
//   bark / barkShade / barkDark   trunk, roots, branches
//   leaf / leafLite / leafShade   canopy blobs
//   moss                          moss on the roots
//   fruit                         a few apples in the canopy
export const TREE_SKIN = {
  id: 'oak',
  name: 'Roble',
  palette: {
    bark: '#6a4128',
    barkShade: '#4a2c18',
    barkDark: '#2e1a0e',
    leaf: '#3a8f3f',
    leafLite: '#6ec45a',
    leafShade: '#245628',
    moss: '#5a7a32',
    fruit: '#c43a2a',
  },
}

export const CACTUS_SKIN = {
  id: 'cactus',
  name: 'Cactus',
  palette: {
    cactus: '#3d8f4a',
    cactusShade: '#2a6b34',
    cactusLite: '#6bb85a',
    flower: '#e85a9a',
    flowerCenter: '#f2d24a',
  },
}

export const PINE_SKIN = {
  id: 'pine',
  name: 'Pino',
  palette: {
    bark: '#5a3a24',
    barkShade: '#3e2618',
    barkDark: '#24160e',
    needle: '#1f6a38',
    needleLite: '#4aa85a',
    needleShade: '#144826',
  },
}

export const STUMP_SKIN = {
  id: 'stump',
  name: 'Tocón',
  palette: {
    bark: '#5a4634',
    barkShade: '#3f3124',
    barkDark: '#241a12',
    sap: '#c4a06a',
    heart: '#6b4a28',
    lichen: '#6a6b4a',
  },
}

export const IRON_VEIN_SKIN = {
  id: 'vein_iron',
  name: 'Veta de hierro',
  palette: {
    stone: '#7a766e',
    stoneShade: '#5c594f',
    stoneDark: '#3a3832',
    ore: '#8a919c',
    oreLite: '#e6ecf4',
    oreDark: '#22262c',
    oreGlow: '#aebcd2',
    oreGlowStrength: 0.04,
    metalness: 0.8,
    oreRoughness: 0.18,
  },
}

export const GOLD_VEIN_SKIN = {
  id: 'vein_gold',
  name: 'Veta de oro',
  palette: {
    stone: '#8a7f6e',
    stoneShade: '#6a5f50',
    stoneDark: '#3f382e',
    ore: '#e2a30a',
    oreLite: '#ffd75e',
    oreDark: '#2f1e04',
    oreGlow: '#ffcb3a',
    oreGlowStrength: 0.06,
    metalness: 0.85,
    oreRoughness: 0.14,
  },
}

export const RUBBLE_SKIN = {
  id: 'rocks_rubble',
  name: 'Escombros de templo',
  palette: {
    stone: '#b8ad97',
    stoneShade: '#8b8170',
    stoneDark: '#4b4538',
  },
}

export const CAIRN_SKIN = {
  id: 'rocks_cairn',
  name: 'Muro derruido',
  palette: {
    stone: '#b9ae99',
    stoneShade: '#8d8371',
    stoneDark: '#4d4739',
    moss: '#5f6a3a',
  },
}

export const BOULDER_SKIN = {
  id: 'rocks_boulders',
  name: 'Bloques de templo',
  palette: {
    stone: '#b2a792',
    stoneShade: '#877d6b',
    stoneDark: '#4a4437',
    moss: '#586237',
  },
}

export const CHEST_SKIN = {
  id: 'chest_arcane',
  name: 'Cofre arcano',
  palette: {
    wood: '#5a3a24',
    woodDark: '#2b190f',
    woodLite: '#7c5434',
    iron: '#4b525b',
    ironShade: '#23282e',
    gold: '#e0ac33',
    goldShade: '#8a5f10',
    glow: '#6fe3ff',
  },
}