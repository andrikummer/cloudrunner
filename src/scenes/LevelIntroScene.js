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
// Farben der Produktkarte (schlicht wie die Website von On)
const ON = gameConfig.ui.onCard;
const INPUT_DELAY_MS = 450; // schützt vor versehentlichem Überspringen

// Seite vor jedem Level: links Name, Ort, Stimmung und Neues, rechts der Schuh des Levels als
// Produktkarte im Stil von On (helles Papier, schwarze Schrift, Schuh freigestellt, schwarzer Knopf).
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
    // links abdunkeln, damit der Text gut lesbar ist
    const shade = this.add.graphics();
    shade.fillStyle(0x0b0616, 0.5).fillRect(0, 0, 1280, 720);
    shade.fillGradientStyle(0x0b0616, 0x0b0616, 0x0b0616, 0x0b0616, 0.55, 0, 0.55, 0).fillRect(0, 0, 760, 720);

    // Links: Level im Stil einer Kampagne von On (gross, ruhig, viel Luft)
    const L = 96;
    const items = [
      this.add.text(L, 150, de.intro.level(n).toUpperCase(), textStyle(16, { color: UI.accentCss })).setLetterSpacing(4),
      this.add.text(L, 176, info.name, textStyle(82)),
      this.add.text(L, 280, info.place, textStyle(24, { color: '#d7d9e6', weight: '600' })),
    ];
    const rule = this.add.graphics();
    rule.fillStyle(0xffffff, 0.28).fillRect(L, 336, 470, 1);
    items.push(
      rule,
      this.add.text(L, 360, info.mood, textStyle(22, { weight: '500', color: '#eef0fa' })).setWordWrapWidth(480).setLineSpacing(4),
      this.add.text(L, 470, de.intro.newLabel.toUpperCase(), textStyle(14, { color: '#aab0c8' })).setLetterSpacing(4),
    );
    const dot = this.add.graphics();
    dot.fillStyle(UI.accent, 1).fillRect(L, 503, 8, 8);
    items.push(dot, this.add.text(L + 22, 494, info.newElement, textStyle(22, { weight: '700' })).setWordWrapWidth(460));

    // Rechts: Produktkarte wie auf der Website von On (helles Papier, schwarze Schrift, Schuh freigestellt)
    const key = gameConfig.shoes.byLevel[n];
    const ability = de.abilities[key];
    const touch = this.sys.game.device.input.touch;
    const abilityText = key === 'boom' && touch ? de.abilities.boomTouch : ability.text;
    const C = { x: 690, y: 40, w: 500, h: 640, photoH: 268 };
    const card = this.add.graphics();
    card.fillStyle(0x000000, 0.35).fillRect(C.x + 8, C.y + 10, C.w, C.h);
    card.fillStyle(ON.paper, 1).fillRect(C.x, C.y, C.w, C.h);
    card.fillStyle(ON.photo, 1).fillRect(C.x, C.y, C.w, C.photoH);
    const P = C.x + 28;
    const shoeImg = this.add.image(C.x + C.w / 2, C.y + 150, `shoe_l${n}`).setScale(0.74);
    const line = this.add.graphics();
    line.fillStyle(ON.line, 1).fillRect(P, C.y + 452, C.w - 56, 1);
    const marker = this.add.graphics();
    marker.fillStyle(UI.accent, 1).fillRect(P, C.y + 470, 8, 8);
    // Start-Knopf: schwarze Pille wie «In den Warenkorb»
    const btn = this.add.graphics();
    btn.fillStyle(ON.ink, 1).fillRoundedRect(P, C.y + C.h - 66, C.w - 56, 46, 23);
    const btnText = this.add.text(C.x + C.w / 2, C.y + C.h - 43, de.common.tapToContinue, textStyle(18, { color: '#ffffff' })).setOrigin(0.5);
    items.push(
      card,
      shoeImg,
      this.add.text(P, C.y + 22, de.intro.shoeLabel.toUpperCase(), textStyle(13, { color: ON.greyCss })).setLetterSpacing(3),
      this.add.text(P, C.y + C.photoH + 22, shoe.category.toUpperCase(), textStyle(14, { color: ON.greyCss })).setLetterSpacing(3),
      this.add.text(P, C.y + C.photoH + 42, shoe.name, textStyle(40, { color: ON.inkCss })),
      this.add.text(P, C.y + C.photoH + 98, shoe.text, textStyle(18, { color: ON.textCss, weight: '500' })).setWordWrapWidth(C.w - 56).setLineSpacing(3),
      line,
      this.add.text(P + 18, C.y + 466, de.intro.abilityLabel.toUpperCase(), textStyle(13, { color: ON.greyCss })).setLetterSpacing(3),
      marker,
      this.add.text(P, C.y + 488, ability.ability, textStyle(24, { color: ON.inkCss })),
      this.add.text(P, C.y + 524, abilityText, textStyle(16, { color: ON.textCss, weight: '500' })).setWordWrapWidth(C.w - 56),
      btn,
      btnText,
    );
    popIn(this, items, 30);
    if (!reducedMotion()) this.tweens.add({ targets: shoeImg, y: shoeImg.y - 6, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 900 });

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
