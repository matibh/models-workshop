// ===========================================================================
// Bow dimensions shared by the model and the animation.
//
// The mesh (./Bow.jsx) and the pose evaluator (../anim/pose.js) must agree on
// where the string anchors and the nock sit, or the drawn string will peel off
// the limbs. Keeping the numbers in one plain module means the geometry and the
// clip can never drift apart.
//
// Bow-local frame: grip at the origin, limbs along ±Y, string at -Z, arrow
// leaves towards +Z.
// ===========================================================================

// Height of the string anchors (the limb tips).
export const BOW_TIP_Y = 0.52
// Z of the string plane at brace (the rest nock).
export const BOW_STRING_Z = -0.125
// Sideways offset of the arrow: the shaft passes beside the riser and the fist
// instead of through them. The string converges from the centred tips onto it.
export const BOW_ARROW_X = 0.09
// Rest (brace) nock, where the arrow sits before the clip draws it.
export const BOW_REST_NOCK = [BOW_ARROW_X, 0, BOW_STRING_Z]
