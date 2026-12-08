import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';

const SIZE = 1080;
const UI = gameConfig.ui;
const FONT = gameConfig.font.family;

function star(ctx, x, y, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#FFD23F' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = filled ? UI.inkCss : 'rgba(255,255,255,0.45)';
  ctx.stroke();
}

function outlinedText(ctx, text, x, y, size, color, stroke = 10) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke;
  ctx.strokeStyle = UI.inkCss;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/**
 * Ergebnisbild 1080 × 1080 mit Gesamtpunkten und Sternen pro Level.
 * data: { total, levels: [{ name, stars }] }
 */
export function createResultImage(scene, data) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Hintergrund: Sonnenaufgang, auf das Quadrat zugeschnitten
  const bg = scene.textures.get('finale_bg').getSourceImage();
  const scale = SIZE / bg.height;
  ctx.drawImage(bg, (SIZE - bg.width * scale) / 2, 0, bg.width * scale, SIZE);
  const grad = ctx.createLinearGradient(0, 380, 0, SIZE);
  grad.addColorStop(0, 'rgba(15,27,61,0)');
  grad.addColorStop(0.35, 'rgba(15,27,61,0.75)');
  grad.addColorStop(1, 'rgba(15,27,61,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const logo = scene.textures.get('title_logo').getSourceImage();
  const lw = 760;
  ctx.drawImage(logo, (SIZE - lw) / 2, 50, lw, (lw * logo.height) / logo.width);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, de.finale.claim, SIZE / 2, 350, 58, UI.accentCss, 12);
  outlinedText(ctx, de.finale.total, SIZE / 2, 470, 38, '#ffffff', 8);
  outlinedText(ctx, data.total.toLocaleString('de-CH'), SIZE / 2, 565, 128, '#ffffff', 14);

  data.levels.forEach((l, i) => {
    const y = 720 + i * 100;
    ctx.textAlign = 'left';
    outlinedText(ctx, l.name, 190, y, 46, '#ffffff', 8);
    for (let k = 0; k < 3; k++) star(ctx, 680 + k * 90, y, 34, k < l.stars);
  });
  return canvas;
}

/** Teilen (Smartphone, falls verfügbar) oder als PNG herunterladen */
export function shareResult(scene, canvas, total) {
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], 'cloud-runner-ergebnis.png', { type: 'image/png' });
    const touch = scene.sys.game.device.input.touch;
    if (touch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: de.finale.shareTitle, text: de.finale.shareText(total) });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }, 'image/png');
}
