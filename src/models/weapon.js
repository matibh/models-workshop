import { createContext, useContext } from 'react'

// Weapon equip state lives in React context so the character model can read
// it and mount the right prop into its hand socket without threading props
// through the registry.
export const WeaponContext = createContext('sword')

export function useWeapon() {
  return useContext(WeaponContext)
}

// Local offset of the weapon inside the right-hand socket (relative to the
// elbow pivot's hand position). Tuned so the grip sits in the fist.
export const WEAPON_SOCKET_POS = [0.04, -0.34, 0.16]
export const WEAPON_SOCKET_ROT = [1.55, 0, 0]

// The bow lives in the LEFT hand, so its socket is the mirror of the sword's.
// The pose evaluator re-orients the bow every frame (a bow has to stay upright
// even when the arm cocks), so these values only place it for the first frame
// and for the exported rest pose.
export const BOW_SOCKET_POS = [-0.04, -0.34, 0.16]
export const BOW_SOCKET_ROT = [1.55, 0, 0]
