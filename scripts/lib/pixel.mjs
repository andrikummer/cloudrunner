// Kleine Pixel-Zeichenfläche ohne Abhängigkeiten: zeichnen auf niedriger Auflösung,
// ohne Glättung vergrössern und als PNG speichern.

import zlib from 'node:zlib';

/* ------------------------------------------------------------------ */
/* Farben                                                               */
/* ------------------------------------------------------------------ */

const cache = new Map();
export function rgba(c) {
  if (Array.isArray(c)) return c;
  if (cache.has(c)) return cache.get(c);
  const h = c.replace('#', '');
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length > 6 ? parseInt(h.slice(6, 8), 16) : 255];
  cache.set(c, v);
  return v;
}

// Geordnetes Dithering (Bayer 4 × 4): weiche Übergänge in Pixel-Art
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function bayer(x, y) {
  return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

/**
 * Farbe aus einer Liste von Bändern für t (0 bis 1), mit Dithering an den Übergängen.
 * soft: Anteil jedes Bands, der gerastert wird (1 = ganz weich, 0.3 = klare Flächen).
 */
export function band(colors, t, x, y, soft = 1) {
  const f = Math.max(0, Math.min(0.9999, t)) * (colors.length - 1);
  const i = Math.floor(f);
  const frac = f - i;
  const k = soft >= 1 ? frac : (frac - (1 - soft)) / soft;
  return k > bayer(x, y) ? colors[i + 1] : colors[i];
}

/* ------------------------------------------------------------------ */
/* Zeichenfläche                                                        */
/* ------------------------------------------------------------------ */

export class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }

  set(x, y, c) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = rgba(c);
    const i = (y * this.w + x) * 4;
    if (a === 255 || this.d[i + 3] === 0) {
      this.d[i] = r;
      this.d[i + 1] = g;
      this.d[i + 2] = b;
      this.d[i + 3] = Math.max(a, this.d[i + 3]);
      return;
    }
    const k = a / 255;
    this.d[i] = r * k + this.d[i] * (1 - k);
    this.d[i + 1] = g * k + this.d[i + 1] * (1 - k);
    this.d[i + 2] = b * k + this.d[i + 2] * (1 - k);
    this.d[i + 3] = Math.max(this.d[i + 3], a);
  }

  /** Horizontal kachelbar: x wird umgebrochen */
  setWrap(x, y, c) {
    this.set(((x % this.w) + this.w) % this.w, y, c);
  }

  alpha(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.d[(y * this.w + x) * 4 + 3];
  }

  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
  }

  /** Gefüllter Kreis, Mittelpunkt in Pixelmitte */
  circle(cx, cy, r, c, wrap = false) {
    for (let j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++) {
      for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++) {
        if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r) (wrap ? this.setWrap(i, j, c) : this.set(i, j, c));
      }
    }
  }

  ellipse(cx, cy, rx, ry, c) {
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
      for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
        if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1) this.set(i, j, c);
      }
    }
  }

  line(x0, y0, x1, y1, c) {
    x0 |= 0;
    y0 |= 0;
    x1 |= 0;
    y1 |= 0;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** Gefülltes Polygon (Scanline). pts: [[x, y], ...] */
  poly(pts, c, wrap = false) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const yc = y + 0.5;
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) (wrap ? this.setWrap(x, y, c) : this.set(x, y, c));
      }
    }
  }

  /** Jedes sichtbare Pixel mit einer Funktion (x, y) => Farbe neu färben */
  shade(fn) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!this.alpha(x, y)) continue;
        const c = fn(x, y);
        if (c) this.set(x, y, c);
      }
    }
  }

  /** 1-Pixel-Umriss um alles Sichtbare */
  outline(c, wrap = false) {
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.alpha(x, y)) continue;
        const n = (i, j) => this.alpha(wrap ? ((i % this.w) + this.w) % this.w : i, j);
        if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) add.push([x, y]);
      }
    }
    for (const [x, y] of add) this.set(x, y, c);
  }

  /** Andere Fläche hineinkopieren */
  blit(src, ox, oy) {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const i = (y * src.w + x) * 4;
        if (src.d[i + 3]) this.set(ox + x, oy + y, [src.d[i], src.d[i + 1], src.d[i + 2], src.d[i + 3]]);
      }
    }
  }

  /** Ohne Glättung vergrössern */
  scale(s) {
    const out = new Canvas(this.w * s, this.h * s);
    for (let y = 0; y < out.h; y++) {
      for (let x = 0; x < out.w; x++) {
        const i = ((((y / s) | 0) * this.w + ((x / s) | 0)) * 4);
        const o = (y * out.w + x) * 4;
        out.d[o] = this.d[i];
        out.d[o + 1] = this.d[i + 1];
        out.d[o + 2] = this.d[i + 2];
        out.d[o + 3] = this.d[i + 3];
      }
    }
    return out;
  }

  /** Text in der Pixelschrift (5 × 7), scale = Grösse eines Schriftpixels */
  text(str, x, y, c, scale = 1, spacing = 1) {
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const g = FONT[ch] || FONT[' '];
      g.forEach((row, j) => {
        for (let i = 0; i < 5; i++) if (row[i] === '#') this.rect(cx + i * scale, y + j * scale, scale, scale, c);
      });
      cx += (5 + spacing) * scale;
    }
    return cx - x - spacing * scale;
  }

  png() {
    return encodePng(this.w, this.h, this.d);
  }
}

