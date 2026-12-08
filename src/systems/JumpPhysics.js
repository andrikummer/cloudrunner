// Reine Sprungphysik ohne Phaser. Wird von Player, Gewitterwolken, dem Level-Bau
// (Federbögen, Elemente) und den Tests (Erreichbarkeit) gemeinsam genutzt.

/**
 * Ein Zeitschritt in der Luft. state: { y, vy }. ay: zusätzliche Beschleunigung (Aufwind negativ).
 * maxRise: der Aufwind beschleunigt höchstens bis zu diesem Steigtempo (ein Sprung darf schneller sein).
 * maxSink: höchstes Falltempo (Schwebe-Aufwind fängt den Fall ab).
 */
export function airStep(state, dt, holding, phys, ay = 0, maxRise = Infinity, maxSink = Infinity) {
  // Schwebe-Aufwind verstärkt keinen Sprung: erst wenn Nimbus langsamer steigt als maxRise
  if (maxSink < Infinity && state.vy < -maxRise) ay = 0;
  const g = phys.gravity * (holding ? phys.holdGravityFactor : 1) + ay;
  const before = state.vy;
  state.vy = Math.min(state.vy + g * dt, phys.maxFallSpeed, maxSink);
  if (ay < 0 && state.vy < -maxRise && before >= -maxRise) state.vy = -maxRise;
  state.y += state.vy * dt;
}

/** Ein Zeitschritt im Sturzflug: volle Schwerkraft bis maxFall, kein Aufwind */
export function slamStep(state, dt, cfg) {
  state.vy = Math.min(state.vy + cfg.physics.gravity * dt, cfg.slam.maxFall);
  state.y += state.vy * dt;
}

/** Rückfederung als Geschwindigkeitsfaktor: Energie-Anteil e → √e */
export function bounceVelocity(energyFactor = 1) {
  return Math.sqrt(energyFactor);
}

/** Liegt x, y in der Windzone? Zonen mit yTop/yBottom wirken nur in diesem Höhenband (Turm). */
export function inZone(z, x, y) {
  if (x < z.x || x > z.x + z.w) return false;
  if (z.yTop === undefined || !Number.isFinite(y)) return true;
  return y >= z.yTop && y <= z.yBottom;
}

/** Windzone an x, y. Aufwind hat Vorrang, wenn sich Zonen überlappen. */
export function findZone(zones, x, y) {
  return zones.find((q) => q.dir === 'up' && inZone(q, x, y)) || zones.find((q) => inZone(q, x, y));
}

/**
 * Wind an Position x, y: { vx, ay, maxSink } (zones: [{ x, w, yTop, yBottom, dir, top, hover }]).
 * Aufwind wirkt nur unterhalb von top. Schwebe-Aufwind (hover) fängt dort zusätzlich jeden Fall ab.
 */
export function windAt(zones, x, cfg, y = Infinity) {
  const z = findZone(zones, x, y);
  const W = cfg.wind;
  if (!z) return { vx: 0, ay: 0 };
  if (z.dir === 'up') {
    const lifting = z.top === undefined || y > z.top;
    return { vx: 0, ay: lifting ? -W.updraftForce : 0, maxSink: lifting && z.hover ? W.hoverMaxSink : Infinity };
  }
  return { vx: z.dir === 'right' ? W.horizontalSpeed : -W.horizontalSpeed, ay: 0 };
}

/**
 * Flugbahn eines Sprungs.
 * @param {object} o { x, y, speed, multiplier, holdMs, wind: Windzonen, dash: { atMs } (Cloudboom Strike),
 *   slam: { atMs } (Sturzflug) }
 * @returns {Array<{t,x,y,prevY,vy}>}
 */
