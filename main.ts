// Lullock: the bedtime puzzle that dims you to sleep.
//
// The game: one slow session with a single rotating puzzle. A sleeping moon rests inside a lock of
// five patterned rings, each with a crescent moon-gate. The player turns the rings, gently, until
// every gate rests beneath the guiding star. Silver threads tie each ring to the next one out, so
// the order in which they are settled matters. As the rings settle, the scene dims from lamp-lit
// rose to deep indigo and the generated Web Audio lullaby quietens. The lock then opens, the moon
// leads three slow breaths, and the night ends with "goodnight". There is no score, no timer, no
// fail state and no fast action.
//
// How to open it: game/ is plain static files (index.html and its ES modules, with no library and
// no network request). Serve it with `node serve.ts`, then open http://localhost:8080 in desktop
// Chrome. To build the entry here, outside the grader's container, run
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// What this program does: it checks that game/ and screenshots/ exist and look right, copies them
// to /output (or MAKEFUN_OUTPUT_DIR), and writes /output/dossier.json with the vendored make.fun
// library. That dossier is what the judge reads: the screenshots, the cover first, then an outline
// of the source.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The gate scorer's own caps; text_max_bytes is the only one that shapes the dossier's bytes. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const FEWEST_SCREENSHOTS = 3;
const SCREENSHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function isDirectory(path: string): boolean {
  return existsSync(path) && lstatSync(path).isDirectory();
}

function isPlainFile(path: string): boolean {
  return existsSync(path) && lstatSync(path).isFile();
}

/** True when the file starts like a PNG or a JPEG. */
function looksLikeImage(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  const png = head.length === 8 && head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return png || jpeg;
}

/** Every problem with the game/ folder that would stop the build; empty when it is ready. */
function problemsWithGame(gameDir: string): string[] {
  if (!isDirectory(gameDir)) return ['game/ is missing: it holds Lullock\'s static files, index.html at its root'];
  if (!isPlainFile(join(gameDir, 'index.html'))) return ['game/index.html is missing: it is the page the browser opens'];
  return [];
}

/** Every problem with the screenshots/ folder that would stop the build; empty when it is ready. */
function problemsWithScreenshots(shotsDir: string): string[] {
  if (!isDirectory(shotsDir)) return ['screenshots/ is missing: run ./make-shots.sh to take the judge\'s screenshots'];
  const problems: string[] = [];
  const names = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  const limit = CAPS.screenshots!;
  if (names.length < FEWEST_SCREENSHOTS || names.length > limit.max) {
    problems.push(`screenshots/ holds ${names.length} files; it needs ${FEWEST_SCREENSHOTS} to ${limit.max} images`);
  }
  for (const name of names) {
    const path = join(shotsDir, name);
    if (!SCREENSHOT_NAME.test(name)) problems.push(`screenshots/${name}: use only letters, digits and . _ - in the name`);
    if (!isPlainFile(path)) problems.push(`screenshots/${name} is not a plain file`);
    else if (lstatSync(path).size > limit.max_bytes) problems.push(`screenshots/${name} is over ${limit.max_bytes} bytes`);
    else if (!looksLikeImage(path)) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}

/** Stop with every problem listed, one per line, and exit code 1. */
function stop(heading: string, problems: string[]): never {
  console.error([`main.ts: ${heading}`, ...problems.map((problem) => `  - ${problem}`)].join('\n'));
  process.exit(1);
}

function buildLullockEntry(): void {
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  const problems = [...problemsWithGame(gameDir), ...problemsWithScreenshots(shotsDir)];
  if (problems.length > 0) stop('Lullock is not ready to build:', problems);

  mkdirSync(outputDir, { recursive: true });
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    const over = error.limit === null ? '' : ` (over the ${error.limit} cap)`;
    stop('no dossier.json written: buildDossier refused the entry', [`${error.message}${over}`]);
  }
  console.log(`main.ts: Lullock's dossier.json is written to ${outputDir}`);
}

buildLullockEntry();
