import { gameConfig } from '../config/gameConfig.js';
import { perfectWindow } from '../systems/TimingSystem.js';
import { textStyle } from './textStyle.js';
import { de } from '../i18n/de.js';

const T = gameConfig.timing;
const BAR = { x: 440, y: 676, w: 400, h: 16, maxMs: 400 };

// Debug-Anzeige (?debug=1): FPS, Wolkenoberkanten, unterer Weltrand,
// mit T die Timing-Fenster als farbige Balken.
export class DebugOverlay {
  constructor(scene) {
    this.scene = scene;
    this.world = scene.add.graphics().setDepth(50);
    this.hud = scene.add.graphics().setScrollFactor(0).setDepth(60);
    this.fps = scene.add.text(1268, 712, '', textStyle(14, { color: '#9be564' })).setOrigin(1, 1).setScrollFactor(0).setDepth(60);
    this.label = scene.add.text(BAR.x, BAR.y - 22, '', textStyle(13, { color: '#ffffff' })).setScrollFactor(0).setDepth(60);
    this.showTiming = false;
    this.lastJumpMs = null;
    scene.input.keyboard.on('keydown-T', () => (this.showTiming = !this.showTiming));
  }

  jumped(ms) {
    this.lastJumpMs = ms;
  }

  update(now, clouds, player, killY, extra = {}) {
    this.fps.setText(`${Math.round(this.scene.game.loop.actualFps)} fps`);
    const g = this.world;
    g.clear();
    g.lineStyle(2, 0x00ffff, 0.9);
    const inset = gameConfig.cloud.edgeInset;
    for (const c of clouds) g.lineBetween(c.left + inset, c.surface, c.right - inset, c.surface);
    const cam = this.scene.cameras.main;
    g.lineStyle(2, 0xff3b3b, 0.8);
    g.lineBetween(cam.scrollX, killY, cam.scrollX + cam.width, killY);
    // Windzonen und Kollisionsflächen der Gewitterwolken
    const colors = { left: 0xff8a5b, right: 0x6ee7a0, up: 0x6fe3ff };
    for (const z of extra.wind || []) {
      const top = z.yTop ?? cam.scrollY;
      const bottom = z.yBottom ?? cam.scrollY + cam.height;
      g.fillStyle(colors[z.dir], 0.12).fillRect(z.x, top, z.w, bottom - top);
    }
    const H = gameConfig.hazard;
    for (const h of extra.hazards || []) {
      if (!h.visible) continue;
      g.lineStyle(2, 0xff3b3b, 1).strokeEllipse(h.x, h.y + H.bodyOffsetY, H.rx * 2, H.ry * 2);
      g.lineStyle(2, h.boltOn ? 0xff3b3b : 0x884444, 1).strokeRect(h.x - H.bolt.halfWidth, h.y + H.bolt.top, H.bolt.halfWidth * 2, H.bolt.bottom - H.bolt.top);
    }

    const h = this.hud;
    h.clear();
    this.label.setVisible(this.showTiming);
    if (!this.showTiming) return;
    const px = (ms) => BAR.x + (Math.min(ms, BAR.maxMs) / BAR.maxMs) * BAR.w;
    const win = perfectWindow(T, player.lastCloud?.timingOverrides);
    h.fillStyle(0x333a66, 0.9).fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
    h.fillStyle(0x9be564, 1).fillRect(BAR.x, BAR.y, px(T.goodUntilMs) - BAR.x, BAR.h);
    h.fillStyle(0xffd23f, 1).fillRect(px(win.from), BAR.y, px(win.to) - px(win.from), BAR.h);
    h.lineStyle(2, 0xffffff, 1).lineBetween(px(T.lowPointMs), BAR.y - 4, px(T.lowPointMs), BAR.y + BAR.h + 4);
    const since = now - player.landedAt;
    if (player.ground && since <= BAR.maxMs) {
      h.fillStyle(0xff5a1f, 1).fillTriangle(px(since) - 6, BAR.y - 10, px(since) + 6, BAR.y - 10, px(since), BAR.y);
    }
    if (this.lastJumpMs !== null && this.lastJumpMs <= BAR.maxMs) {
      h.fillStyle(0xffffff, 1).fillRect(px(this.lastJumpMs) - 1.5, BAR.y, 3, BAR.h);
    }
    const last = this.lastJumpMs === null ? null : Math.round(this.lastJumpMs);
    this.label.setText(de.debug.timing(win.from, win.to, T.lowPointMs, last));
  }
}
