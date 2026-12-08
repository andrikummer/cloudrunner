import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { hitsHazard } from '../systems/JumpPhysics.js';

const H = gameConfig.hazard;

// Gewitterwolke: schwebt, ist keine Plattform, Berührung kostet ein Leben.
// Blitzt in festem Takt (Frames 0 bis 3 des Spritesheets «thunder»).
export class Hazard extends Phaser.GameObjects.Sprite {
  constructor(scene, def) {
    super(scene, def.x, def.y, 'thunder', 0);
    this.def = def;
    // jede Wolke blitzt zu einem anderen Zeitpunkt, aber jeder Lauf gleich
    this.phase = (def.x * 7.3) % H.cycleMs;
    this.setDepth(6);
    scene.add.existing(this);
    this.boltOn = false;
    this.struckAt = -1;
  }

  /** Gibt true zurück, wenn in diesem Schritt ein Blitz beginnt */
  update(now) {
    this.y = this.def.y + Math.sin((now / H.bobPeriodMs) * Math.PI * 2 + this.phase) * H.bobPx;
    const t = (now + this.phase) % H.cycleMs;
    const [f1, f2, f3] = H.strikeFramesMs;
    let frame = 0;
    if (t >= H.strikeAtMs && t < H.strikeAtMs + f1) frame = 1;
    else if (t >= H.strikeAtMs + f1 && t < H.strikeAtMs + f1 + f2) frame = 2;
    else if (t >= H.strikeAtMs + f1 + f2 && t < H.strikeAtMs + f1 + f2 + f3) frame = 3;
    this.setFrame(frame);
    this.boltOn = frame === 2;
    const cycle = Math.floor((now + this.phase) / H.cycleMs);
    if (frame === 1 && this.struckAt !== cycle) {
      this.struckAt = cycle;
      return true;
    }
    return false;
  }

  hits(player) {
    return hitsHazard(this.x, this.y, player.x, player.y, gameConfig, this.boltOn);
  }
}
