// Starfield Salvage — the hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
//
// The grader mounts /output itself (root-owned): this program never
// removes, recreates or chmods the output directory itself — it clears
// only the entries inside it, then chmods every copied file 0644 and
// every copied directory 0755, since the grader reads /output as another
// user. Paths resolve from this file, never from the working directory
// (the grader runs with cwd /).
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

// Clear only the entries INSIDE the output directory; the directory
// itself is the grader's mount point and must stay put.
if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

// Copies keep the repository's read-only modes (0444/0555); make every
// copied file world-readable and every directory world-readable+enterable.
function chmodTree(path) {
  const st = lstatSync(path);
  chmodSync(path, st.isDirectory() ? 0o755 : 0o644);
  if (st.isDirectory()) for (const e of readdirSync(path)) chmodTree(join(path, e));
}
chmodTree(join(outputDir, 'game'));
chmodTree(join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
// writeFileSync takes the process umask; pin the dossier world-readable
// like everything else the grader reads.
chmodSync(join(outputDir, 'dossier.json'), 0o644);

console.log(`handed in ${outputDir}: game/ + screenshots/ + dossier.json (${dossier.length} bytes)`);
