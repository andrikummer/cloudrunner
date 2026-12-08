import { describe, expect, it } from 'vitest';
import { gameConfig as cfg } from '../src/config/gameConfig.js';
import { buildLevel, cloudBox, ghostPath, jumpEnv, speedAt } from '../src/levels/buildLevel.js';
import { level1 } from '../src/levels/level1.js';
import { level2 } from '../src/levels/level2.js';
import { level3 } from '../src/levels/level3.js';
import { chunks } from '../src/levels/chunks.js';
import { easiestJump, hitsHazard, landingOn, trajectory, windAt } from '../src/systems/JumpPhysics.js';

// Berührt der Körper (Füsse bis Kopf) das Element auf dieser Flugbahn?
function touches(points, e) {
  const b = cfg.player.body;
  const r = cfg.collect.elementRadius;
  return points.some((p) => {
    const nx = Math.max(p.x - b.width / 2, Math.min(e.x, p.x + b.width / 2));
    const ny = Math.max(p.y - b.height, Math.min(e.y, p.y));
    return (nx - e.x) ** 2 + (ny - e.y) ** 2 <= r * r;
  });
}

function jumpsFromCloud(lvl, c, multiplier) {
  const bx = cloudBox(c);
  const out = [];
  for (let x = bx.left + 20; x <= bx.right - 20; x += 8) {
    out.push(trajectory({ x, y: c.y, speed: speedAt(lvl, x), multiplier, holdMs: 250, wind: lvl.wind }, cfg, 1500));
  }
  return out;
}

/** Mögliche Stellungen einer Wolke: bewegte Wolken in Ruhe, ganz links/oben und ganz rechts/unten */
function poses(c) {
  const b = cloudBox(c);
  if (!c.move) return [b];
  return [-1, -0.5, 0, 0.5, 1].map((k) => {
    const o = k * c.move.range;
    return c.move.axis === 'y' ? { ...b, y: b.y + o } : { ...b, left: b.left + o, right: b.right + o };
  });
}

/** Leichtester Sprung, wenn man auf die günstigste Stellung bewegter Wolken warten kann */
function bestJump(lvl, i) {
  const { speed, env } = jumpEnv(lvl, lvl.clouds[i]);
  const order = ['tap', 'shortHold', 'hold', 'slam', 'dash', 'goodHold', 'perfectHold'];
  let best = null;
  for (const a of poses(lvl.clouds[i])) {
    for (const b of poses(lvl.clouds[i + 1])) {
      const j = easiestJump(a, b, speed, cfg, env);
      if (j && (!best || order.indexOf(j.option.name) < order.indexOf(best.option.name))) best = j;
    }
  }
  return best;
}

const LEVELS = [
  { def: level1, meters: [1850, 2150], checkpoints: 2, allowed: ['tap', 'shortHold', 'hold', 'slam'] },
  { def: level2, meters: [2350, 3000], checkpoints: 3, allowed: ['tap', 'shortHold', 'hold', 'slam'] },
  { def: level3, meters: [2850, 3500], checkpoints: 3, allowed: ['tap', 'shortHold', 'hold', 'slam', 'dash'] },
];

