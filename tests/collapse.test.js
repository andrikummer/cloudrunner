import { describe, expect, it } from 'vitest';
import { gameConfig } from '../src/config/gameConfig.js';
import { buildLevel } from '../src/levels/buildLevel.js';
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

  it('lässt beim Stehenbleiben Zeit für die längste Wartestelle, aber nicht ewig', () => {
    const t = standstillSeconds(cfg);
    expect(t).toBeGreaterThan(LONGEST_WAIT_S + 0.5);
    expect(t).toBeLessThan(8);
  });

  it('holt nie ein, wer pro Wolke 1,6 s braucht', () => {
    // vereinfachter Aufstieg: Nimbus steht auf jeder Wolke 1,6 s (Laufen, Timing, Sprung)
    let front = lvl.startY + cfg.maxGap;
    const dt = 1 / 60;
    for (const c of lvl.clouds) {
      for (let t = 0; t < 1.6; t += dt) {
        front = stepFront(front, { dt, groundY: c.y, cfg });
        expect(caught(front, c.y), `Wolke bei ${c.x}/${c.y}`).toBe(false);
      }
    }
  });

  it('holt ein, wer stehen bleibt', () => {
    let front = lvl.startY + cfg.maxGap;
    let t = 0;
    while (!caught(front, lvl.startY) && t < 20) {
      front = stepFront(front, { dt: 1 / 60, groundY: lvl.startY, cfg });
      t += 1 / 60;
    }
    expect(t).toBeLessThan(8);
  });

  it('ein hoher Sprung zieht die Front nicht mit', () => {
    const front = stepFront(lvl.startY + cfg.maxGap, { dt: 1 / 60, groundY: lvl.startY, cfg });
    expect(front).toBeGreaterThan(lvl.startY + cfg.maxGap - 5);
  });

  it('Warnung steigt von 0 auf 1, je näher die Front kommt', () => {
    expect(danger(cfg.maxGap, 0, cfg)).toBe(0);
    expect(danger(0, 0, cfg)).toBe(1);
  });
});
