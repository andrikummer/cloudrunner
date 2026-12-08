// Speichert Einstellungen, Bestwerte und freigeschaltete Level in localStorage.
// Jeder Zugriff ist abgesichert: ohne Speicher läuft das Spiel mit Standardwerten weiter.

import { gameConfig } from '../config/gameConfig.js';

const KEY = gameConfig.storageKey;

function emptyState() {
  return {
    settings: { ...gameConfig.settingsDefaults },
    // freigeschaltete Schuhe und der getragene
    shoes: ['monster'],
    shoe: 'monster',
    // Prolog vor Level 1 schon gesehen (oder übersprungen)
    storySeen: false,
    levels: {
      1: { unlocked: true, best: 0, stars: 0, elements: [] },
      2: { unlocked: false, best: 0, stars: 0, elements: [] },
      3: { unlocked: false, best: 0, stars: 0, elements: [] },
    },
  };
}

let state = null;

function load() {
  if (state) return state;
  state = emptyState();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state.settings = { ...state.settings, ...(saved.settings || {}) };
      for (const n of [1, 2, 3]) state.levels[n] = { ...state.levels[n], ...((saved.levels || {})[n] || {}) };
      if (Array.isArray(saved.shoes)) state.shoes = [...new Set(['monster', ...saved.shoes])];
      if (state.shoes.includes(saved.shoe)) state.shoe = saved.shoe;
      state.storySeen = saved.storySeen === true;
    }
  } catch {
    /* kein Speicher verfügbar oder beschädigt: Standardwerte */
  }
  return state;
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Speicher voll oder gesperrt (z. B. privater Modus) */
  }
}

export const SaveManager = {
  getSettings() {
    return load().settings;
  },

  setSetting(name, value) {
    load().settings[name] = value;
    persist();
  },

  getLevel(n) {
    return load().levels[n];
  },

  isUnlocked(n) {
    return !!load().levels[n]?.unlocked;
  },

  // Ergebnis eines Laufs eintragen; gibt true zurück, wenn es ein neuer Bestwert ist
  recordResult(n, { score, stars, elements = [] }) {
    const lvl = load().levels[n];
    const isBest = score > lvl.best;
    lvl.best = Math.max(lvl.best, score);
    lvl.stars = Math.max(lvl.stars, stars);
    lvl.elements = [...new Set([...lvl.elements, ...elements])];
    if (state.levels[n + 1]) state.levels[n + 1].unlocked = true;
    persist();
    return isBest;
  },

  shoes() {
    return load().shoes;
  },

  /** Neuen Schuh freischalten; true, wenn er neu ist */
  unlockShoe(key) {
    const s = load();
    if (s.shoes.includes(key)) return false;
    s.shoes.push(key);
    persist();
    return true;
  },

  currentShoe() {
    return load().shoe;
  },

  setShoe(key) {
    const s = load();
    if (!s.shoes.includes(key)) return;
    s.shoe = key;
    persist();
  },

  storySeen() {
    return !!load().storySeen;
  },

  setStorySeen() {
    load().storySeen = true;
    persist();
  },

  totalHighscore() {
    const l = load().levels;
    return l[1].best + l[2].best + l[3].best;
  },

  reset() {
    state = emptyState();
    persist();
  },
};

export default SaveManager;
