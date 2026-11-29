// The room behind the lock: a soft gradient sky, a hazy halo behind the lock, stars that come
// out one by one as the dusk deepens, and a vignette that slowly closes in.
import { withAlpha } from './dusk-palette.js';
import { createSeededRandom } from './seeded-random.js';

/** A fixed scatter of stars, each with the dusk at which it appears and its slow twinkle. */
export function createStarField(seed, count = 110) {
  const random = createSeededRandom(seed ^ 0x5eed);
  const stars = [];
  for (let index = 0; index < count; index += 1) {
    stars.push({
      x: random(),
      y: random() * 0.95,
      size: 0.6 + random() * 1.4,
      appearsAt: 0.15 + random() * 0.6,
      phase: random() * Math.PI * 2,
      rate: 0.15 + random() * 0.25,
    });
  }
  return stars;
}

export function drawNightSky(context, layout, palette, stars, clock) {
  const { width, height, centreX, centreY, radius } = layout;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(1, palette.skyBottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  for (const star of stars) {
    const shown = Math.min(1, Math.max(0, (palette.dusk - star.appearsAt) / 0.18));
    if (shown <= 0) continue;
    const twinkle = 0.75 + 0.25 * Math.sin(clock * star.rate + star.phase);
    context.fillStyle = withAlpha(palette.star, shown * twinkle * 0.8);
    context.beginPath();
    context.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
    context.fill();
  }

  const halo = context.createRadialGradient(centreX, centreY, radius * 0.2, centreX, centreY, radius * 1.7);
  halo.addColorStop(0, withAlpha(palette.haze, 0.55 - palette.dusk * 0.3));
  halo.addColorStop(1, withAlpha(palette.haze, 0));
  context.fillStyle = halo;
  context.fillRect(0, 0, width, height);

  const vignette = context.createRadialGradient(centreX, centreY, radius * 1.1, centreX, centreY, Math.max(width, height) * 0.75);
  vignette.addColorStop(0, 'rgba(6, 8, 18, 0)');
  vignette.addColorStop(1, `rgba(6, 8, 18, ${(0.1 + palette.dusk * 0.45).toFixed(3)})`);
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}
