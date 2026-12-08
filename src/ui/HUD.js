import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { textStyle } from './textStyle.js';
import { TouchControls } from './TouchControls.js';

const UI = gameConfig.ui;
const INK = UI.inkCss;
const BAR = { x: 460, y: 62, w: 360, h: 12 };
const FLOW = { x: 92, y: 672, w: 260, h: 22 };

// HUD im Spiel. Liest jeden Frame den Zustand der Spielszene (game.hudState()).
// Oben links Herzen, oben Mitte Distanz und Fortschritt, oben rechts Punkte und Pause,
// unten links Flow-Leiste, unten rechts Flow-Knopf (nur Touch).
export class HUD {
  constructor(scene, game) {
    this.scene = scene;
    this.game = game;
    const st = game.hudState();
    this.displayScore = 0;
    this.lastLives = st.lives;
    this.touch = scene.sys.game.device.input.touch;

    // Herzen
    this.hearts = [];
    for (let i = 0; i < st.maxLives; i++) {
      this.hearts.push(scene.add.image(44 + i * 54, 44, 'icon_heart').setScale(0.72));
    }

    // Schuh: Symbol, Name, Fähigkeit. Antippen wechselt den Schuh.
    this.shoeKey = null;
    this.shoeIconImg = scene.add.image(44, 108, `icon_shoe_${st.shoe}`).setScale(0.75).setInteractive({ useHandCursor: true });
    this.shoeIconImg.on('pointerdown', () => game.controls.queueSwitch());
    this.shoeName = scene.add.text(76, 92, '', textStyle(16, { stroke: INK, strokeThickness: 4 }));
    this.shoeAbility = scene.add.text(76, 112, '', textStyle(13, { color: UI.accentCss, stroke: INK, strokeThickness: 4 }));
    this.dashRing = scene.add.graphics();
    game.controls.addBlocker(new Phaser.Geom.Rectangle(0, 76, 250, 64));

    // Distanz und Fortschritt
    this.meters = scene.add.text(640, 22, '', textStyle(26, { stroke: INK, strokeThickness: 6 })).setOrigin(0.5, 0);
    this.bar = scene.add.graphics();
    this.marks = st.marks;

    // Punkte und Pause
    this.score = scene.add.text(1176, 26, '0', textStyle(34, { stroke: INK, strokeThickness: 7 })).setOrigin(1, 0);
    this.pause = scene.add.image(1228, 46, 'icon_pause').setScale(0.75).setInteractive({ useHandCursor: true });
    this.pause.on('pointerup', () => game.openPause());
    game.controls.addBlocker(new Phaser.Geom.Rectangle(1180, 0, 100, 96));

    // Alte Schuhe (Level 3)
    if (st.shoes !== undefined) {
      this.shoeIcon = scene.add.image(1112, 100, 'old_shoe').setScale(0.6);
      this.shoeText = scene.add.text(1176, 100, '0', textStyle(24, { stroke: INK, strokeThickness: 6 })).setOrigin(1, 0.5);
      this.lastShoes = 0;
    }

    // Flow-Leiste
    this.flowIcon = scene.add.image(54, FLOW.y + FLOW.h / 2, 'icon_flow').setScale(0.72);
    this.flowBar = scene.add.graphics();
    this.flowLabel = scene.add.text(FLOW.x, FLOW.y - 30, '', textStyle(18, { stroke: INK, strokeThickness: 5 }));

    // Flow-Knopf und Tipp-Wellen (nur Touch)
    this.touchControls = new TouchControls(scene, game);
    this.barKey = '';
    this.flowKey = '';

    // Hinweise (Tutorial, Checkpoint)
    this.hintBg = scene.add.graphics();
    // Hinweise unten in der Mitte, auf Touch-Geräten oben (unten liegen die Knöpfe)
    this.hint = scene.add.text(640, this.touch ? 196 : 600, '', textStyle(26, { align: 'center', stroke: INK, strokeThickness: 2 })).setOrigin(0.5);
    this.hint.setWordWrapWidth(760);
    this.hintBg.setVisible(false);
    this.hint.setVisible(false);
    this.bannerY = this.touch ? 282 : 210;
    this.banner = scene.add.text(640, this.bannerY, '', textStyle(34, { color: '#ffd23f', stroke: INK, strokeThickness: 7 })).setOrigin(0.5).setAlpha(0);

    // Zerfall: rote Ränder unten, je näher die Front, desto stärker (Pixel-Stufen)
    this.collapseGlow = scene.add.graphics().setAlpha(0);
    [72, 48, 24].forEach((h, i) => this.collapseGlow.fillStyle(gameConfig.collapse.edgeColor, 0.25 + i * 0.25).fillRect(0, 720 - h, 1280, h));

    // Roter Blitz am Bildrand
    this.hurtFlash = scene.add.graphics().setAlpha(0);
    this.hurtFlash.lineStyle(48, 0xff3b4d, 1).strokeRect(0, 0, 1280, 720);
  }

