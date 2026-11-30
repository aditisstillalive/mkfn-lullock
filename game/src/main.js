// Boot and the one loop: read intents, advance the session in small fixed steps, let the lullaby
// follow the dusk, and paint. ?seed=N fixes the night's scramble and stars. ?shot=start|dim|open|
// breathe stages that moment of the session (see shot-scenes.js), paints it and sets
// window.__shotReady for a screenshot.
import { GOODNIGHT_FADE_SECONDS, RING_COUNT } from './config.js';
import { measureLock } from './lock-layout.js';
import { createStarField } from './draw-night-sky.js';
import { createLullaby } from './lullaby-audio.js';
import { listenForBedsideInput } from './bedside-controls.js';
import { paintScene } from './paint-scene.js';
import { stageShot } from './shot-scenes.js';
import { countSettled } from './lock-puzzle.js';
import {
  PHASE_BREATHING, PHASE_GOODNIGHT, breathAt, createSession, drainEvents, requestTurn, stepSession,
} from './session-arc.js';
import { bedtimeLine } from './draw-bedside-text.js';

const STEP = 1 / 60;
const LONGEST_FRAME = 0.25;
const SOUND_UPDATE_SECONDS = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const firstSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('lock');
const status = document.getElementById('status');
const context = canvas.getContext('2d');
const lullaby = createLullaby();

let session = createSession(firstSeed);
const stars = createStarField(firstSeed);
let layout = measureLock(window.innerWidth, window.innerHeight);
let focusRing = -1;

function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  layout = measureLock(window.innerWidth, window.innerHeight);
}

function paint() {
  paintScene(context, layout, session, { focusRing, loudness: lullaby.loudnessAtDusk(session.dusk), stars });
}

function announce(text) {
  status.textContent = text;
}

/** Let the sound and the screen-reader line answer what the session just did. */
function answerEvents() {
  for (const event of drainEvents(session)) {
    if (event.type === 'turn') lullaby.turnHum(event.index);
    else if (event.type === 'resting') {
      lullaby.restingHum();
      announce(`ring ${event.index + 1} is already resting`);
    } else if (event.type === 'settle') {
      lullaby.settleChime(event.index);
      announce(`ring ${event.index + 1} settles. ${bedtimeLine(countSettled(session.lock))}`);
    } else if (event.type === 'opening') announce('every gate rests. the lock opens');
    else if (event.type === PHASE_BREATHING) announce('breathe in slowly, then out, three times');
    else if (event.type === PHASE_GOODNIGHT) {
      lullaby.fadeToSilence();
      announce('goodnight');
    }
  }
}

fitCanvas();
window.addEventListener('resize', () => {
  fitCanvas();
  if (shot !== null) paint();
});

if (shot !== null) {
  focusRing = stageShot(shot, session);
  paint();
  requestAnimationFrame(() => {
    paint();
    window.__shotReady = true;
  });
} else {
  listenForBedsideInput(canvas, () => layout, {
    wake: () => lullaby.start(),
    turn: (index, direction) => {
      if (index >= 0 && index < RING_COUNT) requestTurn(session, index, direction);
    },
    focus: (index) => {
      focusRing = index;
    },
    mute: () => announce(lullaby.toggleMute() ? 'lullaby hushed' : 'lullaby back'),
    next: () => {
      // Only once the goodnight card has fully settled, so the new night begins from a still scene.
      if (session.phase !== PHASE_GOODNIGHT || session.phaseClock < GOODNIGHT_FADE_SECONDS) return false;
      // Keep the sky and its stars, carry the darkness over and let the room brighten slowly;
      // the lullaby follows the dusk back up from silence on its own, gliding.
      session = createSession(Math.floor(Math.random() * 4294967296), session.dusk);
      return true;
    },
  });
  announce('Lullock. turn the rings until every moon-gate rests beneath the star');

  let last = performance.now();
  let pending = 0;
  let soundClock = 0;
  const frame = (now) => {
    pending += Math.min(LONGEST_FRAME, (now - last) / 1000);
    last = now;
    while (pending >= STEP) {
      stepSession(session, STEP);
      pending -= STEP;
      soundClock += STEP;
    }
    answerEvents();
    if (soundClock >= SOUND_UPDATE_SECONDS && session.phase !== PHASE_GOODNIGHT) {
      soundClock = 0;
      const breath = session.phase === PHASE_BREATHING ? breathAt(session.phaseClock).fullness : 0;
      lullaby.followDusk(session.dusk, breath);
    }
    paint();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
