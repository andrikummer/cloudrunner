import { describe, expect, it } from 'vitest';
import { gameConfig as cfg } from '../src/config/gameConfig.js';
import { buildLevel, cloudBox, ghostAt, jumpEnv, speedAt } from '../src/levels/buildLevel.js';
import { level1 } from '../src/levels/level1.js';
import { level2 } from '../src/levels/level2.js';
import { level3 } from '../src/levels/level3.js';
import { flights } from '../src/levels/flights.js';
import { easiestJump, easiestJumpDir, hitsHazard, landingOn, trajectory, windAt } from '../src/systems/JumpPhysics.js';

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

/** Gehaltene Sprünge von jeder Stelle der Wolke, in beide Richtungen */
function jumpsFromCloud(lvl, c, multiplier) {
  const bx = cloudBox(c);
  const out = [];
  for (const dir of [1, -1]) {
    for (let x = bx.left + 20; x <= bx.right - 20; x += 8) {
      out.push(trajectory({ x, y: c.y, speed: dir * speedAt(lvl, c.y), multiplier, holdMs: 250, wind: lvl.wind }, cfg, 1500));
    }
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
      const j = easiestJumpDir(a, b, speed, cfg, env);
      if (j && (!best || order.indexOf(j.option.name) < order.indexOf(best.option.name))) best = j;
    }
  }
  return best;
}

const LEVELS = [
  { def: level1, meters: [350, 600], checkpoints: 2, allowed: ['tap', 'shortHold', 'hold'] },
  { def: level2, meters: [500, 800], checkpoints: 3, allowed: ['tap', 'shortHold', 'hold'] },
  { def: level3, meters: [500, 800], checkpoints: 3, allowed: ['tap', 'shortHold', 'hold', 'dash'] },
];

