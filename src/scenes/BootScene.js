import Phaser from 'phaser';

// Lädt nur das Manifest, danach übernimmt Preload.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // Zeitstempel gegen Browser-Cache, damit neue eigene Dateien sofort erscheinen
    this.load.json('manifest', `assets/manifest.json?t=${Date.now()}`);
  }

  create() {
    this.scene.start('Preload');
  }
}
