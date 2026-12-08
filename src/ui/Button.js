import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { AudioManager } from '../systems/AudioManager.js';
import { textStyle } from './textStyle.js';

const UI = gameConfig.ui;

// Runder Knopf mit Text. primary: orange, sonst weiss.
export class Button extends Phaser.GameObjects.Container {
  constructor(scene, x, y, label, onClick, { width = 300, height = 66, primary = true, fontSize = 26 } = {}) {
    super(scene, x, y);
    this.bw = width;
    this.h = height;
    this.primary = primary;
    this.onClick = onClick;
    this.bg = scene.add.graphics();
    this.label = scene.add.text(0, 0, label, textStyle(fontSize, { color: UI.inkCss })).setOrigin(0.5);
    this.add([this.bg, this.label]);
    this.draw(false);
    this.setSize(width, height);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, height), Phaser.Geom.Rectangle.Contains);
    this.input.cursor = 'pointer';
    this.on('pointerover', () => this.hover(true));
    this.on('pointerout', () => this.hover(false));
    this.on('pointerdown', () => this.setScale(0.96));
    this.on('pointerup', () => this.press());
    scene.add.existing(this);
  }

  draw(hovered) {
    const g = this.bg;
    const r = UI.radius;
    g.clear();
    g.fillStyle(0x000000, 0.45);
    g.fillRoundedRect(-this.bw / 2 + 6, -this.h / 2 + 6, this.bw, this.h, r);
    g.fillStyle(this.primary ? (hovered ? UI.accentLight : UI.accent) : hovered ? 0xe6e2ff : 0xf6f7ff, 1);
    g.lineStyle(4, UI.ink, 1);
    g.fillRoundedRect(-this.bw / 2, -this.h / 2, this.bw, this.h, r);
    g.strokeRoundedRect(-this.bw / 2, -this.h / 2, this.bw, this.h, r);
    // Lichtkante oben (Pixel-Look)
    g.fillStyle(0xffffff, this.primary ? 0.45 : 0.9);
    g.fillRect(-this.bw / 2 + 6, -this.h / 2 + 5, this.bw - 12, 3);
  }

  hover(on) {
    this.draw(on);
    this.setScale(on ? 1.04 : 1);
  }

  setLabel(text) {
    this.label.setText(text);
    return this;
  }

  press() {
    this.setScale(1);
    AudioManager.sfx('sfx_click');
    if (this.onClick) this.onClick();
  }
}
