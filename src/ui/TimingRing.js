import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { perfectWindow } from '../systems/TimingSystem.js';

const R = gameConfig.ring;
const T = gameConfig.timing;

// Ring um die Füsse: zieht sich nach der Landung zusammen und umschliesst im
// Tiefpunkt genau die Füsse. Im Perfect-Fenster leuchtet er golden.
export class TimingRing {
  constructor(scene, level = 1) {
    this.style = R[level] || R[1];
    this.g = scene.add.graphics().setDepth(9);
    this.landedAt = -Infinity;
    this.overrides = undefined;
  }

  start(now, overrides) {
    this.landedAt = now;
    this.overrides = overrides;
  }

  stop() {
    this.landedAt = -Infinity;
  }

  update(now, x, y) {
    const g = this.g;
    g.clear();
    const t = now - this.landedAt;
    const win = perfectWindow(T, this.overrides);
    const end = win.to + R.fadeMs;
    if (t < 0 || t > end) return;

    const s = this.style;
    const inPerfect = t >= win.from && t <= win.to;
    const p = Math.min(1, t / T.lowPointMs);
    const radius = Phaser.Math.Linear(s.startRadius, s.endRadius, p);
    const fade = t > win.to ? 1 - (t - win.to) / R.fadeMs : 1;
    const alpha = s.alpha * fade;

    // Ziel: Ellipse um die Füsse
    g.lineStyle(2, R.color, 0.35 * alpha);
    g.strokeEllipse(x, y, s.endRadius * 2, s.endRadius * 2 * R.flatten);
    // Laufender Ring
    const color = inPerfect ? R.perfectColor : R.color;
    const width = inPerfect ? s.lineWidth * 1.5 : s.lineWidth;
    g.lineStyle(width, color, alpha);
    g.strokeEllipse(x, y, radius * 2, radius * 2 * R.flatten);
    if (inPerfect) {
      g.fillStyle(R.perfectColor, 0.18 * alpha);
      g.fillEllipse(x, y, radius * 2, radius * 2 * R.flatten);
    }
  }
}
