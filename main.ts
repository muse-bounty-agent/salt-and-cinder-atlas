// Salt & Cinder Atlas — hand-in program (Node 22, standard library only).
//
// The game is the static site under game/ (index.html plus ES modules, no
// library, no network request, fully offline). This program copies game/
// and screenshots/ beside itself into /output — MAKEFUN_OUTPUT_DIR stands
// in for /output outside the grader — and writes /output/dossier.json with
// the kit's vendored buildDossier, under the same caps the scorer applies:
// at most 4 screenshots of 256 KiB, 993 game entries, 48 MiB of game, and
// a 160 KiB source text. Both grader runs write identical bytes: nothing
// here reads a clock, a random source or the network.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Salt & Cinder Atlas handed in: game/, screenshots/ and dossier.json written.');
