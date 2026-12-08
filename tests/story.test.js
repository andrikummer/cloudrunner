import { describe, expect, it } from 'vitest';
import { gameConfig } from '../src/config/gameConfig.js';
import { de } from '../src/i18n/de.js';

const ST = gameConfig.story;
const ORDER = ['city', 'runners', 'drone', 'shoes', 'collapse'];

// Alle Texte des Prologs als flache Liste
function texts(obj) {
  return Object.values(obj).flatMap((v) => (typeof v === 'string' ? [v] : texts(v)));
}

describe('Prolog (Cutscene vor Level 1)', () => {
  it('hat zu jedem Bild Werte und einen Untertitel', () => {
    for (const name of ORDER) {
      expect(ST.shots[name], name).toBeDefined();
      expect(de.story[name]?.caption, name).toBeTruthy();
    }
  });

  it('bleibt kurz: höchstens 45 Sekunden', () => {
    const total = ORDER.reduce((sum, n) => sum + ST.shots[n].ms, 0);
    expect(total).toBeLessThanOrEqual(45000);
  });

  it('alle Zeitpunkte liegen innerhalb ihres Bildes', () => {
    for (const name of ORDER) {
      const { ms, cues } = ST.shots[name];
      for (const [cue, t] of Object.entries(cues)) {
        expect(t, `${name}.${cue}`).toBeGreaterThanOrEqual(0);
        expect(t, `${name}.${cue}`).toBeLessThan(ms);
      }
    }
  });

  it('Sprechblasen sind fertig getippt, bevor das Bild wechselt', () => {
    const bubbles = { city: ['say'], runners: ['think', 'say'], drone: ['drone', 'ouch'], shoes: ['say'], collapse: ['say'] };
    for (const [name, keys] of Object.entries(bubbles)) {
      for (const k of keys) {
        const end = ST.shots[name].cues[k] + de.story[name][k].length * ST.typeMs;
        expect(end, `${name}.${k}`).toBeLessThan(ST.shots[name].ms);
      }
    }
  });

  it('Texte folgen den Regeln: ss statt ß, keine langen Gedankenstriche, keine Emojis', () => {
    for (const t of texts(de.story)) {
      expect(t).not.toMatch(/ß/);
      expect(t).not.toMatch(/[—–]/);
      expect(t).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
