// Platzhalter-Grafiken als Pixel-Art (PNG). Gezeichnet auf halber Auflösung
// (1 Kunstpixel = 2 × 2 Bildpixel) und ohne Glättung vergrössert, wie die Spielfigur.
// Palette: dunkler Nachthimmel und Neonfarben, Akzent Lime (wie das Stirnband).
// Alles deterministisch (fester Zufalls-Seed pro Asset).

import { Canvas, band, bayer, textWidth } from './pixel.mjs';

const S = 2; // Kunstpixel → Bildpixel

export const PAL = {
  ink: '#1a1226',
  night: '#0b0616',
  deep: '#2a1d55',
  violet: '#3d2266',
  lav: '#9a86d8',
  lilac: '#c9b8ff',
  white: '#f6f7ff',
  cyan: '#3ef0ff',
  cyanDark: '#1a9ab8',
  pink: '#ff3fa4',
  yellow: '#ffd23f',
  orange: '#ff9a00',
  lime: '#c6ff1a',
  limeDark: '#7fb000',
  red: '#ff3355',
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Schlüssel als kleines Etikett unten rechts (Kunstpixel-Schrift) */
function label(c, text, x = 0, y = 0, w = c.w, h = c.h) {
  const tw = textWidth(text);
  if (tw + 6 > w || h < 14) return;
  const lx = x + w - tw - 4;
  const ly = y + h - 10;
  c.rect(lx - 2, ly - 2, tw + 4, 11, '#0b0616c0');
  c.text(text, lx, ly, '#ffffff');
}

/** Dithering-Schein (halbtransparent wirkend) um einen Punkt */
function glow(c, cx, cy, r, color, strength = 0.5, wrap = false) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
      if (d <= 1 && (1 - d) * strength > bayer(x, y)) (wrap ? c.setWrap(x, y, color) : c.set(x, y, color));
    }
  }
}

/* ------------------------------------------------------------------ */
/* Wolken                                                               */
/* ------------------------------------------------------------------ */

const CLOUD_COLORS = {
  normal: { band: ['#ffffff', '#eef1ff', '#d3dbf4', '#a9b4dc', '#7d88bc'], outline: '#2a1d55', hi: '#ffffff' },
  storm: { band: ['#b9bdd2', '#9196b0', '#6b7090', '#4c5072', '#363955'], outline: '#14101f', hi: '#cfd2e2' },
  rain: { band: ['#dde7fa', '#b6c6e6', '#8a9dc8', '#62749f', '#46557e'], outline: '#1d2347', hi: '#eef3ff' },
  speed: { band: ['#ffffff', '#eef1ff', '#d3dbf4', '#a9b4dc', '#7d88bc'], outline: '#2a1d55', hi: '#ffffff' },
  ice: { band: ['#f4ffff', '#c8f4ff', '#8fdcf4', '#5ab4dc', '#3a86b4'], outline: '#14305a', hi: '#ffffff' },
  crumble: { band: ['#e8dcf0', '#c8b8d8', '#a090b8', '#7a6a98', '#5a4a78'], outline: '#2a1d40', hi: '#f6eefc' },
  // Federwolke: Violett wie Cloudmonster
  spring: { band: ['#f2ecff', '#d6c8ff', '#a995ff', '#7f68dc', '#5a44b0'], outline: '#22164f', hi: '#ffffff' },
};

/** Wolkenform aus Kreisen auf eine Fläche zeichnen (Füllfarbe egal, wird danach schattiert) */
function cloudMask(c, ox, w, R, { top, bottom, jitter = 1, small = false }) {
  const pad = 3;
  const n = Math.max(3, Math.round((w - 16) / (small ? 22 : 34)));
  const fill = '#ffffff';
  // Grundkörper mit runder Unterkante
  const r0 = (bottom - top) / 2;
  c.circle(ox + pad + 9 + r0, top + r0, r0, fill);
  c.circle(ox + w - pad - 9 - r0, top + r0, r0, fill);
  c.rect(ox + pad + 9 + r0, top, w - 2 * (pad + 9 + r0), bottom - top, fill);
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    const edge = k === 0 || k === n - 1;
    const r = edge ? 14 + R() * 3 : (small ? 14 : 20) + R() * (small ? 5 : 7) * jitter;
    const cx = ox + pad + r + t * (w - 2 * pad - 2 * r) + (edge ? 0 : (R() - 0.5) * 9 * jitter);
    const cy = edge ? bottom - r + 1 : top + (R() - 0.3) * 4 * jitter;
    c.circle(cx, cy, r, fill);
  }
}

/** Schattierung: oben hell, unten dunkel, Oberkante mit Lichtkante */
function shadeCloud(c, colors, top, bottom, x0 = 0, x1 = c.w) {
  c.shade((x, y) => {
    if (x < x0 || x >= x1) return null;
    if (!c.alpha(x, y - 1)) return colors.hi;
    const t = (y - (top - 12)) / (bottom - top + 14);
    return band(colors.band, t, x, y, 0.3);
  });
}

