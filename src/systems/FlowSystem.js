// Flow-Leiste («Runner's High»). Reine Logik ohne Phaser.
// value: 0 bis 100. Während der Flow-Modus läuft, leert sich die Leiste.

export class FlowMeter {
  /** cfg: gameConfig.flow */
  constructor(cfg) {
    this.cfg = cfg;
    this.value = 0;
    this.active = false;
    this.activeUntil = -Infinity;
  }

  get full() {
    return !this.active && this.value >= 100;
  }

  /** Füllt die Leiste in Prozentpunkten (nicht während des Flow-Modus) */
  add(percent) {
    if (this.active) return;
    this.value = Math.min(100, this.value + percent);
  }

  /** Startet den Flow-Modus, wenn die Leiste voll ist */
  activate(now) {
    if (!this.full) return false;
    this.active = true;
    this.activeUntil = now + this.cfg.durationMs;
    return true;
  }

  /** Gibt 'ended' zurück, wenn der Flow-Modus in diesem Schritt endet */
  update(now) {
    if (!this.active) return null;
    const left = this.activeUntil - now;
    if (left <= 0) {
      this.active = false;
      this.value = 0;
      return 'ended';
    }
    this.value = (left / this.cfg.durationMs) * 100;
    return null;
  }

  get scoreFactor() {
    return this.active ? this.cfg.scoreFactor : 1;
  }

  get speedFactor() {
    return this.active ? this.cfg.speedFactor : 1;
  }

  reset() {
    this.value = 0;
    this.active = false;
    this.activeUntil = -Infinity;
  }
}
