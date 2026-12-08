// Reine Logik des Zerfalls (ohne Phaser, testbar).
// Der Zerfall ist eine waagrechte Front, die von unten nachsteigt (y wird kleiner). Sie steigt mit
// cfg.speed px/s und bleibt nie mehr als cfg.maxGap unter der Wolke, auf der Nimbus zuletzt stand
// (nicht unter Nimbus in der Luft: ein hoher Sprung oder Aufwind zieht die Front nicht mit).
// Wer stehen bleibt, wird also spätestens nach maxGap / speed Sekunden eingeholt.

/** Neue Höhe der Front nach dt Sekunden. groundY: Oberkante der Wolke, auf der Nimbus zuletzt stand. */
export function stepFront(frontY, { dt, groundY, cfg }) {
  const risen = frontY - cfg.speed * dt;
  return Math.min(risen, groundY + cfg.maxGap);
}

/** Hat die Front Nimbus (Füsse) erreicht? */
export function caught(frontY, playerY) {
  return playerY >= frontY;
}

/** Gefahr 0 (weit weg) bis 1 (gleich eingeholt), für die Warnung im HUD */
export function danger(frontY, playerY, cfg) {
  const gap = frontY - playerY;
  const t = 1 - gap / Math.max(1, cfg.warnGap);
  return Math.min(1, Math.max(0, t));
}

/** Sekunden bis zum Einholen, wenn Nimbus ab maximalem Abstand stehen bleibt */
export function standstillSeconds(cfg) {
  return cfg.maxGap / cfg.speed;
}
