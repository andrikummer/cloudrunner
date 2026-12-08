// Reine Logik des Zerfalls (ohne Phaser, testbar).
// Der Zerfall ist eine senkrechte Front, die von links nachrückt. Sie läuft mit einem Anteil
// des aktuellen Level-Tempos und bleibt nie weiter als maxGap hinter Nimbus zurück.
// Wer stehen bleibt, wird also spätestens nach maxGap / Tempo Sekunden eingeholt.

/** Tempo der Front in px/s an einer Stelle mit Level-Tempo sectionSpeed */
export function frontSpeed(sectionSpeed, cfg) {
  return sectionSpeed * cfg.speedFactor;
}

/** Neue Position der Front nach dt Sekunden */
export function stepFront(frontX, { dt, playerX, sectionSpeed, cfg }) {
  const moved = frontX + frontSpeed(sectionSpeed, cfg) * dt;
  return Math.max(moved, playerX - cfg.maxGap);
}

/** Hat die Front Nimbus erreicht? */
export function caught(frontX, playerX, bodyHalf) {
  return playerX - bodyHalf <= frontX;
}

/** Gefahr 0 (weit weg) bis 1 (gleich eingeholt), für die Warnung im HUD */
export function danger(frontX, playerX, cfg, bodyHalf) {
  const gap = playerX - bodyHalf - frontX;
  const t = 1 - gap / Math.max(1, cfg.warnGap);
  return Math.min(1, Math.max(0, t));
}

/** Sekunden bis zum Einholen, wenn Nimbus ab maximalem Abstand stehen bleibt */
export function standstillSeconds(sectionSpeed, cfg, bodyHalf) {
  return (cfg.maxGap - bodyHalf) / frontSpeed(sectionSpeed, cfg);
}
