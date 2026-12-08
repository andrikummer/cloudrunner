import { gameConfig } from '../config/gameConfig.js';
import { caught, danger, stepFront } from './collapseLogic.js';

const C = gameConfig.collapse;

// Zerfall: Hinter Nimbus bricht die Welt zusammen. Eine dunkle Front mit gezackter
// Neon-Kante rückt von links nach, an der Kante fallen Pixel-Brocken und Wolkenstücke in die Tiefe.
// Gezeichnet mit einer Graphics-Ebene in Weltkoordinaten (keine eigene Grafikdatei nötig).
export class CollapseFront {
  constructor(scene, levelNum, startX) {
    this.scene = scene;
    this.cfg = { ...C.levels[levelNum] };
    this.g = scene.add.graphics().setDepth(C.depth);
    this.debris = [];
    this.spawnCarry = 0;
    this.started = false;
    this.startAt = Infinity;
    this.x = startX - this.cfg.maxGap;
    this.onStart = null;
  }

  /** Startphase vorbei: der Zerfall beginnt nach startDelayMs */
  arm(now) {
    this.startAt = now + this.cfg.startDelayMs;
  }

  /** Nach einem Neustart am Checkpoint: Front wieder auf maximalen Abstand */
  reset(playerX) {
    this.x = playerX - this.cfg.maxGap;
    this.debris.length = 0;
  }

  danger(playerX) {
    return this.started ? danger(this.x, playerX, this.cfg, C.bodyHalf) : 0;
  }

  /**
   * Bewegt die Front und zeichnet sie.
   * @returns true, wenn die Front Nimbus erreicht hat
   */
  update(dt, now, playerX, sectionSpeed, active, clouds, reduced) {
    if (active && now >= this.startAt) {
      if (!this.started) {
        this.started = true;
        this.x = Math.max(this.x, playerX - this.cfg.maxGap);
        this.onStart?.();
      }
      this.x = stepFront(this.x, { dt, playerX, sectionSpeed, cfg: this.cfg });
    }
    this.draw(dt, now, clouds, reduced);
    return active && this.started && caught(this.x, playerX, C.bodyHalf);
  }

  /** Gezackte Kante: Versatz pro Zeile, flackert stufenweise (Pixel-Look) */
  jag(row, now) {
    const t = Math.floor(now / C.flickerMs + (row % 3) * 0.37);
    const n = Math.sin(row * 12.9898 + t * 78.233) * 43758.5453;
    const f = n - Math.floor(n);
    return Math.round((f * C.jag) / C.px) * C.px;
  }

  spawn(x, y, color, size) {
    if (this.debris.length >= C.debris.max) return;
    this.debris.push({
      x,
      y,
      vx: -C.debris.spreadX * Math.random(),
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
    const visible = this.started && this.x + C.jag + C.px * 3 > v.x;

    if (visible) {
      const step = C.block;
      const top = Math.floor((v.y - step) / step) * step;
      const bottom = v.bottom + step;
      const left = v.x - C.px * 4;
      // Leere hinter der Front
      if (this.x > left) g.fillStyle(C.voidColor, C.voidAlpha).fillRect(left, top, this.x - left, bottom - top);
      for (let y = top; y < bottom; y += step) {
        const off = this.jag(Math.floor(y / step), now);
        const ex = this.x + off;
        g.fillStyle(C.voidColor, C.voidAlpha).fillRect(this.x, y, off, step);
        g.fillStyle(C.edgeColor, 1).fillRect(ex, y, C.px, step);
        g.fillStyle(C.edgeColor, 0.4).fillRect(ex + C.px, y, C.px, step);
        g.fillStyle(C.edgeColor, 0.15).fillRect(ex + C.px * 2, y, C.px * 2, step);
      }

      // Neue Brocken an der Kante, mehr bei Wolken, die gerade zerbrechen
      const rate = C.debris.perSecond * (reduced ? 0.3 : 1);
      this.spawnCarry += rate * dt;
      while (this.spawnCarry >= 1) {
        this.spawnCarry -= 1;
        const y = v.y + Math.random() * v.height;
        const color = Math.random() < 0.5 ? C.edgeColor : C.debrisColor;
        this.spawn(this.x + this.jag(Math.floor(y / step), now), y, color, C.px * (1 + Math.floor(Math.random() * 2)));
      }
      for (const c of clouds) {
        if (c.left < this.x && c.right > this.x - C.px * 4 && Math.random() < C.debris.cloudChance * (reduced ? 0.3 : 1)) {
          this.spawn(this.x - Math.random() * C.px * 4, c.surface + Math.random() * 40, C.cloudDebrisColor, C.px * 2);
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
