// Seeded random numbers (mulberry32), so the engine stays pure and saves replay identically.

export function nextRandom(seed: number): [value: number, nextSeed: number] {
  const nextSeed = (seed + 0x6d2b79f5) | 0;
  let t = nextSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, nextSeed >>> 0];
}

/** Random number in [min, max). */
export function randomRange(seed: number, min: number, max: number): [number, number] {
  const [v, next] = nextRandom(seed);
  return [min + v * (max - min), next];
}