function cloudImage(key, W, H, withLabel) {
  const type = key.split('_')[1];
  const w = W / S;
  const h = H / S;
  const col = CLOUD_COLORS[type];
  const R = rng(hashSeed(key));
  const c = new Canvas(w, h);
  const top = 24;
  const bottom = 56;
  cloudMask(c, 0, w, R, { top, bottom, jitter: type === 'storm' ? 1.5 : 1, small: type === 'storm' });
  if (type === 'storm') {
    // ausgefranste Unterkante
    for (let x = 8; x < w - 8; x += 5 + Math.floor(R() * 5)) c.poly([[x - 3, bottom - 1], [x, bottom + 3 + R() * 4], [x + 3, bottom - 1]], '#ffffff');
  }
  shadeCloud(c, col, top, bottom);
  // Details im Inneren
  if (type === 'speed') {
    for (let x = Math.round(w * 0.12); x < w * 0.88; x++) {
      if (!c.alpha(x, 38)) continue;
      c.set(x, 37, PAL.lime);
      c.set(x, 38, PAL.lime);
      c.set(x, 39, PAL.limeDark);
    }
    for (let i = 0; i < 4; i++) {
      const y = 27 + i * 5;
      const len = 6 + Math.floor(R() * 12);
      for (let x = 8 + i * 2; x < 8 + i * 2 + len; x += 1) if (c.alpha(x, y)) c.set(x, y, i % 2 ? PAL.lime : '#e8ffb0');
    }
  }
  if (type === 'ice') {
    // Glanzlichter
    for (let i = 0; i < Math.round(w / 30); i++) {
      const x = Math.round(8 + R() * (w - 16));
      for (let k = 0; k < 4; k++) if (c.alpha(x + k, 30 + k)) c.set(x + k, 30 + k, '#ffffff');
    }
  }
  if (type === 'crumble') {
    // Risse
    for (let i = 0; i < Math.round(w / 28); i++) {
      let x = Math.round(10 + R() * (w - 20));
      for (let y = 30; y < 54; y++) {
        x += Math.round((R() - 0.5) * 2);
        if (c.alpha(x, y)) c.set(x, y, '#4a3a68');
      }
    }
  }
  if (type === 'spring') {
    // Pfeile nach oben (Lime wie das Stirnband)
    for (let x0 = 22; x0 < w - 22; x0 += 34) {
      for (let k = 0; k < 5; k++) {
        for (const x of [x0 - k, x0 + k]) if (c.alpha(x, 32 + k)) c.set(x, 32 + k, k < 4 ? PAL.lime : PAL.limeDark);
        for (const x of [x0 - k, x0 + k]) if (c.alpha(x, 38 + k)) c.set(x, 38 + k, k < 4 ? '#e8ffb0' : PAL.limeDark);
      }
    }
  }
  if (type === 'storm') {
    for (let i = 0; i < Math.round(w / 40); i++) {
      const x = 12 + R() * (w - 24);
      const y = 32 + R() * 12;
      for (let k = -6; k <= 6; k++) if (c.alpha(Math.round(x + k), Math.round(y - Math.abs(k) * 0.4))) c.set(x + k, y - Math.abs(k) * 0.4, '#3a3d5c');
    }
  }
  c.outline(col.outline);
  if (type === 'ice') {
    // Eiszapfen
    for (let x = 10; x < w - 10; x += 7 + Math.floor(R() * 6)) {
      const len = 3 + Math.floor(R() * 5);
      for (let k = 0; k < len; k++) c.rect(x - (k < 2 ? 1 : 0), bottom + k, k < 2 ? 3 : 1, 1, k < len - 1 ? '#c8f4ff' : '#ffffff');
    }
  }
  if (type === 'spring') {
    // Sprungfedern unter der Wolke
    for (let x = 18; x < w - 18; x += 30) {
      for (let k = 0; k < 4; k++) {
        const y = bottom - 3 + k * 2;
        c.rect(x - 4, y, 9, 1, k % 2 ? '#8a8fb0' : '#e6e8f4');
        c.rect(x - 4, y + 1, 9, 1, '#3a3d5c');
      }
    }
  }
  if (type === 'rain') {
    for (let i = 0; i < Math.round(w / 12); i++) {
      const x = Math.round(10 + R() * (w - 20));
      const y = bottom + 2 + Math.floor(R() * 3);
      c.rect(x, y, 1, 3, i % 2 ? PAL.cyan : '#78c8ff');
    }
  }
  if (withLabel) label(c, key);
  return c;
}

/* ------------------------------------------------------------------ */
/* Gewitterwolke (4 Frames)                                             */
/* ------------------------------------------------------------------ */

function thunderSheet(key, asset, withLabel) {
  const fw = asset.frameWidth / S;
  const fh = asset.frameHeight / S;
  const sheet = new Canvas(fw * asset.frames, fh);
  for (let f = 0; f < asset.frames; f++) {
    const c = new Canvas(fw, fh);
    const lit = f === 2;
    if (lit) glow(c, fw / 2, 56, 46, '#ffd23f', 0.45);
    const cl = new Canvas(fw, fh);
    cloudMask(cl, 0, fw, rng(4242), { top: 22, bottom: 54, jitter: 1.3, small: true });
    shadeCloud(cl, { band: lit ? ['#7a6aa8', '#5a4a88', '#4a3a72', '#8a6a5a', '#d8a040'] : ['#5a4a88', '#463a72', '#34295a', '#251c44', '#1a1430'], hi: lit ? '#9a8ac8' : '#6a5a9a' }, 22, 54);
    cl.outline(PAL.night);
    c.blit(cl, 0, 0);
    // böse Augen
    const eye = f === 0 ? PAL.yellow : '#fff6c0';
    c.rect(52, 40, 5, 3, eye);
    c.rect(71, 40, 5, 3, eye);
    c.line(49, 35, 57, 38, PAL.night);
    c.line(79, 35, 71, 38, PAL.night);
    c.line(49, 36, 57, 39, PAL.night);
    c.line(79, 36, 71, 39, PAL.night);
    // Blitz
    const bolt = (s) => {
      const pts = [[64, 52], [56, 52 + 17 * s], [63, 52 + 17 * s], [53, 52 + 43 * s], [73, 52 + 20 * s], [66, 52 + 20 * s], [72, 52]];
      const b = new Canvas(fw, fh);
      b.poly(pts, PAL.yellow);
      b.outline(PAL.orange);
      c.blit(b, 0, 0);
      c.line(63, 54, 59, 52 + 16 * s, '#ffffff');
    };
    if (f === 1) bolt(0.45);
    if (f === 2) bolt(0.98);
    if (f === 3) bolt(0.6);
    if (withLabel) label(c, `${key} #${f}`);
    sheet.blit(c, f * fw, 0);
  }
  return sheet;
}

/* ------------------------------------------------------------------ */
/* Spielfigur (nur Ersatz, falls keine eigene Datei vorhanden ist)      */
/* ------------------------------------------------------------------ */

