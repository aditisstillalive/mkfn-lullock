// One frame of the whole scene, from the session as it stands: the sky, the lock (or the opened
// lock's moonbeam), the bedside words, then the breathing cue and the goodnight card as the
// session reaches them. Everything is read from the session's dusk, so the light falls smoothly.
import { GOODNIGHT_FADE_SECONDS, OPENING_SECONDS, RING_COUNT, TURN_SECONDS } from './config.js';
import { mixColour, paletteAtDusk } from './dusk-palette.js';
import { drawNightSky } from './draw-night-sky.js';
import { drawLock, drawSleepingMoon } from './draw-lock.js';
import { drawBreathingCue, drawGoodnight } from './draw-breathing-cue.js';
import { drawBedsideText, drawLampAndLullaby } from './draw-bedside-text.js';
import { countSettled } from './lock-puzzle.js';
import {
  BREATHING_SECONDS, PHASE_BREATHING, PHASE_GOODNIGHT, PHASE_OPENING, PHASE_TURNING, breathAt, settleGlow,
} from './session-arc.js';

function toHex(rgb) {
  return `#${rgb.match(/\d+/g).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
}

/** What the lock shows: each ring's place, its glow and a fill warmed a little by that glow. */
function lockView(session, palette, focusRing, opening) {
  const glows = [];
  const ringFills = [];
  for (let index = 0; index < RING_COUNT; index += 1) {
    const glow = opening > 0 ? 1 : settleGlow(session, index);
    glows.push(glow);
    ringFills.push(mixColour(toHex(palette.rings[index]), toHex(palette.glow), glow * 0.14));
  }
  const turning = session.motion.map((ring) => (ring.elapsed >= TURN_SECONDS
    ? 0
    : Math.sign(ring.to - ring.from) * Math.sin(Math.PI * (ring.elapsed / TURN_SECONDS))));
  return {
    places: session.motion.map((ring) => ring.shown),
    turning,
    glows,
    ringFills,
    settled: session.lock.rings.map((ring) => ring.settled),
    threads: session.lock.rings.map((ring) => ring.thread),
    focusRing: session.phase === PHASE_TURNING ? focusRing : -1,
    opening,
    clock: session.clock,
  };
}

/**
 * Paint `session` into `context`. `ui` carries the focused ring (-1 for none), the lullaby's
 * loudness (0..1) and the star field.
 */
export function paintScene(context, layout, session, ui) {
  const palette = paletteAtDusk(session.dusk);
  drawNightSky(context, layout, palette, ui.stars, session.clock);

  let opening = 0;
  if (session.phase === PHASE_OPENING) opening = Math.min(1, session.phaseClock / OPENING_SECONDS);
  else if (session.phase !== PHASE_TURNING) opening = 1;

  if (opening < 1) drawLock(context, layout, palette, lockView(session, palette, ui.focusRing, opening));
  if (session.phase === PHASE_TURNING) drawSleepingMoon(context, layout, palette, 1, countSettled(session.lock) / RING_COUNT * 0.6);

  const textFade = session.phase === PHASE_TURNING ? 0 : Math.min(1, opening * 1.5);
  if (textFade < 1) {
    drawBedsideText(context, layout, palette, countSettled(session.lock), session.turnsMade, textFade);
    drawLampAndLullaby(context, layout, palette, 1 - session.dusk, ui.loudness, textFade);
  }

  if (session.phase === PHASE_OPENING) {
    drawSleepingMoon(context, layout, palette, 1 + opening * 0.25, opening);
  } else if (session.phase === PHASE_BREATHING) {
    const appear = Math.min(1, session.phaseClock / 2);
    if (appear < 1) drawSleepingMoon(context, layout, palette, 1.25, 1 - appear);
    const fadeOut = Math.min(1, Math.max(0, (BREATHING_SECONDS - session.phaseClock) / 2));
    drawBreathingCue(context, layout, palette, breathAt(session.phaseClock), Math.min(appear, fadeOut + 0.001));
  } else if (session.phase === PHASE_GOODNIGHT) {
    drawGoodnight(context, layout, palette, Math.min(1, session.phaseClock / GOODNIGHT_FADE_SECONDS));
  }
}
