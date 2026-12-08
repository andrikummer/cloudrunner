import { level1 } from '../levels/level1.js';
import { level2 } from '../levels/level2.js';
import { level3 } from '../levels/level3.js';
import { DEBUG } from './Debug.js';
import { SaveManager } from './SaveManager.js';

// Alle Level. Der Demo-Build (npm run build:demo, VITE_DEMO=1) enthält nur Level 1.
const DEMO = import.meta.env?.VITE_DEMO === '1';
export const LEVELS = DEMO ? { 1: level1 } : { 1: level1, 2: level2, 3: level3 };

/** Beendet alle laufenden Szenen und startet die Zielszene */
export function go(fromScene, key, data) {
  const mgr = fromScene.game.scene;
  for (const s of mgr.getScenes(false)) {
    const k = s.sys.settings.key;
    if (k !== key && (mgr.isActive(k) || mgr.isPaused(k) || mgr.isSleeping(k))) mgr.stop(k);
  }
  if (mgr.isActive(key) || mgr.isPaused(key)) mgr.stop(key);
  mgr.start(key, data);
}

/** Level direkt (neu) starten, ohne Intro-Karte */
export function startLevel(fromScene, level) {
  go(fromScene, 'Game', { level });
}

/** Level mit Intro-Karte starten */
export function introLevel(fromScene, level) {
  go(fromScene, 'LevelIntro', { level });
}

/** Prolog abspielen. next: 1 (danach Level 1) oder 'title' (danach zurück zum Titel) */
export function playStory(fromScene, next = 1) {
  go(fromScene, 'Story', { next });
}

/** Level 1 beim ersten Mal mit Prolog starten, sonst direkt mit Intro-Karte */
export function chooseLevel(fromScene, level) {
  if (level === 1 && !SaveManager.storySeen()) playStory(fromScene, 1);
  else introLevel(fromScene, level);
}

export function toLevelSelect(fromScene, focus) {
  go(fromScene, 'LevelSelect', { focus });
}

export function toTitle(fromScene) {
  go(fromScene, 'Title');
}

export function hasLevel(n) {
  return !!LEVELS[n];
}

/** Im Debug-Modus ist alles offen */
export function isUnlocked(n) {
  return DEBUG || SaveManager.isUnlocked(n);
}
