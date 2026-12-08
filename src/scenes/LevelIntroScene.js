import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { fallbackOnError, queueLevelLayers, releaseOtherLayers } from '../systems/AssetLoader.js';
import { reducedMotion } from '../systems/Motion.js';
import { startLevel, toLevelSelect } from '../systems/Nav.js';
import { popIn } from '../ui/overlay.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;
const INPUT_DELAY_MS = 450; // schützt vor versehentlichem Überspringen

// Kurze Karte vor jedem Level: Name, Stimmung, neues Element, Schuh des Levels.
export class LevelIntroScene extends Phaser.Scene {
  constructor() {
    super('LevelIntro');
  }

  preload() {
    fallbackOnError(this);
    queueLevelLayers(this, this.sys.settings.data.level);
  }

  create(data) {
    const n = (this.level = data.level);
    releaseOtherLayers(this, n);
    const info = de.levels[n];
    const shoe = de.shoes[n];
    this.cameras.main.fadeIn(300, 11, 18, 48);

    // Hintergrund: die Ebenen des Levels, die mittlere zieht langsam
    this.add.image(640, 360, `bg_l${n}_sky`);
    this.add.image(0, 0, `bg_l${n}_far`).setOrigin(0);
    const mid = this.add.image(0, 0, `bg_l${n}_mid`).setOrigin(0);
    this.add.image(0, 0, `bg_l${n}_near`).setOrigin(0).setAlpha(0.9);
    if (!reducedMotion()) this.tweens.add({ targets: mid, x: -160, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // Panel
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.45).fillRect(148, 148, 1000, 430);
    g.fillStyle(UI.panel, 0.92).fillRoundedRect(140, 140, 1000, 430, UI.radius);
    g.lineStyle(4, UI.accent, 0.9).strokeRoundedRect(140, 140, 1000, 430, UI.radius);

    const L = 200;
    const items = [
      this.add.text(L, 190, de.intro.level(n), textStyle(20, { color: UI.accentCss })),
      this.add.text(L, 220, info.name, textStyle(60)),
      this.add.text(L, 300, info.place, textStyle(22, { color: '#aab4e8', weight: '600' })),
      this.add.text(L, 345, info.mood, textStyle(22, { weight: '500', color: '#e8ecff' })).setWordWrapWidth(500),
    ];
    // «Neu»-Plakette
    const tagY = 470;
    const tag = this.add.graphics();
    tag.fillStyle(UI.accent, 1).fillRoundedRect(L, tagY, 70, 32, UI.radius);
    const tagText = this.add.text(L + 35, tagY + 16, de.intro.newLabel, textStyle(16, { color: UI.inkCss })).setOrigin(0.5);
    const newText = this.add.text(L + 86, tagY + 16, info.newElement, textStyle(20, { weight: '600' })).setOrigin(0, 0.5).setWordWrapWidth(420);
    items.push(tag, tagText, newText);

    // Schuh
    const R = 900;
    const shoeImg = this.add.image(R, 300, `shoe_l${n}`).setScale(0.52);
    items.push(
      this.add.text(R, 180, de.intro.shoeLabel, textStyle(16, { color: '#aab4e8', weight: '600' })).setOrigin(0.5),
      shoeImg,
      this.add.text(R, 432, shoe.name, textStyle(28)).setOrigin(0.5),
      this.add.text(R, 466, shoe.category, textStyle(18, { color: '#ff8a5b' })).setOrigin(0.5),
      this.add
        .text(R, 502, `${de.intro.abilityLabel}: ${de.abilities[gameConfig.shoes.byLevel[n]].ability}`, textStyle(17, { color: UI.accentCss }))
        .setOrigin(0.5),
    );
    popIn(this, items, 45);

    const hint = this.add.text(640, 630, de.common.tapToContinue, textStyle(24, { stroke: UI.inkCss, strokeThickness: 6 })).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.ready = false;
    this.time.delayedCall(INPUT_DELAY_MS, () => (this.ready = true));
    const go = () => {
      if (!this.ready) return;
      this.ready = false;
      AudioManager.sfx('sfx_click');
      this.cameras.main.fadeOut(200, 11, 18, 48);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => startLevel(this, n));
    };
    this.input.on('pointerup', go);
    this.input.keyboard.on('keydown', (e) => {
      if (e.code === 'Escape') toLevelSelect(this, n);
      else go();
    });
  }
}
