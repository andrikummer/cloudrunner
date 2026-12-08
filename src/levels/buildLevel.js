// Setzt eine Level-Datei aus Abschnitten (flights.js) zu einem Turm zusammen: absolute Koordinaten
// für Wolken, Federn, Cloud-Elemente, Gewitterwolken, Blitze, Wind, Tempo, Checkpoints, Ziel und Hinweise.
// Der Weg führt nach oben. Jeder Abschnitt läuft schräg nach links oder rechts oben, der nächste
// kehrt die Richtung um (Zickzack). Reine Funktion (testbar).

import { gameConfig } from '../config/gameConfig.js';
import { flights as flightLibrary } from './flights.js';
import { easiestJumpDir, trajectory } from '../systems/JumpPhysics.js';

const BODY_CENTER = 42; // Mitte des Körpers über den Füssen
const ARC_FEATHERS = 3;

export function cloudBox(c, cfg = gameConfig) {
  return { left: c.x, right: c.x + cfg.cloud.sizes[c.size], y: c.y };
}

function center(c, cfg) {
  return c.x + cfg.cloud.sizes[c.size] / 2;
}

/** Tempo auf Höhe y (ohne Übergang): Zonen gelten ab ihrer Höhe aufwärts */
export function speedAt(level, y) {
  let s = level.speed;
  for (const z of level.speedZones) if (y <= z.y) s = z.speed;
  return s;
}

/** Bedingungen für einen Sprung ab Wolke a: Tempo, Wind, Rückfederung, Hindernisse, Dash */
export function jumpEnv(level, a, cfg = gameConfig) {
  // Federwolke: gerechnet wird mit Cloudmonster (Mega-Sprung, aber kein Dash)
  const spring = a.type === 'spring';
  return {
    speed: speedAt(level, a.y),
    env: {
      bounce: a.type === 'rain' ? cfg.cloud.rain.bounceFactor : spring ? cfg.cloud.spring.monsterBoost ** 2 : 1,
      dash: !spring && a.y <= level.dashFromY,
      wind: level.wind,
      hazards: level.hazards,
    },
  };
}

/** Platziert die nächste Wolke relativ zur vorherigen (siehe flights.js) */
function place(prev, [gap, rise, size], dir, turn, cfg) {
  const w = cfg.cloud.sizes[size];
  const p = cloudBox(prev, cfg);
  let left;
  if (turn) {
    // Wende: hintere Kante der neuen Wolke relativ zur vorderen Kante der alten (alte Richtung)
    const old = -dir;
    const back = (old > 0 ? p.right : p.left) + old * gap;
    left = dir > 0 ? back : back - w;
  } else {
    const near = (dir > 0 ? p.right : p.left) + dir * gap;
    left = dir > 0 ? near : near - w;
  }
  return { x: Math.round(left), y: prev.y + rise };
}

