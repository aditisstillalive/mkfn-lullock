// Mouse and keyboard, turned into a few calm intents: point at a ring to choose it, click to
// turn it clockwise, right-click (or shift-click) to turn it back; or choose with the up and down
// arrows and turn with left and right. M hushes the lullaby. A turn already gliding is never
// hurried: the session keeps at most one waiting request.
import { RING_COUNT } from './config.js';
import { ANTICLOCKWISE, CLOCKWISE } from './lock-puzzle.js';
import { ringAtPoint } from './lock-layout.js';

/** The keys that choose and turn rings (and, after goodnight, begin another night). */
const PLAY_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 's', 'S', 'a', 'A', 'd', 'D', ' ', 'Enter',
]);

/**
 * Listen on `canvas` and `window`. `getLayout()` gives the lock's geometry; `intents` has
 * wake(), turn(index, direction), focus(index), mute() and next() (begin another night).
 */
export function listenForBedsideInput(canvas, getLayout, intents) {
  let keyboardRing = 0;

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  canvas.addEventListener('pointermove', (event) => {
    const index = ringAtPoint(getLayout(), event.offsetX, event.offsetY);
    canvas.style.cursor = index >= 0 ? 'pointer' : 'default';
    intents.focus(index);
    if (index >= 0) keyboardRing = index;
  });

  canvas.addEventListener('pointerleave', () => intents.focus(-1));

  canvas.addEventListener('pointerdown', (event) => {
    intents.wake();
    if (intents.next()) return;
    const index = ringAtPoint(getLayout(), event.offsetX, event.offsetY);
    if (index < 0) return;
    const back = event.button === 2 || event.shiftKey;
    intents.turn(index, back ? ANTICLOCKWISE : CLOCKWISE);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    intents.wake();
    const key = event.key;
    if (key === 'm' || key === 'M') {
      intents.mute();
      return;
    }
    // Only the game's own keys may begin another night; a stray key (Tab, a volume key) never does.
    if (!PLAY_KEYS.has(key)) return;
    if (intents.next()) {
      event.preventDefault();
      return;
    }
    if (key === 'ArrowUp' || key === 'w' || key === 'W') keyboardRing = Math.min(RING_COUNT - 1, keyboardRing + 1);
    else if (key === 'ArrowDown' || key === 's' || key === 'S') keyboardRing = Math.max(0, keyboardRing - 1);
    else if (key === 'ArrowRight' || key === 'd' || key === 'D' || key === ' ' || key === 'Enter') intents.turn(keyboardRing, CLOCKWISE);
    else if (key === 'ArrowLeft' || key === 'a' || key === 'A') intents.turn(keyboardRing, ANTICLOCKWISE);
    else return;
    event.preventDefault();
    intents.focus(keyboardRing);
  });
}
