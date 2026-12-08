import { describe, expect, it } from 'vitest';
import { gameConfig } from '../src/config/gameConfig.js';
import { buildLevel, speedAt } from '../src/levels/buildLevel.js';
import { level1 } from '../src/levels/level1.js';
import { level2 } from '../src/levels/level2.js';
import { level3 } from '../src/levels/level3.js';
import { caught, danger, standstillSeconds, stepFront } from '../src/systems/collapseLogic.js';

const C = gameConfig.collapse;
// Längstes erzwungenes Warten in den Leveln: bewegte Wolke mit 3,2 s Periode
const LONGEST_WAIT_S = 3.2;

describe.each([level1, level2, level3])('Zerfall Level $level', (def) => {
  const lvl = buildLevel(def);
  const cfg = C.levels[def.level];
  const speeds = lvl.speedZones.map((z) => z.speed);

  it('lässt beim Stehenbleiben genug Zeit für die längste Wartestelle, aber nicht ewig', () => {
    for (const s of speeds) {
      const t = standstillSeconds(s, cfg, C.bodyHalf);
      expect(t).toBeGreaterThan(LONGEST_WAIT_S + 0.5);
      expect(t).toBeLessThan(8);
    }
  });

  it('holt nie ein, wer mit 75 % des Lauftempos durchläuft', () => {
    let front = lvl.startX - cfg.maxGap;
    let x = lvl.startX;
    const dt = 1 / 60;
    while (x < lvl.finish.x) {
      const s = speedAt(lvl, x);
      x += s * 0.75 * dt;
      front = stepFront(front, { dt, playerX: x, sectionSpeed: s, cfg });
      expect(caught(front, x, C.bodyHalf)).toBe(false);
    }
  });

  it('holt ein, wer stehen bleibt', () => {
    let front = lvl.startX - cfg.maxGap;
    const x = lvl.startX + 5000;
    let t = 0;
    while (!caught(front, x, C.bodyHalf) && t < 20) {
      front = stepFront(front, { dt: 1 / 60, playerX: x, sectionSpeed: speedAt(lvl, x), cfg });
      t += 1 / 60;
    }
    expect(t).toBeLessThan(8);
  });

  it('Warnung steigt von 0 auf 1, je näher die Front kommt', () => {
    expect(danger(0, cfg.maxGap, cfg, C.bodyHalf)).toBe(0);
    expect(danger(1000 - C.bodyHalf, 1000, cfg, C.bodyHalf)).toBe(1);
  });
});
