// Die drei Schuhe von On als Pixel-Art, Seitenansicht (Spitze rechts). Keine Logos.
// Merkmale nach den echten Modellen:
//   Cloudmonster      Strasse: sehr dicke Sohle mit grossen, hohlen CloudTec-Elementen, starker Abrollbogen
//   Cloudultra        Trail: Sohle mit Stollen, Zehenschutz aus Gummi, Schnellschnürung mit Zugstopper
//   Cloudboom Strike  Wettkampf: flacher Strick-Schaft, dicker Schaum mit Carbon-Platte (Speedboard)
// Farben passen zur Einfärbung der Schuhe an der Figur (gameConfig.shoes.<schuh>.tint).
// Die Form wird in Einheiten der Schuhlänge beschrieben und lässt sich so in jeder Grösse zeichnen.

import { Canvas, bayer } from './pixel.mjs';

const INK = '#1a1226';

export const ON_SHOES = {
  monster: {
    heel: 0.17, fore: 0.115, rocker: 0.09, collar: 1,
    upper: ['#c9b8ff', '#a995ff', '#7f68dc', '#5a44b0'],
    sole: ['#ffffff', '#eef1ff', '#c8cfe8'], outsole: '#9aa3c8',
    trim: '#c6ff1a', lace: '#ffffff', heelTab: '#c6ff1a',
    pods: { n: 6, size: 1 },
  },
  ultra: {
    heel: 0.13, fore: 0.09, rocker: 0.06, collar: 1.06,
    upper: ['#ffd2a0', '#ff9f50', '#e0742a', '#a8501a'],
    sole: ['#f4eee2', '#e2d8c4', '#bfb196'], outsole: '#2a2436',
    trim: '#3a3446', lace: '#2a2436', heelTab: '#3a3446',
    pods: { n: 7, size: 0.7 }, lugs: true, bumper: '#3a3446', toggle: true,
  },
  boom: {
    heel: 0.155, fore: 0.11, rocker: 0.11, collar: 0.82,
    upper: ['#f2ffc0', '#d4ff3a', '#a8d81a', '#6f9a00'],
    sole: ['#ffffff', '#f2f4fc', '#cfd6ec'], outsole: '#c8cfe8',
    trim: '#1a1226', lace: '#ffffff', heelTab: '#1a1226',
    plate: '#1a1226', knit: true,
  },
};

const smooth = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Unterkante der Sohle (Abrollbogen hinten leicht, vorne stark) */
function bottom(m, x) {
  if (x < 0.14) return 0.03 * (1 - x / 0.14) ** 2;
  if (x > 0.66) return m.rocker * ((x - 0.66) / 0.34) ** 2;
  return 0;
}

/** Oberkante der Sohle: hinten dicker als vorne */
function soleTop(m, x) {
  return bottom(m, x) + m.heel + (m.fore - m.heel) * smooth(0.18, 0.8, x);
}

// Schaft: Höhe über der Sohle [x, dh], von der Ferse über Kragen und Zunge zur Spitze
const UPPER = [
  [0.0, 0.0], [-0.01, 0.08], [-0.006, 0.17], [0.012, 0.235], [0.05, 0.26], [0.1, 0.25], [0.17, 0.215],
  [0.24, 0.225], [0.3, 0.27], [0.335, 0.297], [0.36, 0.292], [0.385, 0.266], [0.48, 0.215], [0.6, 0.165],
  [0.72, 0.122], [0.83, 0.088], [0.92, 0.058], [0.975, 0.032], [1.0, 0.01],
];

/** Höhe des Schafts über der Sohle an Stelle u (zwischen den Punkten interpoliert) */
function upperAt(u) {
  const k = Math.max(1, UPPER.findIndex(([x]) => x > u));
  const [x0, d0] = UPPER[k - 1];
  const [x1, d1] = UPPER[k];
  return d0 + (d1 - d0) * Math.min(1, Math.max(0, (u - x0) / (x1 - x0)));
}