function nimbusSheet(fullKey, asset, withLabel) {
  // *_shoes: nur die Schuhe (weiss), deckungsgleich zum Sheet ohne Endung
  const shoesOnly = fullKey.endsWith('_shoes');
  const key = fullKey.replace(/_shoes$/, '');
  if (shoesOnly) withLabel = false;
  const fw = (asset.frameWidth || asset.width) / S;
  const fh = (asset.frameHeight || asset.height) / S;
  const frames = asset.frames || 1;
  const sheet = new Canvas(fw * frames, fh);
  for (let f = 0; f < frames; f++) {
    const c = new Canvas(fw, fh);
    const cx = 40; // Kopfmitte (79 / 2)
    const phase = (f / frames) * Math.PI * 2;
    const bob = key === 'nimbus_run' ? Math.round(Math.abs(Math.sin(phase)) * 1.5) : 0;
    // Beine und Schuhe
    const legs = key === 'nimbus_run' ? [Math.sin(phase) * 7, -Math.sin(phase) * 7] : [-6, 6];
    for (const [i, dx] of legs.entries()) {
      if (!shoesOnly) c.line(cx - 3 + i * 6, 44, cx - 3 + i * 6 + dx, 57, '#8f9cc8');
      c.rect(cx - 7 + i * 6 + dx, 56, 11, 5, PAL.white);
      c.rect(cx - 7 + i * 6 + dx, 60, 11, 2, '#8f9cc8');
    }
    if (shoesOnly) {
      sheet.blit(c, f * fw, 0);
      continue;
    }
    // Wolkenkopf
    c.circle(cx, 30 - bob, 15, PAL.white);
    c.circle(cx - 10, 24 - bob, 8, PAL.white);
    c.circle(cx + 2, 18 - bob, 10, PAL.white);
    c.circle(cx + 12, 24 - bob, 8, PAL.white);
    c.shade((x, y) => (y > 36 - bob ? '#d3dbf4' : null));
    c.outline(PAL.ink);
    // Stirnband und Augen
    c.rect(cx - 14, 22 - bob, 29, 3, PAL.lime);
    c.poly([[cx - 14, 22 - bob], [cx - 26, 18 - bob], [cx - 24, 24 - bob]], PAL.lime);
    const hurt = key === 'nimbus_hurt';
    for (const ex of [cx + 4, cx + 10]) {
      if (hurt) {
        c.line(ex - 1, 29 - bob, ex + 1, 31 - bob, PAL.ink);
        c.line(ex + 1, 29 - bob, ex - 1, 31 - bob, PAL.ink);
      } else c.rect(ex, 28 - bob, 2, 3, PAL.ink);
    }
    if (withLabel) label(c, frames > 1 ? `${key} #${f}` : key);
    sheet.blit(c, f * fw, 0);
  }
  return sheet;
}

/* ------------------------------------------------------------------ */
/* Sammelobjekte, Checkpoint, Ziel                                      */
/* ------------------------------------------------------------------ */

function feather() {
  const c = new Canvas(32, 32);
  glow(c, 16, 16, 15, PAL.cyan, 0.35);
  const f = new Canvas(32, 32);
  const a = [25, 4];
  const b = [7, 27];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = -(b[1] - a[1]) / len;
  const ny = (b[0] - a[0]) / len;
  for (let t = 0.05; t <= 0.92; t += 0.01) {
    const qx = a[0] + (b[0] - a[0]) * t;
    const qy = a[1] + (b[1] - a[1]) * t;
    const hw = 6.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7);
    for (let s = -hw; s <= hw; s += 0.4) {
      // kleine Kerbe auf einer Seite (typische Federform)
      if (s > 0 && t > 0.42 && t < 0.47) continue;
      const k = Math.abs(s) / Math.max(hw, 0.1);
      const color = k > 0.75 ? '#3ec8f0' : k > 0.45 ? '#bff4ff' : PAL.white;
      f.set(qx + nx * s, qy + ny * s, color);
    }
  }
  f.outline(PAL.ink);
  f.line(25, 4, 6, 28, '#ffffff');
  f.line(24, 4, 5, 28, '#8f9cc8');
  f.set(17, 10, PAL.lime);
  f.set(18, 10, PAL.lime);
  c.blit(f, 0, 0);
  return c;
}

function cloudElement() {
  const c = new Canvas(32, 32);
  glow(c, 16, 16, 15, PAL.cyan, 0.5);
  const g = new Canvas(32, 32);
  const hex = [0, 1, 2, 3, 4, 5].map((i) => [16 + Math.cos((Math.PI / 3) * i - Math.PI / 2) * 12, 16 + Math.sin((Math.PI / 3) * i - Math.PI / 2) * 12]);
  g.poly(hex, '#ffffff');
  g.shade((x, y) => band(['#e6ffff', '#9ff4ff', PAL.cyan, PAL.cyanDark], (y - 4) / 24, x, y));
  // kleine Wolke im Inneren
  g.circle(13, 18, 3.2, PAL.white);
  g.circle(17, 16, 4, PAL.white);
  g.circle(20.5, 18.5, 2.8, PAL.white);
  g.rect(11, 18, 11, 3, PAL.white);
  g.outline(PAL.ink);
  g.rect(10, 9, 2, 2, '#ffffff');
  c.blit(g, 0, 0);
  return c;
}

function oldShoe() {
  const c = new Canvas(32, 32);
  c.poly([[3, 23], [4, 15], [8, 12], [13, 11], [16, 15], [21, 16], [27, 18], [29, 23]], '#8a7a68');
  c.shade((x, y) => (y > 19 ? '#6e5e4e' : null));
  c.rect(3, 23, 27, 3, '#d8d0c3');
  c.rect(17, 17, 4, 3, '#5a7a4a');
  c.line(11, 13, 13, 15, '#f3ead8');
  c.line(13, 12, 15, 14, '#f3ead8');
  c.outline(PAL.ink);
  return c;
}

