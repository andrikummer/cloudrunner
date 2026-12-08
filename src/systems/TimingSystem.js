// Bewertet den Absprung relativ zum Tiefpunkt der Wolke.
// Reine Funktion ohne Phaser, damit sie mit Vitest getestet werden kann.

export const RATING = {
  PERFECT: 'perfect',
  GOOD: 'good',
  NORMAL: 'normal',
};

/**
 * @param {number} msSinceLanding Zeit seit der Landung auf der Wolke
 * @param {object} config gameConfig.timing
 * @param {object} [overrides] z. B. { perfectWindowMs: 50 } für Regenwolken
 * @returns {{ rating: string, multiplier: number, offsetMs: number }}
 *          offsetMs: Abstand zum Tiefpunkt (negativ = zu früh)
 */
export function evaluateJump(msSinceLanding, config, overrides = {}) {
  const c = { ...config, ...overrides };
  const valid = Number.isFinite(msSinceLanding) && msSinceLanding >= 0;
  const offsetMs = valid ? msSinceLanding - c.lowPointMs : Infinity;

  if (valid && Math.abs(offsetMs) <= c.perfectWindowMs) {
    return { rating: RATING.PERFECT, multiplier: c.perfectMultiplier, offsetMs };
  }
  if (valid && msSinceLanding <= c.goodUntilMs) {
    return { rating: RATING.GOOD, multiplier: c.goodMultiplier, offsetMs };
  }
  return { rating: RATING.NORMAL, multiplier: c.normalMultiplier, offsetMs };
}

/** Beginn und Ende des Perfect-Fensters in ms nach der Landung */
export function perfectWindow(config, overrides = {}) {
  const c = { ...config, ...overrides };
  return { from: Math.max(0, c.lowPointMs - c.perfectWindowMs), to: c.lowPointMs + c.perfectWindowMs };
}
