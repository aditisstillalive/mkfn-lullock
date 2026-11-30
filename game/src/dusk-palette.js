// The soft colours of the night, read at any dusk from 0 (lamp-lit rose and cream) through 0.22
// (early dusk) and 0.45
// (lavender twilight) to 1 (deep indigo). Lines and words dim more slowly than the sky behind
// them, so the lock stays readable as the room goes dark.

const DUSK_KEYS = [
  {
    at: 0,
    skyTop: '#f3dfd5', skyBottom: '#cdc6e2', haze: '#fff3e6',
    rings: ['#f7ecdf', '#efe2da', '#e6dade', '#ddd4e3', '#d3cfe6'],
    line: '#8f83a3', bead: '#b7a9c2', thread: '#a495b8', gate: '#6f6688', glow: '#ffe2a6', glowEdge: '#c99a55',
    moon: '#fbf1dc', moonShade: '#e5d3c0', ink: '#5a5170', moonInk: '#6b5a78', star: '#fff6dc',
  },
  {
    // Early dusk: the sky is greying but the words are still dark, so they turn light only once
    // the sky is well on its way down (draw-bedside-text.js halos them through the crossing).
    at: 0.22,
    skyTop: '#c6b8c9', skyBottom: '#9998be', haze: '#e4d9e3',
    rings: ['#e0d6de', '#d6cbd8', '#cbc2d7', '#c2bbd6', '#b7b4d4'],
    line: '#766e94', bead: '#9b92b4', thread: '#beb2d4', gate: '#5b557c', glow: '#ffe1a3', glowEdge: '#c99a55',
    moon: '#f6ecdc', moonShade: '#d7c9ca', ink: '#4a4262', moonInk: '#5e5070', star: '#fff6dc',
  },
  {
    at: 0.45,
    skyTop: '#9890bd', skyBottom: '#646a9b', haze: '#c9bfe0',
    rings: ['#c9c0dc', '#bdb5d6', '#b1abd0', '#a6a2c9', '#9b99c1'],
    line: '#5d5986', bead: '#7f7aa6', thread: '#d8d0ef', gate: '#474470', glow: '#ffe0a0', glowEdge: '#c99a55',
    moon: '#f1e8dc', moonShade: '#c9bfd3', ink: '#f2ecf6', moonInk: '#5a4d6c', star: '#fff6dc',
  },
  {
    at: 1,
    skyTop: '#161c33', skyBottom: '#0a0e1c', haze: '#2a3157',
    rings: ['#2f3656', '#2b3250', '#282e4a', '#252a44', '#22273f'],
    line: '#6f7aab', bead: '#4c5580', thread: '#8d97c6', gate: '#151a2e', glow: '#d8c48c', glowEdge: '#a68d55',
    moon: '#cfc8b8', moonShade: '#8a8598', ink: '#c4cbe8', moonInk: '#4a4560', star: '#d9d4c2',
  },
];

function parseHex(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** The colour `share` of the way from hex `from` to hex `to`, as rgb(). */
export function mixColour(from, to, share) {
  const a = parseHex(from);
  const b = parseHex(to);
  const channel = (i) => Math.round(a[i] + (b[i] - a[i]) * share);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

/** `colour` (an rgb() or #hex) with opacity `alpha`. */
export function withAlpha(colour, alpha) {
  const [r, g, b] = colour.startsWith('#') ? parseHex(colour) : colour.match(/\d+/g).map(Number);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/** Every colour the scene needs at `dusk` (0..1). */
export function paletteAtDusk(dusk) {
  const clamped = Math.max(0, Math.min(1, dusk));
  let lower = DUSK_KEYS[0];
  let upper = DUSK_KEYS[DUSK_KEYS.length - 1];
  for (let index = 0; index < DUSK_KEYS.length - 1; index += 1) {
    if (clamped >= DUSK_KEYS[index].at && clamped <= DUSK_KEYS[index + 1].at) {
      lower = DUSK_KEYS[index];
      upper = DUSK_KEYS[index + 1];
      break;
    }
  }
  const span = upper.at - lower.at;
  const share = span === 0 ? 0 : (clamped - lower.at) / span;
  const palette = { dusk: clamped };
  for (const key of Object.keys(lower)) {
    if (key === 'at') continue;
    palette[key] = Array.isArray(lower[key])
      ? lower[key].map((colour, i) => mixColour(colour, upper[key][i], share))
      : mixColour(lower[key], upper[key], share);
  }
  return palette;
}
