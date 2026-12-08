import { gameConfig } from '../config/gameConfig.js';
import { caught, danger, stepFront } from './collapseLogic.js';

const C = gameConfig.collapse;

// Zerfall: Unter Nimbus bricht die Welt zusammen. Eine dunkle Fläche mit gezackter
// Neon-Kante steigt von unten nach, an der Kante zerbröckeln Wolken und Pixel-Brocken fallen in die Tiefe.
// Gezeichnet mit einer Graphics-Ebene in Weltkoordinaten (keine eigene Grafikdatei nötig).
export class CollapseFront {
  constructor(scene, levelNum, startY) {
    this.scene = scene;
    this.cfg = { ...C.levels[levelNum] };
    this.g = scene.add.graphics().setDepth(C.depth);
    this.debris = [];
    this.spawnCarry = 0;
    this.started = false;
    this.startAt = Infinity;
    this.y = startY + this.cfg.maxGap;
    this.onStart = null;
  }

  /** Startphase vorbei: der Zerfall beginnt nach startDelayMs */
  arm(now) {
    this.startAt = now + this.cfg.startDelayMs;
  }

  /** Nach einem Neustart am Checkpoint: Front wieder auf maximalen Abstand */
  reset(playerY) {
    this.y = playerY + this.cfg.maxGap;
    this.debris.length = 0;
  }

  danger(playerY) {
    return this.started ? danger(this.y, playerY, this.cfg) : 0;
  }

  /**
   * Bewegt die Front und zeichnet sie.
   * @returns true, wenn die Front Nimbus erreicht hat
   */
  update(dt, now, playerY, groundY, active, clouds, reduced) {
    if (active && now >= this.startAt) {
      if (!this.started) {
        this.started = true;
        this.y = Math.min(this.y, groundY + this.cfg.maxGap);
        this.onStart?.();
      }
      this.y = stepFront(this.y, { dt, groundY, cfg: this.cfg });
    }
    this.draw(dt, now, clouds, reduced);
    return active && this.started && caught(this.y, playerY);
  }

  /** Gezackte Kante: Versatz pro Spalte, flackert stufenweise (Pixel-Look) */
  jag(col, now) {
    const t = Math.floor(now / C.flickerMs + (col % 3) * 0.37);
    const n = Math.sin(col * 12.9898 + t * 78.233) * 43758.5453;
    const f = n - Math.floor(n);
    return Math.round((f * C.jag) / C.px) * C.px;
  }

  spawn(x, y, color, size) {
    if (this.debris.length >= C.debris.max) return;
    this.debris.push({
      x,
      y,
      vx: (Math.random() - 0.5) * C.debris.spreadX,
      vy: -C.debris.lift * Math.random(),
      size,
      color,
      life: C.debris.lifeMs,
    });
  }

  draw(dt, now, clouds, reduced) {
    const g = this.g;
    g.clear();
    const v = this.scene.cameras.main.worldView;
    const visible = this.started && this.y - C.jag - C.px * 3 < v.bottom;

    if (visible) {
      const step = C.block;
      const left = Math.floor((v.x - step) / step) * step;
      const right = v.right + step;
      const bottom = v.bottom + C.px * 4;
      // Leere unter der Front
      if (this.y < bottom) g.fillStyle(C.voidColor, C.voidAlpha).fillRect(left, this.y, right - left, bottom - this.y);
      for (let x = left; x < right; x += step) {
        const off = this.jag(Math.floor(x / step), now);
        const ey = this.y - off;
        g.fillStyle(C.voidColor, C.voidAlpha).fillRect(x, ey, step, off);
        g.fillStyle(C.edgeColor, 1).fillRect(x, ey - C.px, step, C.px);
        g.fillStyle(C.edgeColor, 0.4).fillRect(x, ey - C.px * 2, step, C.px);
        g.fillStyle(C.edgeColor, 0.15).fillRect(x, ey - C.px * 4, step, C.px * 2);
      }

      // Neue Brocken an der Kante, mehr bei Wolken, die gerade zerbrechen
      const rate = C.debris.perSecond * (reduced ? 0.3 : 1);
      this.spawnCarry += rate * dt;
      while (this.spawnCarry >= 1) {
        this.spawnCarry -= 1;
        const x = v.x + Math.random() * v.width;
        const color = Math.random() < 0.5 ? C.edgeColor : C.debrisColor;
        this.spawn(x, this.y - this.jag(Math.floor(x / step), now), color, C.px * (1 + Math.floor(Math.random() * 2)));
      }
      for (const c of clouds) {
        if (c.surface < this.y + 60 && c.surface > this.y - 80 && Math.random() < C.debris.cloudChance * (reduced ? 0.3 : 1)) {
          this.spawn(c.left + Math.random() * c.cloudW, c.surface + Math.random() * 40, C.cloudDebrisColor, C.px * 2);
        }
      }
    }

    // Brocken fallen und verblassen
    const ms = dt * 1000;
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= ms;
      if (d.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }
      d.vy += C.debris.gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      g.fillStyle(d.color, Math.min(1, d.life / 300)).fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
    }
  }
}
