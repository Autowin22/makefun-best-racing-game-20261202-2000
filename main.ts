/**
 * Meridian Rush — Sunset Grand Prix
 * A top-down 2D racing game: 3 laps around the Meridian Loop circuit against 5 AI rivals,
 * with drifting, checkpoints, lap counter, speed readout and a checkered finish line.
 *
 * How to run locally:
 * MAKEFUN_OUTPUT_DIR=./out-test node main.ts
 */

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync, rmSync, cpSync, writeFileSync } from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

const targetGameDir = join(outputDir, 'game');
if (existsSync(targetGameDir)) {
  rmSync(targetGameDir, { recursive: true, force: true });
}

const targetScreenshotsDir = join(outputDir, 'screenshots');
if (existsSync(targetScreenshotsDir)) {
  rmSync(targetScreenshotsDir, { recursive: true, force: true });
}

cpSync(join(__dirname, 'game'), targetGameDir, { recursive: true });
cpSync(join(__dirname, 'screenshots'), targetScreenshotsDir, { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
};

const dossier = buildDossier(outputDir, caps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
