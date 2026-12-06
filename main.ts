// Mira & the Gullrock Light — a best-point-and-click-game-20261206-2000 entry (Node 22,
// standard library only). The game is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html and its ES modules, no library, no network
// request). This program hands it in: it copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (from the kit's RULES.txt): only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files in all).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list what this entry holds, so the reason is
  // visible in a local run before anything is submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(reportOutput(out));
  process.exitCode = 1;
}

/** A short inventory of what main.ts copied, for the error path above. */
function reportOutput(dir: string): string {
  const lines: string[] = [];
  const walk = (path: string, prefix: string): void => {
    let entries: string[] = [];
    try {
      entries = readdirSync(path);
    } catch {
      lines.push(`${prefix} (cannot be read)`);
      return;
    }
    for (const name of entries.sort()) {
      const full = join(path, name);
      const st = lstatSync(full);
      if (st.isDirectory()) walk(full, `${prefix}${name}/`);
      else lines.push(`${prefix}${name} (${st.size.toLocaleString('en-US')} bytes)`);
    }
  };
  walk(join(dir, 'game'), 'game/');
  walk(join(dir, 'screenshots'), 'screenshots/');
  return lines.join('\n');
}
