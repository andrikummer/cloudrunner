// Legt die Animationen aus den Spritesheets an (einmal nach dem Laden).
import { gameConfig } from '../config/gameConfig.js';

const NIMBUS = ['nimbus_run', 'nimbus_jump', 'nimbus_fall', 'nimbus_land', 'nimbus_hurt'].flatMap((k) => [k, `${k}_shoes`]);

/** Ursprung der Figur: Mitte der Kollisionsbox, Höhe der Füsse (für alle Nimbus-Sprites) */
export function nimbusOrigin(scene) {
  const b = gameConfig.player.body;
  const frame = scene.textures.getFrame('nimbus_run', 0);
  return { x: (b.offsetX + b.width / 2) / frame.width, y: (b.offsetY + b.height) / frame.height };
}

export function createAnimations(scene) {
  const { anims } = gameConfig;
  // Pixelkunst der Figur ohne Weichzeichnen skalieren
  if (gameConfig.player.pixelArt) {
    for (const key of NIMBUS) if (scene.textures.exists(key)) scene.textures.get(key).setFilter(1); // 1 = Phaser.Textures.FilterMode.NEAREST
  }
  const add = (key, texture, frameRate, repeat) => {
    if (scene.anims.exists(key) || !scene.textures.exists(texture)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(texture),
      frameRate,
      repeat,
    });
  };
  add('nimbus_run', 'nimbus_run', anims.runFps, -1);
  add('nimbus_jump', 'nimbus_jump', anims.jumpFps, 0);
  add('thunder_idle', 'thunder', anims.thunderFps, -1);
}
