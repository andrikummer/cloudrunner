import Phaser from 'phaser';
import { SINK } from './Checkpoint.js';

// Zielbogen
export class Finish extends Phaser.GameObjects.Image {
  constructor(scene, def) {
    super(scene, def.x, def.y + SINK, 'finish');
    this.def = def;
    this.setOrigin(0.5, 1).setDepth(5);
    scene.add.existing(this);
  }
}
