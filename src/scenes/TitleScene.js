import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { DEBUG } from '../systems/Debug.js';
import { reducedMotion } from '../systems/Motion.js';
import { playStory, toLevelSelect } from '../systems/Nav.js';
import { nimbusOrigin } from '../systems/animations.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Button } from '../ui/Button.js';
import { soundToggle } from '../ui/SoundToggle.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;

// Wolken, die langsam durchs Bild ziehen: [Textur, y, Geschwindigkeit, Alpha, Grösse, Tiefe für Parallaxe]
const DRIFT = [
  ['cloud_normal_m', 120, 14, 0.35, 0.6, 0.2],
  ['cloud_normal_s', 300, 22, 0.5, 0.8, 0.4],
  ['cloud_normal_l', 520, 30, 0.6, 0.7, 0.6],
  ['cloud_normal_s', 80, 18, 0.4, 0.5, 0.3],
  ['cloud_normal_m', 420, 26, 0.55, 0.65, 0.5],
];

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const reduced = reducedMotion();
    this.cameras.main.fadeIn(300, 11, 18, 48);
    this.bg = this.add.image(640, 360, 'title_bg').setScale(1.06);

    // Ziehende Wolken
    this.drift = DRIFT.map(([key, y, speed, alpha, scale, depth], i) => {
      const x = ((i * 397) % 1280) + 100;
      const img = this.add.image(x, y, key).setAlpha(alpha).setScale(scale);
      return { img, x, speed: reduced ? 0 : speed, depth, baseY: y };
    });

    // Nimbus läuft auf einer Wolke und hüpft ab und zu
    this.cloud = this.add.image(250, 700, 'cloud_normal_m').setOrigin(0.5, 1).setScale(0.9);
    this.nimbus = this.add.sprite(250, 610, 'nimbus_run').setOrigin(nimbusOrigin(this).x, nimbusOrigin(this).y).play('nimbus_run');
    if (!reduced) this.time.addEvent({ delay: 2600, loop: true, callback: () => this.hop() });

    // Schriftzug, Claim, Knopf
    this.logo = this.add.image(640, 185, 'title_logo').setScale(0.92);
    if (!reduced) this.tweens.add({ targets: this.logo, y: 195, scale: 0.95, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.add.text(640, 345, de.title.claim, textStyle(34, { color: UI.accentCss, stroke: UI.inkCss, strokeThickness: 8 })).setOrigin(0.5);
    this.add.text(640, 387, de.title.subtitle, textStyle(20, { stroke: UI.inkCss, strokeThickness: 5, weight: '600' })).setOrigin(0.5);
    const start = () => toLevelSelect(this);
    this.startBtn = new Button(this, 640, 482, de.title.start, start, { width: 320, height: 76, fontSize: 32 });
    if (!reduced) this.tweens.add({ targets: this.startBtn, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const best = SaveManager.totalHighscore();
    if (best > 0) {
      this.add.text(640, 562, `${de.title.highscore}  ${best.toLocaleString('de-CH')}`, textStyle(22, { stroke: UI.inkCss, strokeThickness: 5 })).setOrigin(0.5);
    }
    soundToggle(this, 1220, 60);
    new Button(this, 130, 60, de.settings.open, () => this.scene.launch('Settings', { from: 'Title' }), {
      primary: false,
      width: 210,
      height: 50,
      fontSize: 19,
    });
    // Prolog nochmals ansehen
    new Button(this, 130, 122, de.story.replay, () => playStory(this, 'title'), { primary: false, width: 210, height: 50, fontSize: 19 });

    if (DEBUG) {
      const m = this.registry.get('manifest');
      this.add.text(20, 690, `${de.title.debug}   ${de.title.assetStatus(m.final, m.total)}`, textStyle(16, { color: '#9be564', stroke: UI.inkCss, strokeThickness: 4 })).setOrigin(0, 1);
    }

    // Leichte Parallaxe mit der Maus
    this.look = { x: 0, y: 0 };
    this.input.on('pointermove', (p) => {
      this.look.x = (p.x - 640) / 640;
      this.look.y = (p.y - 360) / 360;
    });
    this.input.keyboard.on('keydown-ENTER', start);
    this.input.keyboard.on('keydown-SPACE', start);
    AudioManager.music('music_title');
  }

  hop() {
    const n = this.nimbus;
    this.tweens.add({ targets: this.cloud, scaleY: 0.8, duration: 110, yoyo: true, ease: 'Quad.Out' });
    n.play('nimbus_jump');
    this.tweens.add({
      targets: n,
      y: 470,
      duration: 380,
      ease: 'Quad.Out',
      yoyo: true,
      onYoyo: () => n.stop().setTexture('nimbus_fall'),
      onComplete: () => {
        n.play('nimbus_run');
        this.tweens.add({ targets: this.cloud, scaleY: 0.85, duration: 100, yoyo: true });
      },
    });
  }

  update(_time, delta) {
    const lx = this.look.x;
    const ly = this.look.y;
    this.bg.setPosition(640 - lx * 18, 360 - ly * 10);
    for (const d of this.drift) {
      d.x += (d.speed * delta) / 1000;
      if (d.x - d.img.displayWidth / 2 > 1340) d.x = -d.img.displayWidth / 2 - 40;
      d.img.setPosition(d.x - lx * 50 * d.depth, d.baseY - ly * 30 * d.depth);
    }
    this.logo.x = 640 + lx * 10;
  }
}
