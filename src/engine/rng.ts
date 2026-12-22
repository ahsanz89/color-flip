/** Small seeded generator (mulberry32 step). The same seed always gives the same walk. */
export function nextSeed(seed: number): number {
  'worklet';
  return (seed + 0x6d2b79f5) >>> 0;
}
export function seedToFloat(seed: number): number {
  'worklet';
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
