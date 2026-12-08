import { gameConfig } from '../config/gameConfig.js';
import { AudioManager } from '../systems/AudioManager.js';

/** Ton an/aus als Symbol. Bei «aus» wird das Symbol durchgestrichen. */
export function soundToggle(scene, x, y, scale = 0.8) {
  const icon = scene.add.image(x, y, 'icon_sound').setScale(scale).setInteractive({ useHandCursor: true });
  const strike = scene.add.graphics({ x, y });
  const r = 22 * scale * 1.25;
  const draw = () => {
    strike.clear();
    if (!AudioManager.isMuted()) return;
    strike.lineStyle(7, gameConfig.ui.ink, 1).lineBetween(-r, -r, r, r);
    strike.lineStyle(4, 0xff4d6d, 1).lineBetween(-r, -r, r, r);
  };
  draw();
  icon.on('pointerover', () => icon.setScale(scale * 1.08));
  icon.on('pointerout', () => icon.setScale(scale));
  icon.on('pointerup', () => {
    AudioManager.setMuted(!AudioManager.isMuted());
    AudioManager.sfx('sfx_click');
    draw();
  });
  return icon;
}
