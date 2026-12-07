// The Lantern of Hollowmere — hand-in program for make.fun's point-and-click bounty.
//
// Node 22, standard library only. The game itself is the static game/ folder beside
// this file: plain HTML, CSS and ES modules, no build step and no network request.
// This program copies game/ and screenshots/ into the output tree and writes
// dossier.json with the kit's vendored make.fun library, exactly as the gate rebuilds
// it. Locally, set MAKEFUN_OUTPUT_DIR to a writable folder; the grader uses /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: text_max_bytes shapes the dossier; the rest refuse here what the
// gate would refuse there, so a local run is where a too-large entry is caught.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });

const gameSource = join(here, 'game');
const shotSource = join(here, 'screenshots');
if (!existsSync(join(gameSource, 'index.html'))) {
  console.error('main.ts: game/index.html is missing');
  process.exit(1);
}

cpSync(gameSource, join(out, 'game'), { recursive: true });
if (existsSync(shotSource)) {
  cpSync(shotSource, join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${DOSSIER_MAX_BYTES.toLocaleString('en-US')} bytes max)`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: dossier refused: ${error.message}`);
  console.error(`main.ts: limits are ${caps.screenshots?.max ?? DOSSIER_MAX_IMAGES} screenshots of ${(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES).toLocaleString('en-US')} bytes, ${caps.game_max_files?.toLocaleString('en-US')} game entries, ${caps.game_max_bytes?.toLocaleString('en-US')} game bytes.`);
  process.exitCode = 1;
}
