// The one session, from lamp-lit start to goodnight: the lock is turned and settled, it opens, three
// slow breaths are taken, and the night says goodnight. It also keeps the dusk, the single number
// (0 bright, 1 dark) that the light and the lullaby both follow, gliding toward its target so it
// never jumps.
import {
  BREATH_COUNT, BREATH_HOLD_SECONDS, BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_REST_SECONDS,
  DUSK_FROM_MINUTES, DUSK_GLIDE_SECONDS, DUSK_MINUTES_CAP, DUSK_MOST_PER_SECOND, DUSK_PER_SETTLED_RING, OPENING_SECONDS,
  RING_COUNT, SETTLE_GLOW_SECONDS,
} from './config.js';
import { countSettled, createLock, isLockOpen, settleRestingRings, turnRing } from './lock-puzzle.js';
import { createRingMotion, isAnyRingTurning, startTurns, stepRingMotion } from './ring-motion.js';
import { createSeededRandom } from './seeded-random.js';

export const PHASE_TURNING = 'turning';
export const PHASE_OPENING = 'opening';
export const PHASE_BREATHING = 'breathing';
export const PHASE_GOODNIGHT = 'goodnight';

const BREATH_SECONDS = BREATH_IN_SECONDS + BREATH_HOLD_SECONDS + BREATH_OUT_SECONDS + BREATH_REST_SECONDS;
export const BREATHING_SECONDS = BREATH_SECONDS * BREATH_COUNT;

/**
 * A fresh night. `startDusk` carries the last night's darkness over when another night begins
 * straight after goodnight, so the room brightens slowly instead of flashing back to the start.
 */
export function createSession(seed, startDusk = 0) {
  const lock = createLock(createSeededRandom(seed));
  return {
    seed,
    lock,
    motion: createRingMotion(lock),
    phase: PHASE_TURNING,
    clock: 0,
    phaseClock: 0,
    dusk: startDusk,
    wakesFromDark: startDusk > 0,
    settledAt: new Array(RING_COUNT).fill(null),
    queuedTurn: null,
    turnsMade: 0,
    events: [],
  };
}

function applyTurn(session, index, direction) {
  const moves = turnRing(session.lock, index, direction);
  if (moves.length === 0) {
    session.events.push({ type: 'resting', index });
    return;
  }
  startTurns(session.motion, moves);
  session.turnsMade += 1;
  session.events.push({ type: 'turn', index, moves });
}

/**
 * Ask ring `index` to turn one place. While a ring is still gliding, the newest request waits its
 * turn (one at most), so a flurry of clicks never speeds anything up.
 */
export function requestTurn(session, index, direction) {
  if (session.phase !== PHASE_TURNING) return;
  if (isAnyRingTurning(session.motion)) session.queuedTurn = { index, direction };
  else applyTurn(session, index, direction);
}

function enterPhase(session, phase) {
  session.phase = phase;
  session.phaseClock = 0;
  session.events.push({ type: phase });
}

/** Where the dusk is heading now. */
export function duskTarget(session) {
  const settled = countSettled(session.lock);
  if (session.phase === PHASE_TURNING) {
    const minutes = Math.min(DUSK_MINUTES_CAP, (session.clock / 60) * DUSK_FROM_MINUTES);
    return Math.min(0.8, settled * DUSK_PER_SETTLED_RING + minutes);
  }
  if (session.phase === PHASE_OPENING) return 0.8 + 0.08 * Math.min(1, session.phaseClock / OPENING_SECONDS);
  if (session.phase === PHASE_BREATHING) return 0.88 + 0.1 * Math.min(1, session.phaseClock / BREATHING_SECONDS);
  return 1;
}

/** Advance the whole session by `seconds`. */
export function stepSession(session, seconds) {
  session.clock += seconds;
  session.phaseClock += seconds;
  if (session.phase === PHASE_TURNING) {
    const arrived = stepRingMotion(session.motion, seconds);
    if (arrived.length > 0 && !isAnyRingTurning(session.motion)) {
      for (const index of settleRestingRings(session.lock)) {
        session.settledAt[index] = session.clock;
        session.events.push({ type: 'settle', index });
      }
      if (isLockOpen(session.lock)) enterPhase(session, PHASE_OPENING);
      else if (session.queuedTurn !== null) {
        const { index, direction } = session.queuedTurn;
        session.queuedTurn = null;
        applyTurn(session, index, direction);
      }
    }
  } else if (session.phase === PHASE_OPENING && session.phaseClock >= OPENING_SECONDS) {
    enterPhase(session, PHASE_BREATHING);
  } else if (session.phase === PHASE_BREATHING && session.phaseClock >= BREATHING_SECONDS) {
    enterPhase(session, PHASE_GOODNIGHT);
  }
  const glide = 1 - Math.exp(-seconds / (DUSK_GLIDE_SECONDS / 3));
  const limit = DUSK_MOST_PER_SECOND * seconds;
  session.dusk += Math.max(-limit, Math.min(limit, (duskTarget(session) - session.dusk) * glide));
}

/** How fully ring `index` glows with settled moonlight (0..1). */
export function settleGlow(session, index) {
  const at = session.settledAt[index];
  return at === null ? 0 : Math.min(1, (session.clock - at) / SETTLE_GLOW_SECONDS);
}

/** Take the events (turn, resting, settle, phase changes) gathered since the last call. */
export function drainEvents(session) {
  const events = session.events;
  session.events = [];
  return events;
}

/**
 * The breath at `seconds` into the breathing: which breath (0-based), its stage (in, hold, out,
 * rest), how full the lungs are (0 empty, 1 full, eased so the orb swells like a real breath),
 * and how far into its stage it is (`into` of `length` seconds).
 */
export function breathAt(seconds) {
  const index = Math.min(BREATH_COUNT - 1, Math.floor(seconds / BREATH_SECONDS));
  let into = Math.max(0, seconds - index * BREATH_SECONDS);
  const ease = (progress) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, progress));
  if (into < BREATH_IN_SECONDS) {
    return { index, stage: 'in', fullness: ease(into / BREATH_IN_SECONDS), into, length: BREATH_IN_SECONDS };
  }
  into -= BREATH_IN_SECONDS;
  if (into < BREATH_HOLD_SECONDS) return { index, stage: 'hold', fullness: 1, into, length: BREATH_HOLD_SECONDS };
  into -= BREATH_HOLD_SECONDS;
  if (into < BREATH_OUT_SECONDS) {
    return { index, stage: 'out', fullness: 1 - ease(into / BREATH_OUT_SECONDS), into, length: BREATH_OUT_SECONDS };
  }
  into -= BREATH_OUT_SECONDS;
  return { index, stage: 'rest', fullness: 0, into, length: BREATH_REST_SECONDS };
}