  showHint(text) {
    const t = this.hint;
    // laufendes Ausblenden des vorherigen Hinweises abbrechen, sonst versteckt es den neuen
    this.scene.tweens.killTweensOf([t, this.hintBg]);
    t.setText(text).setVisible(true).setAlpha(0).setScale(0.9);
    const b = t.getBounds();
    this.hintBg.clear().fillStyle(UI.panel, UI.panelAlpha).fillRoundedRect(b.x - 28, b.y - 16, b.width + 56, b.height + 32, UI.radius);
    this.hintBg.lineStyle(3, UI.accent, 1).strokeRoundedRect(b.x - 28, b.y - 16, b.width + 56, b.height + 32, UI.radius);
    this.hintBg.setVisible(true).setAlpha(0);
    this.scene.tweens.add({ targets: [t, this.hintBg], alpha: 1, duration: 220 });
    this.scene.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
  }

  hideHint() {
    if (!this.hint.visible) return;
    this.scene.tweens.add({
      targets: [this.hint, this.hintBg],
      alpha: 0,
      duration: 250,
      onComplete: () => {
        this.hint.setVisible(false);
        this.hintBg.setVisible(false);
      },
    });
  }

  showBanner(text) {
    const b = this.banner;
    this.scene.tweens.killTweensOf(b);
    b.setText(text).setAlpha(1).setScale(0.6).setY(this.bannerY);
    this.scene.tweens.add({ targets: b, scale: 1, duration: 300, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: b, alpha: 0, y: this.bannerY - 20, delay: 1300, duration: 400 });
  }

  flashHurt() {
    this.scene.tweens.killTweensOf(this.hurtFlash);
    this.hurtFlash.setAlpha(0.85);
    this.scene.tweens.add({ targets: this.hurtFlash, alpha: 0, duration: 450, ease: 'Quad.Out' });
  }

  /** Laufende Bildschirmeffekte beenden (vor Pause oder Game Over) */
  clearEffects() {
    this.scene.tweens.killTweensOf(this.hurtFlash);
    this.hurtFlash.setAlpha(0);
    this.collapseGlow.setAlpha(0);
  }

  update(time, delta) {
    const st = this.game.hudState();

    // Herzen: verlorene werden blass
    if (st.lives !== this.lastLives) {
      const h = this.hearts[st.lives];
      if (h && st.lives < this.lastLives) this.scene.tweens.add({ targets: h, scale: 1.1, duration: 120, yoyo: true });
      this.lastLives = st.lives;
      this.hearts.forEach((heart, i) => {
        const alive = i < st.lives;
        heart.setAlpha(alive ? 1 : 0.28);
        if (alive) heart.clearTint();
        else heart.setTint(0x6b7090);
      });
    }

    // Distanz und Fortschritt (nur neu zeichnen, wenn sich etwas sichtbar ändert)
    this.meters.setText(de.hud.meters(st.meters));
    const ghost = st.ghostProgress === undefined ? '' : Math.round(BAR.w * st.ghostProgress);
    const front = st.collapseProgress === undefined ? '' : Math.round(BAR.w * st.collapseProgress);
    const barKey = `${Math.round(BAR.w * st.progress)}|${ghost}|${front}|${this.marks.map((m) => m.reached).join()}`;
    if (barKey !== this.barKey) {
      this.barKey = barKey;
      this.drawBar(st);
    }

    if (this.shoeText && st.shoes !== this.lastShoes) {
      this.lastShoes = st.shoes;
      this.shoeText.setText(String(st.shoes));
      this.scene.tweens.add({ targets: this.shoeIcon, scale: 0.8, duration: 100, yoyo: true });
    }

    // Zerfall-Warnung pulsiert schneller, je näher die Front ist
    const d = st.collapseDanger || 0;
    this.collapseGlow.setAlpha(d > 0 ? d * (0.55 + 0.45 * Math.sin(time / (160 - 90 * d))) : 0);

    // Punkte zählen sichtbar hoch
    const k = 1 - Math.pow(0.001, delta / 1000);
    this.displayScore += (st.score - this.displayScore) * k;
    if (Math.abs(st.score - this.displayScore) < 1) this.displayScore = st.score;
    this.score.setText(Math.round(this.displayScore).toLocaleString('de-CH'));

    // Flow-Leiste
    const pulse = st.flowFull ? 0.5 + 0.5 * Math.sin(time / 120) : 0;
    const flowKey = `${Math.round(st.flow)}|${st.flowActive}|${st.flowFull ? Math.round(pulse * 20) : ''}`;
    if (flowKey !== this.flowKey) {
      this.flowKey = flowKey;
      this.drawFlow(st, pulse);
    }
    this.touchControls.update(st, pulse);

    // Schuh
    if (st.shoe !== this.shoeKey) {
      const first = this.shoeKey === null;
      this.shoeKey = st.shoe;
      const a = de.abilities[st.shoe];
      this.shoeIconImg.setTexture(`icon_shoe_${st.shoe}`);
      this.shoeName.setText(st.shoeCount > 1 ? `${a.name}  [${this.touch ? '' : 'Q'}]`.replace('  []', '') : a.name);
      this.shoeAbility.setText(a.ability);
      if (!first) this.scene.tweens.add({ targets: this.shoeIconImg, scale: 0.95, duration: 120, yoyo: true });
    }
    const r = this.dashRing;
    r.clear();
    if (st.shoe === 'boom' && st.dashCharge < 1) {
      r.lineStyle(4, UI.flowColor, 1);
      r.beginPath();
      r.arc(44, 108, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * st.dashCharge);
      r.strokePath();
    }
  }

