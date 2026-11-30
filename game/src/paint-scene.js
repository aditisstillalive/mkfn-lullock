// One frame of the whole scene, from the session as it stands: the sky, the lock (or the opened
// lock's moonbeam), the bedside words, then the breathing cue and the goodnight card as the
// session reaches them. Everything is read from the session's dusk and clocks, and every hand-off
// between phases is continuous: the moon is drawn once, its glow and size carry over, and words
// fade rather than vanish.
import { GOODNIGHT_FADE_SECONDS, OPENING_SECONDS, RING_COUNT, TURN_SECONDS } from './config.js';
import { mixColour, paletteAtDusk } from './dusk-palette.js';
import { drawNightSky } from './draw-night-sky.js';
import { drawLock, drawSleepingMoon } from './draw-lock.js';
import { drawBreathingCue, drawGoodnight, drawGoodnightWords } from './draw-breathing-cue.js';
import { drawBedsideText, drawLampAndLullaby } from './draw-bedside-text.js';
import { countSettled } from './lock-puzzle.js';
import {
  BREATHING_SECONDS, PHASE_BREATHING, PHASE_GOODNIGHT, PHASE_OPENING, PHASE_TURNING, breathAt, settleGlow,
} from './session-arc.js';

/** Seconds a new night's lock and words take to fade in around the moon. */
const NEW_NIGHT_FADE_SECONDS = 3;
/** How much the moon glows once every ring has settled, before the lock opens. */
const SETTLED_MOON_GLOW = 0.6;

function toHex(rgb) {
  return `#${rgb.match(/\d+/g).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

/** What the lock shows: each ring's place, its glow and a fill warmed a little by that glow. */
function lockView(session, palette, focusRing, opening) {
  const glows = [];
  const ringFills = [];
  for (let index = 0; index < RING_COUNT; index += 1) {
    const glow = settleGlow(session, index);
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
    threads: session.lock.rings.map((ring) => ring.thread),
    focusRing: session.phase === PHASE_TURNING ? focusRing : -1,
    opening,
    clock: session.clock,
  };
}

/** How far the lock has opened (0..1): 0 while turning, 1 from the breaths on. */
function openingOf(session) {
  if (session.phase === PHASE_TURNING) return 0;
  if (session.phase === PHASE_OPENING) return clamp01(session.phaseClock / OPENING_SECONDS);
  return 1;
}

/** The sleeping moon while turning and opening: it glows more as rings settle and the lock opens. */
function drawMoonBeforeBreaths(context, layout, palette, session, opening) {
  if (session.phase === PHASE_TURNING) {
    let settledGlow = 0;
    for (let index = 0; index < RING_COUNT; index += 1) settledGlow += settleGlow(session, index);
    drawSleepingMoon(context, layout, palette, 1, (settledGlow / RING_COUNT) * SETTLED_MOON_GLOW);
  } else {
    drawSleepingMoon(context, layout, palette, 1 + opening * 0.25, SETTLED_MOON_GLOW + (1 - SETTLED_MOON_GLOW) * opening);
  }
}

/**
 * Paint `session` into `context`. `ui` carries the focused ring (-1 for none), the lullaby's
 * loudness (0..1) and the star field.
 */
export function paintScene(context, layout, session, ui) {
  const palette = paletteAtDusk(session.dusk);
  drawNightSky(context, layout, palette, ui.stars, session.clock);

  const opening = openingOf(session);
  const newNight = session.wakesFromDark ? clamp01(session.clock / NEW_NIGHT_FADE_SECONDS) : 1;

  if (opening < 1) {
    context.save();
    context.globalAlpha = newNight;
    drawLock(context, layout, palette, lockView(session, palette, ui.focusRing, opening));
    context.restore();
  }

  const hintFade = session.phase === PHASE_TURNING ? 0 : clamp01(opening * 3);
  let wordsFade = 0;
  if (session.phase === PHASE_BREATHING) wordsFade = clamp01(session.phaseClock / 2);
  else if (session.phase === PHASE_GOODNIGHT) wordsFade = 1;
  if (wordsFade < 1) {
    context.save();
    context.globalAlpha = newNight;
    drawBedsideText(context, layout, palette, countSettled(session.lock), session.turnsMade, hintFade, wordsFade);
    drawLampAndLullaby(context, layout, palette, 1 - session.dusk, ui.loudness, hintFade);
    context.restore();
  }

  if (session.phase === PHASE_TURNING || session.phase === PHASE_OPENING) {
    drawMoonBeforeBreaths(context, layout, palette, session, opening);
    if (newNight < 1) drawGoodnightWords(context, layout, palette, 1 - newNight);
  } else if (session.phase === PHASE_BREATHING) {
    const around = Math.min(clamp01(session.phaseClock / 2), clamp01((BREATHING_SECONDS - session.phaseClock) / 2));
    const glowFloor = clamp01(1 - session.phaseClock / 4);
    drawBreathingCue(context, layout, palette, breathAt(session.phaseClock), around, glowFloor);
  } else {
    drawGoodnight(context, layout, palette, clamp01(session.phaseClock / GOODNIGHT_FADE_SECONDS));
  }
}
