import { gameConfig } from '../config/gameConfig.js';
import { Cloud } from '../objects/Cloud.js';

// Verwaltet alle Wolken eines Levels. Nur Wolken im Kamerabereich sind aktiv,
// die Objekte werden pro Textur in einem Pool wiederverwendet.

// Rand um die Kamera, in dem Wolken schon aktiv sind (x und y)
const MARGIN_X = 500;
const MARGIN_Y = 500;

export class CloudField {
  constructor(scene, defs) {
    this.scene = scene;
    this.defs = [...defs].sort((a, b) => a.x - b.x);
    this.active = [];
    this.pool = new Map();
    this.byDef = new Map();
  }

  textureFor(def) {
    return `cloud_${def.type || 'normal'}_${def.size}`;
  }

  obtain(def) {
    const key = this.textureFor(def);
    const list = this.pool.get(key) || [];
    const cloud = list.pop() || new Cloud(this.scene, key);
    cloud.setDepth(0);
    return cloud.spawn(def);
  }

  release(cloud) {
    const key = cloud.texture.key;
    this.byDef.delete(cloud.def);
    cloud.despawn();
    if (!this.pool.has(key)) this.pool.set(key, []);
    this.pool.get(key).push(cloud);
  }

  /** Aktiviert Wolken im Kamerabereich view (Rechteck mit x, y, right, bottom) und aktualisiert sie */
  update(now, view) {
    const from = view.x - MARGIN_X;
    const to = view.right + MARGIN_X;
    const top = view.y - MARGIN_Y;
    const bottom = view.bottom + MARGIN_Y;
    const near = (left, right, y) => right >= from && left <= to && y >= top && y <= bottom;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const c = this.active[i];
      if (!near(c.left, c.right, c.def.y)) {
        this.release(c);
        this.active.splice(i, 1);
      }
    }
    for (const def of this.defs) {
      if (def.x > to) break;
      const w = gameConfig.cloud.sizes[def.size];
      const range = def.move ? def.move.range : 0;
      if (!near(def.x - range, def.x + w + range, def.y) || this.byDef.has(def)) continue;
      const c = this.obtain(def);
      this.byDef.set(def, c);
      this.active.push(c);
    }
    for (const c of this.active) {
      if (c.update(now) === 'dissolved' && this.onDissolve) this.onDissolve(c);
    }
  }

  /** Sturmwolken ab Höhe fromY aufwärts wiederherstellen (Neustart am Checkpoint) */
  resetStorms(fromY) {
    for (const def of this.defs) {
      if (def.type !== 'storm' || def.y > fromY + 1) continue;
      def.stormLandedAt = undefined;
      def.dissolved = false;
    }
    for (const def of this.defs) {
      if (def.type !== 'crumble') continue;
      def.crumbleAt = undefined;
      def.dissolved = false;
    }
  }

  get endX() {
    const last = this.defs[this.defs.length - 1];
    return last ? last.x + gameConfig.cloud.sizes[last.size] : 0;
  }

  /** Letzte Wolke, die links von x beginnt (für den Neustart nach einem Sturz) */
  defBefore(x) {
    let found = this.defs[0];
    for (const def of this.defs) {
      if (def.x > x) break;
      found = def;
    }
    return found;
  }
}