function checkpoint() {
  const c = new Canvas(48, 80);
  c.rect(10, 4, 3, 74, PAL.lilac);
  c.poly([[13, 5], [37, 10], [13, 17]], PAL.lime);
  c.line(13, 15, 32, 10, PAL.limeDark);
  c.rect(4, 52, 40, 3, PAL.white);
  c.poly([[5, 55], [43, 55], [41, 66], [7, 66]], PAL.cyanDark);
  c.rect(7, 55, 34, 2, PAL.cyan);
  c.rect(8, 66, 2, 11, PAL.lilac);
  c.rect(38, 66, 2, 11, PAL.lilac);
  for (const x of [14, 21, 28]) {
    c.rect(x, 45, 5, 7, PAL.white);
    c.rect(x + 1, 46, 3, 2, PAL.cyan);
  }
  c.rect(34, 40, 7, 12, '#bfe9ff');
  c.outline(PAL.ink);
  return c;
}

function finish() {
  const c = new Canvas(128, 200);
  for (const x0 of [8, 106]) {
    c.rect(x0, 20, 14, 178, PAL.ink);
    for (let y = 24; y < 196; y += 10) c.rect(x0 + 3, y, 8, 5, PAL.lime);
  }
  c.rect(3, 3, 122, 42, PAL.white);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) c.rect(5 + i * 4, 37 + j * 4, 4, 4, PAL.ink);
  const tw = textWidth('ZIEL', 4, 1);
  c.text('ZIEL', Math.round((128 - tw) / 2), 8, PAL.ink, 4);
  c.outline(PAL.night);
  return c;
}

/* ------------------------------------------------------------------ */
/* Hintergründe                                                         */
/* ------------------------------------------------------------------ */

function gradientSky(c, colors, y0 = 0, y1 = c.h) {
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) c.set(x, y, band(colors, (y - y0) / (y1 - y0), x, y));
  }
}

function starfield(c, R, count, maxY) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(R() * c.w);
    const y = Math.floor(R() * maxY);
    const big = R() < 0.08;
    const col = R() < 0.5 ? PAL.white : PAL.lilac;
    c.set(x, y, col);
    if (big) {
      c.set(x - 1, y, '#9a86d8');
      c.set(x + 1, y, '#9a86d8');
      c.set(x, y - 1, '#9a86d8');
      c.set(x, y + 1, '#9a86d8');
    }
  }
}

/** Gipfelkette, horizontal kachelbar: y(x) = min über Gipfel */
function ridge(c, R, { count, minY, maxY, slope, fill, snow, shadow }) {
  const W = c.w;
  const peaks = Array.from({ length: count }, (_, i) => ({ x: (i + R() * 0.6) * (W / count), y: minY + R() * (maxY - minY), s: slope * (0.75 + R() * 0.5) }));
  for (let x = 0; x < W; x++) {
    let top = c.h;
    let near = peaks[0];
    for (const p of peaks) {
      for (const off of [-W, 0, W]) {
        const v = p.y + Math.abs(x - (p.x + off)) * p.s;
        if (v < top) {
          top = v;
          near = { ...p, x: p.x + off };
        }
      }
    }
    top = Math.round(top);
    for (let y = top; y < c.h; y++) {
      let col = fill;
      if (shadow && x > near.x && bayer(x, y) < 0.85) col = shadow;
      if (snow && y < near.y + 14 + (x % 3)) col = snow;
      c.set(x, y, col);
    }
    if (snow) c.set(x, top, '#ffffff');
  }
}

function cloudBank(c, R, { baseY, minR, maxR, step, colors, rim, outline }) {
  const W = c.w;
  const bank = new Canvas(W, c.h);
  for (let x = 0; x < W; x += step * (0.7 + R() * 0.6)) {
    const r = minR + R() * (maxR - minR);
    bank.circle(x, baseY + R() * r * 0.35, r, '#ffffff', true);
  }
  bank.rect(0, Math.round(baseY + maxR * 0.3), W, c.h, '#ffffff');
  bank.shade((x, y) => {
    const up = bank.alpha(x, y - 1) === 0;
    const upLeft = bank.alpha(((x - 2) % W + W) % W, y - 2) === 0;
    if (rim && (up || upLeft)) return rim;
    return band(colors, (y - (baseY - maxR)) / (c.h - (baseY - maxR)), x, y, 0.4);
  });
  if (outline) bank.outline(outline, true);
  c.blit(bank, 0, 0);
}

function skyline(c, R, { baseY, minH, maxH, fill, light, density, gable = false, neon = 0, towers = 0 }) {
  const W = c.w;
  let x = 0;
  while (x < W) {
    const bw = 24 + Math.floor(R() * 44);
    const bh = minH + Math.floor(R() * (maxH - minH));
    const top = baseY - bh;
    const roofH = gable ? 8 + Math.floor(R() * 12) : 0;
    const antenna = !gable && R() < 0.4;
    for (let i = 0; i < bw; i++) for (let y = top; y < c.h; y++) c.setWrap(x + i, y, fill);
    if (roofH) c.poly([[x - 2, top], [x + bw / 2, top - roofH], [x + bw + 2, top]], fill, true);
    if (antenna) for (let y = top - 10; y < top; y++) c.setWrap(x + Math.floor(bw * 0.6), y, fill);
    const R2 = rng(Math.floor(x * 7 + baseY));
    for (let wy = top + 5; wy < baseY - 4; wy += 7) {
      for (let wx = x + 4; wx < x + bw - 5; wx += 6) {
        if (R2() < density) {
          const col = R2() < 0.8 ? light : PAL.orange;
          c.setWrap(wx, wy, col);
          c.setWrap(wx + 1, wy, col);
          c.setWrap(wx, wy + 1, col);
          c.setWrap(wx + 1, wy + 1, col);
        }
      }
    }
    // Leuchtreklame
    if (neon && R() < neon) {
      const nx = x + 3 + Math.floor(R() * Math.max(1, bw - 18));
      const ny = top + 6 + Math.floor(R() * 20);
      const col = R() < 0.5 ? PAL.pink : PAL.cyan;
      glow(c, nx + 7, ny + 2, 11, col, 0.35, true);
      for (let i = 0; i < 14; i++) {
        c.setWrap(nx + i, ny, col);
        c.setWrap(nx + i, ny + 4, col);
      }
      for (let j = 0; j < 5; j++) {
        c.setWrap(nx, ny + j, col);
        c.setWrap(nx + 13, ny + j, col);
      }
    }
    x += bw + (R() < 0.3 ? 4 + Math.floor(R() * 14) : 0);
  }
  // Doppeltürme mit Kuppeln
  for (let t = 0; t < towers; t++) {
    const tx = Math.floor((t + 0.3 + R() * 0.4) * (W / towers));
    const th = maxH + 45;
    for (const dx of [-13, 13]) {
      const x0 = tx + dx - 7;
      for (let i = 0; i < 15; i++) for (let y = baseY - th; y < c.h; y++) c.setWrap(x0 + i, y, fill);
      c.poly([[x0 - 1, baseY - th], [x0 + 7.5, baseY - th - 20], [x0 + 16, baseY - th]], fill, true);
      for (let y = baseY - th - 27; y < baseY - th - 18; y++) c.setWrap(x0 + 7, y, fill);
      for (let y = 0; y < 8; y++) for (let i = 0; i < 4; i++) c.setWrap(x0 + 5 + i, baseY - th + 14 + y, light);
      for (let y = 0; y < 5; y++) for (let i = 0; i < 5; i++) c.setWrap(x0 + 5 + i, baseY - th + 34 + y, PAL.yellow);
    }
    for (let i = 0; i < 12; i++) for (let y = baseY - th + 30; y < c.h; y++) c.setWrap(tx - 6 + i, y, fill);
  }
}

