import { describe, expect, it } from 'vitest';
import { clampVolume, sliderValue } from '../src/ui/sliderMath.js';

describe('Lautstärke-Regler', () => {
  it('rechnet die Position auf der Leiste stufenlos in 0 bis 1 um', () => {
    expect(sliderValue(100, 100, 200)).toBe(0);
    expect(sliderValue(150, 100, 200)).toBe(0.25);
    expect(sliderValue(237, 100, 200)).toBeCloseTo(0.685);
    expect(sliderValue(300, 100, 200)).toBe(1);
  });

  it('bleibt ausserhalb der Leiste bei 0 bzw. 1', () => {
    expect(sliderValue(40, 100, 200)).toBe(0);
    expect(sliderValue(420, 100, 200)).toBe(1);
  });

  it('speichert auf ganze Prozent genau, nicht mehr in 10er-Schritten', () => {
    expect(clampVolume(0.685)).toBe(0.69);
    expect(clampVolume(0.37)).toBe(0.37);
    expect(clampVolume(-0.2)).toBe(0);
    expect(clampVolume(1.3)).toBe(1);
  });
});
