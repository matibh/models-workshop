import SkeletonBody from './SkeletonBody'

// The armoured skeleton: the very same bones and rig, a head taller, wearing
// the helmet and the plates. It is a copy of SkeletonBody so every animation,
// the ground lock and the GLB export keep working without a special case.
export default function SkeletonKnight(props) {
  return <SkeletonBody {...props} bulk={1.12} armor />
}
