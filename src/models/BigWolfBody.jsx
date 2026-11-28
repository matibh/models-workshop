import WolfBody from './WolfBody'

// Elite wolf variant: wider barrel, heavier shoulders and a more imposing silhouette.
export default function BigWolfBody({ position = [0, 0, 0], skin }) {
  return <WolfBody position={position} skin={skin} scale={[1.38, 1.12, 1.28]} />
}
