import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { AudioManager } from '../systems/AudioManager.js';
import { fallbackOnError, queueLevelLayers, releaseOtherLayers } from '../systems/AssetLoader.js';
import { CollapseFront } from '../systems/CollapseFront.js';
import { reducedMotion } from '../systems/Motion.js';
import { introLevel, toTitle } from '../systems/Nav.js';
import { nimbusOrigin } from '../systems/animations.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Button } from '../ui/Button.js';
import { textStyle } from '../ui/textStyle.js';

const ST = gameConfig.story;
const UI = gameConfig.ui;
const T = de.story;
const ORDER = ['city', 'runners', 'drone', 'shoes', 'collapse'];
// Methode pro Bild (eigene Namen, damit sie nicht mit Eigenschaften wie this.drone kollidieren)
const SHOT_FN = { city: 'shotCity', runners: 'shotRunners', drone: 'shotDrone', shoes: 'shotShoes', collapse: 'shotCollapse' };
const MONSTER_TINT = gameConfig.shoes.monster.tint;
const SURFACE = gameConfig.cloud.surfaceOffset;

// Prolog vor Level 1: Wie Cloudi über Zürich zu Beinen, Schuhen von On und dem Aufstieg
// bis zum Sonnenaufgang kommt. Fünf Bilder mit Sprechblasen; Tippen springt weiter,
// «Überspringen» oder Escape beendet den Prolog. Alles aus vorhandenen Assets gebaut,
// neu ist nur die Lieferdrohne (story_drone).
export class StoryScene extends Phaser.Scene {
  constructor() {
    super('Story');
  }

  preload() {
    fallbackOnError(this);
    queueLevelLayers(this, 1);
  }

  create(data) {
    this.next = data?.next ?? 1;
    releaseOtherLayers(this, 1);
    this.reduced = reducedMotion();
    // Gilt auch beim Überspringen: der Prolog kommt nur beim ersten Mal von selbst
    SaveManager.setStorySeen();

    this.ending = false;
    this.index = -1;
    this.objs = [];
    this.timers = [];
    this.tw = [];
    this.resetShotState();

    if (!this.anims.exists('story_drone_fly') && this.textures.exists('story_drone')) {
      this.anims.create({ key: 'story_drone_fly', frames: this.anims.generateFrameNumbers('story_drone'), frameRate: ST.drone.fps, repeat: -1 });
    }

    // Kino-Balken mit Untertitel, Hinweis und Knopf zum Überspringen
    const LB = ST.letterbox;
    this.add.rectangle(640, LB / 2, 1280, LB, 0x000000).setDepth(50);
    this.add.rectangle(640, 720 - LB / 2, 1280, LB, 0x000000).setDepth(50);
    this.caption = this.add.text(640, 720 - LB / 2, '', textStyle(24, { weight: '600' })).setOrigin(0.5).setDepth(51);
    this.add.text(24, LB / 2, T.hint, textStyle(16, { color: '#aab4e8', weight: '600' })).setOrigin(0, 0.5).setDepth(51);
    new Button(this, 1160, LB / 2, T.skip, () => this.finish(), { primary: false, width: 200, height: 44, fontSize: 18 }).setDepth(52);

    this.ready = false;
    this.time.delayedCall(ST.inputDelayMs, () => (this.ready = true));
    // Tippen irgendwo (nicht auf den Knopf): nächstes Bild
    this.input.on('pointerup', (_p, over) => {
      if (!over.length) this.advance();
    });
    const kb = this.input.keyboard;
    kb.on('keydown-ESC', () => this.finish());
    for (const k of ['SPACE', 'ENTER', 'RIGHT']) kb.on(`keydown-${k}`, () => this.advance());

    this.events.on('prerender', this.syncCloudi, this);
    this.events.once('shutdown', () => this.events.off('prerender', this.syncCloudi, this));

    this.cameras.main.fadeIn(ST.fadeMs, 0, 0, 0);
    AudioManager.music('music_title');
    this.showShot(0);
  }

