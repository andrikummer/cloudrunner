import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { bounceVelocity } from '../systems/JumpPhysics.js';

const C = gameConfig.cloud;
const { Easing } = Phaser.Math;

// Eine Wolke als Plattform. Wird aus einem Pool wiederverwendet (spawn/despawn).
// Ursprung unten Mitte: beim Einfedern (scaleY < 1) sinkt die Oberkante ab.
export class Cloud extends Phaser.GameObjects.Image {
  constructor(scene, textureKey) {
    super(scene, 0, 0, textureKey);
    this.setOrigin(0.5, 1);
    scene.add.existing(this);
  }

  /** def: { x (linker Rand), y (Oberkante), size: 's'|'m'|'l', type } */
  spawn(def) {
    this.def = def;
    this.type = def.type || 'normal';
    // Breite der Wolke (nicht «w»: das ist bei Phaser Teil der Position und wird von setPosition überschrieben)
    this.cloudW = C.sizes[def.size];
    this.h = C.height;
    this.left = def.x;
    this.right = def.x + this.cloudW;
    this.baseBottom = def.y + (this.h - C.surfaceOffset);
    // Phase aus der Position: jede Wolke wippt anders, aber jeder Lauf gleich
    this.phase = def.x * 0.0037;
    this.squash = 1;
    this.state = 'idle';
    this.t0 = 0;
    this.from = 1;
    this.surface = def.y;
    this.prevSurface = def.y;
    // Bewegte Wolke: { axis: 'x' | 'y', range, periodMs }
    this.move = def.move || null;
    this.baseX = def.x + this.cloudW / 2;
    this.lastPosX = this.baseX;
    this.dx = 0;
    this.setPosition(this.baseX, this.baseBottom);
    this.setScale(1).setAlpha(1).setVisible(true).setActive(true);
    return this;
  }

  despawn() {
    this.def = null;
    this.setVisible(false).setActive(false);
  }

  /** Regen- oder andere Wolken können das Timing verändern (ab Level 2) */
  get timingOverrides() {
    return this.type === 'rain' ? { perfectWindowMs: C.rain.perfectWindowMs } : undefined;
  }

  /** Faktor auf die Absprunggeschwindigkeit */
  get bounceFactor() {
    return this.type === 'rain' ? bounceVelocity(C.rain.bounceFactor) : 1;
  }

  /** Liegt der Bereich [x0, x1] (Füsse) auf der begehbaren Fläche? */
  walkable(x0, x1) {
    if (this.def?.dissolved) return false;
    return x1 > this.left + C.edgeInset && x0 < this.right - C.edgeInset;
  }

  /** stormFactor: Cloudultra lässt Sturmwolken länger halten */
  land(now, stormFactor = 1) {
    this.state = 'down';
    this.t0 = now;
    this.from = this.squash;
    // Sturmwolke: Zerfall beginnt mit der ersten Landung (Zustand bleibt am def, auch im Pool)
    if (this.type === 'storm' && this.def.stormLandedAt === undefined) {
      this.def.stormLandedAt = now;
      this.def.stormMs = C.storm.dissolveMs * stormFactor;
    }
    if (this.type === 'crumble' && this.def.crumbleAt === undefined) this.def.crumbleAt = now;
  }

  /** Absprung: die Wolke federt ab dem aktuellen Stand zurück */
  release(now) {
    if (this.state === 'idle') return;
    this.state = 'up';
    this.t0 = now;
    this.from = this.squash;
  }

