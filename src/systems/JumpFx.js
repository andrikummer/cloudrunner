import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { textStyle } from '../ui/textStyle.js';
import { reducedMotion } from './Motion.js';

const F = gameConfig.fx;
const UI = gameConfig.ui;

// Sichtbares Feedback: Partikel, Lichtring, Nachbilder, Texte «Perfect» und «Good», Kamera.
export class JumpFx {
  constructor(scene) {
    this.scene = scene;
    this.reduced = reducedMotion();
    this.particles = scene.add
      .particles(0, 0, 'particle_spark', {
        emitting: false,
        lifespan: { min: 400, max: 800 },
        speed: { min: 180, max: 520 },
        angle: { min: 190, max: 350 },
        gravityY: 700,
        scale: { start: 2.6, end: 0 },
        alpha: { start: 1, end: 0 },
        tint: [UI.accent, UI.perfectColor, 0xffffff],
        blendMode: 'ADD',
      })
      .setDepth(12);
    this.puffs = scene.add
      .particles(0, 0, 'particle_spark', {
        emitting: false,
        lifespan: 420,
        speedX: { min: -160, max: 160 },
        speedY: { min: -70, max: -10 },
        scale: { start: 2.2, end: 0.3 },
        alpha: { start: 0.7, end: 0 },
      })
      .setDepth(9);
    this.ring = scene.add.graphics().setDepth(11);
    this.popups = [0, 1, 2].map(() =>
      scene.add.text(0, 0, '', textStyle(F.popupSize, { stroke: UI.inkCss, strokeThickness: 10 })).setOrigin(0.5).setDepth(20).setVisible(false),
    );
    this.popupIndex = 0;
    this.ghosts = Array.from({ length: F.trailCount }, () => scene.add.image(0, 0, 'nimbus_fall').setDepth(9).setVisible(false));
    this.ghostIndex = 0;
    this.trailUntil = -Infinity;
    this.nextGhostAt = 0;
    this.trailColor = UI.perfectColor;
    this.trailInterval = F.trailIntervalMs;
  }

  /** Nachbild-Spur für eine bestimmte Zeit (Perfect, Flow) */
  startTrail(now, ms, color, interval = F.trailIntervalMs) {
    if (now + ms > this.trailUntil) this.trailUntil = now + ms;
    this.trailColor = color;
    this.trailInterval = interval;
    if (this.nextGhostAt > now + interval) this.nextGhostAt = now;
  }

  count(n) {
    return Math.max(1, Math.round(this.reduced ? n * F.reducedParticleFactor : n));
  }

  land(x, y) {
    this.puffs.explode(this.count(F.landParticles), x, y);
  }

  perfect(player, now, streak = 1) {
    const { x, y } = player;
    this.particles.explode(this.count(F.perfectParticles), x, y);
    this.lightRing(x, y);
    this.popup(player, streak > 1 ? de.hud.perfectStreak(streak) : de.hud.perfect, '#FFD23F', Math.min(1.15 + (streak - 1) * 0.05, 1.4));
    player.setTintFill(0xffffff);
    this.scene.time.delayedCall(F.flashMs, () => player.clearTint());
    this.startTrail(now, F.trailMs, UI.perfectColor);
    this.nextGhostAt = now;
    if (!this.reduced) {
      // Zoom-Puls immer von 1 aus, damit sich schnelle Folgen nicht aufsummieren
      const cam = this.scene.cameras.main;
      this.scene.tweens.killTweensOf(cam);
      cam.setZoom(1);
      this.scene.tweens.add({ targets: cam, zoom: F.perfectZoom, duration: F.perfectZoomMs / 2, yoyo: true, ease: 'Sine.InOut', onComplete: () => cam.setZoom(1) });
    }
  }

  good(player) {
    this.particles.explode(this.count(F.goodParticles), player.x, player.y);
    this.popup(player, de.hud.good, '#9BE564', 0.8);
  }

  hurt() {
    if (this.reduced) return;
    this.scene.cameras.main.shake(F.shakeMs, F.shakeIntensity);
  }

  lightRing(x, y) {
    const g = this.ring;
    const state = { p: 0 };
    this.scene.tweens.add({
      targets: state,
      p: 1,
      duration: F.perfectRingMs,
      ease: 'Cubic.Out',
      onUpdate: () => {
        g.clear();
        const q = 1 - state.p;
        const r = 30 + state.p * F.perfectRingRadius;
        g.fillStyle(UI.perfectColor, 0.25 * q);
        g.fillEllipse(x, y, r * 2, r * 2 * gameConfig.ring.flatten);
        g.lineStyle(14 * q + 2, UI.perfectColor, q);
        g.strokeEllipse(x, y, r * 2, r * 2 * gameConfig.ring.flatten);
        g.lineStyle(6 * q + 1, 0xffffff, 0.9 * q);
        g.strokeCircle(x, y - 50, r * 0.75);
      },
      onComplete: () => g.clear(),
    });
  }

  // Text erscheint über Nimbus und begleitet die Figur kurz
  popup(player, text, color, scale) {
    // Nur ein Text gleichzeitig: ältere sofort ausblenden
    for (const old of this.popups) {
      this.scene.tweens.killTweensOf(old);
      old.setVisible(false);
    }
    const t = this.popups[this.popupIndex++ % this.popups.length];
    t.follow = player;
    t.rise = 0;
    t.setText(text).setColor(color).setScale(scale * 0.4).setAlpha(1).setVisible(true);
    this.scene.tweens.add({ targets: t, scale, duration: 180, ease: 'Back.Out' });
    this.scene.tweens.add({
      targets: t,
      rise: F.popupRise,
      alpha: 0,
      delay: F.popupMs * 0.45,
      duration: F.popupMs * 0.55,
      ease: 'Quad.In',
      onComplete: () => t.setVisible(false),
    });
    this.placePopup(t);
  }

  placePopup(t) {
    const p = t.follow;
    t.setPosition(p.x, p.y - p.displayHeight - F.popupOffset - t.rise);
  }

  update(now, player) {
    for (const t of this.popups) if (t.visible) this.placePopup(t);
    // Nachbilder beim Perfect-Sprung
    if (now < this.trailUntil && now >= this.nextGhostAt) {
      this.nextGhostAt = now + this.trailInterval;
      const g = this.ghosts[this.ghostIndex++ % this.ghosts.length];
      this.scene.tweens.killTweensOf(g);
      g.setTexture(player.texture.key, player.frame.name)
        .setOrigin(player.originX, player.originY)
        .setFlipX(player.flipX)
        .setPosition(player.x, player.y)
        .setScale(player.scaleX, player.scaleY)
        .setTintFill(this.trailColor)
        .setAlpha(0.55)
        .setVisible(true);
      this.scene.tweens.add({ targets: g, alpha: 0, duration: F.trailFadeMs, onComplete: () => g.setVisible(false) });
    }
  }
}
