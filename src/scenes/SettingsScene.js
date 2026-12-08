import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Button } from '../ui/Button.js';
import { drawOverlay, popIn } from '../ui/overlay.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;
const LABEL_X = 380;
const CTRL_X = 830;
const ROW = 62;
const BAR_W = 170;

// Einstellungen als Overlay über Titel oder Pause.
// Die aufrufende Szene wird solange angehalten (auch ihre Tasten).
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  create(data) {
    this.from = data.from;
    if (this.from) this.scene.pause(this.from);
    const t = de.settings;
    drawOverlay(this, { w: 680, h: 620, dim: 0.6 });
    const items = [this.add.text(640, 96, t.title, textStyle(40)).setOrigin(0.5)];
    let y = 170;
    const row = (label) => {
      items.push(this.add.text(LABEL_X, y, label, textStyle(22, { weight: '600' })).setOrigin(0, 0.5));
      const ry = y;
      y += ROW;
      return ry;
    };

    items.push(...this.volumeRow('music', row(t.music)));
    items.push(...this.volumeRow('sfx', row(t.sfx)));
    items.push(this.toggleRow(row(t.sound), () => !AudioManager.isMuted(), (on) => AudioManager.setMuted(!on)));
    items.push(
      this.toggleRow(row(t.motion), () => SaveManager.getSettings().reducedMotion, (on) => SaveManager.setSetting('reducedMotion', on)),
    );
    items.push(
      this.toggleRow(row(t.labels), () => SaveManager.getSettings().showPlaceholderLabels, (on) => {
        SaveManager.setSetting('showPlaceholderLabels', on);
        this.note.setText(t.reloadNote);
      }),
    );
    if (this.scale.fullscreen.available) {
      items.push(this.toggleRow(row(t.fullscreen), () => this.scale.isFullscreen, (on) => (on ? this.scale.startFullscreen() : this.scale.stopFullscreen())));
    }

    // Fortschritt löschen: zweimal tippen
    let armed = false;
    const reset = new Button(
      this,
      640,
      y + 6,
      t.reset,
      () => {
        if (!armed) {
          armed = true;
          reset.setLabel(t.resetConfirm);
          return;
        }
        SaveManager.reset();
        reset.setLabel(t.resetDone);
      },
      { primary: false, width: 300, height: 50, fontSize: 20 },
    );
    items.push(reset);
    this.note = this.add.text(640, y + 52, '', textStyle(15, { color: '#ffd23f', weight: '500' })).setOrigin(0.5);
    const close = new Button(this, 640, 612, t.close, () => this.close(), { width: 220 });
    items.push(close);
    popIn(this, items, 30);

    this.input.keyboard.on('keydown-ESC', () => this.close());
    this.input.keyboard.on('keydown-ENTER', () => this.close());
  }

  volumeRow(kind, y) {
    const bar = this.add.graphics();
    const draw = () => {
      const v = AudioManager.getVolume(kind);
      const x0 = CTRL_X - BAR_W / 2;
      bar.clear();
      bar.fillStyle(0xffffff, 0.2).fillRoundedRect(x0, y - 8, BAR_W, 16, 8);
      if (v > 0) bar.fillStyle(UI.accent, 1).fillRoundedRect(x0, y - 8, Math.max(16, BAR_W * v), 16, 8);
    };
    const step = (d) => {
      AudioManager.setVolume(kind, AudioManager.getVolume(kind) + d);
      draw();
      AudioManager.sfx(kind === 'music' ? 'sfx_click' : 'sfx_feather');
    };
    draw();
    const opts = { primary: false, width: 50, height: 46, fontSize: 26 };
    return [bar, new Button(this, CTRL_X - BAR_W / 2 - 40, y, '–', () => step(-0.1), opts), new Button(this, CTRL_X + BAR_W / 2 + 40, y, '+', () => step(0.1), opts)];
  }

  toggleRow(y, get, set) {
    const btn = new Button(this, CTRL_X, y, '', () => {
      set(!get());
      update();
      // Vollbild wechselt verzögert
      this.time.delayedCall(300, update);
    }, { width: 130, height: 46, fontSize: 20, primary: get() });
    const update = () => {
      btn.primary = get();
      btn.setLabel(get() ? de.settings.on : de.settings.off);
      btn.label.setColor(UI.inkCss);
      btn.draw(false);
    };
    update();
    return btn;
  }

  close() {
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }
}