describe.each(LEVELS)('Level $def.level', ({ def, meters, checkpoints, allowed }) => {
  const lvl = buildLevel(def);

  it('alle Chunks existieren und sind 1200 bis 2500 px lang', () => {
    for (const name of def.chunks) {
      expect(chunks[name], name).toBeDefined();
      expect(chunks[name].length).toBeGreaterThanOrEqual(1200);
      expect(chunks[name].length).toBeLessThanOrEqual(2500);
    }
  });

  it(`ist ${meters[0]} bis ${meters[1]} m lang`, () => {
    const m = lvl.length / cfg.pxPerMeter;
    expect(m).toBeGreaterThan(meters[0]);
    expect(m).toBeLessThan(meters[1]);
  });

  it(`hat ${checkpoints} Checkpoints, 3 Cloud-Elemente, ein Ziel und viele Federn`, () => {
    expect(lvl.checkpoints).toHaveLength(checkpoints);
    expect(lvl.elements).toHaveLength(3);
    expect(lvl.finish.x).toBeGreaterThan(lvl.checkpoints[checkpoints - 1].x);
    expect(lvl.feathers.length).toBeGreaterThan(60);
  });

  it('jede Wolke ist ohne Perfect erreichbar, ohne Gewitterwolken zu berühren (Blitz immer an)', () => {
    for (let i = 0; i < lvl.clouds.length - 1; i++) {
      const jump = bestJump(lvl, i);
      expect(jump, `Wolke ${i} → ${i + 1}`).not.toBeNull();
      expect(allowed, `Wolke ${i} → ${i + 1}`).toContain(jump.option.name);
    }
  });

  it('Cloud-Elemente: mit Perfect erreichbar, mit Good nicht', () => {
    for (const e of lvl.elements) {
      const perfect = jumpsFromCloud(lvl, e.cloud, cfg.timing.perfectMultiplier);
      const good = jumpsFromCloud(lvl, e.cloud, cfg.timing.goodMultiplier);
      expect(perfect.some((pts) => touches(pts, e)), e.id).toBe(true);
      expect(good.some((pts) => touches(pts, e)), e.id).toBe(false);
    }
  });

  it('hat Sturzflug-Hindernisse mit genug Spielraum (mindestens 200 ms zum Auslösen)', () => {
    const needed = [];
    for (let i = 0; i < lvl.clouds.length - 1; i++) if (bestJump(lvl, i).option.name === 'slam') needed.push(i);
    expect(needed.length).toBeGreaterThan(0);
    for (const i of needed) {
      const a = cloudBox(lvl.clouds[i]);
      const b = cloudBox(lvl.clouds[i + 1]);
      const { speed } = jumpEnv(lvl, lvl.clouds[i]);
      // bester Absprungpunkt: längstes Zeitfenster für den Sturzflug
      let best = 0;
      for (let x = a.right - 40; x > a.left + 40; x -= 40) {
        let ok = 0;
        for (let ms = 0; ms <= 3000; ms += 20) {
          const pts = trajectory({ x, y: a.y, speed, wind: lvl.wind, slam: { atMs: ms } }, cfg, 4000);
          const land = landingOn(pts, b, cfg);
          const back = landingOn(pts, a, cfg);
          if (!land || (back && back.t < land.t)) continue;
          const path = pts.filter((p) => p.t <= land.t);
          if (lvl.hazards.some((h) => path.some((p) => hitsHazard(h.x, h.y, p.x, p.y, cfg, true, cfg.hazard.bobPx)))) continue;
          ok++;
        }
        best = Math.max(best, ok);
      }
      expect(best * 20, `Wolke ${i} → ${i + 1}`).toBeGreaterThanOrEqual(200);
    }
  });

  it('Checkpoints und Ziel stehen auf Wolken', () => {
    for (const p of [...lvl.checkpoints, lvl.finish]) {
      const c = lvl.clouds.find((k) => p.x >= k.x && p.x <= k.x + cfg.cloud.sizes[k.size]);
      expect(c).toBeDefined();
      expect(p.y).toBe(c.y);
    }
  });

  it('Gewitterwolken treffen nicht, wer einfach auf der Wolke weiterläuft', () => {
    for (const h of lvl.hazards) {
      for (const c of lvl.clouds) {
        const b = cloudBox(c);
        for (let x = b.left; x <= b.right; x += 10) {
          expect(hitsHazard(h.x, h.y, x, c.y, cfg, true, cfg.hazard.bobPx), `Hindernis bei ${h.x}`).toBe(false);
        }
      }
    }
  });
});