export function textWidth(str, scale = 1, spacing = 1) {
  return str.length * (5 + spacing) * scale - spacing * scale;
}

/* ------------------------------------------------------------------ */
/* PNG                                                                  */
/* ------------------------------------------------------------------ */

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function encodePng(w, h, rgbaData) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgbaData.buffer, rgbaData.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------------------------------------------ */
/* Pixelschrift 5 × 7                                                   */
/* ------------------------------------------------------------------ */

const G = (s) => s.split('|');
const FONT = {
  A: G('.###.|#...#|#...#|#####|#...#|#...#|#...#'),
  B: G('####.|#...#|#...#|####.|#...#|#...#|####.'),
  C: G('.###.|#...#|#....|#....|#....|#...#|.###.'),
  D: G('####.|#...#|#...#|#...#|#...#|#...#|####.'),
  E: G('#####|#....|#....|####.|#....|#....|#####'),
  F: G('#####|#....|#....|####.|#....|#....|#....'),
  G: G('.###.|#...#|#....|#.###|#...#|#...#|.####'),
  H: G('#...#|#...#|#...#|#####|#...#|#...#|#...#'),
  I: G('.###.|..#..|..#..|..#..|..#..|..#..|.###.'),
  J: G('..###|...#.|...#.|...#.|#..#.|#..#.|.##..'),
  K: G('#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#'),
  L: G('#....|#....|#....|#....|#....|#....|#####'),
  M: G('#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#'),
  N: G('#...#|##..#|#.#.#|#..##|#...#|#...#|#...#'),
  O: G('.###.|#...#|#...#|#...#|#...#|#...#|.###.'),
  P: G('####.|#...#|#...#|####.|#....|#....|#....'),
  Q: G('.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#'),
  R: G('####.|#...#|#...#|####.|#.#..|#..#.|#...#'),
  S: G('.####|#....|#....|.###.|....#|....#|####.'),
  T: G('#####|..#..|..#..|..#..|..#..|..#..|..#..'),
  U: G('#...#|#...#|#...#|#...#|#...#|#...#|.###.'),
  V: G('#...#|#...#|#...#|#...#|#...#|.#.#.|..#..'),
  W: G('#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.'),
  X: G('#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#'),
  Y: G('#...#|#...#|.#.#.|..#..|..#..|..#..|..#..'),
  Z: G('#####|....#|...#.|..#..|.#...|#....|#####'),
  0: G('.###.|#...#|#..##|#.#.#|##..#|#...#|.###.'),
  1: G('..#..|.##..|..#..|..#..|..#..|..#..|.###.'),
  2: G('.###.|#...#|....#|...#.|..#..|.#...|#####'),
  3: G('####.|....#|....#|.###.|....#|....#|####.'),
  4: G('...#.|..##.|.#.#.|#..#.|#####|...#.|...#.'),
  5: G('#####|#....|####.|....#|....#|#...#|.###.'),
  6: G('.###.|#....|#....|####.|#...#|#...#|.###.'),
  7: G('#####|....#|...#.|..#..|.#...|.#...|.#...'),
  8: G('.###.|#...#|#...#|.###.|#...#|#...#|.###.'),
  9: G('.###.|#...#|#...#|.####|....#|....#|.###.'),
  _: G('.....|.....|.....|.....|.....|.....|#####'),
  '#': G('.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.'),
  '-': G('.....|.....|.....|#####|.....|.....|.....'),
  '.': G('.....|.....|.....|.....|.....|.##..|.##..'),
  '!': G('..#..|..#..|..#..|..#..|..#..|.....|..#..'),
  ' ': G('.....|.....|.....|.....|.....|.....|.....'),
};
