import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { ghostPath } from '../levels/buildLevel.js';
import { nimbusOrigin } from '../systems/animations.js';

const G = gameConfig.ghost;

// Pace-Ghost (Level 3): halbtransparente Kopie von Nimbus, läuft mit konstantem
// Tempo die Zielzeit. Über Lücken folgt er einem Bogen.
export class PaceGhost extends Phaser.GameObjects.Sprite {
  constructor(scene, level) {
    super(scene, level.startX, level.clouds[0].y, 'nimbus_run', 0);
    this.level = level;
    this.speed = level.length / G.targetTimeS;
    const o = nimbusOrigin(scene);
    this.setOrigin(o.x, o.y).setAlpha(G.alpha).setTint(G.tint).setDepth(9);
    scene.add.existing(this);
    this.running = false;
    this.elapsed = 0;
    this.onGround = true;
  }

  start() {
    this.running = true;
    this.play('nimbus_run');
  }

  /** Fortschritt 0 bis 1 */
  get progress() {
    return Phaser.Math.Clamp((this.x - this.level.startX) / this.level.length, 0, 1);
  }

  get finished() {
    return this.x >= this.level.finish.x;
  }

  /** Sekunden, die der Ghost noch bis zum Ziel braucht */
  get secondsLeft() {
    return Math.max(0, (this.level.finish.x - this.x) / this.speed);
  }

  update(dt) {
    if (!this.running) return;
    this.elapsed += dt;
    this.x = Math.min(this.level.finish.x + 400, this.level.startX + this.speed * this.elapsed);
    const { y, ground } = ghostPath(this.level, this.x);
    this.y = y;
    if (ground !== this.onGround) {
      this.onGround = ground;
      if (ground) this.play('nimbus_run');
      else this.stop().setTexture('nimbus_jump', 1);
    }
  }
}