function synthSun(c, cx, cy, r, colors, stripes = true) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    // Streifen in der unteren Hälfte (Retro-Sonne)
    if (stripes && y > cy) {
      const k = (y - cy) / r;
      const gap = Math.round(1 + k * 4);
      if ((y - Math.floor(cy)) % 7 < gap && y > cy + 3) continue;
    }
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) c.set(x, y, band(colors, (y - (cy - r)) / (2 * r), x, y));
    }
  }
}

const SKY = {
  1: ['#0b0616', '#130c2a', '#1d1640', '#2a1d55', '#3d2266', '#5a2670', '#7a2a72'],
  2: ['#1d1640', '#33245e', '#5a307a', '#923a84', '#d4487a', '#ff6a5a', '#ff9a3a', '#ffc04a'],
  3: ['#0e2a52', '#16406e', '#245e90', '#3f86b0', '#7ab4c8', '#ffd0a0', '#ffe08a', '#fff0c0'],
};

function background(key) {
  const [, lvl, layer] = key.match(/^bg_l(\d)_(\w+)$/);
  const n = Number(lvl);
  const R = rng(hashSeed(key));
  if (layer === 'sky') {
    const c = new Canvas(640, 360);
    gradientSky(c, SKY[n]);
    if (n === 1) {
      starfield(c, R, 220, 230);
      glow(c, 505, 70, 46, '#c9b8ff', 0.4);
      c.circle(505, 70, 20, '#e8e6ff');
      c.circle(498, 64, 4, '#c9c6ec');
      c.circle(511, 77, 3, '#c9c6ec');
      c.circle(512, 62, 2, '#c9c6ec');
    }
    if (n === 2) {
      starfield(c, R, 60, 90);
      glow(c, 150, 330, 120, '#ffd080', 0.45);
      synthSun(c, 150, 330, 44, ['#fff0b0', '#ffd23f', '#ff9a3a', '#ff5a5a']);
    }
    if (n === 3) {
      // Lichtstrahlen
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        for (let r = 40; r < 420; r++) {
          const x = 450 + Math.cos(ang) * r;
          const y = 250 + Math.sin(ang) * r;
          for (let w = -6; w <= 6; w++) {
            const px = x - Math.sin(ang) * w;
            const py = y + Math.cos(ang) * w;
            if (bayer(Math.floor(px), Math.floor(py)) < 0.09) c.set(px, py, '#fff3d0');
          }
        }
      }
      glow(c, 450, 250, 110, '#fff0c0', 0.6);
      c.circle(450, 250, 32, '#fffdf2');
    }
    return c;
  }
  const c = new Canvas(1280, 360);
  if (n === 1) {
    if (layer === 'far') skyline(c, R, { baseY: 330, minH: 20, maxH: 60, fill: '#2a1d55', light: '#9a86d8', density: 0.1 });
    if (layer === 'mid') skyline(c, R, { baseY: 360, minH: 70, maxH: 130, fill: '#1a1230', light: PAL.yellow, density: 0.3, gable: true, neon: 0.35, towers: 1 });
    if (layer === 'near') {
      skyline(c, R, { baseY: 360, minH: 20, maxH: 55, fill: '#0b0616', light: '#ffb347', density: 0.15, neon: 0.2 });
      // Lichterkette
      for (let x = 30; x < 1280; x += 210) {
        const y0 = 300 + R() * 15;
        for (let k = 0; k <= 110; k++) {
          const t = k / 110;
          const y = y0 + 2 * t * (1 - t) * 30;
          c.setWrap(x + k, y, '#0b0616');
          if (k % 11 === 5) {
            c.setWrap(x + k, y + 2, PAL.yellow);
            c.setWrap(x + k, y + 3, '#ffe9a0');
          }
        }
      }
    }
  }
  if (n === 2) {
    if (layer === 'far') ridge(c, R, { count: 7, minY: 165, maxY: 215, slope: 0.9, fill: '#6a4a8a', snow: '#e8c8f0', shadow: '#553a78' });
    if (layer === 'mid') ridge(c, R, { count: 5, minY: 200, maxY: 250, slope: 1.05, fill: '#3a2a6a', snow: '#f4c0e0', shadow: '#2a1d55' });
    if (layer === 'near') {
      ridge(c, R, { count: 4, minY: 295, maxY: 320, slope: 0.45, fill: '#1a1226' });
      for (let x = 0; x < 1280; x += 12 + Math.floor(R() * 24)) {
        const th = 24 + Math.floor(R() * 30);
        const base = 330 + Math.floor(R() * 15);
        c.poly([[x, base - th], [x + th * 0.28, base], [x - th * 0.28, base]], '#100a1c', true);
      }
      c.rect(0, 340, 1280, 20, '#100a1c');
    }
  }
  if (n === 3) {
    if (layer === 'far') {
      ridge(c, R, { count: 6, minY: 200, maxY: 250, slope: 0.85, fill: '#4a5a8a', snow: '#e6ffff', shadow: '#3a4a7a' });
      cloudBank(c, R, { baseY: 295, minR: 18, maxR: 38, step: 34, colors: ['#ffffff', '#e6eeff', '#c9d4f0'] });
    }
    if (layer === 'mid') cloudBank(c, R, { baseY: 310, minR: 28, maxR: 58, step: 54, colors: ['#ffffff', '#eef1ff', '#d3dbf4', '#a9b4dc'], rim: PAL.yellow });
    if (layer === 'near') cloudBank(c, R, { baseY: 345, minR: 34, maxR: 74, step: 74, colors: ['#ffffff', '#eef1ff', '#d3dbf4', '#a9b4dc'], rim: '#ffe08a', outline: '#6a7ab0' });
  }
  return c;
}

