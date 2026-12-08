// Setzt eine Level-Datei aus Chunks zusammen: absolute Koordinaten für Wolken,
// Federn, Cloud-Elemente, Gewitterwolken, Wind, Tempo, Checkpoints, Ziel und Hinweise.
// Reine Funktion (testbar).

import { gameConfig } from '../config/gameConfig.js';
import { chunks as chunkLibrary } from './chunks.js';
import { easiestJump, trajectory } from '../systems/JumpPhysics.js';

const BODY_CENTER = 42; // Mitte des Körpers über den Füssen
const ARC_FEATHERS = 3;

export function cloudBox(c, cfg = gameConfig) {
  return { left: c.x, right: c.x + cfg.cloud.sizes[c.size], y: c.y };
}

function cloudUnder(clouds, x, cfg) {
  return clouds.find((c) => x >= c.x && x <= c.x + cfg.cloud.sizes[c.size]);
}

/** Tempo an Position x (ohne Übergang) */
export function speedAt(level, x) {
  let s = level.speed;
  for (const z of level.speedZones) if (x >= z.x) s = z.speed;
  return s;
}

/** Bedingungen für einen Sprung von Wolke a auf Wolke b: Tempo, Wind, Rückfederung, Hindernisse */
export function jumpEnv(level, a, cfg = gameConfig) {
  const box = cloudBox(a, cfg);
  return {
    speed: speedAt(level, box.right),
    env: {
      bounce: a.type === 'rain' ? cfg.cloud.rain.bounceFactor : 1,
      dash: box.left >= level.dashFrom,
      wind: level.wind,
      hazards: level.hazards,
    },
  };
}

