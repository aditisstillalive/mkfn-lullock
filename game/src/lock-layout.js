// Where the lock sits on screen: its centre, the sleeping moon at its heart and each ring's inner
// and outer radius. The drawing and the pointer both read this, so a click lands on the ring the
// player sees.
import { RING_COUNT } from './config.js';

/** The lock's geometry for a canvas of `width` by `height` CSS pixels. */
export function measureLock(width, height) {
  const radius = Math.min(width * 0.36, height * 0.4);
  const centreX = width / 2;
  const centreY = height * 0.5;
  const moonRadius = radius * 0.24;
  const gap = radius * 0.018;
  const band = (radius - moonRadius) / RING_COUNT;
  const rings = [];
  for (let index = 0; index < RING_COUNT; index += 1) {
    const inner = moonRadius + band * index + gap;
    rings.push({ inner, outer: moonRadius + band * (index + 1) - gap, middle: inner + (band - 2 * gap) / 2 });
  }
  return { width, height, centreX, centreY, radius, moonRadius, band, rings };
}

/** The ring under the point (x, y), or -1 when the point is on the moon or outside the lock. */
export function ringAtPoint(layout, x, y) {
  const distance = Math.hypot(x - layout.centreX, y - layout.centreY);
  const band = layout.band;
  if (distance < layout.moonRadius || distance > layout.radius + band * 0.15) return -1;
  return Math.min(RING_COUNT - 1, Math.floor((distance - layout.moonRadius) / band));
}
