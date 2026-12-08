import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { reducedMotion } from '../systems/Motion.js';
import { toTitle } from '../systems/Nav.js';
import { nimbusOrigin } from '../systems/animations.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Button } from '../ui/Button.js';
import { popIn } from '../ui/overlay.js';
import { createResultImage, shareResult } from '../ui/shareImage.js';
import { starRow } from '../ui/Stars.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;

// Finale nach Level 3: Sonnenaufgang, Gesamtpunkte, Claim, Beispiel-Rabattcode, Ergebnis teilen.
export class FinaleScene extends Phaser.Scene {
  constructor() {
    super('Finale');
  }

  create() {
    const reduced = reducedMotion();
    this.cameras.main.fadeIn(600, 255, 246, 220);
    this.add.image(640, 360, 'finale_bg');
    // pulsierendes Sonnenlicht
    const glow = this.add.image(640, 520, 'particle_spark').setScale(40).setAlpha(0.35).setBlendMode('ADD');
    if (!reduced) this.tweens.add({ targets: glow, scale: 46, alpha: 0.5, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // Nimbus jubelt auf einer Wolke
    const cloud = this.add.image(150, 712, 'cloud_normal_m').setOrigin(0.5, 1).setScale(0.56);
    const nimbus = this.add.sprite(150, 650, 'nimbus_jump', 1).setOrigin(nimbusOrigin(this).x, nimbusOrigin(this).y);
    if (!reduced) {
      this.tweens.add({
        targets: nimbus,
        y: 540,
        duration: 420,
        yoyo: true,
        repeat: -1,
        repeatDelay: 250,
        ease: 'Quad.Out',
        onRepeat: () => this.tweens.add({ targets: cloud, scaleY: 0.68, duration: 110, yoyo: true }),
      });
    }

    // Panel
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.4).fillRect(308, 48, 680, 620);
    g.fillStyle(UI.panel, 0.88).fillRoundedRect(300, 40, 680, 620, UI.radius);
    g.lineStyle(4, UI.accent, 0.9).strokeRoundedRect(300, 40, 680, 620, UI.radius);

    const total = SaveManager.totalHighscore();
    const items = [
      this.add.text(640, 92, de.finale.title, textStyle(44)).setOrigin(0.5),
      this.add.text(640, 150, de.finale.claim, textStyle(38, { color: UI.accentCss })).setOrigin(0.5),
      this.add.text(640, 212, de.finale.total, textStyle(20, { color: '#aab4e8', weight: '600' })).setOrigin(0.5),
    ];
    const scoreText = this.add.text(640, 262, '0', textStyle(64)).setOrigin(0.5);
    items.push(scoreText);
    const counter = { v: 0 };
    this.tweens.add({ targets: counter, v: total, duration: 1600, delay: 500, ease: 'Cubic.Out', onUpdate: () => scoreText.setText(Math.round(counter.v).toLocaleString('de-CH')) });

    // Sterne pro Level
    [1, 2, 3].forEach((n, i) => {
      const x = 430 + i * 210;
      items.push(this.add.text(x, 330, de.levels[n].name, textStyle(18, { weight: '600' })).setOrigin(0.5));
      items.push(...starRow(this, x, 366, 14, SaveManager.getLevel(n).stars, 34));
    });

    // Beispiel-Rabattcode, deutlich als Platzhalter markiert
    const box = this.add.graphics();
    box.lineStyle(3, 0xffd23f, 1);
    for (let x = 400; x < 880; x += 22) box.lineBetween(x, 420, Math.min(x + 12, 880), 420);
    for (let x = 400; x < 880; x += 22) box.lineBetween(x, 520, Math.min(x + 12, 880), 520);
    for (let y = 420; y < 520; y += 22) box.lineBetween(400, y, 400, Math.min(y + 12, 520));
    for (let y = 420; y < 520; y += 22) box.lineBetween(880, y, 880, Math.min(y + 12, 520));
    items.push(box);
    items.push(this.add.text(640, 446, de.finale.codeLabel, textStyle(16, { color: '#ffd23f', weight: '600' })).setOrigin(0.5));
    items.push(this.add.text(640, 488, de.finale.code, textStyle(34, { color: '#ffffff' })).setOrigin(0.5));

    const share = new Button(this, 520, 590, de.finale.share, () => this.share(total), { width: 240 });
    const menu = new Button(this, 780, 590, de.finale.menu, () => toTitle(this), { width: 220, primary: false });
    items.push(share, menu);
    popIn(this, items, 60);

    // Konfetti
    this.confetti = this.add.particles(0, 0, 'particle_spark', {
      x: { min: 0, max: 1280 },
      y: -20,
      lifespan: 4000,
      speedY: { min: 120, max: 260 },
      speedX: { min: -60, max: 60 },
      scale: { min: 0.8, max: 1.6 },
      rotate: { min: 0, max: 360 },
      tint: [UI.accent, UI.perfectColor, UI.flowColor, 0xffffff],
      frequency: reduced ? 400 : 90,
    });

    this.input.keyboard.on('keydown-ESC', () => toTitle(this));
    AudioManager.music('music_finale');
    AudioManager.sfx('sfx_win');
  }

  share(total) {
    const levels = [1, 2, 3].map((n) => ({ name: de.levels[n].name, stars: SaveManager.getLevel(n).stars }));
    const canvas = createResultImage(this, { total, levels });
    shareResult(this, canvas, total);
  }
}
