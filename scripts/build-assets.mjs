// Erzeugt Platzhalter, sucht eigene Dateien, prüft Masse und schreibt
// public/assets/manifest.json sowie ASSETS.md.
// Läuft automatisch vor «npm run dev» und «npm run build», manuell mit «npm run assets».

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assetSpec, IMAGE_EXT, AUDIO_EXT } from '../src/config/assetSpec.js';
import { buildPng } from './lib/pixelPlaceholders.mjs';
import { buildWav } from './lib/wavSynth.mjs';
import { readImageSize } from './lib/imageSize.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'public', 'assets');
const PLACEHOLDER_DIR = path.join(ASSET_DIR, 'placeholder');
const FINAL_DIR = path.join(ASSET_DIR, 'final');
// Töne nur neu berechnen, wenn sich der Synthesizer geändert hat (Musik braucht einige Sekunden)
const SYNTH_FILE = path.join(ROOT, 'scripts', 'lib', 'wavSynth.mjs');
const audioUpToDate = (file) => fs.existsSync(file) && fs.statSync(file).mtimeMs >= fs.statSync(SYNTH_FILE).mtimeMs;

const c = {
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

// Schreibt nur, wenn sich der Inhalt geändert hat (schont iCloud und Vite-Watcher)
function writeIfChanged(file, data) {
  try {
    const old = fs.readFileSync(file);
    if (Buffer.compare(old, Buffer.from(data)) === 0) return false;
  } catch {
    /* Datei fehlt noch */
  }
  fs.writeFileSync(file, data);
  return true;
}

const version = (file) => Math.round(fs.statSync(file).mtimeMs).toString(36);

function findFinal(key, exts) {
  if (!fs.existsSync(FINAL_DIR)) return [];
  const files = fs.readdirSync(FINAL_DIR);
  return exts
    .map((ext) => files.find((f) => f.toLowerCase() === `${key}.${ext}`.toLowerCase()))
    .filter(Boolean);
}

export function buildAssets({ quiet = false } = {}) {
  fs.mkdirSync(PLACEHOLDER_DIR, { recursive: true });
  fs.mkdirSync(FINAL_DIR, { recursive: true });

  const entries = [];
  const warnings = [];
  let written = 0;

  for (const asset of assetSpec) {
    const entry = {
      key: asset.key,
      type: asset.type,
      width: asset.width,
      height: asset.height,
    };
    if (asset.type === 'spritesheet') {
      Object.assign(entry, { frameWidth: asset.frameWidth, frameHeight: asset.frameHeight, frames: asset.frames });
    }
    if (asset.type === 'audio') entry.loop = !!asset.loop;

    // 1. Platzhalter erzeugen
    if (asset.type === 'audio') {
      const file = path.join(PLACEHOLDER_DIR, `${asset.key}.wav`);
      if (!audioUpToDate(file)) {
        if (writeIfChanged(file, buildWav(asset))) written++;
        else fs.utimesSync(file, new Date(), new Date()); // gleich geblieben: als aktuell markieren
      }
      entry.placeholder = `assets/placeholder/${asset.key}.wav?v=${version(file)}`;
    } else {
      const file = path.join(PLACEHOLDER_DIR, `${asset.key}.png`);
      const fileNoLabel = path.join(PLACEHOLDER_DIR, `${asset.key}.nolabel.png`);
      if (writeIfChanged(file, buildPng(asset, true))) written++;
      if (writeIfChanged(fileNoLabel, buildPng(asset, false))) written++;
      entry.placeholder = `assets/placeholder/${asset.key}.png?v=${version(file)}`;
      entry.placeholderNoLabel = `assets/placeholder/${asset.key}.nolabel.png?v=${version(fileNoLabel)}`;
    }

    // 2. Eigene Datei suchen
    const finals = findFinal(asset.key, asset.type === 'audio' ? AUDIO_EXT : IMAGE_EXT);
    if (finals.length) {
      entry.source = 'final';
      entry.file = finals[0];
      if (asset.type === 'audio') {
        entry.urls = finals.map((f) => `assets/final/${f}?v=${version(path.join(FINAL_DIR, f))}`);
      } else {
        const full = path.join(FINAL_DIR, finals[0]);
        entry.url = `assets/final/${finals[0]}?v=${version(full)}`;
        // 3. Masse prüfen
        const ext = path.extname(finals[0]).slice(1);
        const size = readImageSize(fs.readFileSync(full), ext);
        if (!size) {
          warnings.push(`${finals[0]}: Masse konnten nicht gelesen werden.`);
        } else if (size.width !== asset.width || size.height !== asset.height) {
          entry.sizeMismatch = size;
          warnings.push(
            `${finals[0]} ist ${size.width} × ${size.height} px, erwartet sind ${asset.width} × ${asset.height} px` +
              (asset.frames ? ` (${asset.frames} Frames à ${asset.frameWidth} × ${asset.frameHeight} px nebeneinander)` : '') +
              '.',
          );
        }
      }
    } else {
      entry.source = 'placeholder';
      entry.file = asset.type === 'audio' ? `${asset.key}.wav` : `${asset.key}.png`;
      if (asset.type === 'audio') entry.urls = [entry.placeholder];
      else entry.url = entry.placeholder;
    }
    entries.push(entry);
  }

  // Unbekannte Dateien im final-Ordner melden
  const known = new Set(assetSpec.map((a) => a.key.toLowerCase()));
  for (const f of fs.readdirSync(FINAL_DIR)) {
    if (f.startsWith('.') || f.toLowerCase().endsWith('.md')) continue;
    const base = f.replace(/\.[^.]+$/, '').toLowerCase();
    if (!known.has(base)) warnings.push(`${f} passt zu keinem Schlüssel in assetSpec.js und wird ignoriert.`);
  }

  const finalCount = entries.filter((e) => e.source === 'final').length;
  const manifest = {
    note: 'Automatisch erzeugt von scripts/build-assets.mjs. Nicht von Hand bearbeiten.',
    total: entries.length,
    final: finalCount,
    assets: entries,
  };
  writeIfChanged(path.join(ASSET_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  writeIfChanged(path.join(ROOT, 'ASSETS.md'), assetsMarkdown(entries, finalCount));

  if (!quiet) {
    console.log(c.bold('\nCloud Runner Assets'));
    console.log(`  ${entries.length} Assets, davon ${c.green(finalCount + ' eigene Dateien')}, ${entries.length - finalCount} Platzhalter`);
    console.log(c.dim(`  ${written} Platzhalter-Dateien neu geschrieben`));
  }
  for (const w of warnings) console.warn(c.yellow(`  WARNUNG: ${w}`));
  if (!quiet) console.log('');
  return { total: entries.length, final: finalCount, warnings };
}

function assetsMarkdown(entries, finalCount) {
  const specByKey = Object.fromEntries(assetSpec.map((a) => [a.key, a]));
  const rows = entries.map((e) => {
    const a = specByKey[e.key];
    const size = e.type === 'audio' ? (a.loop ? 'Loop' : 'kurz') : `${e.width} × ${e.height}`;
    const frames = e.frames ? `${e.frames} à ${e.frameWidth} × ${e.frameHeight}` : '';
    let status = e.source === 'final' ? 'eigene Datei' : 'Platzhalter';
    if (e.sizeMismatch) status += ` (falsche Masse: ${e.sizeMismatch.width} × ${e.sizeMismatch.height})`;
    const name = e.source === 'final' ? e.file : `${e.key}.${e.type === 'audio' ? 'mp3 / ogg / wav' : 'png / webp / jpg / svg'}`;
    return `| ${e.key} | ${name} | ${size} | ${frames} | ${status} | ${a.desc} |`;
  });
  return [
    '# Assets',
    '',
    'Automatisch erzeugt von `scripts/build-assets.mjs`. Nicht von Hand bearbeiten.',
    '',
    `Stand: ${finalCount} von ${entries.length} Assets sind eigene Dateien.`,
    '',
    'Eigene Datei einbinden: Datei mit dem Schlüssel als Namen in `public/assets/final/` legen,',
    'z. B. `public/assets/final/feather.png`, dann `npm run assets` (läuft bei `npm run dev` automatisch).',
    'Spritesheets: alle Frames in einer Reihe nebeneinander, von links nach rechts.',
    '',
    '| Schlüssel | Dateiname | Masse (px) | Frames | Status | Beschreibung |',
    '|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

// Direkt aufgerufen (npm run assets)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = Date.now();
  buildAssets();
  console.log(c.dim(`  fertig in ${Date.now() - t} ms\n`));
}