  /** Gibt 'dissolved' zurück, wenn sich eine Sturmwolke in diesem Schritt auflöst */
  update(now) {
    const result = this.updateStorm(now);
    const t = now - this.t0;
    if (this.state === 'down') {
      const p = Math.min(1, t / C.squashDownMs);
      this.squash = this.from + (C.squashScaleY - this.from) * Easing.Quadratic.Out(p);
      if (p >= 1) this.release(now);
    } else if (this.state === 'up') {
      const p = Math.min(1, t / C.squashUpMs);
      this.squash = this.from + (1 - this.from) * Easing.Back.Out(p, C.overshoot);
      if (p >= 1) {
        this.state = 'idle';
        this.squash = 1;
      }
    }
    const bob = Math.sin((now / C.idleBobPeriodMs) * Math.PI * 2 + this.phase) * C.idleBobPx;
    // Bewegung hin und her bzw. auf und ab
    let offX = 0;
    let offY = 0;
    if (this.move) {
      const o = Math.sin((now / this.move.periodMs) * Math.PI * 2) * this.move.range;
      if (this.move.axis === 'y') offY = o;
      else offX = o;
    }
    // dx: Verschiebung seit dem letzten Frame (ohne Wackeln), damit Nimbus mitfährt
    const posX = this.baseX + offX;
    this.dx = posX - this.lastPosX;
    this.lastPosX = posX;
    this.x = posX + this.shakeX(now);
    this.left = this.def.x + offX;
    this.right = this.left + this.cloudW;
    this.y = this.baseBottom + bob + offY + this.crumbleFall(now);
    this.setScale(1 + (1 - this.squash) * C.squashWiden, this.squash);
    this.prevSurface = this.surface;
    this.surface = this.y - (this.h - C.surfaceOffset) * this.squash;
    return result;
  }

  /** Zerfallende Wolke: wackeln (versetzt in x) */
  shakeX(now) {
    const d = this.def;
    // Sturmwolke flackert und zittert kurz vor dem Auflösen
    if (this.type === 'storm' && d.stormLandedAt !== undefined && !d.dissolved) {
      const t = now - d.stormLandedAt;
      const total = d.stormMs || C.storm.dissolveMs;
      return t >= total - (C.storm.dissolveMs - C.storm.flickerFromMs) ? Math.sin(now / 18) * 3 : 0;
    }
    if (this.type !== 'crumble' || d.crumbleAt === undefined) return 0;
    const t = now - d.crumbleAt;
    return t < C.crumble.shakeMs ? Math.sin(t / 14) * 3 : 0;
  }

  /** Zerfallende Wolke: fällt weg und kommt wieder. Gibt den Versatz nach unten zurück. */
  crumbleFall(now) {
    const d = this.def;
    if (this.type !== 'crumble' || d.crumbleAt === undefined) return 0;
    const K = C.crumble;
    const t = now - d.crumbleAt;
    if (t < K.shakeMs) return 0;
    if (t >= K.shakeMs + K.respawnMs) {
      d.crumbleAt = undefined;
      d.dissolved = false;
      this.setAlpha(1);
      return 0;
    }
    d.dissolved = true;
    const f = (t - K.shakeMs) / 1000;
    if (t < K.shakeMs + K.fallMs) {
      this.setAlpha(1 - (t - K.shakeMs) / K.fallMs);
      return 0.5 * K.fallGravity * f * f;
    }
    // unsichtbar, bis sie zurückkommt (die letzten 300 ms blendet sie ein)
    const back = t - (K.shakeMs + K.respawnMs - 300);
    this.setAlpha(back > 0 ? back / 300 : 0);
    return 0;
  }

  updateStorm(now) {
    const d = this.def;
    if (this.type !== 'storm') return null;
    if (d.dissolved) {
      this.setVisible(false);
      return null;
    }
    this.setVisible(true);
    if (d.stormLandedAt === undefined) {
      this.setAlpha(1);
      return null;
    }
    const t = now - d.stormLandedAt;
    const total = d.stormMs || C.storm.dissolveMs;
    const flickerFrom = total - (C.storm.dissolveMs - C.storm.flickerFromMs);
    if (t >= total) {
      d.dissolved = true;
      this.setVisible(false);
      return 'dissolved';
    }
    // Flackern kurz vor dem Auflösen
    if (t >= flickerFrom) {
      const p = (t - flickerFrom) / (total - flickerFrom);
      this.setAlpha(Math.floor(now / 55) % 2 ? 1 - p * 0.6 : 0.35);
    }
    return null;
  }
}
