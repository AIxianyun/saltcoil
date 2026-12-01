// Hands Saltcoil to the grader. Copies the static game and the browser renders
// into the output directory, then writes dossier.json with the kit library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const saltcoilCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copySaltcoilTree(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameDir = join(root, "game");
  if (!existsSync(join(gameDir, "index.html"))) {
    throw new Error("Saltcoil is missing game/index.html");
  }
  cpSync(gameDir, join(outputDir, "game"), { recursive: true });
  const shots = join(root, "screenshots");
  const shotOut = join(outputDir, "screenshots");
  mkdirSync(shotOut, { recursive: true });
  if (!existsSync(shots)) throw new Error("Saltcoil is missing screenshots/");
  cpSync(shots, shotOut, { recursive: true });
}

function writeSaltcoilDossier(): void {
  copySaltcoilTree();
  try {
    const bytes = buildDossier(outputDir, saltcoilCaps);
    writeFileSync(join(outputDir, "dossier.json"), bytes);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Saltcoil dossier refused: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

writeSaltcoilDossier();
