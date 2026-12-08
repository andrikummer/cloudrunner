import { gameConfig } from '../config/gameConfig.js';

const UI = gameConfig.ui;

/** Abgedunkelter Hintergrund und Panel für Overlay-Szenen. Gibt das Panel-Rechteck zurück. */
export function drawOverlay(scene, { w = 560, h = 520, y = 360, dim = 0.55 } = {}) {
  const dimmer = scene.add.rectangle(640, 360, 1280, 720, 0x0b0616, dim).setInteractive();
  const g = scene.add.graphics();
  const x0 = 640 - w / 2;
  const y0 = y - h / 2;
  g.fillStyle(0x000000, 0.45).fillRect(x0 + 8, y0 + 8, w, h);
  g.fillStyle(UI.panel, 0.97).fillRoundedRect(x0, y0, w, h, UI.radius);
  g.lineStyle(4, UI.accent, 0.9).strokeRoundedRect(x0, y0, w, h, UI.radius);
  g.lineStyle(2, 0xffffff, 0.12).strokeRect(x0 + 8, y0 + 8, w - 16, h - 16);
  const container = scene.add.container(0, 0, [dimmer, g]);
  dimmer.setAlpha(0);
  scene.tweens.add({ targets: dimmer, alpha: 1, duration: 200 });
  g.setAlpha(0).setY(30);
  scene.tweens.add({ targets: g, alpha: 1, y: 0, duration: 260, ease: 'Back.Out' });
  return { x: x0, y: y0, w, h, container };
}

/** Lässt Elemente nacheinander einfliegen */
export function popIn(scene, targets, delay = 120) {
  targets.forEach((t, i) => {
    const y = t.y;
    t.setAlpha(0).setY(y + 24);
    scene.tweens.add({ targets: t, alpha: 1, y, delay: 120 + i * delay, duration: 260, ease: 'Back.Out' });
  });
}