/* ------------------------------------------------------------------ */
/* Menügrafiken                                                         */
/* ------------------------------------------------------------------ */

function outlinedText(c, text, x, y, scale, fill, shade, shadow) {
  const t = new Canvas(c.w, c.h);
  t.text(text, x, y, fill, scale);
  const h = 7 * scale;
  t.shade((px, py) => (py > y + h * 0.62 ? shade : null));
  const o = new Canvas(c.w, c.h);
  o.blit(t, 0, 0);
  o.outline(PAL.ink);
  o.outline(PAL.ink);
  if (shadow) {
    const sh = new Canvas(c.w, c.h);
    sh.blit(o, 0, 0);
    sh.shade(() => shadow);
    c.blit(sh, 3, 3);
  }
  c.blit(o, 0, 0);
}

function titleLogo() {
  const c = new Canvas(400, 120);
  const w1 = textWidth('CLOUD', 7);
  outlinedText(c, 'CLOUD', Math.round((400 - w1) / 2), 6, 7, PAL.white, '#c9d4f0', PAL.cyan);
  const w2 = textWidth('RUNNER', 6);
  outlinedText(c, 'RUNNER', Math.round((400 - w2) / 2), 66, 6, PAL.lime, PAL.limeDark, PAL.pink);
  for (const [x, y, l] of [[18, 76, 50], [8, 86, 64], [26, 96, 40], [332, 76, 50], [328, 86, 64], [336, 96, 40]]) c.rect(x, y, l, 3, PAL.white);
  return c;
}

function titleBg() {
  const c = new Canvas(640, 360);
  gradientSky(c, ['#0b0616', '#1d1640', '#3d2266', '#7a2a72', '#c03a7a', '#ff5a7a'], 0, 250);
  starfield(c, rng(77), 200, 170);
  glow(c, 320, 210, 140, '#ff5a9a', 0.35);
  synthSun(c, 320, 210, 74, ['#fff0b0', '#ffd23f', '#ff9a3a', '#ff4a8a']);
  const R = rng(12);
  const back = new Canvas(640, 360);
  skyline(back, R, { baseY: 250, minH: 8, maxH: 30, fill: '#2a1d55', light: '#ff9ad0', density: 0.08 });
  c.blit(back, 0, 0);
  cloudBank(c, rng(11), { baseY: 270, minR: 22, maxR: 46, step: 40, colors: ['#f2c8ee', '#d8a8e0', '#b088cc', '#8a6ab8'], rim: '#ffd0e8' });
  cloudBank(c, rng(13), { baseY: 320, minR: 30, maxR: 62, step: 60, colors: ['#ffffff', '#efe6ff', '#d6c8f0', '#b4a4dc'], rim: '#ffffff', outline: '#6a4a9a' });
  return c;
}

function finaleBg() {
  const c = new Canvas(640, 360);
  gradientSky(c, SKY[3]);
  glow(c, 320, 240, 170, '#fff0c0', 0.6);
  synthSun(c, 320, 240, 52, ['#ffffff', '#fff3c0', '#ffd23f', '#ffb02a'], false);
  const R = rng(5);
  const m = new Canvas(640, 360);
  ridge(m, R, { count: 3, minY: 215, maxY: 245, slope: 0.85, fill: '#5a6a9a', snow: '#e6ffff', shadow: '#4a5a8a' });
  c.blit(m, 0, 0);
  cloudBank(c, rng(21), { baseY: 280, minR: 24, maxR: 48, step: 44, colors: ['#ffffff', '#f4f2ff', '#dfe4f6'], rim: PAL.yellow });
  cloudBank(c, rng(22), { baseY: 330, minR: 38, maxR: 72, step: 70, colors: ['#ffffff', '#eef1ff', '#d3dbf4', '#a9b4dc'], rim: '#ffd23f', outline: '#7a8ac0' });
  return c;
}

