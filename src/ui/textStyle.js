// Einheitliche Textstile für Phaser-Texte
import { gameConfig } from '../config/gameConfig.js';

const { font } = gameConfig;

export function textStyle(size = 24, { color = font.colorLight, weight = '700', align = 'left', stroke = null, strokeThickness = 0 } = {}) {
  const style = {
    fontFamily: font.family,
    fontSize: `${size}px`,
    fontStyle: weight,
    color,
    align,
  };
  if (stroke) {
    style.stroke = stroke;
    style.strokeThickness = strokeThickness || Math.round(size / 6);
  }
  return style;
}