describe('Level 2: neue Elemente', () => {
  const lvl = buildLevel(level2);
  it('enthält Sturm-, Regen- und Gewitterwolken sowie alle Windarten', () => {
    const types = new Set(lvl.clouds.map((c) => c.type));
    expect(types.has('storm')).toBe(true);
    expect(types.has('rain')).toBe(true);
    expect(lvl.hazards.length).toBeGreaterThan(0);
    expect(new Set(lvl.wind.map((w) => w.dir))).toEqual(new Set(['left', 'right', 'up']));
  });

  it('Tempo wechselt zwischen 380 und 420 px/s', () => {
    const speeds = new Set(lvl.speedZones.map((z) => z.speed));
    expect(speeds).toEqual(new Set([cfg.levels[2].speed, cfg.levels[2].maxSpeed]));
  });

  it('der Aufwind ist nötig: ohne Wind ist die hohe Wolke nicht erreichbar', () => {
    const i = lvl.clouds.findIndex((c, k) => k > 0 && lvl.wind.some((w) => w.dir === 'up' && cloudBox(c).right >= w.x && cloudBox(c).right <= w.x + w.w));
    const a = cloudBox(lvl.clouds[i]);
    const b = cloudBox(lvl.clouds[i + 1]);
    expect(easiestJump(a, b, lvl.speed, cfg, { wind: [] })?.option.name).not.toMatch(/^(tap|shortHold|hold)$/);
    expect(easiestJump(a, b, lvl.speed, cfg, { wind: lvl.wind })).not.toBeNull();
  });
});

describe('hitsHazard', () => {
  it('trifft beim Wolkenkörper und beim Blitz nur, wenn er aktiv ist', () => {
    const H = cfg.hazard;
    // Kopf genau unter der Wolkenmitte
    expect(hitsHazard(0, 0, 0, H.bodyOffsetY + H.ry + cfg.player.body.height - 2, cfg)).toBe(true);
    // weit unten: nur der Blitz
    const py = H.bolt.bottom + cfg.player.body.height - 10;
    expect(hitsHazard(0, 0, 0, py, cfg, false)).toBe(false);
    expect(hitsHazard(0, 0, 0, py, cfg, true)).toBe(true);
    // seitlich weit weg
    expect(hitsHazard(0, 0, 400, 0, cfg, true)).toBe(false);
  });
});

describe('Level 3: neue Elemente', () => {
  const lvl = buildLevel(level3);

  it('Dash-Lücken: nur mit Cloudboom Strike, erst nach dem Schuhkarton', () => {
    expect(lvl.shoePickup.shoe).toBe('boom');
    let dashGaps = 0;
    for (let i = 0; i < lvl.clouds.length - 1; i++) {
      const a = cloudBox(lvl.clouds[i]);
      const b = cloudBox(lvl.clouds[i + 1]);
      const { speed, env } = jumpEnv(lvl, lvl.clouds[i]);
      if (easiestJump(a, b, speed, cfg, { ...env, dash: false })) continue;
      dashGaps++;
      expect(a.left, 'Dash-Lücke vor dem Schuhkarton').toBeGreaterThan(lvl.shoePickup.x);
      expect(easiestJump(a, b, speed, cfg, { ...env, dash: true })?.option.name).toBe('dash');
    }
    expect(dashGaps).toBe(2);
  });

  it('Tempo steigt von 460 auf 520 px/s', () => {
    const z = lvl.speedZones;
    expect(z[0].speed).toBe(cfg.levels[3].speed);
    expect(z[z.length - 1].speed).toBe(cfg.levels[3].maxSpeed);
    for (let i = 1; i < z.length; i++) expect(z[i].speed).toBeGreaterThanOrEqual(z[i - 1].speed);
  });

  it('beschleunigter Perfect-Sprung von jeder Stelle einer Speed-Wolke landet auf der nächsten Wolke', () => {
    const speedClouds = lvl.clouds.filter((c) => c.type === 'speed');
    expect(speedClouds.length).toBeGreaterThan(2);
    for (const c of speedClouds) {
      const next = lvl.clouds[lvl.clouds.indexOf(c) + 1];
      const b = cloudBox(c);
      const v = speedAt(lvl, b.left) * cfg.cloud.speed.boostFactor;
      for (let x = b.left + 30; x <= b.right - 30; x += 10) {
        for (const holdMs of [0, 120, 250]) {
          const pts = trajectory({ x, y: c.y, speed: v, multiplier: cfg.timing.perfectMultiplier, holdMs, wind: lvl.wind }, cfg);
          expect(landingOn(pts, cloudBox(next), cfg), `Speed-Wolke bei ${c.x}, Absprung ${x}, halten ${holdMs}`).not.toBeNull();
        }
      }
    }
  });

  it('alte Schuhe liegen auf den Wolken', () => {
    expect(lvl.shoes.length).toBeGreaterThan(15);
    for (const s of lvl.shoes) {
      const c = lvl.clouds.find((k) => s.x >= k.x && s.x <= k.x + cfg.cloud.sizes[k.size]);
      expect(c).toBeDefined();
      expect(c.y - s.y).toBe(cfg.collect.shoeAboveSurface);
    }
  });

  it('der Pace-Ghost hat eine durchgehende Bahn ohne Sprünge', () => {
    let prev = ghostPath(lvl, lvl.startX).y;
    for (let x = lvl.startX; x <= lvl.finish.x; x += 20) {
      const { y } = ghostPath(lvl, x);
      expect(Math.abs(y - prev), `bei ${x}`).toBeLessThan(80);
      prev = y;
    }
  });
});

