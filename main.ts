// Hand-in program for "Tidebound Duels" (Node 22, standard library only).
// It copies the playable game (game/) and the screenshots (screenshots/) from beside this file
// into the output directory and writes dossier.json there using the vendored make.fun library.
//
//   node serve.ts                                   play it at http://localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   a local dry run of the hand-in

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's limits. Only text_max_bytes changes the dossier's bytes; the rest make a local run
// fail where the scorer would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Replaces outDir/<name> with a fresh copy, so a file deleted from the repo never lingers in a rerun.
function copyTree(name: string): void {
  const from = join(repoDir, name);
  const to = join(outDir, name);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`main.ts: wrote ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // err.limit names the cap that refused (null when a file or the layout itself is at fault).
  const which = err.limit === null ? 'layout' : `cap ${err.limit}`;
  console.error(`main.ts: no dossier.json written (${which}): ${err.message}`);
  process.exitCode = 1;
}