  drawBar(st) {
    const g = this.bar;
    g.clear();
    g.fillStyle(UI.ink, 0.6).fillRoundedRect(BAR.x - 3, BAR.y - 3, BAR.w + 6, BAR.h + 6, 9);
    g.fillStyle(0xffffff, 0.25).fillRoundedRect(BAR.x, BAR.y, BAR.w, BAR.h, 6);
    g.fillStyle(UI.accent, 1).fillRoundedRect(BAR.x, BAR.y, Math.max(BAR.h, BAR.w * st.progress), BAR.h, 6);
    // Zerfall: bereits zerfallener Teil der Strecke
    if (st.collapseProgress !== undefined && st.collapseProgress > 0) {
      g.fillStyle(gameConfig.collapse.edgeColor, 0.85).fillRect(BAR.x, BAR.y, BAR.w * st.collapseProgress, BAR.h);
    }
    for (const m of this.marks) {
      g.fillStyle(m.reached ? 0xffd23f : 0xffffff, 1).fillCircle(BAR.x + BAR.w * m.at, BAR.y + BAR.h / 2, 5);
    }
    if (st.ghostProgress !== undefined) {
      g.fillStyle(gameConfig.ghost.tint, 0.9).fillCircle(BAR.x + BAR.w * st.ghostProgress, BAR.y + BAR.h / 2, 7);
      g.lineStyle(2, UI.ink, 0.8).strokeCircle(BAR.x + BAR.w * st.ghostProgress, BAR.y + BAR.h / 2, 7);
    }
    g.fillStyle(0xffffff, 1).fillCircle(BAR.x + BAR.w * st.progress, BAR.y + BAR.h / 2, 8);
    g.lineStyle(3, UI.ink, 1).strokeCircle(BAR.x + BAR.w * st.progress, BAR.y + BAR.h / 2, 8);
  }

  drawFlow(st, pulse) {
    const fb = this.flowBar;
    fb.clear();
    fb.fillStyle(UI.ink, 0.7).fillRoundedRect(FLOW.x - 4, FLOW.y - 4, FLOW.w + 8, FLOW.h + 8, 15);
    fb.fillStyle(0xffffff, 0.2).fillRoundedRect(FLOW.x, FLOW.y, FLOW.w, FLOW.h, 11);
    const fillColor = st.flowActive ? 0xb8f4ff : UI.flowColor;
    if (st.flow > 0) fb.fillStyle(fillColor, 1).fillRoundedRect(FLOW.x, FLOW.y, Math.max(FLOW.h, (FLOW.w * st.flow) / 100), FLOW.h, 11);
    if (st.flowFull) fb.lineStyle(4, 0xffffff, 0.4 + 0.6 * pulse).strokeRoundedRect(FLOW.x - 4, FLOW.y - 4, FLOW.w + 8, FLOW.h + 8, 15);
    this.flowIcon.setScale(0.72 + pulse * 0.12);
    this.flowLabel.setText(st.flowActive ? de.hud.flow : st.flowFull ? `${de.hud.flowReady}${this.touch ? '' : `  (${de.hud.flowKey})`}` : '');
  }
}