function fillPoly(c, pts, color) {
  c.poly(pts.map(([x, y]) => [x, y]), color);
}

/**
 * Zeichnet einen Schuh auf eine neue Fläche. L = Länge in Kunstpixeln, detail = feine Teile zeichnen.
 * Gibt { canvas, ground } zurück (ground = y der Bodenlinie).
 */
export function drawOnShoe(key, L, { detail = true, pad = 4 } = {}) {
  const m = ON_SHOES[key];
  const H = Math.ceil(L * 0.6);
  const c = new Canvas(Math.ceil(L + pad * 2), H + pad);
  const ground = H;
  const X = (x) => pad + x * L;
  const Y = (h) => ground - h * L;
  const N = 48;

  // Schaft
  const top = UPPER.map(([x, dh]) => [X(x), Y(soleTop(m, Math.max(0, x)) + dh * m.collar)]);
  const base = [];
  for (let i = N; i >= 0; i--) base.push([X(i / N), Y(soleTop(m, i / N) - 0.01)]);
  const upper = new Canvas(c.w, c.h);
  fillPoly(upper, [...top, ...base], m.upper[1]);
  // Licht von oben, unten dunkler, Netzstruktur als Raster
  const yTopAt = (px) => {
    let best = -Infinity;
    for (let y = 0; y < upper.h; y++) if (upper.alpha(px, y)) return y;
    return best;
  };
  upper.shade((x, y) => {
    const t0 = yTopAt(x);
    if (y - t0 < Math.max(1, L / 120)) return m.upper[0];
    if (m.knit && detail && (x + y * 2) % 4 === 0) return m.upper[2];
    if (!m.knit && detail && (x % 3 === 0 && y % 3 === 0)) return m.upper[2];
    // unten über der Sohle dunkler (Schatten), mit Raster weich auslaufend
    const u = (x - pad) / L;
    const above = (Y(soleTop(m, Math.min(1, Math.max(0, u)))) - y) / L;
    if (above < 0.03 + bayer(x, y) * 0.035) return m.upper[2];
    return null;
  });
  // Fersenkappe in Kontrastfarbe (nicht beim Strick-Schaft)
  if (!m.knit) {
    upper.shade((x, y) => {
      const u = (x - pad) / L;
      const h = (ground - y) / L - soleTop(m, Math.max(0, u));
      return u < 0.17 - h * 0.35 ? m.upper[3] : null;
    });
  }
  // Kragenöffnung: dunkles Futter zwischen Ferse und Zunge
  upper.shade((x, y) => {
    const u = (x - pad) / L;
    if (u < 0.035 || u > 0.31) return null;
    const topY = Y(soleTop(m, u) + upperAt(u) * m.collar);
    const depth = L * 0.04 * Math.sin((Math.PI * (u - 0.035)) / 0.275) * m.collar;
    if (y < topY + depth * 0.25) return m.upper[0];
    return y < topY + depth ? '#2a1d40' : null;
  });
  // Zehenschutz (Trail)
  if (m.bumper) {
    upper.shade((x, y) => {
      const u = (x - pad) / L;
      const h = (ground - y) / L - soleTop(m, Math.min(1, u));
      return u > 0.86 && h < 0.05 + (u - 0.86) * 0.25 ? m.bumper : null;
    });
  }
  c.blit(upper, 0, 0);

  // Schnürung: Ösen und Schnürsenkel entlang der Oberkante zwischen Zunge und Vorfuss
  if (detail) {
    const n = Math.max(3, Math.round(L / 40));
    for (let i = 0; i < n; i++) {
      const u = 0.36 + (i / (n - 1)) * 0.24;
      const dh = upperAt(u) * m.collar;
      const px = X(u);
      const py = Y(soleTop(m, u) + dh) + Math.max(2, L / 90);
      const len = Math.max(2, Math.round(L / 34));
      for (let j = 0; j < len; j++) c.rect(Math.round(px + j * 0.8), Math.round(py + j * 0.55), Math.max(1, Math.round(L / 140)), Math.max(1, Math.round(L / 160)), m.lace);
    }
    // Schnellschnürung: Zugstopper vorne an der Zunge
    if (m.toggle) c.rect(Math.round(X(0.33)), Math.round(Y(soleTop(m, 0.33) + upperAt(0.33) * m.collar)), Math.round(L / 45), Math.round(L / 30), INK);
    // Naht der Fersenkappe und Saum über der Sohle in der Akzentfarbe
    for (let u = 0.02; u < 0.97; u += 0.5 / L) c.set(X(u), Y(soleTop(m, u) + 0.012), m.trim);
  }
  // Fersenlasche
  c.rect(Math.round(X(0.0)), Math.round(Y(soleTop(m, 0) + 0.235 * m.collar)), Math.max(2, Math.round(L / 45)), Math.max(2, Math.round(L / 20)), m.heelTab);

  // Sohle
  const sole = new Canvas(c.w, c.h);
  const sTop = [];
  const sBot = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    sTop.push([X(u), Y(soleTop(m, u))]);
    sBot.push([X(u), Y(bottom(m, u))]);
  }
  // runde Spitze und Ferse
  const toe = [X(1.012), Y((soleTop(m, 1) + bottom(m, 1)) / 2)];
  const heelPt = [X(-0.012), Y((soleTop(m, 0) + bottom(m, 0)) / 2)];
  fillPoly(sole, [heelPt, ...sTop, toe, ...sBot.reverse()], m.sole[1]);
  sole.shade((x, y) => {
    const u = (x - pad) / L;
    const t = ((ground - y) / L - bottom(m, u)) / (soleTop(m, u) - bottom(m, u));
    if (t > 0.88) return m.sole[0];
    if (t < 0.16) return m.outsole;
    if (t < 0.4 - bayer(x, y) * 0.15) return m.sole[2];
    return null;
  });
  // CloudTec: hohle Elemente in der Seitenwand (dunkle Öffnungen)
  if (m.pods) {
    const { n, size } = m.pods;
    for (let i = 0; i < n; i++) {
      const u = 0.07 + (i / (n - 1)) * 0.84;
      const t = soleTop(m, u) - bottom(m, u);
      const cy = Y(bottom(m, u) + t * 0.42);
      const rx = (L * 0.84) / (n - 1) / 2 - Math.max(1, L / 90);
      const ry = Math.max(1, t * L * 0.2 * size);
      sole.ellipse(X(u), cy, rx * (0.75 + size * 0.2), ry, m.sole[2]);
      sole.ellipse(X(u), cy + Math.max(0, ry * 0.25), rx * (0.6 + size * 0.2), ry * 0.7, detail ? '#3a2d55' : m.sole[2]);
    }
  }
  // Speedboard: Carbon-Platte quer durch den Schaum
  if (m.plate) {
    for (let i = 0; i <= L; i++) {
      const u = 0.03 + (i / L) * 0.93;
      const h = bottom(m, u) + (soleTop(m, u) - bottom(m, u)) * (0.62 - 0.25 * smooth(0.1, 0.9, u));
      const th = Math.max(1, Math.round(L / 110));
      sole.rect(Math.round(X(u)), Math.round(Y(h)), 1, th, m.plate);
    }
  }
  // Stollen unter der Sohle (Trail)
  if (m.lugs) {
    const step = Math.max(3, Math.round(L / 22));
    for (let x = Math.round(X(0.04)); x < X(0.95); x += step) {
      const u = (x - pad) / L;
      sole.rect(x, Math.round(Y(bottom(m, u))), Math.max(2, Math.round(step * 0.55)), Math.max(1, Math.round(L / 70)), m.outsole);
    }
  }
  c.blit(sole, 0, 0);
  c.outline(INK);
  return { canvas: c, ground };
}
