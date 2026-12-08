import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { ghostAt } from '../levels/buildLevel.js';
import { nimbusOrigin } from '../systems/animations.js';

const G = gameConfig.ghost;

// Pace-Ghost (Level 3): halbtransparente Kopie von Nimbus. Läuft mit konstantem Tempo
// die Zielzeit entlang der Bahn durch den Turm (über die Wolken, Bögen über die Lücken).
export class PaceGhost extends Phaser.GameObjects.Sprite {
  constructor(scene, level) {
    super(scene, level.startX, level.clouds[0].y, 'nimbus_run', 0);
    this.level = level;
    this.track = level.track;
    this.total = this.track[this.track.length - 1].s;
    this.speed = this.total / G.targetTimeS;
    const o = nimbusOrigin(scene);
    this.setOrigin(o.x, o.y).setAlpha(G.alpha).setTint(G.tint).setDepth(9);
    scene.add.existing(this);
    this.running = false;
    this.elapsed = 0;
    this.s = 0;
    this.onGround = true;
  }

  start() {
    this.running = true;
    this.play('nimbus_run');
  }

  /** Fortschritt 0 bis 1 */
  get progress() {
    return Phaser.Math.Clamp(this.s / this.total, 0, 1);
  }

  get finished() {
    return this.s >= this.total;
  }

  /** Sekunden, die der Ghost noch bis zum Ziel braucht */
  get secondsLeft() {
    return Math.max(0, (this.total - this.s) / this.speed);
  }

  update(dt) {
    if (!this.running) return;
    this.elapsed += dt;
    this.s = Math.min(this.total, this.speed * this.elapsed);
    const p = ghostAt(this.track, this.s);
    if (p.x !== this.x) this.setFlipX(p.x < this.x);
    this.setPosition(p.x, p.y);
    if (p.ground !== this.onGround) {
      this.onGround = p.ground;
      if (p.ground) this.play('nimbus_run');
      else this.stop().setTexture('nimbus_jump', 1);
    }
  }
}