export function buildLevel(def, cfg = gameConfig, library = chunkLibrary) {
  const L = cfg.levels[def.level];
  const level = {
    level: def.level,
    paceGhost: !!def.paceGhost,
    shoePickup: null,
    // ab hier ist der Dash verfügbar (Schuhkarton mit Cloudboom Strike)
    dashFrom: Infinity,
    oldShoes: !!def.oldShoes,
    speed: L.speed,
    clouds: [],
    feathers: [],
    elements: [],
    shoes: [],
    hazards: [],
    bolts: [],
    wind: [],
    speedZones: [],
  };
  const chunkStarts = [];
  const skipArcs = new Set();
  let cx = 0;
  let by = def.startY;

  def.chunks.forEach((name, chunkIndex) => {
    const ch = library[name];
    if (!ch) throw new Error(`Chunk «${name}» fehlt in chunks.js`);
    chunkStarts.push({ x: cx, y: by });
    // Level 3: Tempo steigt gleichmässig von Chunk zu Chunk
    const ramp = L.ramp ? Math.round(L.speed + ((L.maxSpeed - L.speed) * chunkIndex) / Math.max(1, def.chunks.length - 1)) : null;
    level.speedZones.push({ x: cx, speed: ramp || ch.speed || L.speed });
    const first = level.clouds.length;
    for (const [x, y, size, type = 'normal', move] of ch.clouds) {
      level.clouds.push({ x: cx + x, y: by + y, size, type, chunk: chunkIndex, ...(move ? { move } : {}) });
    }
    for (const [x, periodMs = cfg.bolt.defaultPeriodMs, phaseMs = 0] of ch.bolts || []) {
      const c = ch.clouds.find(([qx, , size]) => x >= qx && x <= qx + cfg.cloud.sizes[size]);
      level.bolts.push({ x: cx + x, y: by + (c ? c[1] : 0), periodMs, phaseMs });
    }
    for (const [x, y] of ch.feathers || []) level.feathers.push({ x: cx + x, y: by + y });
    for (const [x, y] of ch.hazards || []) level.hazards.push({ x: cx + x, y: by + y });
    for (const [x, w, dir, opts = {}] of ch.wind || []) {
      const zone = { x: cx + x, w, dir, ...(opts.hover ? { hover: true } : {}) };
      const above = opts.above ?? cfg.wind.updraftAbove;
      if (dir === 'up') {
        // Aufwind trägt bis knapp über die höchste Wolke im Bereich der Zone
        const ys = ch.clouds.filter(([qx, , size]) => qx < x + w && qx + cfg.cloud.sizes[size] > x).map(([, qy]) => by + qy);
        zone.top = Math.min(...ys) - above;
      }
      level.wind.push(zone);
    }
    for (const i of ch.noArcs || []) skipArcs.add(first + i);
    if (ch.element !== undefined) {
      level.elements.push({ id: `l${def.level}_e${level.elements.length + 1}`, cloudIndex: first + ch.element });
    }
    cx += ch.length;
    by += ch.clouds[ch.clouds.length - 1][1];
  });

  const { clouds, feathers } = level;

  // Federbögen entlang der leichtesten (sicheren) Sprungbahn über jeder Lücke
  for (let i = 0; i < clouds.length - 1; i++) {
    if (skipArcs.has(i)) continue;
    const { speed, env } = jumpEnv(level, clouds[i], cfg);
    const jump = easiestJump(cloudBox(clouds[i], cfg), cloudBox(clouds[i + 1], cfg), speed, cfg, env);
    if (!jump) continue;
    const t1 = jump.landing.t;
    for (let k = 1; k <= ARC_FEATHERS; k++) {
      const t = (t1 * k) / (ARC_FEATHERS + 1);
      const p = jump.points.reduce((best, q) => (Math.abs(q.t - t) < Math.abs(best.t - t) ? q : best));
      feathers.push({ x: Math.round(p.x), y: Math.round(p.y - BODY_CENTER) });
    }
  }

  // Cloud-Elemente am Scheitel eines gehaltenen Perfect-Sprungs aus der Wolkenmitte
  for (const e of level.elements) {
    const c = clouds[e.cloudIndex];
    const box = cloudBox(c, cfg);
    const speed = speedAt(level, box.left);
    const takeoff = (box.left + box.right) / 2 + speed * (cfg.timing.lowPointMs / 1000);
    const pts = trajectory({ x: takeoff, y: c.y, speed, multiplier: cfg.timing.perfectMultiplier, holdMs: cfg.physics.holdMaxMs }, cfg);
    const apex = pts.reduce((a, b) => (b.y < a.y ? b : a));
    e.x = Math.round(apex.x);
    e.y = Math.round(apex.y - cfg.collect.elementAboveApex);
    e.cloud = c;
    // Hinweis: drei Federn auf dem Weg nach oben
    for (const f of [0.3, 0.5, 0.7]) {
      const p = pts.find((q) => q.t >= apex.t * f);
      feathers.push({ x: Math.round(p.x), y: Math.round(p.y - BODY_CENTER), hint: true });
    }
    delete e.cloudIndex;
  }

  // Alte Schuhe (Level 3): auf jeder mittleren und grossen normalen Wolke einer
  if (def.oldShoes) {
    clouds.forEach((c, i) => {
      if (i === 0 || c.type !== 'normal' || c.size === 's') return;
      const b = cloudBox(c, cfg);
      level.shoes.push({ x: Math.round((b.left + b.right) / 2), y: c.y - cfg.collect.shoeAboveSurface });
    });
  }

  const at = ({ chunk, x }) => chunkStarts[chunk].x + x;
  level.checkpoints = (def.checkpoints || []).map((cp) => {
    const x = at(cp);
    const c = cloudUnder(clouds, x, cfg);
    return { x, y: c ? c.y : chunkStarts[cp.chunk].y };
  });
  const finishX = at(def.finish);
  const fc = cloudUnder(clouds, finishX, cfg);
  level.finish = { x: finishX, y: fc ? fc.y : chunkStarts[def.finish.chunk].y };
  level.tutorial = (def.tutorial || []).map((t) => ({ ...t, x: at(t) }));
  if (def.shoePickup) {
    const x = at(def.shoePickup);
    const c = cloudUnder(clouds, x, cfg);
    level.shoePickup = { x, y: (c ? c.y : 0) - cfg.collect.pickupAboveSurface, shoe: def.shoePickup.shoe };
    if (def.shoePickup.shoe === 'boom') level.dashFrom = x;
  }
  feathers.sort((a, b) => a.x - b.x);
  level.startX = clouds[0].x + cfg.player.spawnInset;
  level.length = level.finish.x - level.startX;
  return level;
}

/**
 * Höhe des Pace-Ghosts an Position x: auf Wolken die Oberkante, über Lücken ein Bogen.
 * Gibt { y, ground } zurück.
 */
export function ghostPath(level, x, cfg = gameConfig) {
  const cs = level.clouds;
  for (let i = 0; i < cs.length; i++) {
    const b = cloudBox(cs[i], cfg);
    if (x >= b.left && x <= b.right) return { y: b.y, ground: true };
    const next = cs[i + 1];
    if (next && x > b.right && x < next.x) {
      const p = (x - b.right) / (next.x - b.right);
      const top = Math.min(b.y, next.y) - cfg.ghost.arcHeight;
      // quadratische Bézierkurve von Kante zu Kante über den Scheitel
      const y = (1 - p) ** 2 * b.y + 2 * (1 - p) * p * top + p ** 2 * next.y;
      return { y, ground: false };
    }
  }
  return { y: cs[cs.length - 1].y, ground: true };
}
