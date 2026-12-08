import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { chooseLevel, hasLevel, isUnlocked, toTitle } from '../systems/Nav.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Button } from '../ui/Button.js';
import { soundToggle } from '../ui/SoundToggle.js';
import { starRow } from '../ui/Stars.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;
const CARD = { w: 340, h: 450, y: 400, thumbH: 190, xs: [260, 640, 1020] };

// Drei Karten (Name, Ort, Sterne, Bestwert). Gesperrte Level sind abgedunkelt.
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelect');
  }

  create(data) {
    this.cameras.main.fadeIn(250, 11, 18, 48);
    // Hintergrund: Himmel des gewählten Levels, weich überblendet
    this.skies = [1, 2, 3].map((n) => this.add.image(640, 360, `bg_l${n}_sky`).setAlpha(0));
    this.add.rectangle(640, 360, 1280, 720, 0x0b0616, 0.35);

    this.add.text(640, 70, de.levelSelect.title, textStyle(44, { stroke: UI.inkCss, strokeThickness: 8 })).setOrigin(0.5);
    this.add.text(640, 692, de.levelSelect.help, textStyle(16, { color: '#d6dcff', weight: '500', stroke: UI.inkCss, strokeThickness: 4 })).setOrigin(0.5);
    new Button(this, 110, 70, de.levelSelect.back, () => toTitle(this), { width: 160, height: 52, primary: false, fontSize: 20 });
    soundToggle(this, 1220, 70);

    this.cards = [1, 2, 3].map((n, i) => this.createCard(n, CARD.xs[i]));
    const focus = data?.focus && this.cards[data.focus - 1] ? data.focus - 1 : this.defaultFocus();
    this.select(focus, true);

    const kb = this.input.keyboard;
    kb.on('keydown-LEFT', () => this.select(Math.max(0, this.selected - 1)));
    kb.on('keydown-RIGHT', () => this.select(Math.min(2, this.selected + 1)));
    kb.on('keydown-ENTER', () => this.choose(this.selected));
    kb.on('keydown-SPACE', () => this.choose(this.selected));
    kb.on('keydown-ESC', () => toTitle(this));
    AudioManager.music('music_title');
  }

  /** Höchstes freigeschaltetes, spielbares Level */
  defaultFocus() {
    let f = 0;
    for (let n = 1; n <= 3; n++) if (isUnlocked(n) && hasLevel(n)) f = n - 1;
    return f;
  }

  createCard(n, x) {
    const playable = isUnlocked(n) && hasLevel(n);
    const save = SaveManager.getLevel(n);
    const top = CARD.y - CARD.h / 2;
    const left = x - CARD.w / 2;
    const info = de.levels[n];

    const frame = this.add.graphics();
    const content = [];

    // Vorschaubild aus Himmel und zwei Ebenen, oben abgerundet
    const scale = CARD.w / 1280;
    const thumbY = top + CARD.thumbH / 2;
    // Himmel des Levels und eine Wolke (die grossen Ebenen werden erst vor dem Level geladen)
    const thumb = [
      this.add.image(left, thumbY, `bg_l${n}_sky`).setOrigin(0, 0.5).setScale(scale),
      this.add.image(x, top + CARD.thumbH + 8, 'cloud_normal_l').setOrigin(0.5, 1).setScale(0.55),
    ];
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff).fillRoundedRect(left, top, CARD.w, CARD.thumbH, { tl: UI.radius, tr: UI.radius, bl: 0, br: 0 });
    const mask = maskShape.createGeometryMask();
    thumb.forEach((t) => t.setMask(mask));
    content.push(...thumb);

    const textY = top + CARD.thumbH;
    content.push(this.add.text(x, textY + 30, de.levelSelect.level(n), textStyle(17, { color: UI.accentCss })).setOrigin(0.5));
    content.push(this.add.text(x, textY + 64, info.name, textStyle(32)).setOrigin(0.5));
    content.push(this.add.text(x, textY + 100, info.place, textStyle(17, { color: '#aab4e8', weight: '600' })).setOrigin(0.5));
    content.push(...starRow(this, x, textY + 150, 18, save.stars));
    const best = save.best > 0 ? `${de.levelSelect.best}  ${save.best.toLocaleString('de-CH')}` : '';
    content.push(this.add.text(x, textY + 200, best, textStyle(18, { weight: '600' })).setOrigin(0.5));

    // Gesperrt oder noch nicht gebaut
    if (!playable) {
      const veil = this.add.graphics();
      veil.fillStyle(0x0b0616, 0.9).fillRoundedRect(left, top, CARD.w, CARD.h, UI.radius);
      content.push(veil);
      const locked = hasLevel(n) && !isUnlocked(n);
      const lock = this.add.graphics({ x, y: CARD.y - 40 });
      lock.fillStyle(UI.ink, 0.9).fillCircle(0, 0, 44);
      lock.lineStyle(7, 0xffffff, 1).strokeRoundedRect(-14, -26, 28, 30, 12);
      lock.fillStyle(0xffffff, 1).fillRoundedRect(-22, -6, 44, 32, 6);
      content.push(lock);
      content.push(this.add.text(x, CARD.y + 30, locked ? de.levelSelect.locked : de.levelSelect.comingSoon, textStyle(26)).setOrigin(0.5));
      if (locked) content.push(this.add.text(x, CARD.y + 64, de.levelSelect.lockedHint(n - 1), textStyle(16, { color: '#d6dcff', weight: '500' })).setOrigin(0.5));
    }

    const zone = this.add.zone(x, CARD.y, CARD.w, CARD.h).setInteractive({ useHandCursor: playable });
    const index = n - 1;
    zone.on('pointerover', () => this.select(index));
    zone.on('pointerup', () => this.choose(index));

    const card = { n, x, top, left, frame, content, playable };
    this.drawFrame(card, false);
    return card;
  }

  drawFrame(card, active) {
    const g = card.frame;
    g.clear();
    g.fillStyle(0x000000, 0.45).fillRect(card.left + 8, card.top + 8, CARD.w, CARD.h);
    g.fillStyle(UI.panel, 0.95).fillRoundedRect(card.left, card.top, CARD.w, CARD.h, UI.radius);
    g.lineStyle(active ? 6 : 3, active ? UI.accent : 0xffffff, active ? 1 : 0.25).strokeRoundedRect(card.left, card.top, CARD.w, CARD.h, UI.radius);
  }

  select(index, instant = false) {
    if (index === this.selected) return;
    if (this.selected !== undefined && !instant) AudioManager.sfx('sfx_click', { volume: 0.4 });
    this.selected = index;
    this.cards.forEach((c, i) => this.drawFrame(c, i === index));
    this.skies.forEach((s, i) => {
      this.tweens.killTweensOf(s);
      if (instant) s.setAlpha(i === index ? 1 : 0);
      else this.tweens.add({ targets: s, alpha: i === index ? 1 : 0, duration: 350 });
    });
  }

  choose(index) {
    const card = this.cards[index];
    if (!card.playable) {
      // Kurzes Schütteln: gesperrt
      this.cameras.main.shake(120, 0.004);
      return;
    }
    AudioManager.sfx('sfx_click');
    chooseLevel(this, card.n);
  }
}
