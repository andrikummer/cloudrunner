import { SaveManager } from './SaveManager.js';

// Reduzierte Bewegung: Systemeinstellung oder Einstellung im Spiel
export function reducedMotion() {
  let system = false;
  try {
    system = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    /* matchMedia fehlt */
  }
  return system || !!SaveManager.getSettings().reducedMotion;
}
