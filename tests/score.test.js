import { describe, expect, it } from 'vitest';
import { computeStars, ScoreTracker } from '../src/systems/ScoreSystem.js';
import { FlowMeter } from '../src/systems/FlowSystem.js';
import { gameConfig } from '../src/config/gameConfig.js';

const S = gameConfig.score;

describe('ScoreTracker', () => {
  it('zählt Distanz nur für neue Meter', () => {
    const s = new ScoreTracker(S);
    const k = S.perMeter;
    expect(s.distance(100.7)).toBe(100 * k);
    expect(s.distance(50)).toBe(0); // zurück am Checkpoint
    expect(s.distance(120)).toBe(20 * k);
    expect(s.score).toBe(120 * k);
  });

  it('vergibt Punkte für Sprünge, Federn, Elemente und Leben', () => {
    const s = new ScoreTracker(S);
    s.jump('perfect');
    s.jump('good');
    s.jump('normal');
    s.feather();
    s.element('e1');
    s.element('e1'); // doppelt zählt nicht
    s.livesBonus(2);
    expect(s.score).toBe(S.perfect + S.good + S.feather + S.cloudElement + 2 * S.lifeLeft);
    expect(s.perfect).toBe(1);
    expect(s.good).toBe(1);
    expect(s.elements).toEqual(['e1']);
  });

  it('verdoppelt im Flow-Modus', () => {
    const s = new ScoreTracker(S);
    expect(s.jump('perfect', 2)).toBe(2 * S.perfect);
    expect(s.feather(2)).toBe(2 * S.feather);
  });

  it('Ghost-Bonus pro ganze Sekunde Vorsprung', () => {
    const s = new ScoreTracker(S);
    expect(s.ghostBonus(3.9)).toBe(3 * S.ghostLeadPerSecond);
    expect(s.ghostBonus(-2)).toBe(0);
  });
});

describe('computeStars', () => {
  const t = { two: 3000, three: 5000 };
  it('1 Stern fürs Schaffen', () => expect(computeStars(100, 0, 3, t)).toBe(1));
  it('2 Sterne ab Grenze', () => expect(computeStars(3000, 0, 3, t)).toBe(2));
  it('3 Sterne nur mit allen Elementen', () => {
    expect(computeStars(6000, 2, 3, t)).toBe(2);
    expect(computeStars(6000, 3, 3, t)).toBe(3);
  });
});

describe('FlowMeter', () => {
  const F = gameConfig.flow;
  it('füllt sich und startet nur, wenn voll', () => {
    const f = new FlowMeter(F);
    expect(f.activate(0)).toBe(false);
    for (let i = 0; i < 5; i++) f.add(F.perfect);
    expect(f.full).toBe(true);
    expect(f.activate(1000)).toBe(true);
    expect(f.scoreFactor).toBe(F.scoreFactor);
    expect(f.speedFactor).toBe(F.speedFactor);
  });

  it('leert sich während des Flow-Modus und endet nach der Dauer', () => {
    const f = new FlowMeter(F);
    f.add(100);
    f.activate(0);
    f.add(50); // während Flow keine Füllung
    expect(f.update(F.durationMs / 2)).toBe(null);
    expect(f.value).toBeCloseTo(50);
    expect(f.update(F.durationMs)).toBe('ended');
    expect(f.active).toBe(false);
    expect(f.value).toBe(0);
    expect(f.scoreFactor).toBe(1);
  });

  it('überschreitet 100 nicht', () => {
    const f = new FlowMeter(F);
    f.add(250);
    expect(f.value).toBe(100);
  });
});
