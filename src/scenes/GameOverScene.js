import Phaser from 'phaser';
import { de } from '../i18n/de.js';
import { startLevel, toLevelSelect } from '../systems/Nav.js';
import { Button } from '../ui/Button.js';
import { drawOverlay, popIn } from '../ui/overlay.js';
import { textStyle } from '../ui/textStyle.js';

// Keine Leben mehr, bzw. in Level 3 «Knapp verpasst» (Ghost war schneller)
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data) {
    this.level = data.level;
    const texts = data.reason === 'ghost' ? de.ghostWon : de.gameOver;
    drawOverlay(this, { w: 560, h: 420 });
    const img = this.add.image(640, 210, 'nimbus_hurt').setScale(1.1);
    const title = this.add.text(640, 300, texts.title, textStyle(46)).setOrigin(0.5);
    const text = this.add.text(640, 352, texts.text, textStyle(20, { color: '#d6dcff', weight: '500', align: 'center' })).setOrigin(0.5);
    const again = new Button(this, 640, 440, texts.again, () => startLevel(this, this.level));
    const select = new Button(this, 640, 520, de.gameOver.levelSelect, () => toLevelSelect(this), { primary: false });
    popIn(this, [img, title, text, again, select], 80);
    this.tweens.add({ targets: img, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.input.keyboard.on('keydown-ENTER', () => startLevel(this, this.level));
  }
}
