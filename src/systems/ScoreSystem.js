// Punkte und Sterne. Reine Logik ohne Phaser.

export class ScoreTracker {
  /** cfg: gameConfig.score */
  constructor(cfg) {
    this.cfg = cfg;
    this.score = 0;
    this.meters = 0;
    this.feathers = 0;
    this.oldShoes = 0;
    this.elements = [];
    this.perfect = 0;
    this.good = 0;
  }

  /** Punkte gutschreiben; factor = 2 im Flow-Modus. Gibt die gutgeschriebenen Punkte zurück. */
  add(points, factor = 1) {
    const p = Math.round(points * factor);
    this.score += p;
    return p;
  }

  /** Distanz: zählt nur neue Meter (nach einem Neustart am Checkpoint nicht doppelt) */
  distance(meters, factor = 1) {
    const m = Math.floor(meters);
    if (m <= this.meters) return 0;
    const gained = m - this.meters;
    this.meters = m;
    return this.add(gained * this.cfg.perMeter, factor);
  }

  jump(rating, factor = 1) {
    if (rating === 'perfect') {
      this.perfect++;
      return this.add(this.cfg.perfect, factor);
    }
    if (rating === 'good') {
      this.good++;
      return this.add(this.cfg.good, factor);
    }
    return 0;
  }

  feather(factor = 1) {
    this.feathers++;
    return this.add(this.cfg.feather, factor);
  }

  oldShoe(factor = 1) {
    this.oldShoes++;
    return this.add(this.cfg.oldShoe, factor);
  }

  element(id, factor = 1) {
    if (this.elements.includes(id)) return 0;
    this.elements.push(id);
    return this.add(this.cfg.cloudElement, factor);
  }

  /** Bonus am Ziel für übrige Leben (zählt nicht doppelt) */
  livesBonus(lives) {
    return this.add(lives * this.cfg.lifeLeft);
  }

  /** Bonus für Vorsprung auf den Pace-Ghost in Sekunden */
  ghostBonus(seconds) {
    return this.add(Math.max(0, Math.floor(seconds)) * this.cfg.ghostLeadPerSecond);
  }
}

/**
 * Sterne: 1 = geschafft, 2 ab Punktgrenze, 3 ab höherer Grenze und nur mit allen Cloud-Elementen.
 * thresholds: { two, three }
 */
export function computeStars(score, elementsFound, elementsTotal, thresholds) {
  let stars = 1;
  if (score >= thresholds.two) stars = 2;
  if (score >= thresholds.three && elementsFound >= elementsTotal) stars = 3;
  return stars;
}
