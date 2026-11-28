import Sword from './Sword'
import Axe from './Axe'
import Bow from './Bow'
import Rifle from './Rifle'
import Railgun from './Railgun'
import {
  useWeapon,
  WEAPON_SOCKET_POS,
  WEAPON_SOCKET_ROT,
  BOW_SOCKET_POS,
  BOW_SOCKET_ROT,
} from './weapon'

// Mounts the equipped prop in the hand that owns it:
//   * right hand (side "R") — sword / axe / rifle / railgun, at the sword socket;
//   * left hand  (side "L") — bow, at the mirrored socket.
// A hand with nothing for it renders nothing, so "sword" leaves the left hand
// empty and "bow" leaves the right hand free to draw the string. The rifle and
// the railgun are two-handed props: they hang from the right fist, and the pose
// evaluator solves both arms onto them every frame (see ../anim/pose.js).
export default function WeaponMount({ side = 'R' }) {
  const weapon = useWeapon()
  if (side === 'L') {
    if (weapon !== 'bow') return null
    return <Bow position={BOW_SOCKET_POS} rotation={BOW_SOCKET_ROT} />
  }
  if (weapon === 'm4') return <Rifle position={WEAPON_SOCKET_POS} />
  if (weapon === 'railgun') return <Railgun position={WEAPON_SOCKET_POS} />
  if (weapon !== 'sword' && weapon !== 'axe') return null
  const Shell = weapon === 'axe' ? Axe : Sword
  return <Shell position={WEAPON_SOCKET_POS} rotation={WEAPON_SOCKET_ROT} />
}