export function trajectory({ x, y, speed, multiplier = 1, holdMs = 0, wind = [], dash = null, slam = null }, cfg, maxMs = 3000, dt = 1 / 120) {
  const D = cfg.shoes?.boom;
  const phys = cfg.physics;
  const s = { y, vy: cfg.player.jumpVelocity * multiplier };
  const hold = Math.min(holdMs, phys.holdMaxMs);
  const points = [];
  let slamming = false;
  for (let t = 0; t <= maxMs / 1000; t += dt) {
    if (slam && !slamming && t * 1000 >= slam.atMs) {
      slamming = true;
      s.vy = Math.max(s.vy, cfg.slam.speed);
      speed *= cfg.slam.horizontalFactor;
    }
    if (slamming) {
      const prevY = s.y;
      const w = wind.length ? windAt(wind, x, cfg, s.y) : { vx: 0, ay: 0 };
      slamStep(s, dt, cfg);
      x += (speed + w.vx) * dt;
      points.push({ t: t + dt, x, y: s.y, prevY, vy: s.vy });
      continue;
    }
    const holding = t * 1000 < hold && s.vy < 0;
    const prevY = s.y;
    const w = wind.length ? windAt(wind, x, cfg, s.y) : { vx: 0, ay: 0 };
    const ms = t * 1000;
    if (dash && ms >= dash.atMs && ms < dash.atMs + D.dashMs) {
      // Dash in der Luft: schräg nach oben ohne Schwerkraft, danach normal weiter fallen
      s.vy = 0;
      s.y -= D.airDashRise * dt;
      x += (D.dashSpeed * Math.sign(speed || 1) + w.vx) * dt;
      points.push({ t: t + dt, x, y: s.y, prevY, vy: -D.airDashRise });
      continue;
    }
    airStep(s, dt, holding, phys, w.ay, cfg.wind.maxRise, w.maxSink);
    x += (speed + w.vx) * dt;
    points.push({ t: t + dt, x, y: s.y, prevY, vy: s.vy });
  }
  return points;
}

/** Landet die Flugbahn auf der Wolke? cloud: { left, right, y } (y = Oberkante) */
export function landingOn(points, cloud, cfg) {
  const inset = cfg.cloud.edgeInset;
  const fx = cfg.player.footHalfWidth;
  for (const p of points) {
    if (p.vy < 0) continue;
    if (p.x + fx > cloud.left + inset && p.x - fx < cloud.right - inset && p.prevY <= cloud.y && p.y >= cloud.y) return p;
    if (p.y > cloud.y + 600) return null;
  }
  return null;
}

/**
 * Berührt Nimbus (Füsse bei px/py) eine Gewitterwolke bei hx/hy?
 * Wolkenkörper als Ellipse, Blitz als Rechteck darunter. pad vergrössert alles (für Tests mit Wippen).
 */
export function hitsHazard(hx, hy, px, py, cfg, boltOn = false, pad = 0) {
  const H = cfg.hazard;
  const b = cfg.player.body;
  const left = px - b.width / 2;
  const right = px + b.width / 2;
  const top = py - b.height;
  const cy = hy + H.bodyOffsetY;
  const nx = Math.max(left, Math.min(hx, right));
  const ny = Math.max(top, Math.min(cy, py));
  const rx = H.rx + pad;
  const ry = H.ry + pad;
  if (((nx - hx) / rx) ** 2 + ((ny - cy) / ry) ** 2 <= 1) return true;
  if (!boltOn) return false;
  const B = H.bolt;
  return right > hx - B.halfWidth - pad && left < hx + B.halfWidth + pad && py > hy + B.top - pad && top < hy + B.bottom + pad;
}

// Sprungvarianten von leicht nach schwer
export const JUMP_OPTIONS = [
  { name: 'tap', multiplier: 1, holdMs: 0 },
  { name: 'shortHold', multiplier: 1, holdMs: 120 },
  { name: 'hold', multiplier: 1, holdMs: 250 },
  { name: 'goodHold', multiplier: 'good', holdMs: 250 },
  { name: 'perfectHold', multiplier: 'perfect', holdMs: 250 },
];

// Normale Sprünge mit vollem Tempo, halbem Tempo und aus dem Stand
export const STANDING_OPTIONS = [1, 0.5, 0].flatMap((speedFactor) => JUMP_OPTIONS.slice(0, 3).map((o) => ({ ...o, speedFactor })));

// Mit Cloudboom Strike: Sprung, dann Dash um den Scheitel oder im Fallen (bringt am meisten Weite)
export const DASH_OPTIONS = [600, 700, 800, 500].flatMap((atMs) => [
  { name: 'dash', multiplier: 1, holdMs: 250, dash: { atMs } },
  { name: 'dash', multiplier: 1, holdMs: 0, dash: { atMs: atMs - 150 } },
]);

