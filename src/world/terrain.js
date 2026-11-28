// ===========================================================================
// Procedural island generator.
//
// Builds a heightfield on a square grid. The island is guaranteed to be fully
// surrounded by ocean: height is shaped by a radial falloff from the centre so
// the edges always drop below sea level, while fractal noise adds beaches,
// rolling hills and mountains. Every seed yields a different shape, elevation
// and terrain distribution. The same module exposes `heightAt` so the player
// physics can query the ground under any (x, z).
// ===========================================================================
import { fbm, makeRng } from './noise.js'

export const WORLD_SIZE = 900 // full width/depth of the playable area (world units)
export const SEA_LEVEL = 0 // sea sits at y = 0; land rises above it

// Reference size the noise frequencies were tuned at. Terrain detail is scaled
// by WORLD_SIZE / REF so the island looks the same regardless of world size
// (only bigger).
const REF = 220
const SCALE = WORLD_SIZE / REF

// Shape parameters that get randomised per seed.
export function makeWorld(seed) {
  const rng = makeRng(seed)

  // Per-world random tuning so regenerations feel distinct but stay playable.
  const params = {
    seed,
    // Island radius as a fraction of half the world; a bit of jitter avoids
    // perfectly round islands.
    baseRadius: 0.5 + rng() * 0.16, // 0.50 .. 0.66 of half-size
    // How strongly the coastline wobbles (lobed shapes).
    coastWobble: 0.10 + rng() * 0.14,
    coastFreq: 1.6 + rng() * 2.4,
    // Terrain amplitude and roughness.
    maxHeight: 16 + rng() * 14, // mountain peak height above sea level
    hilliness: 2.2 + rng() * 2.6,
    roughness: 3.5 + rng() * 3.0, // fractal frequency of the land
    // Water depth shaping near the shore (in normalised radial units, so it is
    // already size-independent).
    shoreFalloff: 1.5 + rng() * 1.8,
    // A vertical bias: some islands start higher/rockier.
    bias: (rng() - 0.5) * 0.08,
  }

  return params
}

// Normalised radial coordinate: 0 at centre, ~1 at the nominal coastline.
// Uses the max of |x|,|z| blended with the radius so the island is a rounded
// blob rather than a diamond.
function radial(x, z) {
  const half = WORLD_SIZE / 2
  const nx = x / half
  const nz = z / half
  const r = Math.sqrt(nx * nx + nz * nz)
  const box = Math.max(Math.abs(nx), Math.abs(nz))
  return r * 0.7 + box * 0.3
}

// Signed height (y) at a world position. > 0 is land, < 0 is seabed.
export function heightAt(world, x, z) {
  const p = world

  // Normalised radial coordinate: 0 at centre, 1 at the nominal coastline.
  const r = radial(x, z)

  // Coastline wobble: modulate the radius with low-frequency angular noise so
  // the shore is lobed rather than a perfect circle.
  const ang = Math.atan2(z, x)
  const wobble =
    fbm(p.seed + 7717, Math.cos(ang) * p.coastFreq + 10, Math.sin(ang) * p.coastFreq + 10, 3) * 2 - 1
  const radius = p.baseRadius + wobble * p.coastWobble

  // `t` > 0 inside the island, < 0 out at sea. Convert to an island mask that
  // stays ~1 across the interior and falls gently to 0 across the shore band.
  const t = (radius - r) / p.shoreFalloff
  const inland = Math.max(0, Math.min(1, t)) // 0 at shore -> 1 well inland
  const shoreMask = t <= 0 ? Math.max(-1, t) : inland * inland * (3 - 2 * inland)

  // Base landmass height: a gentle dome so beaches slope up toward the interior.
  const dome = inland * (4 + p.maxHeight * 0.35)

  // Fractal detail scaled by how far inland we are, so beaches stay smooth and
  // mountains only form well inside the island. Frequencies are divided by
  // SCALE so detail density is independent of world size.
  const n = fbm(p.seed + 101, (x * 0.02 * p.roughness) / SCALE, (z * 0.02 * p.roughness) / SCALE, 5)
  const hills = (n - 0.5) * p.hilliness * inland

  // Ridged noise adds sharp mountain crests inland.
  const ridgeRaw = fbm(p.seed + 555, (x * 0.012 * p.roughness) / SCALE, (z * 0.012 * p.roughness) / SCALE, 4)
  const ridge = Math.pow(1 - Math.abs(ridgeRaw * 2 - 1), 2)
  const mountains = ridge * p.maxHeight * Math.pow(inland, 1.6)

  // Assemble. Out at sea (t < 0) everything collapses to a descending sea floor
  // so the island is always fully surrounded by water.
  const h = dome + hills + mountains + p.bias * inland + shoreMask * 9 - 1.2
  return h
}

// Convenience: is a point on dry land?
export function isLand(world, x, z) {
  return heightAt(world, x, z) > SEA_LEVEL
}
