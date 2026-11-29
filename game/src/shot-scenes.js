// The screenshot scenes behind ?shot=start|dim|open|breathe. Each plays the real session forward
// from a fresh lock, turning rings the way an unhurried player would (inner ring first, the short
// way round, a few quiet seconds between turns), so every frame is a true moment of one night:
// the bright start, the dimmed middle, the lock opening, and the closing breaths.
import { RING_COUNT } from './config.js';
import { directionToRest } from './lock-puzzle.js';
import { BREATHING_SECONDS, PHASE_TURNING, requestTurn, stepSession, drainEvents } from './session-arc.js';

const TICK = 1 / 30;
const PAUSE_BETWEEN_TURNS = 3;

function waitSeconds(session, seconds) {
  for (let t = 0; t < seconds; t += TICK) stepSession(session, TICK);
}

/** Turn ring `index` to rest the short way, pausing between turns as a sleepy player does. */
function settleRing(session, index) {
  while (session.phase === PHASE_TURNING && !session.lock.rings[index].settled) {
    requestTurn(session, index, directionToRest(session.lock, index));
    waitSeconds(session, 1.6 + PAUSE_BETWEEN_TURNS);
  }
}

/** Stage `name` on `session`; returns the ring to show as focused (-1 for none). */
export function stageShot(name, session) {
  let focus = -1;
  if (name === 'dim') {
    for (let index = 0; index < 3; index += 1) settleRing(session, index);
    waitSeconds(session, 20);
    focus = 3;
    requestTurn(session, 3, directionToRest(session.lock, 3));
    waitSeconds(session, 0.8);
  } else if (name === 'open' || name === 'breathe' || name === 'goodnight') {
    for (let index = 0; index < RING_COUNT; index += 1) settleRing(session, index);
    // The last settle lands 1.5 s into the final pause, so the lock is now about 3 s into opening.
    // For the breaths, wait out the opening and well into the second breath in.
    if (name === 'breathe') waitSeconds(session, 4 + 15.6);
    if (name === 'goodnight') waitSeconds(session, 4 + BREATHING_SECONDS + 8);
  } else {
    settleRing(session, 0);
    focus = 1;
    requestTurn(session, 1, directionToRest(session.lock, 1));
    waitSeconds(session, 0.7);
  }
  drainEvents(session);
  return focus;
}
