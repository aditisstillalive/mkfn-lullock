// How the rings are seen to move: each turn glides from one place to the next over TURN_SECONDS,
// easing in and out like a heavy, oiled dial, so nothing ever snaps or jumps.
import { TURN_SECONDS } from './config.js';

/** A soft start and a soft stop (0..1 in, 0..1 out). */
export function easeInOutSine(progress) {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)));
}

/** One motion record per ring, starting where the lock's rings rest. */
export function createRingMotion(lock) {
  return lock.rings.map((ring) => ({ shown: ring.place, from: ring.place, to: ring.place, elapsed: TURN_SECONDS }));
}

/** Begin gliding each moved ring one place onward (moves come from turnRing). */
export function startTurns(motion, moves) {
  for (const move of moves) {
    const ring = motion[move.index];
    ring.from = ring.shown;
    ring.to = ring.to + move.direction;
    ring.elapsed = 0;
  }
}

export function isAnyRingTurning(motion) {
  return motion.some((ring) => ring.elapsed < TURN_SECONDS);
}

/** Advance every glide by `seconds`; returns the indices of rings that arrived this step. */
export function stepRingMotion(motion, seconds) {
  const arrived = [];
  motion.forEach((ring, index) => {
    if (ring.elapsed >= TURN_SECONDS) return;
    ring.elapsed = Math.min(TURN_SECONDS, ring.elapsed + seconds);
    ring.shown = ring.from + (ring.to - ring.from) * easeInOutSine(ring.elapsed / TURN_SECONDS);
    if (ring.elapsed >= TURN_SECONDS) arrived.push(index);
  });
  return arrived;
}
