// ===========================================================================
// Deterministic procedural noise (no dependencies).
//
// A tiny, seedable value-noise implementation with fractal (fBm) summation.
// Everything is pure and deterministic for a given seed, so a world can be
// regenerated exactly from its seed. Values are in [0, 1] for `noise2`, and
// signed in roughly [-1, 1] for `signed2`.
// ===========================================================================

// Mulberry32: small, fast, seedable PRNG. Returns a function producing [0,1).
export function makeRng(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A hash of an integer lattice point into [0,1). Deterministic per (seed, x, y).
function hash2(seed, x, y) {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 4294967296
}

const smoothstep = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t

// Value noise sampled at (x, y), returning [0, 1).
export function noise2(seed, x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = smoothstep(xf)
  const v = smoothstep(yf)
  const a = hash2(seed, xi, yi)
  const b = hash2(seed, xi + 1, yi)
  const c = hash2(seed, xi, yi + 1)
  const d = hash2(seed, xi + 1, yi + 1)
  return lerp(lerp(a, b, u), lerp(c, d, u), v)
}

// Signed value noise in roughly [-1, 1].
export function signed2(seed, x, y) {
  return noise2(seed, x, y) * 2 - 1
}

// Fractal Brownian motion: layered noise for natural terrain detail.
// Returns [0, 1).
export function fbm(seed, x, y, octaves = 5, lacunarity = 2, gain = 0.5) {
  let amp = 0.5
  let freq = 1
  let sum = 0
  let norm = 0
  for (let o = 0; o < octaves; o++) {
    sum += signed2(seed + o * 1013, x * freq, y * freq) * amp
    norm += amp
    amp *= gain
    freq *= lacunarity
  }
  return sum / norm * 0.5 + 0.5
}
