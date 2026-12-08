import Phaser from 'phaser';
import { gameConfig } from './config/gameConfig.js';
import { de } from './i18n/de.js';
import { DEBUG } from './systems/Debug.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { AssetTestScene } from './scenes/AssetTestScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { LevelIntroScene } from './scenes/LevelIntroScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { GameScene } from './scenes/GameScene.js';
import { HudScene } from './scenes/HudScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { LevelCompleteScene } from './scenes/LevelCompleteScene.js';
import { FinaleScene } from './scenes/FinaleScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { AudioManager } from './systems/AudioManager.js';

document.getElementById('rotate-text').textContent = de.common.rotate;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: gameConfig.width,
  height: gameConfig.height,
  backgroundColor: gameConfig.backgroundColor,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: DEBUG && gameConfig.debug.showBodies,
    },
  },
  input: { activePointers: 3 },
  pixelArt: gameConfig.pixelArt,
  render: { powerPreference: 'high-performance' },
  scene: [BootScene, PreloadScene, AssetTestScene, TitleScene, LevelSelectScene, StoryScene, LevelIntroScene, GameScene, HudScene, PauseScene, GameOverScene, LevelCompleteScene, FinaleScene, SettingsScene],
});

AudioManager.init(game);

if (DEBUG) window.game = game;
