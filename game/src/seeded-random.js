// A small seeded random source (mulberry32), so a night's scramble and its sky of stars are the
// same every time for the same seed.

/** A function returning numbers in [0, 1), fixed by `seed`. */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from `low` to `high`, both included. */
export function randomWhole(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}
