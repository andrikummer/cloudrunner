import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { go, hasLevel, introLevel, startLevel, toLevelSelect } from '../systems/Nav.js';
import { emptyStar, filledStar } from '../ui/Stars.js';
import { Button } from '../ui/Button.js';
import { drawOverlay, popIn } from '../ui/overlay.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;
const LEFT = 400;
const RIGHT = 900;

// Ergebnis nach dem Ziel: Sterne (nacheinander), Punkte, Federn, Cloud-Elemente, Infokarte zum Schuh
export class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelComplete');
  }

  create(r) {
    this.result = r;
    drawOverlay(this, { w: 1080, h: 620 });
    const t = de.complete;

    const title = this.add.text(LEFT, 106, t.title, textStyle(44)).setOrigin(0.5);
    const lvl = this.add.text(LEFT, 150, de.levels[r.level].name, textStyle(20, { color: '#aab4e8', weight: '600' })).setOrigin(0.5);

    // Sterne
    this.stars = [0, 1, 2].map((i) => {
      const x = LEFT + (i - 1) * 96;
      const r = i === 1 ? 46 : 38;
      emptyStar(this, x, 232, r);
      return filledStar(this, x, 232, r).setScale(0).setVisible(false);
    });

    // Zahlen
    this.scoreText = this.add.text(LEFT, 318, '0', textStyle(52, { color: '#ffffff' })).setOrigin(0.5);
    const scoreLabel = this.add.text(LEFT, 356, r.isBest ? t.newBest : t.best(r.best.toLocaleString('de-CH')), textStyle(17, { color: r.isBest ? '#ffd23f' : '#aab4e8', weight: '600' })).setOrigin(0.5);
    const rows = [
      [t.feathers, t.count(r.feathers, r.featherTotal), 'feather'],
      [t.elements, t.count(r.elements.length, r.elementTotal), 'cloud_element'],
    ];
    if (r.oldShoes !== undefined) rows.push([t.oldShoesLabel, t.count(r.oldShoes, r.shoeTotal), 'old_shoe']);
    if (r.ghostLead !== undefined) rows.push([t.ghostLead, `${t.seconds(r.ghostLead)}  +${r.ghostBonus}`, 'nimbus_run']);
    const rowGap = rows.length > 2 ? 40 : 50;
    const rowObjs = rows.flatMap(([label, value, icon], i) => {
      const y = 404 + i * rowGap;
      return [
        this.add.image(LEFT - 150, y, icon, 0).setScale(icon === 'nimbus_run' ? 0.36 : 0.6),
        this.add.text(LEFT - 116, y, label, textStyle(22, { weight: '600' })).setOrigin(0, 0.5),
        this.add.text(LEFT + 160, y, value, textStyle(22)).setOrigin(1, 0.5),
      ];
    });
    const extraY = 404 + rows.length * rowGap + 4;
    const extra = r.oldShoes !== undefined ? [this.add.text(LEFT, extraY, t.oldShoes(r.oldShoes), textStyle(15, { weight: '500', align: 'center', color: '#d6dcff' })).setOrigin(0.5).setWordWrapWidth(400)] : [];

    // Knöpfe
    // Nach Level 3 folgt das Finale
    const next = () => (r.level === 3 ? go(this, 'Finale') : hasLevel(r.level + 1) ? introLevel(this, r.level + 1) : toLevelSelect(this, r.level));
    const btnY = r.oldShoes !== undefined ? 622 : 600;
    const btnNext = new Button(this, LEFT - 100, btnY, t.next, next, { width: 190 });
    const btnAgain = new Button(this, LEFT + 100, btnY, t.again, () => startLevel(this, r.level), { width: 190, primary: false });

    // Infokarte
    const card = this.drawShoeCard(r);

    popIn(this, [title, lvl, this.scoreText, scoreLabel, ...rowObjs, ...extra, btnNext, btnAgain], 50);
    this.animateResult();
    this.input.keyboard.on('keydown-ENTER', next);
  }

  animateResult() {
    const r = this.result;
    // Punkte zählen hoch
    const counter = { v: 0 };
    this.tweens.add({
      targets: counter,
      v: r.score,
      duration: 1100,
      delay: 300,
      ease: 'Cubic.Out',
      onUpdate: () => this.scoreText.setText(Math.round(counter.v).toLocaleString('de-CH')),
    });
    // Sterne nacheinander
    for (let i = 0; i < r.stars; i++) {
      const s = this.stars[i];
      this.time.delayedCall(700 + i * 380, () => {
        s.setVisible(true);
        this.tweens.add({ targets: s, scale: 1, duration: 420, ease: 'Back.Out', easeParams: [3] });
        this.tweens.add({ targets: s, angle: { from: -30, to: 0 }, duration: 420, ease: 'Cubic.Out' });
        AudioManager.sfx(i === 2 ? 'sfx_perfect' : 'sfx_good', { rate: 1 + i * 0.12 });
      });
    }
  }

  drawShoeCard(r) {
    const shoe = de.shoes[r.level];
    const unlocked = r.shoeUnlocked;
    const objs = [];
    const img = this.add.image(RIGHT, 270, `shoe_l${r.level}`).setScale(0.72);
    objs.push(img);
    if (!unlocked) {
      if (this.renderer.type === Phaser.WEBGL) img.preFX.addBlur(2, 2, 2, 3);
      img.setAlpha(0.55).setTint(0x8890b8);
      const lock = this.add.graphics({ x: RIGHT, y: 270 });
      lock.fillStyle(UI.ink, 0.85).fillCircle(0, 0, 46);
      lock.lineStyle(7, 0xffffff, 1).strokeRoundedRect(-14, -26, 28, 30, 12);
      lock.fillStyle(0xffffff, 1).fillRoundedRect(-22, -6, 44, 32, 6);
      objs.push(lock);
    }
    objs.push(this.add.text(RIGHT, 440, shoe.name, textStyle(34)).setOrigin(0.5));
    objs.push(this.add.text(RIGHT, 478, shoe.category, textStyle(18, { color: '#ff8a5b', weight: '700' })).setOrigin(0.5));
    const body = unlocked ? shoe.text : de.complete.shoeLocked;
    objs.push(this.add.text(RIGHT, 532, body, textStyle(19, { color: '#d6dcff', weight: '500', align: 'center' })).setOrigin(0.5).setWordWrapWidth(420));
    if (unlocked) objs.push(this.add.text(RIGHT, 110, de.complete.shoeUnlocked, textStyle(18, { color: '#6ee7a0' })).setOrigin(0.5));
    popIn(this, objs, 70);
    return objs;
  }
}
