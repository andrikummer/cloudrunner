import { gameConfig } from '../config/gameConfig.js';
import { Collectible } from '../objects/Collectible.js';

const MARGIN = 400;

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
  update(now, view, player) {
    const from = view.x - MARGIN;
    const to = view.right + MARGIN;
    const top = view.y - MARGIN;
    const bottom = view.bottom + MARGIN;
    const outside = (x, y) => x < from || x > to || y < top || y > bottom;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const o = this.active[i];
      if (!o.collecting && outside(o.def.x, o.def.y)) {
        this.release(o);
        this.active.splice(i, 1);
      }
    }
    for (const def of this.defs) {
      if (def.x > to) break;
      if (outside(def.x, def.y) || def.collected || this.byDef.has(def)) continue;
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