export function buildLevel(def, cfg = gameConfig, library = flightLibrary) {
  const L = cfg.levels[def.level];
  const level = {
    level: def.level,
    paceGhost: !!def.paceGhost,
    shoePickup: null,
    // ab dieser Höhe ist der Dash verfügbar (Schuhkarton mit Cloudboom Strike)
    dashFromY: -Infinity,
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
  // Index der ersten Wolke jedes Abschnitts und Richtung
  const starts = [];
  const skipArcs = new Set();
  let dir = def.startDir || 1;
  const n = def.flights.length;

  def.flights.forEach((name, fi) => {
    const fl = library[name];
    if (!fl) throw new Error(`Abschnitt «${name}» fehlt in flights.js`);
    if (fi > 0) dir = fl.dir === 'same' ? dir : -dir;
    const first = level.clouds.length;
    starts.push({ first, dir });
    // exit des vorherigen Abschnitts ersetzt die Lücke der ersten Wolke (z. B. nach einem Cloud-Element weit nach innen)
    const prevExit = fi > 0 ? library[def.flights[fi - 1]].exit : undefined;
    fl.steps.forEach((step, si) => {
      const [, , size, type = 'normal', move] = step;
      let pos;
      const s = si === 0 && prevExit !== undefined ? [prevExit, ...step.slice(1)] : step;
      if (first === 0 && si === 0) pos = { x: def.startX || 0, y: def.startY || 0 };
      else pos = place(level.clouds[level.clouds.length - 1], s, dir, si === 0 && fl.dir !== 'same', cfg);
      level.clouds.push({ ...pos, size, type, flight: fi, dir, ...(move ? { move } : {}) });
    });
    const cloud = (si) => level.clouds[first + si];

    // Tempo: Level 3 steigt gleichmässig von Abschnitt zu Abschnitt
    const ramp = L.ramp ? Math.round(L.speed + ((L.maxSpeed - L.speed) * fi) / Math.max(1, n - 1)) : null;
    level.speedZones.push({ y: cloud(0).y, speed: ramp || fl.speed || L.speed });

    for (const [si, du = 0, dy = -180] of fl.hazards || []) {
      const c = cloud(si);
      level.hazards.push({ x: Math.round(center(c, cfg) + dir * du), y: c.y + dy });
    }
    for (const [si, periodMs = cfg.bolt.defaultPeriodMs, phaseMs = 0, du = 0] of fl.bolts || []) {
      const c = cloud(si);
      level.bolts.push({ x: Math.round(center(c, cfg) + dir * du), y: c.y, periodMs, phaseMs });
    }
    for (const [si, wdir, opts = {}] of fl.wind || []) {
      const a = cloudBox(cloud(si), cfg);
      const nextCloud = level.clouds[first + si + 1] || cloud(si);
      const b = cloudBox(nextCloud, cfg);
      const realDir = wdir === 'fwd' ? (dir > 0 ? 'right' : 'left') : wdir === 'back' ? (dir > 0 ? 'left' : 'right') : 'up';
      let x0 = Math.min(a.left, b.left);
      let x1 = Math.max(a.right, b.right);
      if (realDir === 'up') {
        // Aufwind über der Lücke vor der vorderen Kante bis über die nächste Wolke
        x0 = dir > 0 ? a.right - 40 : b.left;
        x1 = dir > 0 ? b.right : a.left + 40;
      }
      const zone = { x: x0, w: x1 - x0, dir: realDir, yBottom: Math.max(a.y, b.y) + 40 };
      if (realDir === 'up') {
        // Aufwind trägt bis knapp über die nächste Wolke
        zone.top = b.y - (opts.above ?? cfg.wind.updraftAbove);
        zone.yTop = zone.top - 400;
        zone.yBottom = a.y + 40;
      } else {
        // Seitenwind nur im Höhenband der Sprünge zwischen den beiden Wolken
        zone.yTop = Math.min(a.y, b.y) - 260;
      }
      level.wind.push(zone);
    }
    for (const si of fl.noArcs || []) skipArcs.add(first + si - 1);
    if (fl.element !== undefined) {
      level.elements.push({ id: `l${def.level}_e${level.elements.length + 1}`, cloudIndex: first + fl.element, dir });
    }
    for (const [si, du = 0, dy = -60] of fl.feathers || []) {
      const c = cloud(si);
      level.feathers.push({ x: Math.round(center(c, cfg) + dir * du), y: c.y + dy });
    }
  });

  const { clouds, feathers } = level;

  // Federbögen entlang der leichtesten (sicheren) Sprungbahn zwischen zwei Wolken
  for (let i = 0; i < clouds.length - 1; i++) {
    if (skipArcs.has(i)) continue;
    const { speed, env } = jumpEnv(level, clouds[i], cfg);
    const jump = easiestJumpDir(cloudBox(clouds[i], cfg), cloudBox(clouds[i + 1], cfg), speed, cfg, env);
    if (!jump) continue;
    const t1 = jump.landing.t;
    for (let k = 1; k <= ARC_FEATHERS; k++) {
      const t = (t1 * k) / (ARC_FEATHERS + 1);
      const p = jump.points.reduce((best, q) => (Math.abs(q.t - t) < Math.abs(best.t - t) ? q : best));
      feathers.push({ x: Math.round(p.x), y: Math.round(p.y - BODY_CENTER) });
    }
  }

  // Cloud-Elemente am Scheitel eines gehaltenen Perfect-Sprungs von der äusseren Kante, nach aussen
  for (const e of level.elements) {
    const c = clouds[e.cloudIndex];
    const speed = speedAt(level, c.y);
    const box = cloudBox(c, cfg);
    const edge = e.dir > 0 ? box.right : box.left;
    const takeoff = edge - e.dir * (cfg.cloud.edgeInset + cfg.player.footHalfWidth + 10);
    const pts = trajectory({ x: takeoff, y: c.y, speed: e.dir * speed, multiplier: cfg.timing.perfectMultiplier, holdMs: cfg.physics.holdMaxMs }, cfg);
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
      level.shoes.push({ x: Math.round(center(c, cfg)), y: c.y - cfg.collect.shoeAboveSurface });
    });
  }

  const at = ({ flight, step = 0 }) => clouds[starts[flight].first + step];
  const spot = (ref) => {
    const c = at(ref);
    return { x: Math.round(center(c, cfg)), y: c.y, cloud: c };
  };
  level.checkpoints = (def.checkpoints || []).map(spot);
  level.finish = spot(def.finish);
  level.tutorial = (def.tutorial || []).map((t) => ({ ...t, y: at(t).y }));
  if (def.shoePickup) {
    const s = spot(def.shoePickup);
    level.shoePickup = { x: s.x, y: s.y - cfg.collect.pickupAboveSurface, cloudY: s.y, shoe: def.shoePickup.shoe };
    if (def.shoePickup.shoe === 'boom') level.dashFromY = s.y;
  }
  feathers.sort((a, b) => b.y - a.y);
  level.startX = clouds[0].x + cfg.player.spawnInset;
  level.startY = clouds[0].y;
  // Höhe von der Startwolke bis zum Ziel (Fortschritt, Meter)
  level.height = level.startY - level.finish.y;
  level.track = ghostTrack(level, cfg);
  // Blitze wirken nur im Band über ihrer Wolke: höchstens bolt.reach hoch und nie in eine Wolke darüber
  for (const b of level.bolts) {
    let top = b.y - cfg.bolt.reach;
    for (const c of level.clouds) {
      const box = cloudBox(c, cfg);
      if (c.y < b.y - 1 && box.left < b.x + cfg.bolt.halfWidth && box.right > b.x - cfg.bolt.halfWidth) top = Math.max(top, c.y + cfg.bolt.underCloud);
    }
    b.top = top;
  }
  return level;
}

