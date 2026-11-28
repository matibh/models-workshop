// three.js only refreshes a directional light's shadow projection matrix when
// updateProjectionMatrix() is called explicitly. R3F's `shadow-camera-*` props
// change the numbers on the camera but never call it, so the shadow frustum
// silently stayed at the three.js default (±5 units, near 0.5, far 500).
// That mismatch is what made the shadows crawl and flicker: the map covered a
// huge depth range with a tiny footprint.
export function applyShadowFrustum(light, { left, right, top, bottom, near, far }) {
  if (!light) return
  const cam = light.shadow.camera
  cam.left = left
  cam.right = right
  cam.top = top
  cam.bottom = bottom
  cam.near = near
  cam.far = far
  cam.updateProjectionMatrix()
}