  /* ---------------- Ablauf ---------------- */

  advance() {
    if (!this.ready || this.ending) return;
    AudioManager.sfx('sfx_click', { volume: 0.4 });
    this.showShot(this.index + 1);
  }

  showShot(i) {
    this.clearShot();
    if (i >= ORDER.length) {
      this.finish();
      return;
    }
    this.index = i;
    const name = ORDER[i];
    this.setCaption(T[name].caption);
    this[SHOT_FN[name]](ST.shots[name]);
    this.at(ST.shots[name].ms, () => this.showShot(i + 1));
  }

  finish() {
    if (this.ending) return;
    this.ending = true;
    for (const t of this.timers) t.remove(false);
    this.timers = [];
    const cam = this.cameras.main;
    cam.fadeOut(ST.fadeMs, 0, 0, 0);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => (this.next === 'title' ? toTitle(this) : introLevel(this, 1)));
  }

  resetShotState() {
    this.cloudi = null;
    this.shoes = null;
    this.shoesOn = false;
    this.shoesAlpha = 1;
    this.legH = Infinity;
    this.drone = null;
    this.box = null;
    this.boxAttached = false;
    this.towerClouds = null;
    this.front = null;
    this.cloud = null;
  }

  /** Alles vom vorherigen Bild entfernen */
  clearShot() {
    for (const t of this.timers) t.remove(false);
    for (const t of this.tw) t.stop();
    for (const o of this.objs) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.timers = [];
    this.tw = [];
    this.objs = [];
    this.resetShotState();
  }

  at(ms, fn) {
    this.timers.push(this.time.delayedCall(ms, fn));
  }

  tween(cfg) {
    const t = this.tweens.add(cfg);
    this.tw.push(t);
    return t;
  }

  keep(obj) {
    this.objs.push(obj);
    return obj;
  }

  setCaption(text) {
    this.tweens.killTweensOf(this.caption);
    this.caption.setText(text).setAlpha(0);
    this.tweens.add({ targets: this.caption, alpha: 1, duration: 300 });
  }

  shake() {
    if (!this.reduced) this.cameras.main.shake(ST.shakeMs, ST.shakeIntensity);
  }

  /* ---------------- Bausteine ---------------- */

  /** Zürich am Abend: Ebenen von Level 1, die langsam seitwärts ziehen */
  cityBackdrop(step, ms) {
    const pan = this.reduced ? 0 : ST.pan.px;
    this.keep(this.add.image(640, 360, 'bg_l1_sky'));
    for (const [key, f] of [['bg_l1_far', 0.3], ['bg_l1_mid', 0.6], ['bg_l1_near', 1]]) {
      const img = this.keep(this.add.image(-ST.pan.px * step * f, 0, key).setOrigin(0));
      if (pan) this.tween({ targets: img, x: img.x - pan * f, duration: ms, ease: 'Sine.InOut' });
    }
  }

  /** Kleine Wolke unter Cloudi (Bild 3 und 4); gibt die Höhe der Oberfläche zurück */
  smallCloud() {
    const c = ST.cloud;
    this.cloud = this.keep(this.add.image(c.x, c.y, 'cloud_normal_m').setOrigin(0.5, 1).setScale(c.scale).setDepth(15));
    return this.cloudSurface(c.scale);
  }

  cloudSurface(scaleY) {
    return this.cloud.y - (this.cloud.height - SURFACE) * scaleY;
  }

  /**
   * Cloudi als Sprite mit Schuh-Ebene darüber.
   * floating: Ursprung in der Kopfmitte (zum Schweben), sonst bei den Füssen.
   * legs: false zeigt nur den Kopf (Cloudi hat noch keine Beine).
   */
  makeCloudi(x, y, { texture = 'nimbus_fall', frame, floating = false, legs = true } = {}) {
    const s = this.keep(this.add.sprite(x, y, texture, frame).setScale(ST.cloudiScale).setDepth(20));
    const o = nimbusOrigin(this);
    s.setOrigin(o.x, floating ? ST.headCenterY / s.frame.height : o.y);
    this.shoes = this.keep(this.add.image(x, y, `${texture}_shoes`, frame).setTint(MONSTER_TINT).setDepth(21).setVisible(false));
    this.cloudi = s;
    this.legH = legs ? Infinity : ST.headCropH;
    return s;
  }

  /** Beschnitt (ohne Beine) und Schuh-Ebene kurz vor dem Zeichnen abgleichen */
  syncCloudi() {
    const c = this.cloudi;
    if (!c?.active) return;
    if (this.legH < c.frame.height) c.setCrop(0, 0, c.frame.width, this.legH);
    else if (c.isCropped) c.setCrop();
    const L = this.shoes;
    const key = `${c.texture.key}_shoes`;
    const show = this.shoesOn && this.textures.exists(key);
    L.setVisible(show);
    if (!show) return;
    if (L.texture.key !== key || L.frame.name !== c.frame.name) L.setTexture(key, c.frame.name);
    L.setPosition(c.x, c.y)
      .setOrigin(c.originX, c.originY)
      .setScale(c.scaleX, c.scaleY)
      .setRotation(c.rotation)
      .setAlpha(c.alpha * this.shoesAlpha);
  }

  /** Oberkante des Kopfs (Sprite mit Ursprung bei den Füssen) */
  headTop() {
    const c = this.cloudi;
    return c.y - c.originY * c.displayHeight;
  }

  /** Gemütliches Schweben: auf und ab, leicht schief */
  floatIdle(target) {
    if (this.reduced) return;
    const b = ST.bob;
    this.tween({ targets: target, y: target.y + b.px, duration: b.ms, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.tween({ targets: target, rotation: b.tilt, duration: b.ms * 1.7, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  /**
   * Sprech- oder Denkblase. (x, y) ist die Spitze, die Blase sitzt darüber
   * (below: darunter). Text erscheint Buchstabe für Buchstabe.
   */
  bubble(x, y, text, { think = false, below = false, image = null, width = ST.bubbleWidth } = {}) {
    const pad = 18;
    const gap = 22;
    const t = this.add.text(0, 0, text, textStyle(22, { color: UI.inkCss })).setWordWrapWidth(width - pad * 2);
    // Zeilen vorher umbrechen, damit beim Tippen keine Wörter springen
    const wrapped = t.getWrappedText(text).join('\n');
    t.setWordWrapWidth(null).setText(wrapped);
    const imgH = image ? image.displayHeight + 10 : 0;
    const h = t.height + pad * 2 + imgH;
    const top = below ? gap : -h - gap;
    // Blase im Bild halten, Spitze bleibt beim Sprecher
    const absLeft = x - width / 2;
    const shift = Math.max(16 - absLeft, Math.min(0, 1264 - (absLeft + width)));
    const left = -width / 2 + shift;

    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRect(left + 6, top + 6, width, h);
    g.fillStyle(0xffffff, 1).fillRect(left, top, width, h);
    g.lineStyle(4, UI.ink, 1).strokeRect(left, top, width, h);
    const edge = below ? top : top + h;
    if (think) {
      const dir = below ? 1 : -1;
      g.fillStyle(0xffffff, 1).fillRect(-12, dir * 20 - 6, 12, 12);
      g.lineStyle(3, UI.ink, 1).strokeRect(-12, dir * 20 - 6, 12, 12);
      g.fillStyle(0xffffff, 1).fillRect(-3, dir * 6 - 3, 7, 7);
      g.strokeRect(-3, dir * 6 - 3, 7, 7);
    } else {
      g.fillStyle(0xffffff, 1).fillTriangle(-12, edge, 12, edge, 0, 0);
      g.lineStyle(4, UI.ink, 1).lineBetween(-12, edge, 0, 0).lineBetween(12, edge, 0, 0);
    }
    const parts = [g];
    if (image) parts.push(image.setPosition(left + width / 2, top + pad + image.displayHeight / 2));
    t.setPosition(left + pad, top + pad + imgH);
    parts.push(t);
    const box = this.keep(this.add.container(x, y, parts).setDepth(30));

    if (!this.reduced) {
      box.setScale(0.6);
      this.tween({ targets: box, scale: 1, duration: 220, ease: 'Back.Out' });
      t.setText('');
      let i = 0;
      this.timers.push(this.time.addEvent({ delay: ST.typeMs, repeat: wrapped.length - 1, callback: () => t.setText(wrapped.slice(0, ++i)) }));
    }
    AudioManager.sfx('sfx_click', { volume: 0.25, rate: 1.5 });
    return box;
  }

  fadeOutObj(obj) {
    this.tween({ targets: obj, alpha: 0, duration: 180, onComplete: () => obj.setVisible(false) });
  }

  /** Grosse Comic-Schrift, die aufploppt */
  pop(x, y, text, size, color) {
    const t = this.keep(this.add.text(x, y, text, textStyle(size, { color, stroke: UI.inkCss, strokeThickness: Math.round(size / 5) })).setOrigin(0.5).setDepth(31));
    t.setScale(0.3).setRotation(-0.15);
    this.tween({ targets: t, scale: 1, rotation: -0.06, duration: 260, ease: 'Back.Out' });
    return t;
  }

  /* ---------------- Die fünf Bilder ---------------- */

  /** 1: Zürich am Abend, Cloudi treibt gelangweilt über den Dächern */
  shotCity(shot) {
    this.cityBackdrop(0, shot.ms);
    const c = this.makeCloudi(520, 290, { floating: true, legs: false });
    this.floatIdle(c);
    this.at(shot.cues.say, () => this.bubble(c.x + 30, c.y - 90, T.city.say));
  }

  /** 2: Unten laufen Leute mit Wolken an den Sohlen. Cloudi ist empört */
  shotRunners(shot) {
    this.cityBackdrop(1, shot.ms);
    // Läufer:innen als Lichtpunkte am Seeufer, mit leuchtender Spur
    const r = ST.runners;
    const colors = [UI.accent, 0xffffff, UI.flowColor];
    for (let i = 0; i < r.count; i++) {
      const y = Phaser.Math.Between(r.yMin, r.yMax);
      const speed = Phaser.Math.Between(r.speedMin, r.speedMax);
      const dir = i % 2 ? 1 : -1;
      const trail = this.add.rectangle(-dir * 14, 1, 24, 2, colors[i % 3], 0.4);
      const dot = this.add.rectangle(0, 0, 8, 4, colors[i % 3]);
      const x0 = dir > 0 ? -40 : 1320;
      const x1 = dir > 0 ? 1320 : -40;
      const runner = this.keep(this.add.container(Phaser.Math.Between(0, 1280), y, [trail, dot]).setDepth(6));
      const first = (Math.abs(x1 - runner.x) / speed) * 1000;
      this.tween({
        targets: runner,
        x: x1,
        duration: first,
        onComplete: () => {
          runner.x = x0;
          this.tween({ targets: runner, x: x1, duration: (1360 / speed) * 1000, repeat: -1 });
        },
      });
    }
    const c = this.makeCloudi(520, 340, { floating: true, legs: false });
    this.floatIdle(c);
    let think;
    this.at(shot.cues.think, () => {
      const shoe = this.add.image(0, 0, 'shoe_l1').setScale(0.2);
      think = this.bubble(c.x + 40, c.y - 95, T.runners.think, { think: true, image: shoe, width: 340 });
    });
    this.at(shot.cues.say, () => {
      if (think) this.fadeOutObj(think);
      this.bubble(c.x + 30, c.y - 95, T.runners.say);
      this.shake();
      if (!this.reduced) this.tween({ targets: c, scaleX: ST.cloudiScale * 1.15, scaleY: ST.cloudiScale * 0.9, duration: 120, yoyo: true, repeat: 1 });
    });
  }

  /** 3: Die Lieferdrohne, eine Windböe und ein Schuhkarton auf dem Kopf */
  shotDrone(shot) {
    this.cityBackdrop(2, shot.ms);
    const surface = this.smallCloud();
    const c = this.makeCloudi(ST.cloud.x - 30, surface, { legs: false });
    this.floatIdle(c);

    const D = ST.drone;
    this.drone = this.keep(this.add.sprite(1420, D.y, 'story_drone').setScale(D.scale).setDepth(25));
    if (this.anims.exists('story_drone_fly')) this.drone.play('story_drone_fly');
    this.box = this.keep(this.add.image(1420, D.y, 'pickup_shoe').setDepth(24));
    this.boxAttached = true;
    this.tween({ targets: this.drone, x: c.x, duration: D.flyInMs, ease: 'Sine.Out' });
    if (!this.reduced) this.tween({ targets: this.drone, y: D.y + 8, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.at(shot.cues.gust, () => {
      this.setCaption(T.drone.gust);
      AudioManager.sfx('sfx_wind');
      this.keep(
        this.add
          .particles(0, 0, 'particle_leaf', {
            x: 1320,
            y: { min: 120, max: 560 },
            speedX: { min: -1100, max: -700 },
            speedY: { min: -60, max: 60 },
            rotate: { min: 0, max: 360 },
            scale: { min: 1, max: 2 },
            lifespan: 1800,
            frequency: this.reduced ? 90 : 25,
            duration: 900,
          })
          .setDepth(26),
      );
      this.tween({ targets: this.drone, rotation: -D.wobble, x: c.x - 40, duration: 180, yoyo: true, repeat: 2, ease: 'Sine.InOut' });
    });

    this.at(shot.cues.drop, () => {
      this.boxAttached = false;
      const hit = this.headTop() + 20 - this.box.displayHeight / 2;
      this.tween({ targets: this.box, y: hit, rotation: 0.4, duration: ST.boxFallMs, ease: 'Quad.In', onComplete: () => this.bonk(surface) });
      // Drohne steigt erleichtert nach rechts weg
      this.tween({ targets: this.drone, x: c.x + 300, y: D.y - 20, rotation: 0, duration: 700, ease: 'Sine.Out' });
    });

    this.at(shot.cues.drone, () => {
      const said = this.bubble(this.drone.x, this.drone.y + 50, T.drone.drone, { below: true, width: 360 });
      this.tween({ targets: this.drone, x: 1500, y: -120, delay: 1300, duration: 1400, ease: 'Quad.In', onStart: () => this.fadeOutObj(said) });
    });

    this.at(shot.cues.ouch, () => {
      c.setTexture('nimbus_fall');
      this.bubble(c.x + 30, this.headTop() + 10, T.drone.ouch, { width: 300 });
    });
  }

  bonk(surface) {
    AudioManager.sfx('sfx_impact');
    this.shake();
    this.cloudi.setTexture('nimbus_hurt');
    this.pop(this.cloudi.x - 180, this.headTop() + 20, T.drone.bonk, 56, '#ffd23f');
    // Karton prallt ab und landet auf der Wolke
    this.tween({ targets: this.box, x: this.cloudi.x + 170, duration: ST.boxBounceMs, ease: 'Quad.Out' });
    this.tween({ targets: this.box, y: surface - this.box.displayHeight / 2 + 6, rotation: 0, duration: ST.boxBounceMs, ease: 'Bounce.Out' });
  }

  /** 4: Im Karton sind Cloudmonster. Cloudi wachsen Beine, erster Perfect-Sprung */
  shotShoes(shot) {
    this.cityBackdrop(2, shot.ms);
    const surface = this.smallCloud();
    const c = this.makeCloudi(ST.cloud.x - 30, surface, { legs: false });
    this.floatIdle(c);
    const box = this.keep(this.add.image(c.x + 170, surface - 26, 'pickup_shoe').setDepth(24));

    this.at(shot.cues.open, () => {
      AudioManager.sfx('sfx_switch');
      const sparks = this.keep(
        this.add
          .particles(0, 0, 'particle_spark', {
            speed: { min: 140, max: 380 },
            angle: { min: 200, max: 340 },
            gravityY: 700,
            lifespan: 800,
            scale: { start: 1.8, end: 0 },
            tint: [UI.accent, MONSTER_TINT, 0xffffff],
            emitting: false,
          })
          .setDepth(26),
      );
      sparks.explode(this.reduced ? 8 : 26, box.x, box.y - 10);
      this.tween({ targets: box, scale: 1.5, alpha: 0, duration: 300 });
    });

    this.at(shot.cues.legs, () => {
      // Schweben stoppen, Füsse auf die Wolke, Beine wachsen nach unten
      for (const t of this.tw) if (t.targets?.includes(c)) t.stop();
      c.setPosition(c.x, surface).setRotation(0);
      this.shoesOn = true;
      this.shoesAlpha = 0;
      const grow = { h: ST.headCropH };
      this.tween({ targets: grow, h: c.frame.height, duration: this.reduced ? 1 : ST.legsGrowMs, ease: 'Quad.Out', onUpdate: () => (this.legH = grow.h) });
      this.tween({ targets: this, shoesAlpha: 1, duration: ST.legsGrowMs });
      AudioManager.sfx('sfx_land');
    });

    let said;
    this.at(shot.cues.say, () => {
      c.setTexture('nimbus_run', gameConfig.anims.idleFrame);
      said = this.bubble(c.x + 30, this.headTop() + 10, T.shoes.say);
      if (!this.reduced) this.tween({ targets: c, y: surface - 26, duration: 150, yoyo: true, ease: 'Quad.Out' });
    });

    // Einfedern wie im Spiel, dann Perfect-Absprung
    const squash = gameConfig.cloud.squashScaleY;
    this.at(shot.cues.crouch, () => {
      if (said) this.fadeOutObj(said);
      c.setTexture('nimbus_land');
      AudioManager.sfx('sfx_spring');
      const low = this.cloudSurface(ST.cloud.scale * squash);
      this.tween({ targets: this.cloud, scaleY: ST.cloud.scale * squash, duration: gameConfig.cloud.squashDownMs, ease: 'Quad.Out' });
      this.tween({ targets: c, y: low, duration: gameConfig.cloud.squashDownMs, ease: 'Quad.Out' });
    });

    this.at(shot.cues.launch, () => {
      AudioManager.sfx('sfx_perfect');
      AudioManager.sfx('sfx_jump');
      c.setTexture('nimbus_jump', 1);
      this.tween({ targets: this.cloud, scaleY: ST.cloud.scale, duration: gameConfig.cloud.squashUpMs, ease: 'Back.Out' });
      const ring = this.keep(this.add.circle(c.x, c.y - 20, 12).setStrokeStyle(4, UI.perfectColor).setDepth(19));
      this.tween({ targets: ring, scale: ST.ring.radius / 12, alpha: 0, duration: ST.ring.ms, ease: 'Quad.Out' });
      this.pop(c.x, this.headTop() - 20, de.hud.perfect, 52, '#ffd23f');
      this.tween({ targets: c, y: -700, duration: ST.launchMs * 1.8, ease: 'Quad.Out' });
    });

    this.at(shot.cues.caption, () => this.setCaption(T.shoes.caption2));
  }

  /** 5: Über den Wolken. Unter Cloudi beginnt der Zerfall: Los, klettern! */
  shotCollapse(shot) {
    this.keep(this.add.image(640, 360, 'bg_l1_sky'));
    // Wolken weit hinten
    for (const [x, y, a] of [[200, 170, 0.35], [760, 120, 0.3], [1120, 230, 0.4]]) {
      const back = this.keep(this.add.image(x, y, 'cloud_normal_m').setScale(0.5).setAlpha(a).setDepth(2));
      if (!this.reduced) this.tween({ targets: back, x: x - 120, duration: shot.ms, ease: 'Linear' });
    }
    // Wolkenturm im Zickzack (wie die Level)
    const tw = ST.tower;
    this.towerClouds = tw.clouds.map(([x, surface]) => {
      const img = this.keep(this.add.image(x, 0, 'cloud_normal_m').setOrigin(0.5, 1).setScale(tw.scale).setDepth(10));
      img.y = surface + (img.height - SURFACE) * tw.scale;
      return { img, x, surface };
    });
    const [first, ...rest] = this.towerClouds;

    const c = this.makeCloudi(first.x, -160, { texture: 'nimbus_fall' });
    this.shoesOn = true;
    this.tween({
      targets: c,
      y: first.surface,
      duration: ST.fallInMs,
      ease: 'Quad.In',
      onComplete: () => this.land(c),
    });

    let say;
    this.at(shot.cues.rumble, () => {
      AudioManager.sfx('sfx_thunder', { rate: 0.55, volume: 0.9 });
      this.shake();
      this.front = new CollapseFront(this, 1, 0);
      this.keep(this.front.g);
      this.front.started = true;
      this.front.y = ST.front.fromY;
      this.tween({ targets: this.front, y: ST.front.toY, duration: ST.front.ms, ease: 'Sine.Out' });
    });
    this.at(shot.cues.say, () => (say = this.bubble(c.x - 60, this.headTop() + 10, T.collapse.say, { width: 320 })));
    this.at(shot.cues.caption, () => this.setCaption(T.collapse.caption2));
    this.at(shot.cues.final, () => {
      if (say) this.fadeOutObj(say);
      AudioManager.music('music_l1');
      this.pop(640, 130, T.collapse.final, 54, UI.accentCss);
      const claim = this.keep(this.add.text(640, 186, de.title.claim, textStyle(26, { stroke: UI.inkCss, strokeThickness: 6 })).setOrigin(0.5).setDepth(31).setAlpha(0));
      this.tween({ targets: claim, alpha: 1, delay: 400, duration: 400 });
      this.tween({ targets: this.front, y: ST.front.finalY, duration: ST.front.finalMs, ease: 'Sine.In' });
      // Wolke für Wolke nach oben, dann aus dem Bild
      rest.forEach((cl, i) => this.at(i * ST.hopGapMs, () => this.hop(c, cl.x, cl.surface)));
      this.at(rest.length * ST.hopGapMs, () => {
        AudioManager.sfx('sfx_perfect');
        c.setTexture('nimbus_jump', 1);
        this.tween({ targets: c, y: -400, duration: ST.launchMs * 1.6, ease: 'Quad.Out' });
      });
    });
  }

  land(c) {
    AudioManager.sfx('sfx_land');
    c.setTexture('nimbus_land');
    this.at(120, () => c.setTexture('nimbus_run', gameConfig.anims.idleFrame));
  }

  /** Sprung im Bogen auf eine andere Wolke */
  hop(c, x, surface) {
    AudioManager.sfx('sfx_jump');
    c.setTexture('nimbus_jump', 1).setFlipX(x < c.x);
    const peak = Math.min(c.y, surface) - ST.hopHeight;
    this.tween({ targets: c, x, duration: ST.hopMs, ease: 'Linear' });
    this.tween({
      targets: c,
      y: peak,
      duration: ST.hopMs / 2,
      ease: 'Quad.Out',
      onComplete: () => {
        c.setTexture('nimbus_fall');
        this.tween({ targets: c, y: surface, duration: ST.hopMs / 2, ease: 'Quad.In', onComplete: () => this.land(c) });
      },
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    if (this.boxAttached && this.box && this.drone) {
      this.box.setPosition(this.drone.x, this.drone.y + ST.drone.hookY + this.box.displayHeight / 2).setRotation(this.drone.rotation);
    }
    const clouds = (this.towerClouds || []).map((t) => ({ left: t.x - t.img.displayWidth / 2, cloudW: t.img.displayWidth, surface: t.surface }));
    if (this.front) this.front.draw(dt, time, clouds, this.reduced);
  }
}
