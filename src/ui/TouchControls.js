import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';

const UI = gameConfig.ui;

// Lage der Knöpfe (Bildschirmkoordinaten 1280 × 720)
const BUTTONS = {
  left: { x: 96, y: 586, r: 56 },
  right: { x: 232, y: 586, r: 56 },
  jump: { x: 1176, y: 586, r: 66 },
  // Sturzflug (in der Luft), zwischen den Pfeilen
  down: { x: 164, y: 668, r: 38 },
  // nur mit Cloudboom Strike sichtbar
  dash: { x: 1040, y: 616, r: 48 },
};
const FLOW_BTN = { x: 1176, y: 448, r: 44 };
const RIPPLES = 4;

// Touch-Steuerung (nur auf Touch-Geräten): Pfeil-Knöpfe unten links, Sprung-Knopf
// unten rechts (halten = höher), Flow-Knopf daneben. Der Daumen darf zwischen
// links und rechts hin- und herrutschen.
export class TouchControls {
  constructor(scene, game) {
    this.scene = scene;
    this.game = game;
    this.enabled = scene.sys.game.device.input.touch;
    if (!this.enabled) return;
    const controls = game.controls;
    scene.input.addPointer(2);

    this.buttons = {};
    for (const [name, b] of Object.entries(BUTTONS)) {
      const g = scene.add.graphics({ x: b.x, y: b.y });
      const zone = scene.add.zone(b.x, b.y, b.r * 2, b.r * 2).setInteractive(new Phaser.Geom.Circle(b.r, b.r, b.r * 1.15), Phaser.Geom.Circle.Contains);
      const press = (p) => {
        controls.touchDown(name, p.id);
        this.draw(name, true);
      };
      const release = (p) => {
        controls.touchUp(p.id);
        this.draw(name, false);
      };
      zone.on('pointerdown', press);
      // Daumen gleitet auf den Knopf (nur Pfeile)
      zone.on('pointerover', (p) => p.isDown && name !== 'jump' && press(p));
      zone.on('pointerout', (p) => name !== 'jump' && p.isDown && release(p));
      zone.on('pointerup', release);
      controls.addBlocker(new Phaser.Geom.Rectangle(b.x - b.r * 1.3, b.y - b.r * 1.3, b.r * 2.6, b.r * 2.6));
      this.buttons[name] = { g, b, zone };
      this.draw(name, false);
    }
    scene.input.on('pointerup', (p) => {
      controls.touchUp(p.id);
      for (const name of Object.keys(this.buttons)) this.draw(name, false);
    });

    this.flowBtn = scene.add.image(FLOW_BTN.x, FLOW_BTN.y, 'icon_flow').setScale(1.3).setInteractive();
    this.flowBtn.on('pointerdown', () => {
      controls.queueFlow();
      scene.tweens.add({ targets: this.flowBtn, scale: 1.15, duration: 80, yoyo: true });
    });
    controls.addBlocker(new Phaser.Geom.Rectangle(FLOW_BTN.x - 60, FLOW_BTN.y - 60, 120, 120));

    // Wellen beim Tippen ausserhalb der Knöpfe
    this.ripples = Array.from({ length: RIPPLES }, () => scene.add.graphics().setVisible(false));
    this.next = 0;
    scene.input.on('pointerdown', (p) => {
      if (!controls.blocked(p)) this.ripple(p.x, p.y);
    });
  }

  draw(name, down) {
    const { g, b } = this.buttons[name];
    g.clear();
    g.fillStyle(UI.ink, down ? 0.75 : 0.45).fillCircle(0, 0, b.r);
    g.lineStyle(4, 0xffffff, down ? 1 : 0.6).strokeCircle(0, 0, b.r);
    g.fillStyle(0xffffff, down ? 1 : 0.85);
    const s = b.r * 0.38;
    if (name === 'left') g.fillTriangle(-s, 0, s * 0.7, -s, s * 0.7, s);
    else if (name === 'right') g.fillTriangle(s, 0, -s * 0.7, -s, -s * 0.7, s);
    else if (name === 'dash') {
      // Doppelpfeil nach vorne
      g.fillTriangle(-s * 0.2, 0, -s, -s * 0.8, -s, s * 0.8);
      g.fillTriangle(s, 0, s * 0.2, -s * 0.8, s * 0.2, s * 0.8);
    } else if (name === 'down') {
      g.fillTriangle(0, s * 1.1, -s, -s * 0.3, s, -s * 0.3);
      g.fillRect(-s * 0.35, -s * 1, s * 0.7, s * 0.7);
    } else {
      g.fillTriangle(0, -s * 1.1, -s, s * 0.3, s, s * 0.3);
      g.fillRect(-s * 0.35, s * 0.3, s * 0.7, s * 0.7);
    }
    g.setScale(down ? 0.94 : 1);
  }

  ripple(x, y) {
    const g = this.ripples[this.next++ % RIPPLES];
    const s = { r: 10, a: 0.7 };
    g.setVisible(true);
    this.scene.tweens.add({
      targets: s,
      r: 60,
      a: 0,
      duration: 320,
      ease: 'Quad.Out',
      onUpdate: () => g.clear().lineStyle(4, 0xffffff, s.a).strokeCircle(x, y, s.r),
      onComplete: () => g.setVisible(false),
    });
  }

  update(st, pulse) {
    if (!this.enabled) return;
    const dash = this.buttons.dash;
    const show = st.shoe === 'boom';
    dash.g.setVisible(show);
    if (dash.zone.input.enabled !== show) dash.zone.input.enabled = show;
    dash.g.setAlpha(st.dashCharge < 1 ? 0.5 : 1);
    this.flowBtn.setAlpha(st.flowFull ? 1 : st.flowActive ? 0.8 : 0.35);
    if (!this.scene.tweens.isTweening(this.flowBtn)) this.flowBtn.setScale(1.3 + pulse * 0.15);
  }
}
