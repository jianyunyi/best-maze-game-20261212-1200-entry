// Reproducibly package the playable files and their four photographed moments.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const source = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(output, { recursive: true });
  if (output !== resolve(source)) {
    for (const directory of ['game', 'screenshots']) {
      const destination = join(output, directory);
      rmSync(destination, { recursive: true, force: true });
      cpSync(join(source, directory), destination, { recursive: true });
    }
  }
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Dossier refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
