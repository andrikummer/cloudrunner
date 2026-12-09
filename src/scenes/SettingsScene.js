import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Button } from '../ui/Button.js';
import { drawOverlay, popIn } from '../ui/overlay.js';
import { sliderValue } from '../ui/sliderMath.js';
import { textStyle } from '../ui/textStyle.js';

const UI = gameConfig.ui;
const LABEL_X = 380;
const CTRL_X = 830;
const ROW = 62;
const BAR_W = 170;
const KNOB_R = 13;
const STEP = gameConfig.audio.volumeStep;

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

  /** Stufenloser Regler: Leiste ziehen oder antippen, − und + für feine Schritte. Musik ändert sich sofort hörbar. */
  volumeRow(kind, y) {
    const x0 = CTRL_X - BAR_W / 2;
    const bar = this.add.graphics();
    const pct = this.add.text(LABEL_X + 120, y, '', textStyle(18, { color: '#aab0c8', weight: '600' })).setOrigin(0, 0.5);
    const draw = () => {
      const v = AudioManager.getVolume(kind);
      bar.clear();
      bar.fillStyle(0xffffff, 0.2).fillRoundedRect(x0, y - 8, BAR_W, 16, 8);
      if (v > 0) bar.fillStyle(UI.accent, 1).fillRoundedRect(x0, y - 8, Math.max(16, BAR_W * v), 16, 8);
      const kx = x0 + BAR_W * v;
      bar.fillStyle(UI.ink, 1).fillCircle(kx, y, KNOB_R + 2);
      bar.fillStyle(0xffffff, 1).fillCircle(kx, y, KNOB_R);
      pct.setText(`${Math.round(v * 100)} %`);
    };
    // Effekte: Probeton erst beim Loslassen, sonst rattert es beim Ziehen
    const preview = () => AudioManager.sfx(kind === 'music' ? 'sfx_click' : 'sfx_feather');
    const set = (v) => {
      AudioManager.setVolume(kind, v);
      draw();
    };
    const zone = this.add.zone(CTRL_X, y, BAR_W + KNOB_R * 2 + 8, 46).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', (p) => {
      this.dragging = kind;
      set(sliderValue(p.x, x0, BAR_W));
    });
    this.input.on('pointermove', (p) => {
      if (this.dragging === kind && p.isDown) set(sliderValue(p.x, x0, BAR_W));
    });
    this.input.on('pointerup', () => {
      if (this.dragging !== kind) return;
      this.dragging = null;
      preview();
    });
    const step = (d) => {
      set(AudioManager.getVolume(kind) + d);
      preview();
    };
    draw();
    const opts = { primary: false, width: 50, height: 46, fontSize: 26 };
    return [bar, pct, new Button(this, x0 - 40, y, '–', () => step(-STEP), opts), new Button(this, x0 + BAR_W + 40, y, '+', () => step(STEP), opts)];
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
