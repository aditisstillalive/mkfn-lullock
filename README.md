# Lullock

[![make.fun bounty](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/aditisstillalive/mkfn-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/aditisstillalive/mkfn-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**A bedtime puzzle that dims you to sleep.**

![Lullock at the start of a night](screenshots/1-start.jpg)

A sleeping moon rests inside a lock of five patterned rings. Each ring carries one crescent
moon-gate. Turn the rings, slowly, until every gate rests beneath the guiding star. Every ring
is tied to the next ring out by a silver thread: a straight thread pulls that ring along with it,
and a crossed thread pulls it back. So it matters which ring you settle first. A settled ring
glows and stays settled.

As the rings settle, the room dims from lamp-lit rose to deep indigo and the lullaby quietens and
warms. Both glide slowly and never jump. When the last gate rests, moonlight runs up through the
gates, the lock opens, and the moon leads you through three slow breaths (in for 4, rest, out
for 6) before it says goodnight.

There is no score, no timer, no way to fail and nothing fast. A turn takes a slow second and a
half, and clicking again does not hurry it.

| Bright start | Dimmed middle | Lock opening | Breathing cue |
| --- | --- | --- | --- |
| ![](screenshots/1-start.jpg) | ![](screenshots/2-dim.jpg) | ![](screenshots/3-open.jpg) | ![](screenshots/4-breathe.jpg) |

## Play

Open `game/index.html` from a static server (for example `node serve.ts`, then
http://localhost:8080) in desktop Chrome. The game makes no network requests and loads no sound
files: the lullaby is generated live with Web Audio.

- **Click** a ring to turn it clockwise. **Right-click** (or shift-click) turns it back.
- **↑ ↓** choose a ring. **← →** turn it (Enter or Space also turns it).
- **M** hushes or restores the lullaby.

## Source

`game/src/`, one job per file:

| File | Job |
| --- | --- |
| `main.js` | boot, the frame loop, and connecting the parts |
| `config.js` | every tunable: ring count, turn pace, dusk speed, breath timings |
| `lock-puzzle.js` | the puzzle rules: rings, threads, turning and settling |
| `ring-motion.js` | eased, unhurried glides between ring places |
| `session-arc.js` | the session's phases (turning, opening, breathing, goodnight) and the dusk |
| `lock-layout.js` | the lock's geometry on screen and pointer hit-testing |
| `dusk-palette.js` | the colours at any dusk, from rose to indigo |
| `draw-night-sky.js` | the sky, stars that come out, and the vignette |
| `draw-lock.js` | the rings, moon-gates, threads, guiding star, sleeping moon and moonbeam |
| `draw-breathing-cue.js` | the breathing orb, the words to breathe by, and the goodnight card |
| `draw-bedside-text.js` | the title, bedtime lines, how-to, and the lamp and lullaby marks |
| `paint-scene.js` | one full frame, put together from the session |
| `lullaby-audio.js` | the generated pad, night air, turn hums and settle chimes |
| `bedside-controls.js` | mouse and keyboard turned into calm intents |
| `shot-scenes.js` | the screenshot scenes, played forward with the real rules |
| `seeded-random.js` | the seeded scramble and star field |

`./make-shots.sh` regenerates `screenshots/` from `shots.json` through the judge check. It fails
on any console error, page error, failed load or external request.

## License

MIT
