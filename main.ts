// Emberfall Vale — main.ts
// Node 22 standard library only. Copies game/ and screenshots/ from this
// repository to /output (or MAKEFUN_OUTPUT_DIR outside the grader) and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const rootDir = new URL('.', import.meta.url).pathname;

await rm(outDir, { recursive: true, force: true });
await mkdir(join(outDir, 'game'), { recursive: true });
await mkdir(join(outDir, 'screenshots'), { recursive: true });
await cp(join(rootDir, 'game'), join(outDir, 'game'), { recursive: true });
await cp(join(rootDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

await writeFile(join(outDir, 'dossier.json'), buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
}));
console.log('wrote ' + outDir + '/dossier.json');
