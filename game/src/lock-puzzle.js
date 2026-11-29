// The puzzle's rules, and nothing about time or pictures. The lock is a nest of rings, each with
// one moon-gate. A ring settles when its gate rests at place 0, under the star, and a settled ring
// stays settled. A silver thread ties every ring to the next one out: turning a ring nudges that
// outer neighbour one place too, the same way or the other way, until the neighbour settles. So
// the order you settle them in matters, any ring can always be turned, and there is no way to lose.
import { RING_COUNT, RING_STEPS } from './config.js';
import { randomWhole } from './seeded-random.js';

/** Turning a ring one place clockwise or anticlockwise. */
export const CLOCKWISE = 1;
export const ANTICLOCKWISE = -1;

function wrapPlace(place) {
  return ((place % RING_STEPS) + RING_STEPS) % RING_STEPS;
}

/**
 * A fresh, scrambled lock. Each ring starts two or more places from rest, and each thread pulls
 * its neighbour the same way (+1) or the opposite way (-1).
 */
export function createLock(random) {
  const rings = [];
  for (let index = 0; index < RING_COUNT; index += 1) {
    rings.push({
      place: wrapPlace(randomWhole(random, 2, RING_STEPS - 2)),
      settled: false,
      thread: index < RING_COUNT - 1 ? (random() < 0.5 ? 1 : -1) : 0,
    });
  }
  return { rings };
}

/**
 * Turn ring `index` one place in `direction`. Returns the moves made ({ index, direction } for the
 * ring and its threaded neighbour), or an empty list when that ring is already settled and resting.
 */
export function turnRing(lock, index, direction) {
  const ring = lock.rings[index];
  if (ring === undefined || ring.settled) return [];
  const moves = [{ index, direction }];
  ring.place = wrapPlace(ring.place + direction);
  const neighbour = lock.rings[index + 1];
  if (neighbour !== undefined && !neighbour.settled) {
    const pulled = direction * ring.thread;
    neighbour.place = wrapPlace(neighbour.place + pulled);
    moves.push({ index: index + 1, direction: pulled });
  }
  return moves;
}

/** Settle every ring whose gate now rests under the star; returns the indices newly settled. */
export function settleRestingRings(lock) {
  const settledNow = [];
  lock.rings.forEach((ring, index) => {
    if (!ring.settled && ring.place === 0) {
      ring.settled = true;
      settledNow.push(index);
    }
  });
  return settledNow;
}

export function countSettled(lock) {
  return lock.rings.filter((ring) => ring.settled).length;
}

export function isLockOpen(lock) {
  return lock.rings.every((ring) => ring.settled);
}

/** The gentlest way to bring ring `index` to rest: the shorter direction (ties go clockwise). */
export function directionToRest(lock, index) {
  const place = lock.rings[index].place;
  return place <= RING_STEPS / 2 ? ANTICLOCKWISE : CLOCKWISE;
}
