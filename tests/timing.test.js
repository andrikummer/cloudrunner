import { describe, expect, it } from 'vitest';
import { evaluateJump, perfectWindow, RATING } from '../src/systems/TimingSystem.js';
import { gameConfig } from '../src/config/gameConfig.js';

const cfg = {
  lowPointMs: 120,
  perfectWindowMs: 70,
  goodUntilMs: 300,
  perfectMultiplier: 1.22,
  goodMultiplier: 1.07,
  normalMultiplier: 1.0,
};

const rate = (ms, o) => evaluateJump(ms, cfg, o).rating;

describe('evaluateJump', () => {
  it('Perfect im Fenster ±70 ms um den Tiefpunkt (50 bis 190 ms)', () => {
    expect(rate(50)).toBe(RATING.PERFECT);
    expect(rate(120)).toBe(RATING.PERFECT);
    expect(rate(190)).toBe(RATING.PERFECT);
  });

  it('Good vor dem Fenster und danach bis 300 ms', () => {
    expect(rate(0)).toBe(RATING.GOOD);
    expect(rate(49)).toBe(RATING.GOOD);
    expect(rate(191)).toBe(RATING.GOOD);
    expect(rate(300)).toBe(RATING.GOOD);
  });

  it('Normal nach 300 ms und bei ungültigen Werten', () => {
    expect(rate(301)).toBe(RATING.NORMAL);
    expect(rate(5000)).toBe(RATING.NORMAL);
    expect(rate(-10)).toBe(RATING.NORMAL);
    expect(rate(Infinity)).toBe(RATING.NORMAL);
    expect(rate(NaN)).toBe(RATING.NORMAL);
  });

  it('liefert die Multiplikatoren und den Abstand zum Tiefpunkt', () => {
    expect(evaluateJump(120, cfg)).toEqual({ rating: RATING.PERFECT, multiplier: 1.22, offsetMs: 0 });
    expect(evaluateJump(80, cfg).offsetMs).toBe(-40);
    expect(evaluateJump(250, cfg).multiplier).toBe(1.07);
    expect(evaluateJump(400, cfg).multiplier).toBe(1.0);
  });

  it('Regenwolke: engeres Perfect-Fenster ±50 ms', () => {
    const rain = { perfectWindowMs: 50 };
    expect(rate(60, rain)).toBe(RATING.GOOD);
    expect(rate(70, rain)).toBe(RATING.PERFECT);
    expect(rate(170, rain)).toBe(RATING.PERFECT);
    expect(rate(171, rain)).toBe(RATING.GOOD);
  });

  it('Perfect ergibt etwa 150 % Sprunghöhe, Good etwa 115 %', () => {
    // Höhe wächst mit dem Quadrat der Absprunggeschwindigkeit
    expect(cfg.perfectMultiplier ** 2).toBeCloseTo(1.49, 1);
    expect(cfg.goodMultiplier ** 2).toBeCloseTo(1.14, 1);
  });

  it('funktioniert mit den Werten aus gameConfig', () => {
    const t = gameConfig.timing;
    expect(evaluateJump(t.lowPointMs, t).rating).toBe(RATING.PERFECT);
    expect(perfectWindow(t)).toEqual({ from: t.lowPointMs - t.perfectWindowMs, to: t.lowPointMs + t.perfectWindowMs });
  });
});
