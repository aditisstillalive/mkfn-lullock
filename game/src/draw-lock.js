// The lock itself: five patterned rings around a sleeping moon, each with a crescent moon-gate,
// the silver threads that tie each ring to the next (straight pulls alongside, crossed pulls
// against), the guiding star at the top where every gate comes to rest, and the moonbeam that
// runs up the gates when the lock opens.
import { RING_COUNT, RING_STEPS } from './config.js';
import { withAlpha } from './dusk-palette.js';

const TAU = Math.PI * 2;

/** The screen angle of a ring place (place 0 points straight up, places run clockwise). */
export function angleOfPlace(place) {
  return -Math.PI / 2 + (place * TAU) / RING_STEPS;
}

function pointAt(layout, radius, angle) {
  return [layout.centreX + Math.cos(angle) * radius, layout.centreY + Math.sin(angle) * radius];
}

function drawAnnulus(context, layout, inner, outer, fill) {
  context.beginPath();
  context.arc(layout.centreX, layout.centreY, outer, 0, TAU);
  context.arc(layout.centreX, layout.centreY, inner, 0, TAU, true);
  context.fillStyle = fill;
  context.fill();
}

/** The quiet pattern each ring carries, turning with it: beads, a lullaby wave, or leaves. */
function drawRingPattern(context, layout, ring, index, angle, palette) {
  const radius = ring.middle;
  const thickness = ring.outer - ring.inner;
  context.strokeStyle = withAlpha(palette.bead, 0.85);
  context.fillStyle = withAlpha(palette.bead, 0.85);
  context.lineWidth = 1.4;
  const motif = index % 3;
  if (motif === 1) {
    context.beginPath();
    for (let step = 0; step <= 240; step += 1) {
      const a = angle + (step / 240) * TAU;
      const r = radius + Math.sin((step / 240) * TAU * RING_STEPS * 2) * thickness * 0.14;
      const [x, y] = pointAt(layout, r, a);
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }
  for (let place = 0; place < RING_STEPS; place += 1) {
    const a = angle + (place * TAU) / RING_STEPS;
    if (place === 0) continue;
    if (motif === 0) {
      for (const offset of [-0.18, 0, 0.18]) {
        const [x, y] = pointAt(layout, radius, a + offset * (TAU / RING_STEPS));
        context.beginPath();
        context.arc(x, y, offset === 0 ? thickness * 0.09 : thickness * 0.05, 0, TAU);
        context.fill();
      }
    } else if (motif === 2) {
      const [x, y] = pointAt(layout, radius, a);
      context.save();
      context.translate(x, y);
      context.rotate(a);
      context.beginPath();
      context.ellipse(0, 0, thickness * 0.08, thickness * 0.24, 0, 0, TAU);
      context.fill();
      context.restore();
    }
  }
}

/** A crescent window in the ring at `angle`; filled with moonlight as the ring settles. */
function drawMoonGate(context, layout, ring, angle, glow, palette, ringFill) {
  const size = (ring.outer - ring.inner) * 0.34;
  const [x, y] = pointAt(layout, ring.middle, angle);
  if (glow > 0) {
    const halo = context.createRadialGradient(x, y, 0, x, y, size * 3.2);
    halo.addColorStop(0, withAlpha(palette.glow, 0.55 * glow));
    halo.addColorStop(1, withAlpha(palette.glow, 0));
    context.fillStyle = halo;
    context.beginPath();
    context.arc(x, y, size * 3.2, 0, TAU);
    context.fill();
  }
  context.fillStyle = glow > 0 ? mixToGlow(palette, glow) : palette.gate;
  context.beginPath();
  context.arc(x, y, size, 0, TAU);
  context.fill();
  if (glow > 0) {
    context.strokeStyle = withAlpha(palette.glowEdge, glow);
    context.lineWidth = 2;
    context.stroke();
  }
  const [bx, by] = [x + Math.cos(angle + 0.9) * size * 0.5, y + Math.sin(angle + 0.9) * size * 0.5];
  context.fillStyle = ringFill;
  context.beginPath();
  context.arc(bx, by, size * 0.82, 0, TAU);
  context.fill();
}

function mixToGlow(palette, glow) {
  return glow >= 1 ? palette.glow : withAlpha(palette.glow, 0.35 + 0.65 * glow);
}

/**
 * The silver thread from ring `index` to the next ring out, knotted at the side opposite its gate.
 * `slack` (0..1) grows as either ring settles, and the thread fades with it.
 */
function drawThread(context, layout, index, angle, thread, slack, palette) {
  const from = layout.rings[index];
  const to = layout.rings[index + 1];
  const a = angle + Math.PI;
  const alpha = 0.95 - 0.73 * slack;
  context.strokeStyle = withAlpha(palette.thread, alpha);
  context.fillStyle = withAlpha(palette.thread, alpha);
  context.lineWidth = 1.6;
  const spread = 0.05;
  const r0 = from.outer - (from.outer - from.inner) * 0.2;
  const r1 = to.inner + (to.outer - to.inner) * 0.2;
  context.beginPath();
  if (thread > 0) {
    for (const side of [-1, 1]) {
      const [x0, y0] = pointAt(layout, r0, a + side * spread * 0.6);
      const [x1, y1] = pointAt(layout, r1, a + side * spread * 0.5);
      context.moveTo(x0, y0);
      context.lineTo(x1, y1);
    }
  } else {
    for (const side of [-1, 1]) {
      const [x0, y0] = pointAt(layout, r0, a + side * spread * 0.6);
      const [x1, y1] = pointAt(layout, r1, a - side * spread * 0.5);
      context.moveTo(x0, y0);
      context.lineTo(x1, y1);
    }
  }
  context.stroke();
  for (const r of [r0, r1]) {
    const [x, y] = pointAt(layout, r, a);
    context.beginPath();
    context.arc(x, y, 2.6, 0, TAU);
    context.fill();
  }
}

/** The sleeping moon at the heart of the lock, `scale` times its resting size. */
export function drawSleepingMoon(context, layout, palette, scale = 1, glow = 0) {
  const { centreX: x, centreY: y } = layout;
  const r = layout.moonRadius * 0.86 * scale;
  const halo = context.createRadialGradient(x, y, r * 0.6, x, y, r * (1.9 + glow * 0.8));
  halo.addColorStop(0, withAlpha(palette.glow, 0.28 + glow * 0.3));
  halo.addColorStop(1, withAlpha(palette.glow, 0));
  context.fillStyle = halo;
  context.beginPath();
  context.arc(x, y, r * (1.9 + glow * 0.8), 0, TAU);
  context.fill();
  context.fillStyle = palette.moon;
  context.beginPath();
  context.arc(x, y, r, 0, TAU);
  context.fill();
  context.save();
  context.beginPath();
  context.arc(x, y, r, 0, TAU);
  context.clip();
  const shade = context.createRadialGradient(x + r * 1.15, y - r * 0.2, r * 0.3, x + r * 1.15, y - r * 0.2, r * 1.25);
  shade.addColorStop(0, withAlpha(palette.moonShade, 0.75));
  shade.addColorStop(0.7, withAlpha(palette.moonShade, 0.45));
  shade.addColorStop(1, withAlpha(palette.moonShade, 0));
  context.fillStyle = shade;
  context.fillRect(x - r, y - r, r * 2, r * 2);
  context.restore();
  context.strokeStyle = withAlpha(palette.moonInk, 0.7);
  context.lineWidth = Math.max(1.4, r * 0.045);
  context.lineCap = 'round';
  const faceX = x - r * 0.22;
  for (const side of [-1, 1]) {
    context.beginPath();
    context.arc(faceX + side * r * 0.24, y - r * 0.04, r * 0.13, Math.PI * 0.15, Math.PI * 0.85);
    context.stroke();
  }
  context.beginPath();
  context.arc(faceX, y + r * 0.2, r * 0.08, Math.PI * 0.2, Math.PI * 0.8);
  context.stroke();
  context.fillStyle = withAlpha('#f0a8a8', 0.25 * (1 - palette.dusk * 0.6));
  for (const side of [-1, 1]) {
    context.beginPath();
    context.arc(faceX + side * r * 0.38, y + r * 0.13, r * 0.08, 0, TAU);
    context.fill();
  }
}

/** The guiding star above the top of the lock, where every gate comes to rest. */
function drawGuideStar(context, layout, palette, brightness) {
  const [x, y] = [layout.centreX, layout.centreY - layout.radius - layout.band * 0.55];
  const size = layout.band * 0.28;
  const halo = context.createRadialGradient(x, y, 0, x, y, size * 3);
  halo.addColorStop(0, withAlpha(palette.glow, 0.5 * brightness));
  halo.addColorStop(1, withAlpha(palette.glow, 0));
  context.fillStyle = halo;
  context.beginPath();
  context.arc(x, y, size * 3, 0, TAU);
  context.fill();
  context.fillStyle = withAlpha(palette.star, 0.6 + 0.4 * brightness);
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const a = -Math.PI / 2 + (point * Math.PI) / 4;
    const r = point % 2 === 0 ? size : size * 0.38;
    const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
}

/**
 * Paint the lock. `view` holds each ring's shown place, its settle glow (0..1), the threads, the
 * ring under the pointer or keyboard (or -1), how far the lock has opened (0..1) and the clock.
 */
export function drawLock(context, layout, palette, view) {
  const open = view.opening;
  context.save();
  context.strokeStyle = withAlpha(palette.line, 0.3 * (1 - open));
  context.setLineDash([3, 7]);
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(layout.centreX, layout.centreY - layout.moonRadius);
  context.lineTo(layout.centreX, layout.centreY - layout.radius - layout.band * 0.3);
  context.stroke();
  context.setLineDash([]);
  context.restore();

  for (let index = RING_COUNT - 1; index >= 0; index -= 1) {
    const base = layout.rings[index];
    const drift = 1 + open * open * 0.3 * ((index + 1) / RING_COUNT);
    const ring = { inner: base.inner * drift, outer: base.outer * drift, middle: base.middle * drift };
    const angle = angleOfPlace(view.places[index]);
    context.save();
    context.globalAlpha *= 1 - open * open;
    drawAnnulus(context, layout, ring.inner, ring.outer, view.ringFills[index]);
    context.strokeStyle = withAlpha(palette.line, 0.55);
    context.lineWidth = 1.2;
    for (const r of [ring.inner, ring.outer]) {
      context.beginPath();
      context.arc(layout.centreX, layout.centreY, r, 0, TAU);
      context.stroke();
    }
    if (view.focusRing === index) {
      context.strokeStyle = withAlpha(palette.glow, 0.85);
      context.lineWidth = 3;
      context.beginPath();
      context.arc(layout.centreX, layout.centreY, ring.outer - 1.5, 0, TAU);
      context.stroke();
    }
    drawRingPattern(context, layout, ring, index, angle, palette);
    if (view.turning[index] !== 0) drawTurnTrail(context, layout, ring, angle, view.turning[index], palette);
    drawMoonGate(context, layout, ring, angle, view.glows[index], palette, view.ringFills[index]);
    context.restore();
  }
  const threadsShown = Math.max(0, 1 - open * 3);
  if (threadsShown > 0) {
    context.save();
    context.globalAlpha *= threadsShown;
    for (let index = 0; index < RING_COUNT - 1; index += 1) {
      const slack = Math.max(view.glows[index], view.glows[index + 1]);
      drawThread(context, layout, index, angleOfPlace(view.places[index]), view.threads[index], slack, palette);
    }
    context.restore();
  }
  if (open > 0) drawMoonbeam(context, layout, palette, open);
  const settledShare = view.glows.reduce((sum, glow) => sum + glow, 0) / RING_COUNT;
  const starShown = open < 0.6 ? 1 : Math.max(0, 1 - (open - 0.6) / 0.4);
  context.save();
  context.globalAlpha *= starShown;
  drawGuideStar(context, layout, palette, 0.45 + 0.55 * settledShare);
  context.restore();
}

/**
 * The soft wake a gliding gate leaves behind it: a fading arc back toward where the turn began.
 * `turning` is the glide's strength, swelling and fading with it (+ clockwise, - anticlockwise).
 */
function drawTurnTrail(context, layout, ring, angle, turning, palette) {
  const length = (TAU / RING_STEPS) * 0.9;
  const direction = Math.sign(turning);
  const segments = 14;
  context.lineCap = 'round';
  context.lineWidth = (ring.outer - ring.inner) * 0.22;
  for (let segment = 0; segment < segments; segment += 1) {
    const a0 = angle - direction * (length * segment) / segments;
    const a1 = angle - direction * (length * (segment + 1)) / segments;
    context.strokeStyle = withAlpha(palette.glow, 0.6 * Math.abs(turning) * (1 - segment / segments));
    context.beginPath();
    context.arc(layout.centreX, layout.centreY, ring.middle, Math.min(a0, a1), Math.max(a0, a1));
    context.stroke();
  }
}

/** The column of moonlight rising through the aligned gates as the lock opens. */
function drawMoonbeam(context, layout, palette, open) {
  const rise = Math.min(1, open * 1.6);
  const fade = open < 0.7 ? 1 : 1 - (open - 0.7) / 0.3;
  const top = layout.centreY - layout.moonRadius - (layout.radius - layout.moonRadius + layout.band * 0.4) * rise;
  const width = layout.band * 0.5;
  const beam = context.createLinearGradient(layout.centreX - width, 0, layout.centreX + width, 0);
  beam.addColorStop(0, withAlpha(palette.glow, 0));
  beam.addColorStop(0.5, withAlpha(palette.glow, 0.55 * fade));
  beam.addColorStop(1, withAlpha(palette.glow, 0));
  context.fillStyle = beam;
  context.fillRect(layout.centreX - width, top, width * 2, layout.centreY - top);
}
