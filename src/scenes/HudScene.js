import Phaser from 'phaser';
import { HUD } from '../ui/HUD.js';

// Eigene Szene über dem Spiel: HUD bleibt von Kamera-Zoom und Shake unberührt.
export class HudScene extends Phaser.Scene {
  constructor() {
    super('HUD');
  }

  create(data) {
    this.hud = new HUD(this, data.game);
    data.game.hud = this.hud;
  }

  update(time, delta) {
    this.hud.update(time, delta);
  }
}