describe('Neue Hindernisse (R4)', () => {
  it('Blitze schlagen auf Wolken ein und lassen genug Zeit zum Ausweichen', () => {
    for (const def of [level2, level3]) {
      const lvl = buildLevel(def);
      expect(lvl.bolts.length).toBeGreaterThan(0);
      for (const b of lvl.bolts) {
        const c = lvl.clouds.find((k) => b.x >= k.x && b.x <= k.x + cfg.cloud.sizes[k.size]);
        expect(c, `Blitz bei ${b.x}`).toBeDefined();
        expect(b.y).toBe(c.y);
        // Zwischen zwei Einschlägen bleibt mindestens eine Sekunde ohne Warnung und Blitz
        expect(b.periodMs - cfg.bolt.warnMs - cfg.bolt.strikeMs).toBeGreaterThan(1000);
      }
    }
  });

  it('Eis, zerfallende und bewegte Wolken kommen vor', () => {
    const all = [level1, level2, level3].flatMap((d) => buildLevel(d).clouds);
    expect(all.some((c) => c.type === 'ice')).toBe(true);
    expect(all.some((c) => c.type === 'crumble')).toBe(true);
    expect(all.some((c) => c.move?.axis === 'x')).toBe(true);
    expect(all.some((c) => c.move?.axis === 'y')).toBe(true);
  });

  it('Aufwind trägt ohne Sprung nach oben, aber nicht endlos (Level 2)', () => {
    const lvl = buildLevel(level2);
    const z = lvl.wind.find((w) => w.dir === 'up');
    // von der Kante fallen lassen (ohne Sprung): Aufwind hebt bis zur Obergrenze
    const pts = trajectory({ x: z.x + 20, y: z.top + 300, speed: 0, multiplier: 0, wind: lvl.wind }, cfg, 4000);
    const top = Math.min(...pts.map((p) => p.y));
    expect(top).toBeLessThan(z.top + 40);
    expect(top).toBeGreaterThan(z.top - 120);
  });
});

describe('Sturzflug', () => {
  const zone = { x: 0, w: 2000, dir: 'up', top: -300, hover: true };

  it('Schwebe-Aufwind fängt jeden Fall ab', () => {
    expect(windAt([zone], 100, cfg, 0).maxSink).toBe(cfg.wind.hoverMaxSink);
    expect(windAt([zone], 100, cfg, -400).maxSink).toBe(Infinity);
    const pts = trajectory({ x: 0, y: 0, speed: 340, multiplier: 1, holdMs: 250, wind: [zone] }, cfg, 3000);
    expect(landingOn(pts, { left: 200, right: 1800, y: 0 }, cfg)).toBeNull();
  });

  it('kommt durch den Schwebe-Aufwind nach unten und bremst das Vorwärtstempo', () => {
    const pts = trajectory({ x: 0, y: 0, speed: 340, wind: [zone], slam: { atMs: 600 } }, cfg, 3000);
    const land = landingOn(pts, { left: 200, right: 1800, y: 0 }, cfg);
    expect(land).not.toBeNull();
    const before = pts.find((p) => p.t >= 0.5);
    const after = pts.find((p) => p.t >= 0.7);
    const next = pts.find((p) => p.t >= 0.8);
    expect((next.x - after.x) / (next.t - after.t)).toBeCloseTo(340 * cfg.slam.horizontalFactor, 0);
    expect(after.vy).toBeGreaterThanOrEqual(cfg.slam.speed);
    expect(before.vy).toBeLessThan(cfg.slam.speed);
  });
});
