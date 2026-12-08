import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';

const UI = gameConfig.ui;

export function starPoints(r1, r2 = r1 * 0.45) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? r2 : r1;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(new Phaser.Math.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return pts;
}

/** Leerer Stern (Umriss). Gibt das Graphics-Objekt zurück. */
export function emptyStar(scene, x, y, r) {
  const g = scene.add.graphics({ x, y });
  const pts = starPoints(r);
  g.fillStyle(0xffffff, 0.12).fillPoints(pts, true);
  g.lineStyle(Math.max(2, r / 10), 0xffffff, 0.35).strokePoints(pts, true, true);
  return g;
}

/** Goldener Stern */
export function filledStar(scene, x, y, r) {
  const g = scene.add.graphics({ x, y });
  const pts = starPoints(r);
  g.fillStyle(UI.perfectColor, 1).fillPoints(pts, true);
  g.lineStyle(Math.max(2, r / 10), UI.ink, 1).strokePoints(pts, true, true);
  return g;
}

/** Reihe aus drei Sternen, davon `count` gefüllt */
export function starRow(scene, x, y, r, count, gap = r * 2.4) {
  return [0, 1, 2].map((i) => {
    const sx = x + (i - 1) * gap;
    return i < count ? filledStar(scene, sx, y, r) : emptyStar(scene, sx, y, r);
  });
}
