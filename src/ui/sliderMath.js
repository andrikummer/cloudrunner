// Reine Rechnung für Schieberegler (ohne Phaser, testbar)

/** Wert 0 bis 1 an der Stelle px auf einer Leiste ab x0 mit Breite w */
export function sliderValue(px, x0, w) {
  return Math.max(0, Math.min(1, (px - x0) / w));
}

/** Lautstärke begrenzen und auf ganze Prozent runden (stufenlos, aber sauber speicherbar) */
export function clampVolume(v) {
  return Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
}
