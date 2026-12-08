import { gameConfig } from '../config/gameConfig.js';
import { AudioManager } from './AudioManager.js';

const B = gameConfig.bolt;
const UI = gameConfig.ui;

// Blitzeinschläge an festen Stellen im festen Takt (jeder Lauf gleich, also lernbar):
// erst ein blinkender roter Zielpunkt auf der Wolke, dann ein senkrechter Blitz von oben.
// Der Blitz wirkt nur im Band von top (kleine Gewitterwolke) bis zur Wolke, nicht weiter oben.
// Grafiken: bolt_strike (senkrecht kachelbar) und bolt_marker (Zielpunkt), austauschbar.
// defs: [{ x, y (Wolkenoberkante), top (Ursprung, siehe buildLevel), periodMs, phaseMs }]
export class BoltField {
  constructor(scene, defs) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(13);
    this.defs = defs.map((d) => ({
      ...d,
      lastCycle: -1,
      warnCycle: -1,
      marker: scene.add.image(d.x, d.y, 'bolt_marker').setOrigin(0.5, 0.75).setDepth(13).setVisible(false),
      strikeImg: scene.add.tileSprite(d.x, 0, 96, 192, 'bolt_strike').setOrigin(0.5, 0).setDepth(13).setVisible(false),
    }));
  }

  state(d, now) {
    const t = (now + d.phaseMs) % d.periodMs;
    const strikeFrom = d.periodMs - B.strikeMs;
    return {
      cycle: Math.floor((now + d.phaseMs) / d.periodMs),
      warn: t >= strikeFrom - B.warnMs && t < strikeFrom,
      warnP: (t - (strikeFrom - B.warnMs)) / B.warnMs,
      strike: t >= strikeFrom,
    };
  }

  /** Zeichnet und prüft Treffer. Gibt true zurück, wenn ein Blitz Nimbus trifft. */
  update(now, player, cam, canHit) {
    const g = this.g;
    g.clear();
    const view = cam.worldView;
    let hit = false;
    for (const d of this.defs) {
      d.marker.setVisible(false);
      d.strikeImg.setVisible(false);
      if (d.x < view.x - 100 || d.x > view.right + 100 || d.top > view.bottom + 60 || d.y < view.y - 60) continue;
      const s = this.state(d, now);
      this.drawSource(d, s);
      if (s.warn) {
        this.drawWarning(d, s.warnP, now);
        // Warnton einmal pro Einschlag, leiser je weiter weg
        if (d.warnCycle !== s.cycle) {
          d.warnCycle = s.cycle;
          AudioManager.sfx('sfx_warn', { volume: Math.max(0.1, 0.5 - Math.abs(d.x - player.x) / 2000) });
        }
      }
      if (!s.strike) continue;
      if (s.cycle !== d.lastCycle) {
        d.lastCycle = s.cycle;
        const dist = Math.abs(d.x - player.x);
        AudioManager.sfx('sfx_thunder', { volume: Math.max(0.15, 0.7 - dist / 1600) });
        if (!this.scene.fx.reduced) cam.flash(90, 255, 250, 210, false);
        this.scene.fx.particles.explode(this.scene.fx.count(14), d.x, d.y);
      }
      this.drawBolt(d, d.top, s.cycle);
      // Treffer nur im Band zwischen Gewitterwolke und Wolke (Füsse unter top, Kopf über der Wolke)
      const body = gameConfig.player.body;
      if (canHit && Math.abs(player.x - d.x) < B.halfWidth + body.width / 2 && player.y > d.top && player.y - body.height < d.y + 4) hit = true;
    }
    return hit;
  }

  drawWarning(d, p, now) {
    const g = this.g;
    const blink = Math.floor(now / (p > 0.6 ? 60 : 120)) % 2 === 0;
    // Zielpunkt (Grafik bolt_marker) blinkt immer schneller
    d.marker.setVisible(true).setAlpha(blink ? 1 : 0.45);
    // gestrichelte Linie nach oben: hier schlägt es ein
    g.fillStyle(0xff3355, 0.35 + 0.45 * p);
    for (let y = d.y - 60; y > d.top + 12; y -= 26) g.fillRect(d.x - 3, y - 12, 6, 12);
  }

  /** Kleine Gewitterwolke am oberen Ende des Blitzes: zeigt, wie weit er reicht */
  drawSource(d, s) {
    const g = this.g;
    const lit = s.strike ? 0.9 : s.warn ? 0.35 + 0.4 * s.warnP : 0;
    g.fillStyle(0x251c44, 0.92);
    g.fillEllipse(d.x - 26, d.top, 54, 26).fillEllipse(d.x + 26, d.top, 54, 26).fillEllipse(d.x, d.top - 10, 62, 32);
    g.fillStyle(0x463a72, 0.9).fillEllipse(d.x - 8, d.top - 16, 34, 12);
    if (lit > 0) g.fillStyle(UI.perfectColor, lit).fillEllipse(d.x, d.top + 4, 40, 10);
  }

  /** Blitz als gekachelte Grafik von oben bis zur Wolke, pro Einschlag anders versetzt */
  drawBolt(d, topY, cycle) {
    const img = d.strikeImg;
    img.setVisible(true).setPosition(d.x, topY);
    img.setSize(96, Math.max(16, d.y - topY));
    img.tilePositionY = (cycle * 61) % 192;
    img.setFlipX(cycle % 2 === 1);
    this.g.fillStyle(UI.perfectColor, 0.5).fillEllipse(d.x, d.y, 90, 22);
    this.g.fillStyle(0xffffff, 0.9).fillEllipse(d.x, d.y, 54, 12);
  }
}
