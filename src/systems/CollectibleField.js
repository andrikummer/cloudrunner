import { gameConfig } from '../config/gameConfig.js';
import { Collectible } from '../objects/Collectible.js';

const SPAWN_AHEAD = 400;
const DESPAWN_BEHIND = 200;

// Verwaltet die Sammelobjekte eines Levels: nur im Kamerabereich aktiv, gepoolt pro Art.
// defs: [{ x, y, kind, id? }]. Eingesammelte bleiben eingesammelt (auch nach einem Sturz).
export class CollectibleField {
  constructor(scene, defs) {
    this.scene = scene;
    this.defs = [...defs].sort((a, b) => a.x - b.x);
    for (const d of this.defs) d.collected = false;
    this.active = [];
    this.pool = { feather: [], element: [], shoe: [], pickup: [] };
    this.byDef = new Map();
  }

  count(kind) {
    return this.defs.filter((d) => d.kind === kind).length;
  }

  obtain(def) {
    const obj = this.pool[def.kind].pop() || new Collectible(this.scene, def.kind);
    return obj.spawn(def);
  }

  release(obj) {
    this.byDef.delete(obj.def);
    obj.despawn();
    this.pool[obj.kind].push(obj);
  }

  /** Ein Objekt direkt einsammeln (ohne Berührung), z. B. den Schuhkarton beim Vorbeilaufen */
  collectDef(def) {
    def.collected = true;
    const o = this.byDef.get(def);
    if (!o) return;
    o.collect(() => {
      const i = this.active.indexOf(o);
      if (i >= 0) this.active.splice(i, 1);
      this.release(o);
    });
  }

  /** Gibt die in diesem Schritt eingesammelten Objekte zurück: [{ def, x, y }] */
  update(now, viewLeft, viewRight, player) {
    const from = viewLeft - DESPAWN_BEHIND;
    const to = viewRight + SPAWN_AHEAD;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const o = this.active[i];
      if (!o.collecting && (o.x < from || o.x > to)) {
        this.release(o);
        this.active.splice(i, 1);
      }
    }
    for (const def of this.defs) {
      if (def.x > to) break;
      if (def.x < from || def.collected || this.byDef.has(def)) continue;
      const o = this.obtain(def);
      this.byDef.set(def, o);
      this.active.push(o);
    }

    const got = [];
    const body = gameConfig.player.body;
    for (const o of this.active) {
      o.update(now);
      if (o.collecting || !player || !o.touches(player.x, player.y, body)) continue;
      o.def.collected = true;
      got.push({ def: o.def, x: o.x, y: o.y });
      o.collect(() => {
        const i = this.active.indexOf(o);
        if (i >= 0) this.active.splice(i, 1);
        this.release(o);
      });
    }
    return got;
  }
}
