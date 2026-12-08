import Phaser from 'phaser';

// Verpflegungsposten. Steht auf einer Wolke, wird beim Vorbeilaufen aktiviert.
// Steht leicht in der Wolke
export const SINK = 10;

export class Checkpoint extends Phaser.GameObjects.Image {
  constructor(scene, def, index) {
    super(scene, def.x, def.y + SINK, 'checkpoint');
    this.def = def;
    this.index = index;
    this.reached = false;
    this.setOrigin(0.5, 1).setDepth(5);
    scene.add.existing(this);
  }

  reach() {
    this.reached = true;
    this.scene.tweens.add({ targets: this, scaleY: 1.12, scaleX: 0.92, duration: 120, yoyo: true, ease: 'Quad.Out' });
    this.scene.tweens.add({ targets: this, angle: { from: -6, to: 6 }, duration: 160, yoyo: true, repeat: 2, onComplete: () => this.setAngle(0) });
  }
}
