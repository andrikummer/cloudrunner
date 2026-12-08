import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';

// Tutorial in Level 1: drei Hinweise an festen Stellen, die nach erfolgreicher
// Ausführung verschwinden. Beim Perfect-Hinweis läuft die erste Landung in Zeitlupe.
export class Tutorial {
  constructor(game, entries, touch) {
    this.game = game;
    this.touch = touch;
    this.items = entries.map((e) => ({ ...e, state: 'pending' }));
    this.current = null;
    this.slowMoDone = false;
  }

  text(id) {
    // Touch-Variante (z. B. flowTouch), falls vorhanden
    return (this.touch && de.tutorial[`${id}Touch`]) || de.tutorial[id];
  }

  item(id) {
    return this.items.find((i) => i.id === id);
  }

  show(item) {
    if (this.current && this.current !== item) {
      // beim direkten Wechsel keine wartenden Hinweise dazwischenschieben
      this.switching = true;
      this.complete(this.current.id);
      this.switching = false;
    }
    item.state = 'shown';
    this.current = item;
    this.game.hud?.showHint(this.text(item.id));
  }

  complete(id) {
    const item = this.item(id);
    if (!item || item.state === 'done') return;
    item.state = 'done';
    if (this.current === item) {
      this.current = null;
      this.game.hud?.hideHint();
      const next = this.items.find((i) => i.state === 'queued');
      if (next && !this.switching) {
        this.show(next);
        next.shownAt = this.game.now;
      }
    }
  }

  /** Hinweis, der nicht an einer Stelle, sondern durch ein Ereignis erscheint (z. B. Zerfall) */
  trigger(id, now) {
    const item = this.item(id);
    if (!item || item.state !== 'pending') return;
    // Eine laufende Anleitung (z. B. Springen) nicht verdrängen: danach zeigen
    if (this.current && !this.current.info) {
      item.state = 'queued';
      return;
    }
    this.show(item);
    item.shownAt = now;
  }

  update(player, flow, now) {
    for (const item of this.items) {
      if (item.state !== 'pending' || item.manual || player.y > item.y + 2) continue;
      // Flow-Hinweis erst, wenn die Leiste voll ist
      if (item.id === 'flow' && !flow.full) continue;
      this.show(item);
      item.shownAt = now;
    }
    // Info-Hinweise verschwinden nach kurzer Zeit von selbst
    const c = this.current;
    if (c && c.info && now - c.shownAt > gameConfig.hintMs) this.complete(c.id);
  }

  onJump(rating) {
    this.complete('jump');
    if (rating === 'perfect') this.complete('perfect');
  }

  /** Erste Landung nach dem Perfect-Hinweis: Zeitlupe */
  onLand() {
    const p = this.item('perfect');
    if (p && p.state === 'shown' && !this.slowMoDone) {
      this.slowMoDone = true;
      this.game.slowMotion(gameConfig.timing.tutorialSlowMoScale, gameConfig.timing.tutorialSlowMoMs);
    }
  }

  onSlam() {
    this.complete('slam');
  }

  onFlow() {
    this.complete('flow');
    // wer Flow schon vor dem Hinweis nutzt, braucht ihn nicht mehr
    const f = this.item('flow');
    if (f && f.state === 'pending') f.state = 'done';
  }
}