// Generischer Laufschuh, Seitenansicht. Keine Markenzeichen.
function shoeCard(key) {
  const n = Number(key.slice(-1));
  const theme = {
    1: { upper: '#2a2546', upper2: '#1a1226', trim: PAL.lime, sole: '#f6f7ff', soleH: 38, lace: '#ffffff' },
    2: { upper: '#3f6b55', upper2: '#2e5040', trim: PAL.orange, sole: '#e0d8c8', soleH: 28, lace: '#ffe0b0', lugs: true },
    3: { upper: '#f6f7ff', upper2: '#d3dbf4', trim: PAL.lime, sole: '#ffffff', soleH: 24, lace: PAL.lime, plate: true },
  }[n];
  const c = new Canvas(300, 200);
  for (let y = 0; y < 200; y++) for (let x = 0; x < 300; x++) c.set(x, y, band(['#3d2266', '#2a1d55', '#1d1640', '#130c2a'], (x * 0.4 + y) / 320, x, y));
  glow(c, 150, 105, 120, '#6a4aa0', 0.4);
  c.ellipse(150, 162, 115, 7, '#0b0616');
  const shoe = new Canvas(300, 200);
  const st = 150 - theme.soleH;
  shoe.poly([[35, st], [260, st - 5], [276, st + 6], [270, 150], [55, 152], [33, st + 20]], theme.sole);
  if (theme.lugs) for (let x = 50; x < 262; x += 17) shoe.rect(x, 151, 10, 6, PAL.ink);
  shoe.poly([[39, st + 1], [36, st - 34], [60, st - 55], [95, st - 75], [114, st - 80], [131, st - 65], [175, st - 35], [225, st - 25], [262, st - 7]], theme.upper);
  shoe.shade((x, y) => (y < st && y > st - 22 && x < 200 ? theme.upper2 : null));
  for (let x = 60; x < 170; x++) {
    const y = Math.round(st - 10 - (x - 60) * 0.38);
    shoe.rect(x, y, 1, 6, theme.trim);
  }
  if (theme.plate) for (let x = 46; x < 266; x++) shoe.set(x, st + 12, PAL.lime);
  for (let i = 0; i < 5; i++) shoe.rect(124 + i * 11, st - 66 + i * 7, 9, 3, theme.lace);
  shoe.outline(PAL.ink);
  shoe.outline(PAL.ink);
  c.blit(shoe, 0, 0);
  return c;
}

/* ------------------------------------------------------------------ */
/* Symbole und Partikel                                                 */
/* ------------------------------------------------------------------ */

function icon(key) {
  const c = new Canvas(32, 32);
  if (key === 'icon_heart') {
    c.circle(11, 12, 7, PAL.pink);
    c.circle(21, 12, 7, PAL.pink);
    c.poly([[4.5, 14], [27.5, 14], [16, 28]], PAL.pink);
    c.shade((x, y) => (y > 20 ? '#d02a80' : null));
    c.rect(8, 8, 3, 3, '#ffd0e8');
    c.outline(PAL.ink);
  } else if (key === 'icon_flow') {
    c.circle(16, 16, 13, PAL.ink);
    c.circle(16, 16, 11, PAL.cyanDark);
    for (let x = 7; x < 26; x++) {
      c.set(x, Math.round(13 + Math.sin(x * 0.6) * 2), PAL.white);
      c.set(x, Math.round(14 + Math.sin(x * 0.6) * 2), PAL.white);
      c.set(x, Math.round(19 + Math.sin(x * 0.6 + 1) * 2), PAL.cyan);
      c.set(x, Math.round(20 + Math.sin(x * 0.6 + 1) * 2), PAL.cyan);
    }
    c.outline(PAL.night);
  } else if (key === 'icon_pause') {
    c.circle(16, 16, 13, PAL.white);
    c.rect(11, 9, 4, 14, PAL.ink);
    c.rect(18, 9, 4, 14, PAL.ink);
    c.outline(PAL.ink);
  } else if (key === 'icon_sound') {
    c.circle(16, 16, 13, PAL.white);
    c.poly([[8, 13], [12, 13], [17, 8], [17, 24], [12, 19], [8, 19]], PAL.ink);
    for (let a = -0.8; a <= 0.8; a += 0.08) {
      c.set(17 + Math.cos(a) * 5, 16 + Math.sin(a) * 5, PAL.ink);
      c.set(17 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, PAL.ink);
    }
    c.outline(PAL.ink);
  }
  return c;
}

/** Blitz: senkrecht kachelbar (oben und unten an derselben Stelle) */
function boltStrike() {
  const c = new Canvas(48, 96);
  glow(c, 24, 48, 30, PAL.yellow, 0.25);
  const xs = [24, 31, 17, 30, 19, 24];
  const b = new Canvas(48, 96);
  for (let i = 0; i < xs.length - 1; i++) {
    const y0 = (i * 96) / (xs.length - 1);
    const y1 = ((i + 1) * 96) / (xs.length - 1);
    for (let w = -3; w <= 3; w++) b.line(xs[i] + w, y0, xs[i + 1] + w, y1, PAL.yellow);
  }
  b.outline(PAL.orange);
  for (let i = 0; i < xs.length - 1; i++) b.line(xs[i], (i * 96) / (xs.length - 1), xs[i + 1], ((i + 1) * 96) / (xs.length - 1), '#ffffff');
  c.blit(b, 0, 0);
  return c;
}

/** Zielpunkt der Blitzwarnung: roter Ring mit Ausrufezeichen */
function boltMarker() {
  const c = new Canvas(64, 32);
  c.ellipse(32, 24, 28, 7, '#ff3355');
  c.ellipse(32, 24, 22, 4.5, '#ff7a90');
  c.ellipse(32, 24, 14, 2.5, '#ff3355');
  c.rect(30, 2, 4, 12, '#ff3355');
  c.rect(30, 16, 4, 3, '#ff3355');
  c.outline(PAL.night);
  return c;
}

const SHOE_STYLE = {
  monster: { upper: '#8f7bff', sole: '#f6f7ff', trim: PAL.lime, soleH: 6 },
  ultra: { upper: '#ff9f50', sole: '#e0d8c8', trim: '#3f6b55', soleH: 4, lugs: true },
  boom: { upper: '#d4ff3a', sole: '#ffffff', trim: '#f6f7ff', soleH: 3, plate: true },
};

/** Kleiner Laufschuh (Seitenansicht) auf 32 × 32 Kunstpixeln */
function smallShoe(style) {
  const c = new Canvas(32, 32);
  const st = 24 - style.soleH;
  c.poly([[3, st], [28, st - 1], [30, st + 2], [29, 25], [5, 25], [3, st + 3]], style.sole);
  if (style.lugs) for (let x = 5; x < 29; x += 4) c.rect(x, 25, 2, 2, PAL.ink);
  c.poly([[4, st], [4, st - 6], [8, st - 10], [13, st - 12], [16, st - 9], [22, st - 5], [29, st - 1]], style.upper);
  for (let x = 7; x < 19; x++) c.set(x, Math.round(st - 2 - (x - 7) * 0.45), style.trim);
  if (style.plate) for (let x = 5; x < 29; x++) c.set(x, st + 1, PAL.lime);
  c.rect(14, st - 10, 2, 1, '#ffffff');
  c.rect(17, st - 8, 2, 1, '#ffffff');
  c.outline(PAL.ink);
  return c;
}

