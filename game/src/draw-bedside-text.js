// The words around the lock: the title, a short bedtime line that changes as rings settle, the
// gentle how-to that fades once you have the feel of it, and the lamp and lullaby marks that show
// the light and the sound going down. No score, no clock, nothing to count.
import { withAlpha } from './dusk-palette.js';

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';

const BEDTIME_LINES = [
  'turn the rings until every moon-gate rests beneath the star',
  'one gate rests. the lamps go a little lower',
  'the house is settling. there is no hurry at all',
  'the lullaby is softer now, and so is the light',
  'one ring left, whenever you are ready',
  'every gate is resting. the lock opens',
];

/** The bedtime line for `settled` rings (the last one once the lock opens). */
export function bedtimeLine(settled) {
  return BEDTIME_LINES[Math.min(settled, BEDTIME_LINES.length - 1)];
}

/**
 * A soft dark halo behind the words, so they stay readable while the sky and the ink pass each
 * other's lightness in the early dusk. None at all in the bright start, where the ink is dark.
 */
function haloBehindWords(context, palette) {
  context.shadowColor = `rgba(22, 20, 44, ${Math.min(0.55, palette.dusk * 3).toFixed(3)})`;
  context.shadowBlur = 10;
}

/**
 * Title, bedtime line and how-to. `hintFade` (0..1) fades only the how-to lines, which mean
 * nothing once the lock opens; `wordsFade` (0..1) fades the title and bedtime line as the
 * breaths begin.
 */
export function drawBedsideText(context, layout, palette, settled, turnsMade, hintFade, wordsFade) {
  const { width, height } = layout;
  context.save();
  haloBehindWords(context, palette);
  context.globalAlpha *= 1 - wordsFade;
  context.textBaseline = 'alphabetic';
  context.textAlign = 'left';
  context.fillStyle = withAlpha(palette.ink, 0.92);
  context.font = `${Math.round(height * 0.05)}px ${SERIF}`;
  context.fillText('Lullock', 44, 70);
  context.font = `italic ${Math.round(height * 0.02)}px ${SERIF}`;
  context.fillStyle = withAlpha(palette.ink, 0.62);
  context.fillText('a bedtime puzzle that dims you to sleep', 46, 98);

  context.textAlign = 'center';
  context.font = `italic ${Math.round(height * 0.028)}px ${SERIF}`;
  context.fillStyle = withAlpha(palette.ink, 0.88);
  context.fillText(bedtimeLine(settled), width / 2, height - 54);

  const howTo = Math.max(0.7, 1 - turnsMade / 16) * (1 - hintFade);
  context.font = `${Math.round(height * 0.017)}px ${SERIF}`;
  context.fillStyle = withAlpha(palette.ink, 0.75 * howTo);
  context.fillText('click a ring to turn it · right-click turns it back · ↑ ↓ choose a ring · ← → turn it', width / 2, height - 26);
  context.textAlign = 'left';
  context.fillText('straight threads pull the next ring along · crossed threads pull it back', 46, 124);
  context.restore();
}

/** The lamp (its glow is the light left) and lullaby (its arcs are the sound left) marks. */
export function drawLampAndLullaby(context, layout, palette, light, sound, fade) {
  const x = layout.width - 150;
  const y = 62;
  context.save();
  haloBehindWords(context, palette);
  context.globalAlpha *= 1 - fade;
  const glow = context.createRadialGradient(x, y, 0, x, y, 22);
  glow.addColorStop(0, withAlpha(palette.glow, 0.25 + 0.75 * light));
  glow.addColorStop(1, withAlpha(palette.glow, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, 22, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = withAlpha(palette.glow, 0.35 + 0.65 * light);
  context.beginPath();
  context.arc(x, y, 6, 0, Math.PI * 2);
  context.fill();

  const sx = x + 62;
  context.fillStyle = withAlpha(palette.ink, 0.7);
  context.beginPath();
  context.ellipse(sx - 6, y + 5, 5, 4, -0.4, 0, Math.PI * 2);
  context.fill();
  context.fillRect(sx - 2, y - 12, 2, 17);
  context.lineWidth = 2;
  context.lineCap = 'round';
  for (let arc = 0; arc < 4; arc += 1) {
    const strength = Math.max(0, Math.min(1, sound * 4 - arc));
    context.strokeStyle = withAlpha(palette.ink, 0.12 + 0.6 * strength);
    context.beginPath();
    context.arc(sx + 4, y - 2, 8 + arc * 6, -0.7, 0.7);
    context.stroke();
  }
  context.textAlign = 'center';
  context.font = `${Math.round(layout.height * 0.016)}px ${SERIF}`;
  context.fillStyle = withAlpha(palette.ink, 0.6);
  context.fillText('lamp', x, y + 36);
  context.fillText('lullaby', sx + 8, y + 36);
  context.restore();
}
