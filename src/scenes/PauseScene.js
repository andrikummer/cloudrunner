import Phaser from 'phaser';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { startLevel, toLevelSelect } from '../systems/Nav.js';
import { Button } from '../ui/Button.js';
import { drawOverlay, popIn } from '../ui/overlay.js';
import { textStyle } from '../ui/textStyle.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(data) {
    this.level = data.level;
    drawOverlay(this, { w: 500, h: 520 });
    AudioManager.setDucked(true);
    const title = this.add.text(640, 168, de.pause.title, textStyle(48)).setOrigin(0.5);
    const resume = new Button(this, 640, 270, de.pause.resume, () => this.resume());
    const restart = new Button(this, 640, 352, de.pause.restart, () => startLevel(this, this.level), { primary: false });
    const select = new Button(this, 640, 434, de.pause.levelSelect, () => toLevelSelect(this), { primary: false });
    const soundLabel = () => (AudioManager.isMuted() ? de.pause.soundOff : de.pause.soundOn);
    const sound = new Button(
      this,
      530,
      518,
      soundLabel(),
      () => {
        AudioManager.setMuted(!AudioManager.isMuted());
        sound.setLabel(soundLabel());
      },
      { primary: false, width: 190, height: 52, fontSize: 19 },
    );
    const settings = new Button(this, 750, 518, de.settings.open, () => this.scene.launch('Settings', { from: 'Pause' }), {
      primary: false,
      width: 210,
      height: 52,
      fontSize: 19,
    });
    const hint = this.add.text(640, 582, de.pause.hint, textStyle(15, { color: '#aab4e8', weight: '500' })).setOrigin(0.5);
    this.events.on(Phaser.Scenes.Events.RESUME, () => sound.setLabel(soundLabel()));
    popIn(this, [title, resume, restart, select, sound, settings, hint], 60);

    const kb = this.input.keyboard;
    kb.on('keydown-ESC', () => this.resume());
    kb.on('keydown-P', () => this.resume());
    kb.on('keydown-ENTER', () => this.resume());
  }

  resume() {
    const game = this.scene.get('Game');
    AudioManager.setDucked(false);
    this.scene.stop();
    game.resumeFromPause();
  }
}
