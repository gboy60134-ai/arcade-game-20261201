/**
 * EMBERFALL hand-in program.
 *
 * Copies game/ and screenshots/ from this repository into the output
 * directory (MAKEFUN_OUTPUT_DIR, or /output by default), then writes
 * /output/dossier.json with buildDossier from vendor/makefun-game.ts.
 *
 * The output directory itself is never removed: its contents are cleared
 * and rebuilt, so a mounted /output keeps working. Both runs write the
 * same bytes: files are copied in sorted order and the dossier is a pure
 * function of the files handed in.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const GAME_DIR = join(REPO_ROOT, 'game');
const SHOTS_DIR = join(REPO_ROOT, 'screenshots');

const SCREENSHOT_LIMIT = 256 * 1024;
const INDEX_LIMIT = 1024 * 1024;
const DOSSIER_TEXT_LIMIT = 163840;

const DOSSIER_CAPS = {
  text_max_bytes: DOSSIER_TEXT_LIMIT,
  screenshots: { max: 4, max_bytes: SCREENSHOT_LIMIT },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** List every file under a directory, depth-first, paths relative to root. */
function listFiles(root: string, base = ''): string[] {
  const out: string[] = [];
  const entries = readdirSync(join(root, base), { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  for (const entry of entries) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...listFiles(root, rel));
    else if (entry.isFile()) out.push(rel);
    else throw new Error(`refusing to hand in a non-file: ${rel}`);
  }
  return out;
}

function checkHandIn(): { gameFiles: string[]; shotFiles: string[] } {
  const index = join(GAME_DIR, 'index.html');
  if (!existsSync(index)) throw new Error('game/index.html is missing');
  if (statSync(index).size > INDEX_LIMIT) throw new Error('game/index.html is over 1 MiB');

  const gameFiles = listFiles(GAME_DIR);
  if (gameFiles.length === 0) throw new Error('game/ holds no files');
  if (gameFiles.length > 993) throw new Error(`game/ holds ${gameFiles.length} entries, over the 993 cap`);

  const shotFiles = listFiles(SHOTS_DIR).filter((f) => !f.startsWith('.'));
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`screenshots/ holds ${shotFiles.length} images, need 3 or 4`);
  }
  for (const name of shotFiles) {
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('-') || name.startsWith('.')) {
      throw new Error(`screenshots/${name}: bad name`);
    }
    const size = statSync(join(SHOTS_DIR, name)).size;
    if (size > SCREENSHOT_LIMIT) throw new Error(`screenshots/${name} is ${size} bytes, over 256 KiB`);
    const bytes = readFileSync(join(SHOTS_DIR, name));
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) throw new Error(`screenshots/${name} is neither PNG nor JPEG`);
  }
  return { gameFiles, shotFiles };
}

/** Empty a directory without removing the directory itself. */
function clearContents(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
  const { gameFiles, shotFiles } = checkHandIn();

  clearContents(outputDir);
  cpSync(GAME_DIR, join(outputDir, 'game'), { recursive: true });
  cpSync(SHOTS_DIR, join(outputDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  // The dossier is text: count its characters and confirm it parses, so a
  // corrupt hand-in fails here instead of at the gate.
  const dossierText = new TextDecoder('utf-8').decode(dossier);
  const parsed = JSON.parse(dossierText) as unknown;
  if (typeof parsed !== 'object' || parsed === null) throw new Error('dossier.json did not parse to an object');

  let gameBytes = 0;
  for (const f of gameFiles) gameBytes += statSync(join(GAME_DIR, f)).size;
  let shotBytes = 0;
  for (const f of shotFiles) shotBytes += statSync(join(SHOTS_DIR, f)).size;

  console.log(`emberfall: wrote ${outputDir}`);
  console.log(`emberfall: game/ ${gameFiles.length} files, ${gameBytes} bytes`);
  console.log(`emberfall: screenshots/ ${shotFiles.length} files, ${shotBytes} bytes`);
  console.log(`emberfall: dossier.json ${dossier.length} bytes (${dossierText.length} chars), sha256 ${sha256(Buffer.from(dossier))}`);
}

main();