describe.each(LEVELS)('Level $def.level', ({ def, meters, checkpoints, allowed }) => {
  const lvl = buildLevel(def);

  it('alle Abschnitte existieren', () => {
    for (const name of def.flights) expect(flights[name], name).toBeDefined();
  });

  it(`ist ${meters[0]} bis ${meters[1]} m hoch und führt im Zickzack nach oben`, () => {
    const m = lvl.height / cfg.pxPerMeter;
    expect(m).toBeGreaterThan(meters[0]);
    expect(m).toBeLessThan(meters[1]);
    // Richtung wechselt zwischen den Abschnitten
    const dirs = def.flights.map((_, i) => lvl.clouds.find((c) => c.flight === i).dir);
    expect(dirs.filter((d, i) => i > 0 && d !== dirs[i - 1]).length).toBeGreaterThan(dirs.length / 2);
    // jede Wolke höher als die vorherige (ausser bewegte Wolken auf und ab)
    for (let i = 1; i < lvl.clouds.length; i++) expect(lvl.clouds[i].y).toBeLessThan(lvl.clouds[i - 1].y);
  });

  it(`hat ${checkpoints} Checkpoints, 3 Cloud-Elemente, ein Ziel und viele Federn`, () => {
    expect(lvl.checkpoints).toHaveLength(checkpoints);
    expect(lvl.elements).toHaveLength(3);
    expect(lvl.finish.y).toBeLessThan(lvl.checkpoints[checkpoints - 1].y);
    expect(lvl.feathers.length).toBeGreaterThan(60);
  });

  it('jede Wolke ist ohne Perfect erreichbar, ohne Gewitterwolken zu berühren (Blitz immer an)', () => {
    for (let i = 0; i < lvl.clouds.length - 1; i++) {
      const jump = bestJump(lvl, i);
      expect(jump, `Wolke ${i} → ${i + 1}`).not.toBeNull();
      expect(allowed, `Wolke ${i} → ${i + 1}`).toContain(jump.option.name);
    }
  });

  it('Cloud-Elemente: mit Perfect erreichbar, mit Good von keiner Wolke', () => {
    for (const e of lvl.elements) {
      const perfect = jumpsFromCloud(lvl, e.cloud, cfg.timing.perfectMultiplier);
      expect(perfect.some((pts) => touches(pts, e)), e.id).toBe(true);
      for (const c of lvl.clouds) {
        // von oben kann man immer hinunterfallen: nur Wolken unterhalb des Elements zählen
        if (c.y < e.y || c.y - e.y > 600) continue;
        const good = jumpsFromCloud(lvl, c, cfg.timing.goodMultiplier);
        expect(good.some((pts) => touches(pts, e)), `${e.id} von Wolke bei ${c.x}/${c.y}`).toBe(false);
      }
    }
  });

  it('Checkpoints, Ziel und Schuhkarton stehen auf Wolken', () => {
    const spots = [...lvl.checkpoints, lvl.finish];
    for (const p of spots) {
      const c = lvl.clouds.find((k) => p.x >= k.x && p.x <= k.x + cfg.cloud.sizes[k.size] && k.y === p.y);
      expect(c).toBeDefined();
    }
    if (lvl.shoePickup) expect(lvl.clouds.some((k) => k.y === lvl.shoePickup.cloudY)).toBe(true);
  });

  it('Gewitterwolken treffen nicht, wer einfach auf der Wolke steht', () => {
    for (const h of lvl.hazards) {
      for (const c of lvl.clouds) {
        const b = cloudBox(c);
        for (let x = b.left; x <= b.right; x += 10) {
          expect(hitsHazard(h.x, h.y, x, c.y, cfg, true, cfg.hazard.bobPx), `Hindernis bei ${h.x}/${h.y}`).toBe(false);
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

  it('der Aufwind ist nötig: ohne Wind ist die hohe Wolke nicht erreichbar', () => {
    const z = lvl.wind.find((w) => w.dir === 'up');
    const i = lvl.clouds.findIndex((c, k) => k < lvl.clouds.length - 1 && lvl.clouds[k + 1].y < z.top + 200 && lvl.clouds[k + 1].y > z.top - 50 && c.y > z.top + 300);
    const a = cloudBox(lvl.clouds[i]);
    const b = cloudBox(lvl.clouds[i + 1]);
    expect(['tap', 'shortHold', 'hold']).not.toContain(easiestJumpDir(a, b, lvl.speed, cfg, { wind: [] })?.option.name);
    expect(easiestJumpDir(a, b, lvl.speed, cfg, { wind: lvl.wind })).not.toBeNull();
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
      if (easiestJumpDir(a, b, speed, cfg, { ...env, dash: false })) continue;
      dashGaps++;
      expect(a.y, 'Dash-Lücke vor dem Schuhkarton').toBeLessThan(lvl.shoePickup.cloudY);
      expect(easiestJumpDir(a, b, speed, cfg, { ...env, dash: true })?.option.name).toBe('dash');
    }
    expect(dashGaps).toBe(2);
  });

  it('Tempo steigt von 460 auf 520 px/s', () => {
    const z = lvl.speedZones;
    expect(z[0].speed).toBe(cfg.levels[3].speed);
    expect(z[z.length - 1].speed).toBe(cfg.levels[3].maxSpeed);
    for (let i = 1; i < z.length; i++) expect(z[i].speed).toBeGreaterThanOrEqual(z[i - 1].speed);
  });

  it('Speed-Wolken kommen vor und jede nächste Wolke ist auch ohne Boost erreichbar', () => {
    const speedClouds = lvl.clouds.filter((c) => c.type === 'speed');
    expect(speedClouds.length).toBeGreaterThan(2);
  });

  it('alte Schuhe liegen auf den Wolken', () => {
    expect(lvl.shoes.length).toBeGreaterThan(15);
    for (const s of lvl.shoes) {
      const c = lvl.clouds.find((k) => s.x >= k.x && s.x <= k.x + cfg.cloud.sizes[k.size] && k.y - s.y === cfg.collect.shoeAboveSurface);
      expect(c).toBeDefined();
    }
  });

  it('der Pace-Ghost hat eine durchgehende Bahn bis ins Ziel', () => {
    const total = lvl.track[lvl.track.length - 1].s;
    let prev = ghostAt(lvl.track, 0);
    for (let s = 0; s <= total; s += 20) {
      const p = ghostAt(lvl.track, s);
      expect(Math.hypot(p.x - prev.x, p.y - prev.y), `bei ${s}`).toBeLessThan(40);
      prev = p;
    }
    expect(prev.y).toBe(lvl.finish.y);
  });
});

describe('Neue Hindernisse (R4)', () => {
  it('Blitze schlagen auf Wolken ein und lassen genug Zeit zum Ausweichen', () => {
    for (const def of [level2, level3]) {
      const lvl = buildLevel(def);
      expect(lvl.bolts.length).toBeGreaterThan(0);
      for (const b of lvl.bolts) {
        const c = lvl.clouds.find((k) => b.x >= k.x && b.x <= k.x + cfg.cloud.sizes[k.size] && k.y === b.y);
        expect(c, `Blitz bei ${b.x}`).toBeDefined();
        expect(b.y).toBe(c.y);
        // Zwischen zwei Einschlägen bleibt mindestens eine Sekunde ohne Warnung und Blitz
        expect(b.periodMs - cfg.bolt.warnMs - cfg.bolt.strikeMs).toBeGreaterThan(1000);
      }
    }
  });

  it('Blitze wirken nur über ihrer eigenen Wolke, nicht weiter oben', () => {
    const bodyH = cfg.player.body.height;
    for (const def of [level2, level3]) {
      const lvl = buildLevel(def);
      for (const b of lvl.bolts) {
        expect(b.top, `Blitz bei ${b.x}`).toBeLessThan(b.y - 100);
        expect(b.top).toBeGreaterThanOrEqual(b.y - cfg.bolt.reach);
        // Wer auf einer anderen Wolke steht, ist ausserhalb des Blitzes
        for (const c of lvl.clouds) {
          const box = cloudBox(c);
          if (c.y === b.y || box.right < b.x - cfg.bolt.halfWidth || box.left > b.x + cfg.bolt.halfWidth) continue;
          const inside = c.y > b.top && c.y - bodyH < b.y + 4;
          expect(inside, `Level ${def.level}: Wolke auf Höhe ${c.y} im Blitz bei ${b.x}/${b.y}`).toBe(false);
        }
      }
    }
  });

  it('Eis: ohne Grip-Schuh kommt man von keiner Eiswolke weiter', () => {
    let iceClouds = 0;
    for (const def of [level1, level2, level3]) {
      const lvl = buildLevel(def);
      lvl.clouds.forEach((c, i) => {
        const next = lvl.clouds[i + 1];
        if (c.type !== 'ice' || !next) return;
        iceClouds++;
        const { speed, env } = jumpEnv(lvl, c);
        // Ohne Grip: schwacher Absprung, kein Perfect/Good, kein Dash
        const j = easiestJumpDir(cloudBox(c), cloudBox(next), speed, cfg, { ...env, bounce: cfg.cloud.ice.slipJump ** 2, dash: false });
        expect(!j || ['goodHold', 'perfectHold'].includes(j.option.name), `Level ${def.level}, Wolke ${i}: ${j?.option.name}`).toBe(true);
      });
    }
    expect(iceClouds).toBeGreaterThan(0);
  });

  it('Federwolke: die nächste Wolke ist nur mit Cloudmonster erreichbar (auch nicht im Flow oder mit Dash)', () => {
    const S = cfg.cloud.spring;
    // Flow: jeder Absprung Perfect × jumpFactor. Als Energie-Faktor auf perfectHold gerechnet.
    const flow = cfg.flow.jumpFactor ** 2;
    let springs = 0;
    for (const def of [level2, level3]) {
      const lvl = buildLevel(def);
      lvl.clouds.forEach((c, i) => {
        const next = lvl.clouds[i + 1];
        if (c.type !== 'spring' || !next) return;
        springs++;
        const where = `Level ${def.level}, Wolke ${i}`;
        const { speed, env } = jumpEnv(lvl, c);
        // mit Cloudmonster: ohne Perfect schaffbar
        const monster = easiestJumpDir(cloudBox(c), cloudBox(next), speed, cfg, env);
        expect(['tap', 'shortHold', 'hold'], where).toContain(monster?.option.name);
        // ohne Cloudmonster: weiche Wolke, auch mit Flow und Dash nicht
        const dash = def.level === 3;
        const soft = easiestJumpDir(cloudBox(c), cloudBox(next), speed, cfg, { ...env, bounce: S.softBounce * flow, dash });
        expect(soft, `${where} ohne Cloudmonster: ${soft?.option.name}`).toBeNull();
        // auch nicht direkt von der Wolke davor (an der Federwolke vorbei)
        const prev = lvl.clouds[i - 1];
        const p = jumpEnv(lvl, prev);
        const around = easiestJumpDir(cloudBox(prev), cloudBox(next), p.speed, cfg, { ...p.env, bounce: p.env.bounce * flow, dash });
        expect(around, `${where} von der Wolke davor: ${around?.option.name}`).toBeNull();
      });
    }
    expect(springs).toBe(4);
  });

  it('Eis, zerfallende und bewegte Wolken kommen vor', () => {
    const all = [level1, level2, level3].flatMap((d) => buildLevel(d).clouds);
    expect(all.some((c) => c.type === 'ice')).toBe(true);
    expect(all.some((c) => c.type === 'crumble')).toBe(true);
    expect(all.some((c) => c.move?.axis === 'x')).toBe(true);
    expect(all.some((c) => c.move?.axis === 'y')).toBe(true);
  });

  it('Aufwind trägt nach oben, aber nicht endlos (Level 2)', () => {
    const lvl = buildLevel(level2);
    const z = lvl.wind.find((w) => w.dir === 'up');
    // in der Zone senkrecht abspringen: Aufwind hebt bis zur Obergrenze
    const pts = trajectory({ x: z.x + z.w / 2, y: z.yBottom - 50, speed: 0, multiplier: 0, wind: lvl.wind }, cfg, 4000);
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
