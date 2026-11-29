// The closing breaths and the goodnight. The sleeping moon becomes a soft orb that swells as you
// breathe in and sinks as you breathe out, with the words to follow and three small moons that
// fill, one per breath. Then the goodnight card.
import { BREATH_COUNT, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';
import { withAlpha } from './dusk-palette.js';
import { drawSleepingMoon } from './draw-lock.js';

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';

const BREATH_WORDS = { in: 'breathe in', hold: 'and rest', out: 'breathe out', rest: '' };

/** Breathing cue at `breath` (from breathAt), shown at opacity `appear` (0..1). */
export function drawBreathingCue(context, layout, palette, breath, appear) {
  const { centreX: x, centreY: y } = layout;
  const scale = 1.25 + breath.fullness * 1.15;
  context.save();
  context.globalAlpha = appear;
  for (let wave = 0; wave < 3; wave += 1) {
    const r = layout.moonRadius * scale * (1.25 + wave * 0.28);
    context.strokeStyle = withAlpha(palette.glow, (0.24 - wave * 0.06) * (0.5 + breath.fullness * 0.5));
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.stroke();
  }
  drawSleepingMoon(context, layout, palette, scale, breath.fullness);

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const words = BREATH_WORDS[breath.stage];
  context.fillStyle = withAlpha(palette.ink, 0.95);
  context.font = `italic ${Math.round(layout.height * 0.052)}px ${SERIF}`;
  if (words) context.fillText(words, x, y + layout.radius * 0.98);

  const dotY = y + layout.radius * 1.17;
  for (let index = 0; index < BREATH_COUNT; index += 1) {
    const dotX = x + (index - (BREATH_COUNT - 1) / 2) * 26;
    const done = index < breath.index || (index === breath.index && breath.stage !== 'in');
    const filling = index === breath.index && breath.stage === 'in' ? breath.fullness : 0;
    context.fillStyle = withAlpha(palette.glow, done ? 0.85 : 0.2 + 0.65 * filling);
    context.beginPath();
    context.arc(dotX, dotY, 5, 0, Math.PI * 2);
    context.fill();
  }
  context.font = `${Math.round(layout.height * 0.022)}px ${SERIF}`;
  context.fillStyle = withAlpha(palette.ink, 0.6);
  context.fillText('three slow breaths, then sleep', x, y - layout.radius * 1.02);
  context.fillStyle = withAlpha(palette.ink, 0.45);
  context.fillText(`in for ${BREATH_IN_SECONDS} · rest · out for ${BREATH_OUT_SECONDS}`, x, y - layout.radius * 1.02 + layout.height * 0.032);
  context.restore();
}

/** The goodnight card, shown at opacity `appear` (0..1). */
export function drawGoodnight(context, layout, palette, appear) {
  const { centreX: x, centreY: y } = layout;
  context.save();
  context.globalAlpha = appear;
  drawSleepingMoon(context, layout, palette, 1.1, 0.2);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = withAlpha(palette.ink, 0.9);
  context.font = `italic ${Math.round(layout.height * 0.06)}px ${SERIF}`;
  context.fillText('goodnight', x, y + layout.radius * 0.62);
  context.font = `${Math.round(layout.height * 0.02)}px ${SERIF}`;
  context.fillStyle = withAlpha(palette.ink, 0.45);
  context.fillText('the lock is open and the room is dark · click when you want another night', x, y + layout.radius * 0.85);
  context.restore();
}
