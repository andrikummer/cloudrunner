import { gameConfig } from '../config/gameConfig.js';
import { Cloud } from '../objects/Cloud.js';

// Verwaltet alle Wolken eines Levels. Nur Wolken im Kamerabereich sind aktiv,
// die Objekte werden pro Textur in einem Pool wiederverwendet.

const SPAWN_AHEAD = 500;
const DESPAWN_BEHIND = 300;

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

  /** Aktiviert Wolken im Bereich [viewLeft, viewRight] und aktualisiert sie */
  update(now, viewLeft, viewRight) {
    const from = viewLeft - DESPAWN_BEHIND;
    const to = viewRight + SPAWN_AHEAD;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const c = this.active[i];
      if (c.right < from || c.left > to) {
        this.release(c);
        this.active.splice(i, 1);
      }
    }
    for (const def of this.defs) {
      if (def.x > to) break;
      const w = gameConfig.cloud.sizes[def.size];
      if (def.x + w < from || this.byDef.has(def)) continue;
      const c = this.obtain(def);
      this.byDef.set(def, c);
      this.active.push(c);
    }
    for (const c of this.active) {
      if (c.update(now) === 'dissolved' && this.onDissolve) this.onDissolve(c);
    }
  }

  /** Sturmwolken ab x wiederherstellen (Neustart am Checkpoint) */
  resetStorms(fromX) {
    for (const def of this.defs) {
      if (def.type !== 'storm' || def.x + gameConfig.cloud.sizes[def.size] < fromX) continue;
      def.stormLandedAt = undefined;
      def.dissolved = false;
    }
    for (const def of this.defs) {
      if (def.type !== 'crumble') continue;
      def.crumbleAt = undefined;
      def.dissolved = false;
    }
  }

  /** Unterer Weltrand an Position x: tiefste Wolke in der Nähe plus Abstand */
  killY(x) {
    const { killMargin, killLookaround } = gameConfig.camera;
    let lowest = -Infinity;
    for (const def of this.defs) {
      if (def.x > x + killLookaround) break;
      if (def.x + gameConfig.cloud.sizes[def.size] < x - killLookaround) continue;
      lowest = Math.max(lowest, def.y + (def.move?.axis === 'y' ? def.move.range : 0));
    }
    return (lowest === -Infinity ? 0 : lowest) + killMargin;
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
