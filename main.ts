// main.ts — Ember Clash hand-in program.
// Copies game/ and screenshots/ to the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.

import { copyFileSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeSorted(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const sourcePath = join(sourceDir, entry);
    const targetPath = join(targetDir, entry);
    if (statSync(sourcePath).isDirectory()) {
      copyTreeSorted(sourcePath, targetPath);
    } else {
      copyFileSync(sourcePath, targetPath);
    }
  }
}

function handInEmberClash(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTreeSorted(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTreeSorted(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, { text_max_bytes: 163840 });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`ember-clash: wrote game, screenshots and dossier (${dossier.length} bytes) to ${outputDir}`);
}

handInEmberClash();