function shoeIcon(key) {
  const c = new Canvas(32, 32);
  c.circle(16, 16, 15, PAL.ink);
  c.circle(16, 16, 13, '#2a1d55');
  const s = smallShoe(SHOE_STYLE[key.replace('icon_shoe_', '')]);
  c.blit(s, 0, 2);
  return c;
}

function pickupShoe() {
  const c = new Canvas(32, 32);
  glow(c, 16, 16, 15, PAL.lime, 0.5);
  // Schuhkarton mit Deckel und Schleife
  c.rect(5, 13, 22, 14, '#f6f7ff');
  c.rect(4, 10, 24, 5, '#d3dbf4');
  c.rect(14, 10, 4, 17, PAL.lime);
  c.rect(4, 12, 24, 2, PAL.lime);
  c.poly([[16, 10], [10, 5], [11, 10]], PAL.lime);
  c.poly([[16, 10], [22, 5], [21, 10]], PAL.lime);
  c.outline(PAL.ink);
  c.set(7, 16, '#ffffff');
  return c;
}

/** Lieferdrohne für den Prolog: Körper, zwei Arme mit Rotoren, Haken unten. Bild 0/1: Rotoren drehen */
function storyDroneSheet(key, asset, withLabel) {
  const fw = asset.frameWidth / S;
  const fh = asset.frameHeight / S;
  const sheet = new Canvas(fw * asset.frames, fh);
  for (let f = 0; f < asset.frames; f++) {
    const c = new Canvas(fw, fh);
    // Arme und Rotor-Achsen
    c.rect(8, 11, 48, 3, PAL.violet);
    c.rect(11, 7, 2, 5, PAL.lav);
    c.rect(51, 7, 2, 5, PAL.lav);
    // Rotoren: breit oder schmal (Bewegungsunschärfe)
    const w = f === 0 ? 18 : 8;
    c.rect(12 - w / 2, 5, w, 2, PAL.lilac);
    c.rect(52 - w / 2, 5, w, 2, PAL.lilac);
    // Körper mit Licht und Kameraauge
    c.rect(22, 10, 20, 9, PAL.deep);
    c.rect(24, 9, 16, 2, PAL.violet);
    c.rect(26, 13, 12, 3, PAL.night);
    c.rect(29, 14, 2, 1, PAL.cyan);
    c.rect(34, 14, 2, 1, PAL.cyan);
    c.rect(40, 11, 2, 2, f === 0 ? PAL.red : PAL.pink);
    // Haken für den Karton
    c.rect(31, 19, 2, 6, PAL.lav);
    c.rect(29, 24, 6, 2, PAL.lav);
    c.outline(PAL.night);
    if (withLabel && f === 0) label(c, key);
    sheet.blit(c, f * fw, 0);
  }
  return sheet;
}

function particle(key) {
  if (key === 'particle_spark') {
    const c = new Canvas(8, 8);
    c.rect(3, 0, 2, 8, '#ffffff');
    c.rect(0, 3, 8, 2, '#ffffff');
    c.rect(2, 2, 4, 4, '#ffffff');
    return c;
  }
  if (key === 'particle_rain') {
    const c = new Canvas(4, 12);
    c.rect(1, 0, 2, 9, '#78c8ff');
    c.rect(0, 8, 4, 3, PAL.cyan);
    return c;
  }
  const c = new Canvas(12, 12);
  c.poly([[1, 11], [2, 5], [6, 1], [11, 1], [10, 6], [6, 10]], PAL.orange);
  c.line(2, 10, 9, 3, '#a85a10');
  return c;
}

/* ------------------------------------------------------------------ */
/* Einstieg                                                             */
/* ------------------------------------------------------------------ */

/** Erzeugt das PNG (Buffer) in exakt den Zielmassen des Assets */
export function buildPng(asset, withLabel) {
  const { key, width: W, height: H } = asset;
  let c;
  if (key.startsWith('nimbus_')) c = nimbusSheet(key, asset, withLabel);
  else if (key === 'thunder') c = thunderSheet(key, asset, withLabel);
  else if (key === 'story_drone') c = storyDroneSheet(key, asset, withLabel);
  else if (key.startsWith('cloud_') && key !== 'cloud_element') c = cloudImage(key, W, H, withLabel);
  else {
    if (key === 'feather') c = feather();
    else if (key === 'cloud_element') c = cloudElement();
    else if (key === 'old_shoe') c = oldShoe();
    else if (key === 'checkpoint') c = checkpoint();
    else if (key === 'finish') c = finish();
    else if (key.startsWith('bg_')) c = background(key);
    else if (key === 'title_logo') c = titleLogo();
    else if (key === 'title_bg') c = titleBg();
    else if (key === 'finale_bg') c = finaleBg();
    else if (key.startsWith('shoe_')) c = shoeCard(key);
    else if (key.startsWith('icon_shoe_')) c = shoeIcon(key);
    else if (key === 'pickup_shoe') c = pickupShoe();
    else if (key === 'bolt_strike') c = boltStrike();
    else if (key === 'bolt_marker') c = boltMarker();
    else if (key.startsWith('icon_')) c = icon(key);
    else if (key.startsWith('particle_')) c = particle(key);
    else {
      c = new Canvas(W / S, H / S);
      c.rect(0, 0, c.w, c.h, '#ff00ff80');
    }
    if (withLabel) label(c, key);
  }
  const out = c.scale(S);
  if (out.w !== W || out.h !== H) throw new Error(`Platzhalter ${key}: ${out.w} × ${out.h} statt ${W} × ${H}`);
  return out.png();
}
