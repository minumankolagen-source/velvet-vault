// Velvet Vault — entrypoint.
// Run:  MAKEFUN_OUTPUT_DIR=out node main.ts
// It stages a clean output directory holding the playable game, the
// screenshots, and a dossier.json that the bounty scorer reads. The
// dossier is produced by the kit's vendored buildDossier, so the file
// the scorer sees is byte-for-byte what that function writes.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, chmodSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The bounty gate's caps, from the competition requirements.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The grader reads /output as another user, so every staged file must
// be world-readable (0644) and every directory world-readable and
// enterable (0755). Copies inherit the repository's read-only modes
// (0444 files, 0555 dirs), which are readable but not the modes the
// grader's rule names, so normalise them explicitly.
function normaliseModes(dir: string): void {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) {
      normaliseModes(p);
      chmodSync(p, 0o755);
    } else {
      chmodSync(p, 0o644);
    }
  }
}

function stageOutput(repoRoot: string, outDir: string): void {
  mkdirSync(outDir, { recursive: true });
  // Clear only the entries INSIDE outDir. In the grader, outDir is a
  // mount point owned by root: removing, renaming or chmodding it fails
  // with EACCES and the whole run exits 1. It starts empty, so clearing
  // its entries is all that is ever needed.
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
  for (const folder of ['game', 'screenshots']) {
    const src = join(repoRoot, folder);
    if (!existsSync(src)) {
      throw new Error(`missing ${folder}/ beside main.ts`);
    }
    cpSync(src, join(outDir, folder), { recursive: true });
  }
  normaliseModes(outDir);
}

function main(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(repoRoot, 'output');
  try {
    stageOutput(repoRoot, outDir);
    const dossier = buildDossier(outDir, DOSSIER_CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    chmodSync(join(outDir, 'dossier.json'), 0o644);
    console.log(`Velvet Vault staged in ${outDir} — dossier.json ${dossier.length} bytes`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message} (limit: ${err.limit ?? 'input'})`);
    } else {
      console.error(err instanceof Error ? err.message : String(err));
    }
    process.exit(1);
  }
}

main();
