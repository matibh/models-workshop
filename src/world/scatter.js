// ===========================================================================
// Procedural prop scatter.
//
// Places rocks and trees on the island. Positions come from a seeded RNG so a
// world always regenerates the same props, and each prop is snapped to the
// terrain height and only kept on dry land (above sea level) and off steep
// slopes so nothing floats or sinks. Returns plain data + an obstacle list for
// the player's collision pass.
// ===========================================================================
import { makeRng } from './noise.js'
import { heightAt, SEA_LEVEL, WORLD_SIZE } from './terrain.js'

function slopeAt(world, x, z, step) {
  const hx = heightAt(world, x + step, z) - heightAt(world, x - step, z)
  const hz = heightAt(world, x, z + step) - heightAt(world, x, z - step)
  return Math.hypot(hx, hz) / (2 * step)
}

export function scatterProps(world, { rocks = 900, trees = 1800 } = {}) {
  const rng = makeRng(world.seed ^ 0x9e3779b9)
  const half = WORLD_SIZE / 2
  const propList = []
  const obstacles = []
  const step = 6

  const place = (kind, count, minH, maxH, minSlope, maxSlope, radius) => {
    let tries = 0
    let placed = 0
    while (placed < count && tries < count * 40) {
      tries++
      const x = (rng() * 2 - 1) * half
      const z = (rng() * 2 - 1) * half
      const h = heightAt(world, x, z)
      if (h < minH || h > maxH) continue
      const s = slopeAt(world, x, z, step)
      if (s < minSlope || s > maxSlope) continue
      const scale = radius.scale[0] + rng() * (radius.scale[1] - radius.scale[0])
      const rot = rng() * Math.PI * 2
      propList.push({ kind, x, y: h, z, scale, rot, seed: (rng() * 1e9) | 0 })
      obstacles.push({ x, z, r: radius.collide * scale })
      placed++
    }
  }

  // Rocks: anywhere on land, including slopes and high ground.
  place('rock', rocks, SEA_LEVEL + 0.4, 40, 0, 1.4, { scale: [0.5, 1.6], collide: 0.7 })
  // Trees: low/mid elevation, gentle ground only (they'd look wrong on cliffs).
  place('tree', trees, SEA_LEVEL + 1.0, 14, 0, 0.5, { scale: [0.7, 1.5], collide: 0.5 })

  return { props: propList, obstacles }
}