/** Fortschritt 0 bis 1 nach Höhe */
export function heightProgress(level, y) {
  return Math.min(1, Math.max(0, (level.startY - y) / level.height));
}

/**
 * Bahn des Pace-Ghosts: über jede Wolke bis zum Absprungpunkt, dann ein Bogen zur nächsten.
 * Liste von Punkten mit kumulierter Weglänge s.
 */
export function ghostTrack(level, cfg = gameConfig) {
  const pts = [];
  const cs = level.clouds;
  let s = 0;
  const push = (x, y, ground) => {
    const last = pts[pts.length - 1];
    if (last) s += Math.hypot(x - last.x, y - last.y);
    pts.push({ x, y, s, ground });
  };
  push(level.startX, cs[0].y, true);
  for (let i = 0; i < cs.length - 1; i++) {
    const a = cloudBox(cs[i], cfg);
    const b = cloudBox(cs[i + 1], cfg);
    const dirB = (b.left + b.right) / 2 >= (a.left + a.right) / 2 ? 1 : -1;
    // Absprung an der Kante Richtung nächster Wolke, Landung kurz hinter deren Kante
    const takeoff = dirB > 0 ? Math.min(a.right - 40, Math.max(a.left + 40, b.left - 60)) : Math.max(a.left + 40, Math.min(a.right - 40, b.right + 60));
    const land = dirB > 0 ? Math.max(b.left + 60, Math.min(b.right - 60, takeoff + 80)) : Math.min(b.right - 60, Math.max(b.left + 60, takeoff - 80));
    push(takeoff, a.y, true);
    const top = Math.min(a.y, b.y) - cfg.ghost.arcHeight;
    for (let k = 1; k <= 8; k++) {
      const p = k / 8;
      const x = takeoff + (land - takeoff) * p;
      const y = (1 - p) ** 2 * a.y + 2 * (1 - p) * p * top + p ** 2 * b.y;
      push(x, y, k === 8);
    }
  }
  push(level.finish.x, level.finish.y, true);
  return pts;
}

/** Position auf der Ghost-Bahn nach Weglänge s: { x, y, ground } */
export function ghostAt(track, s) {
  if (s <= 0) return track[0];
  for (let i = 1; i < track.length; i++) {
    const b = track[i];
    if (b.s < s) continue;
    const a = track[i - 1];
    const k = b.s === a.s ? 1 : (s - a.s) / (b.s - a.s);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ground: a.ground && b.ground };
  }
  return track[track.length - 1];
}
