// The lullaby, made live with Web Audio and no sound files: a slow, warm pad chord, a breath of
// soft night air, a hushed hum for each turn and a gentle chime when a ring settles, all through a
// generated room echo. Its volume and brightness follow the dusk, gliding (never jumping) down as
// the light goes, rise and fall with the closing breaths, then fade to silence at goodnight.
// The AudioContext is made on the first click or key, as browsers require.
import { LULLABY_END_SHARE, LULLABY_START_GAIN } from './config.js';

const PAD_NOTES = [110, 164.81, 220, 277.18, 329.63];
const SETTLE_NOTES = [329.63, 369.99, 440, 493.88, 554.37];
const GLIDE_SECONDS = 2.5;

function makeRoomEcho(audio) {
  const seconds = 3.2;
  const buffer = audio.createBuffer(2, Math.floor(audio.sampleRate * seconds), audio.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
  }
  const echo = audio.createConvolver();
  echo.buffer = buffer;
  return echo;
}

/**
 * Four seconds of soft brown noise that loops without a seam: the extra half second made past the
 * end is crossfaded into the start, so the loop's end runs straight on into its beginning.
 */
function makeNightAir(audio) {
  const length = audio.sampleRate * 4;
  const seam = Math.floor(audio.sampleRate * 0.5);
  const raw = new Float32Array(length + seam);
  let last = 0;
  for (let i = 0; i < raw.length; i += 1) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    raw[i] = last * 3.2;
  }
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    if (i < seam) {
      const share = i / seam;
      data[i] = raw[i] * Math.sin(share * Math.PI / 2) + raw[length + i] * Math.cos(share * Math.PI / 2);
    } else data[i] = raw[i];
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

/** A lullaby that stays silent until start() is called from a user gesture. */
export function createLullaby() {
  let audio = null;
  let master = null;
  let warmth = null;
  let echoSend = null;
  let muted = false;
  /** True from goodnight until a new night: the lullaby has faded out and stays silent. */
  let silenced = false;
  let level = 1;

  function start() {
    if (audio !== null) {
      if (audio.state === 'suspended') audio.resume();
      return;
    }
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return;
    audio = new AudioContextType();
    master = audio.createGain();
    master.gain.value = 0;
    master.connect(audio.destination);
    master.gain.setTargetAtTime(LULLABY_START_GAIN, audio.currentTime, 3);
    warmth = audio.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 1500;
    warmth.Q.value = 0.4;
    warmth.connect(master);
    const echo = makeRoomEcho(audio);
    echoSend = audio.createGain();
    echoSend.gain.value = 0.5;
    echoSend.connect(echo);
    echo.connect(warmth);

    PAD_NOTES.forEach((frequency, index) => {
      const voice = audio.createOscillator();
      voice.type = index % 2 === 0 ? 'sine' : 'triangle';
      voice.frequency.value = frequency;
      voice.detune.value = (index - 2) * 3;
      const swell = audio.createGain();
      swell.gain.value = 0.05;
      const sway = audio.createOscillator();
      sway.frequency.value = 0.04 + index * 0.013;
      const swayDepth = audio.createGain();
      swayDepth.gain.value = 0.03;
      sway.connect(swayDepth).connect(swell.gain);
      voice.connect(swell).connect(warmth);
      swell.connect(echoSend);
      voice.start();
      sway.start();
    });

    const air = makeNightAir(audio);
    const airFilter = audio.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 420;
    const airGain = audio.createGain();
    airGain.gain.value = 0.05;
    air.connect(airFilter).connect(airGain).connect(master);
    air.start();
  }

  function glideTo(param, value, seconds = GLIDE_SECONDS) {
    param.cancelScheduledValues(audio.currentTime);
    param.setTargetAtTime(value, audio.currentTime, seconds);
  }

  /** Follow the dusk (0..1): quieter and warmer as it deepens. `breath` (0..1) adds a soft swell. */
  function followDusk(dusk, breath = 0) {
    if (audio === null) return;
    silenced = false;
    level = 1 - (1 - LULLABY_END_SHARE) * dusk;
    const gain = muted ? 0 : LULLABY_START_GAIN * level * (1 + 0.35 * breath);
    master.gain.setTargetAtTime(gain, audio.currentTime, GLIDE_SECONDS);
    warmth.frequency.setTargetAtTime(380 + 1100 * (1 - dusk) + 300 * breath, audio.currentTime, GLIDE_SECONDS);
  }

  /** A soft tone with a slow start and a long tail (no click, no sharp edge). */
  function softTone(frequency, peak, attack, decay, type = 'sine') {
    if (audio === null || muted) return;
    const now = audio.currentTime;
    const tone = audio.createOscillator();
    tone.type = type;
    tone.frequency.value = frequency;
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(peak, now + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
    tone.connect(envelope);
    envelope.connect(warmth);
    envelope.connect(echoSend);
    tone.start(now);
    tone.stop(now + attack + decay + 0.1);
  }

  return {
    start,
    followDusk,
    /** The hushed hum of a ring beginning to turn. */
    turnHum(index) {
      softTone(146.83 * (1 + index * 0.06), 0.06, 0.35, 1.4);
    },
    /** A ring that is already settled, asked to turn: a faint reassurance, nothing more. */
    restingHum() {
      softTone(196, 0.025, 0.3, 1.2);
    },
    /** The chime of ring `index` coming to rest. */
    settleChime(index) {
      softTone(SETTLE_NOTES[index % SETTLE_NOTES.length], 0.08, 0.12, 4.5);
      softTone(SETTLE_NOTES[index % SETTLE_NOTES.length] * 1.5, 0.025, 0.4, 4);
    },
    /** Fade all sound away over a long, even time. */
    fadeToSilence(seconds = 14) {
      if (audio === null) return;
      silenced = true;
      glideTo(master.gain, 0, seconds / 4);
    },
    toggleMute() {
      muted = !muted;
      if (audio !== null && !silenced) master.gain.setTargetAtTime(muted ? 0 : LULLABY_START_GAIN * level, audio.currentTime, 0.6);
      return muted;
    },
    /** How loud the lullaby is at `dusk`, as a share of its start (for the lullaby mark). */
    loudnessAtDusk(dusk) {
      return muted ? 0 : 1 - (1 - LULLABY_END_SHARE) * dusk;
    },
  };
}
