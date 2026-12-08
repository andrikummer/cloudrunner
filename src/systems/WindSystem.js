import { gameConfig } from '../config/gameConfig.js';
import { AudioManager } from './AudioManager.js';
import { reducedMotion } from './Motion.js';
import { findZone } from './JumpPhysics.js';

const W = gameConfig.wind;

// Windzonen: Seitenwind kommt in Böen (an/aus), Aufwind trägt dauerhaft nach oben bis zone.top.
// Jede Böe wird 1 s vorher durch fliegende Blätter angekündigt.
// zones: [{ x, w, dir: 'left' | 'right' | 'up', top? }]
export class WindSystem {
  constructor(scene, zones) {
    this.scene = scene;
    // Böen-Takt pro Zone leicht versetzt, aber jeder Lauf gleich
    this.zones = zones.map((z) => ({ ...z, warned: false, phase: (z.x * 3.7) % (W.gustOnMs + W.gustOffMs) }));
    this.now = 0;
    this.vx = 0;
    this.out = { vx: 0, ay: 0 };
    this.rate = W.leavesPerSecond * (reducedMotion() ? 0.3 : 1);
    const leaf = (cfg) =>
      scene.add
        .particles(0, 0, 'particle_leaf', {
          emitting: false,
          lifespan: 2200,
          rotate: { min: 0, max: 360 },
          scale: { min: 0.8, max: 1.4 },
          alpha: { start: 1, end: 0.6 },
          ...cfg,
        })
        .setDepth(15);
    this.emitters = {
      // Rückenwind: Blätter müssen schneller sein als die Kamera, um sichtbar vorbeizuziehen
      right: leaf({ speedX: { min: 950, max: 1350 }, speedY: { min: -60, max: 80 } }),
      left: leaf({ speedX: { min: -800, max: -500 }, speedY: { min: -60, max: 80 } }),
      up: leaf({ speedX: { min: -80, max: 80 }, speedY: { min: -700, max: -450 } }),
    };
  }

  zoneAt(x, y) {
    return findZone(this.zones, x, y);
  }

  /** Zeit im Böen-Takt: { on, warn } */
  gust(z) {
    if (z.dir === 'up') return { on: true, warn: false };
    const cycle = W.gustOnMs + W.gustOffMs;
    const t = (this.now + z.phase) % cycle;
    return { on: t < W.gustOnMs, warn: t >= cycle - W.warnMs };
  }

  /** Liefert { vx, ay } für die Spielfigur und lässt Blätter fliegen */
  update(dt, player, cam, baseSpeed) {
    this.now += dt * 1000;
    const zone = this.zoneAt(player.x, player.y);
    const g = zone ? this.gust(zone) : { on: false };
    const target = g.on && zone.dir === 'right' ? W.horizontalSpeed : g.on && zone.dir === 'left' ? -W.horizontalSpeed : 0;
    this.vx += (target - this.vx) * Math.min(1, W.ramp * dt);
    this.out.vx = this.vx;
    const lifting = zone?.dir === 'up' && !player.ground && (zone.top === undefined || player.y > zone.top);
    this.out.ay = lifting ? -W.updraftForce : 0;
    this.out.maxSink = lifting && zone.hover ? W.hoverMaxSink : Infinity;

    // Ankündigung: Blätter kurz vor und während jeder Böe (Aufwind: dauernd), nur in der Nähe
    const lead = (baseSpeed * W.warnMs) / 1000;
    for (const z of this.zones) {
      const near = player.x >= z.x - lead && player.x <= z.x + z.w + lead && (z.yTop === undefined || (player.y >= z.yTop - 200 && player.y <= z.yBottom + 250));
      if (!near) continue;
      const s = this.gust(z);
      if (!s.on && !s.warn) {
        z.warned = false;
        continue;
      }
      if (!z.warned) {
        z.warned = true;
        AudioManager.sfx('sfx_wind', { volume: 0.7 });
      }
      this.emitLeaves(z.dir, dt, cam);
    }
    return this.out;
  }

  emitLeaves(dir, dt, cam) {
    let n = this.rate * dt;
    const view = cam.worldView;
    while (n > 0) {
      if (n < 1 && Math.random() > n) break;
      n -= 1;
      if (dir === 'right') this.emitters.right.emitParticleAt(view.x - 20, view.y + Math.random() * view.height);
      else if (dir === 'left') this.emitters.left.emitParticleAt(view.right + 20, view.y + Math.random() * view.height);
      else this.emitters.up.emitParticleAt(view.x + Math.random() * view.width, view.bottom + 20);
    }
  }

  /** Nach Neustart am Checkpoint: Ankündigungen wieder erlauben */
  reset() {
    this.vx = 0;
    for (const z of this.zones) z.warned = false;
  }
}
