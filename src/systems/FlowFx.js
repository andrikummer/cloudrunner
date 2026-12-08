import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { AudioManager } from './AudioManager.js';

const UI = gameConfig.ui;

// Darstellung des Flow-Modus: Nimbus leuchtet, Leuchtspur, kräftigere Farben, schnellere Musik.
export class FlowFx {
  constructor(scene, player, jumpFx) {
    this.scene = scene;
    this.player = player;
    this.jumpFx = jumpFx;
    this.webgl = scene.renderer.type === Phaser.WEBGL;
    this.active = false;
  }

  start() {
    this.active = true;
    AudioManager.sfx('sfx_flow');
    AudioManager.setFlow(true);
    if (!this.webgl) return;
    this.glow = this.player.preFX?.addGlow(UI.flowColor, 5, 0, false, 0.1, 14);
    this.color = this.scene.cameras.main.postFX.addColorMatrix();
    this.color.saturate(gameConfig.flow.saturation);
  }

  update(now) {
    if (this.active) this.jumpFx.startTrail(now, 120, UI.flowColor, 60);
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    AudioManager.setFlow(false);
    if (this.glow) this.player.preFX.remove(this.glow);
    if (this.color) this.scene.cameras.main.postFX.remove(this.color);
    this.glow = this.color = null;
  }
}
