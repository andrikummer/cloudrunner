import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';

const C = gameConfig.collect;

const TEXTURE = { feather: 'feather', element: 'cloud_element', shoe: 'old_shoe', pickup: 'pickup_shoe' };

// Sammelobjekt (Feder, Cloud-Element, alter Schuh). Wird aus einem Pool wiederverwendet.
export class Collectible extends Phaser.GameObjects.Image {
  constructor(scene, kind) {
    super(scene, 0, 0, TEXTURE[kind]);
    this.kind = kind;
    this.setDepth(kind === 'element' ? 8 : 7);
    scene.add.existing(this);
  }

  get radius() {
    return this.kind === 'element' || this.kind === 'pickup' ? C.elementRadius : C.featherRadius;
  }

  spawn(def) {
    this.def = def;
    this.phase = def.x * 0.011;
    this.collecting = false;
    this.setPosition(def.x, def.y).setScale(1).setAlpha(1).setAngle(0);
    this.setVisible(true).setActive(true);
    return this;
  }

  despawn() {
    this.scene.tweens.killTweensOf(this);
    this.def = null;
    this.setVisible(false).setActive(false);
  }

  update(now) {
    if (this.collecting) return;
    const t = (now / C.bobPeriodMs) * Math.PI * 2 + this.phase;
    // nur Wippen in ganzen Pixeln, dazu ein leichtes Funkeln
    this.y = Math.round(this.def.y + Math.sin(t) * C.bobPx);
    this.setAlpha(this.kind === 'element' || this.kind === 'pickup' ? 0.85 + 0.15 * Math.sin(t * 2.3) : 1);
  }

  /** Kreis gegen die Kollisionsbox der Figur (Füsse bei y) */
  touches(px, py, body) {
    const r = this.radius;
    const nx = Phaser.Math.Clamp(this.x, px - body.width / 2, px + body.width / 2);
    const ny = Phaser.Math.Clamp(this.y, py - body.height, py);
    return (nx - this.x) ** 2 + (ny - this.y) ** 2 <= r * r;
  }

  /** Einsammel-Animation, danach zurück in den Pool */
  collect(done) {
    this.collecting = true;
    this.scene.tweens.add({
      targets: this,
      y: this.y - 50,
      scale: this.scale * 1.8,
      alpha: 0,
      duration: this.kind === 'element' ? 450 : 260,
      ease: 'Quad.Out',
      onComplete: done,
    });
  }
}