// Sturzflug zu verschiedenen Zeitpunkten nach dem Absprung (kurz oder gehalten gesprungen)
export const SLAM_OPTIONS = [250, 350, 450, 550, 650, 750, 850, 1000, 1200].flatMap((atMs) => [
  { name: 'slam', multiplier: 1, holdMs: 0, slam: { atMs } },
  { name: 'slam', multiplier: 1, holdMs: 250, slam: { atMs } },
]);

export function optionMultiplier(option, cfg) {
  if (option.multiplier === 'good') return cfg.timing.goodMultiplier;
  if (option.multiplier === 'perfect') return cfg.timing.perfectMultiplier;
  return option.multiplier;
}

/**
 * Findet den leichtesten Sprung von Wolke a auf Wolke b (Absprung im hinteren Teil von a).
 * env: { bounce (Energie-Faktor), wind: Windzonen, hazards: [{x,y}], hazardPad, dash (Dash erlaubt) }
 * Gibt { option, points, landing, takeoffX } oder null zurück.
 */
export function easiestJump(a, b, speed, cfg, env = {}) {
  const { bounce = 1, wind = [], hazards = [], hazardPad = cfg.hazard.bobPx, dash = false } = env;
  // normale Sprünge zuerst (auch gebremst oder aus dem Stand, z. B. senkrecht auf die Wolke darüber),
  // dann Sturzflug, dann Good/Perfect, dann Dash
  const options = [...STANDING_OPTIONS, ...SLAM_OPTIONS, ...JUMP_OPTIONS.slice(3), ...(dash ? DASH_OPTIONS : [])];
  // Böen: Seitenwind ist mal an, mal aus. Wer warten kann, nimmt die günstigere Lage.
  const winds = wind.some((z) => z.dir !== 'up') ? [wind, wind.filter((z) => z.dir === 'up')] : [wind];
  const takeoffX = a.right - cfg.cloud.edgeInset - cfg.player.footHalfWidth + 6;
  const near = hazards.filter((h) => h.x > a.left - 300 && h.x < b.right + 300);
  for (const option of options) {
    const v = speed * (option.speedFactor ?? 1);
    for (let back = 0; back <= Math.max(300, a.right - a.left); back += 15) {
      const x = takeoffX - back;
      if (x < a.left + cfg.cloud.edgeInset) break;
      const m = optionMultiplier(option, cfg) * bounceVelocity(bounce);
      for (const w of winds) {
      const points = trajectory({ x, y: a.y, speed: v, multiplier: m, holdMs: option.holdMs, wind: w, dash: option.dash, slam: option.slam }, cfg);
      const backOnA = landingOn(points, a, cfg);
      const landing = landingOn(points, b, cfg);
      if (!landing || (backOnA && backOnA.t < landing.t)) continue;
      const path = points.filter((p) => p.t <= landing.t);
      // Blitz immer als aktiv annehmen: der Weg ist unabhängig vom Timing sicher
      if (near.some((h) => path.some((p) => hitsHazard(h.x, h.y, p.x, p.y, cfg, true, hazardPad)))) continue;
      return { option, points, landing, takeoffX: x };
      }
    }
  }
  return null;
}

/** Spiegelt Wolke, Hindernisse und Wind an x = 0 (für Sprünge nach links) */
function mirrorBox(b) {
  return { ...b, left: -b.right, right: -b.left };
}
function mirrorEnv(env) {
  return {
    ...env,
    hazards: (env.hazards || []).map((h) => ({ ...h, x: -h.x })),
    wind: (env.wind || []).map((z) => ({ ...z, x: -(z.x + z.w), dir: z.dir === 'left' ? 'right' : z.dir === 'right' ? 'left' : z.dir })),
  };
}

/**
 * Wie easiestJump, aber in beide Richtungen: Liegt b links von a, wird gespiegelt gerechnet.
 * Das Ergebnis (Flugbahn, Absprung) ist wieder in echten Koordinaten.
 */
export function easiestJumpDir(a, b, speed, cfg, env = {}) {
  const left = (b.left + b.right) / 2 < (a.left + a.right) / 2;
  if (!left) return easiestJump(a, b, speed, cfg, env);
  const j = easiestJump(mirrorBox(a), mirrorBox(b), speed, cfg, mirrorEnv(env));
  if (!j) return null;
  const flip = (p) => ({ ...p, x: -p.x });
  return { ...j, points: j.points.map(flip), landing: flip(j.landing), takeoffX: -j.takeoffX, dir: -1 };
}
