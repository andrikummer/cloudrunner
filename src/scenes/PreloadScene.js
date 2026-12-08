import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { SaveManager } from '../systems/SaveManager.js';
import { DEBUG, urlFlag } from '../systems/Debug.js';
import { createAnimations } from '../systems/animations.js';
import { fallbackOnError, isLevelLayer, queueAsset } from '../systems/AssetLoader.js';
import { textStyle } from '../ui/textStyle.js';

// Form der Lade-Wolke: Kreise [x, y, r] relativ zur Bildmitte
const CLOUD_PARTS = [
  [-110, 20, 46],
  [-50, -18, 64],
  [30, -30, 72],
  [100, 8, 50],
];
const CLOUD_BASE = { x: -150, y: 10, w: 300, h: 56, r: 28 };

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2 - 20;
    this.cameras.main.setBackgroundColor(gameConfig.backgroundColor);

    const drawCloud = (g, grow = 0) => {
      for (const [x, y, r] of CLOUD_PARTS) g.fillCircle(cx + x, cy + y, r + grow);
      const b = CLOUD_BASE;
      g.fillRoundedRect(cx + b.x - grow, cy + b.y - grow, b.w + grow * 2, b.h + grow * 2, b.r + grow);
    };

    const outline = this.add.graphics();
    outline.fillStyle(0xffffff, 0.35);
    drawCloud(outline, 5);
    const base = this.add.graphics();
    base.fillStyle(0x2a1d55, 1);
    drawCloud(base);

    // Füllung, die von links nach rechts in die Wolke läuft
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff);
    drawCloud(maskShape);
    const fill = this.add.graphics();
    fill.setMask(maskShape.createGeometryMask());
    const left = cx - 160;
    const total = 320;

    const label = this.add.text(cx, cy + 120, `${de.common.loading} 0 %`, textStyle(24)).setOrigin(0.5);

    this.load.on('progress', (p) => {
      fill.clear();
      fill.fillStyle(0xffffff, 1);
      fill.fillRect(left, cy - 120, total * p, 240);
      fill.fillStyle(gameConfig.ui.accent, 1);
      fill.fillRect(left, cy + 58, total * p, 10);
      label.setText(`${de.common.loading} ${Math.round(p * 100)} %`);
    });

    this.queueAssets();
  }

  queueAssets() {
    const manifest = this.cache.json.get('manifest');
    if (!manifest) {
      console.error('manifest.json fehlt. Bitte «npm run assets» ausführen.');
      return;
    }
    const flag = urlFlag('labels');
    const assetView = urlFlag('assets') === '1';
    const showLabels = flag !== null ? flag !== '0' : DEBUG || assetView || SaveManager.getSettings().showPlaceholderLabels;
    this.registry.set('manifest', manifest);
    this.registry.set('showLabels', showLabels);

    fallbackOnError(this);
    // Parallax-Ebenen der Level werden erst vor dem Level geladen (ausser in der Asset-Übersicht)
    for (const a of manifest.assets) if (assetView || !isLevelLayer(a.key)) queueAsset(this, a);
  }

  create() {
    createAnimations(this);
    // ?assets=1 öffnet die Asset-Übersicht, im Debug-Modus startet ?level=N direkt ein Level, ?finale=1 das Finale, ?story=1 den Prolog
    const level = Number(urlFlag('level'));
    if (urlFlag('assets') === '1') this.scene.start('AssetTest');
    else if (DEBUG && urlFlag('finale') === '1') this.scene.start('Finale');
    else if (DEBUG && urlFlag('story') === '1') this.scene.start('Story', { next: 'title' });
    else if (DEBUG && level) this.scene.start('Game', { level });
    else this.scene.start('Title');
  }
}
