import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { buildLevel, heightProgress, speedAt } from '../levels/buildLevel.js';
import { Checkpoint } from '../objects/Checkpoint.js';
import { Finish } from '../objects/Finish.js';
import { Hazard } from '../objects/Hazard.js';
import { PaceGhost } from '../objects/PaceGhost.js';
import { Player } from '../objects/Player.js';
import { AudioManager } from '../systems/AudioManager.js';
import { fallbackOnError, queueLevelLayers, releaseOtherLayers } from '../systems/AssetLoader.js';
import { CloudField } from '../systems/CloudField.js';
import { CollectibleField } from '../systems/CollectibleField.js';
import { DEBUG } from '../systems/Debug.js';
import { FlowMeter } from '../systems/FlowSystem.js';
import { FlowFx } from '../systems/FlowFx.js';
import { InputController } from '../systems/InputController.js';
import { JumpFx } from '../systems/JumpFx.js';
import { hasLevel, LEVELS, startLevel } from '../systems/Nav.js';
import { Parallax } from '../systems/Parallax.js';
import { WindSystem } from '../systems/WindSystem.js';
import { BoltField } from '../systems/BoltField.js';
import { CollapseFront } from '../systems/CollapseFront.js';
import { SaveManager } from '../systems/SaveManager.js';
import { computeStars, ScoreTracker } from '../systems/ScoreSystem.js';
import { RATING } from '../systems/TimingSystem.js';
import { DebugOverlay } from '../ui/DebugOverlay.js';
import { TimingRing } from '../ui/TimingRing.js';
import { Tutorial } from '../ui/Tutorial.js';
import { textStyle } from '../ui/textStyle.js';

const CFG = gameConfig;
const CAM = CFG.camera;
const P = CFG.player;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.levelNum = hasLevel(data?.level) ? data.level : 1;
  }

  preload() {
    fallbackOnError(this);
    queueLevelLayers(this, this.levelNum);
  }

  create() {
    const { width, height } = this.scale;
    releaseOtherLayers(this, this.levelNum);
    const lvl = (this.lvl = buildLevel(LEVELS[this.levelNum]));
    this.now = 0;
    this.timeScale = 1;
    this.slowMoUntil = 0;
    this.state = 'ready';
    this.lives = CFG.lives;
    this.invincible = false;
    this.featherCombo = 0;
    this.lastFeatherAt = -Infinity;
    this.perfectStreak = 0;
    this.cameras.main.fadeIn(350, 11, 18, 48);
    AudioManager.setDucked(false);
    AudioManager.setFlow(false);

    this.parallax = new Parallax(this, this.levelNum);
    this.clouds = new CloudField(this, lvl.clouds);
    this.collectibles = new CollectibleField(this, [
      ...lvl.feathers.map((f) => ({ ...f, kind: 'feather' })),
      ...lvl.elements.map((e) => ({ ...e, kind: 'element' })),
      ...lvl.shoes.map((s) => ({ ...s, kind: 'shoe' })),
      // Schuhkarton nur, solange der Schuh noch nicht freigeschaltet ist
      ...(lvl.shoePickup && !SaveManager.shoes().includes(lvl.shoePickup.shoe) ? [{ ...lvl.shoePickup, kind: 'pickup' }] : []),
    ]);
    this.shoeTotal = lvl.shoes.length;
    this.boostUntil = -Infinity;
    this.speedLines = this.add.graphics().setScrollFactor(0).setDepth(14);
    this.lines = Array.from({ length: CFG.cloud.speed.speedLines }, (_, i) => ({ x: (i * 397) % 1280, y: 60 + ((i * 211) % 600), len: 80 + ((i * 53) % 160) }));
    this.ghost = lvl.paceGhost ? new PaceGhost(this, lvl) : null;
    this.featherTotal = this.collectibles.count('feather');
    this.checkpoints = lvl.checkpoints.map((cp, i) => new Checkpoint(this, cp, i));
    this.hazards = lvl.hazards.map((h) => new Hazard(this, h));
    this.bolts = new BoltField(this, lvl.bolts);
    this.wind = new WindSystem(this, lvl.wind);
    this.windOut = { vx: 0, ay: 0 };
    this.collapse = new CollapseFront(this, this.levelNum, lvl.startY);
    this.collapse.onStart = () => this.onCollapseStart();
    this.baseSpeed = lvl.speed;
    this.immuneFxAt = -Infinity;
    this.rain = this.add
      .particles(0, 0, 'particle_rain', {
        emitting: false,
        lifespan: 520,
        speedY: { min: 420, max: 560 },
        speedX: { min: -30, max: -10 },
        alpha: { start: 0.9, end: 0 },
        scale: { min: 0.8, max: 1.2 },
      })
      .setDepth(-1);
    this.clouds.onDissolve = (c) => this.onDissolve(c);
    this.finishArch = new Finish(this, lvl.finish);
    this.marks = lvl.checkpoints.map((cp) => ({ at: heightProgress(lvl, cp.y), reached: false }));

    this.controls = new InputController(this);
    this.ring = new TimingRing(this, this.levelNum);
    this.fx = new JumpFx(this);
    this.flow = new FlowMeter(CFG.flow);
    this.score = new ScoreTracker(CFG.score);

    // Start auf der ersten Wolke
    const first = lvl.clouds[0];
    this.respawnPoint = { x: lvl.startX, def: first };
    const cam = this.cameras.main;
    cam.scrollX = lvl.startX - width * CAM.screenX;
    this.lookAhead = 0;
    cam.scrollY = first.y - height * CAM.groundScreenY;
    this.cameraGroundY = first.y;
    this.lastGroundY = first.y;
    this.clouds.update(this.now, this.view());
    this.player = new Player(this, lvl.startX, first.y);
    this.player.speed = lvl.speed;
    this.player.placeOn(this.clouds.byDef.get(first), lvl.startX);
    this.player.on('land', (cloud, slammed) => this.onLand(cloud, slammed));
    this.player.on('slam', () => this.onSlam());
    this.player.on('jump', (result, ms, cloud) => this.onJump(result, ms, cloud));
    this.player.on('dash', () => this.onDash());
    const saved = SaveManager.currentShoe();
    this.player.shoe = this.ownedShoes().includes(saved) ? saved : 'monster';
    this.player.setShoeTint();
    this.flowFx = new FlowFx(this, this.player, this.fx);

    this.worldText = [0, 1].map(() => this.add.text(0, 0, '', textStyle(30, { color: '#ffd23f', stroke: CFG.ui.inkCss, strokeThickness: 7 })).setOrigin(0.5).setDepth(20).setVisible(false));

    this.scene.launch('HUD', { game: this });
    const touch = this.sys.game.device.input.touch;
    this.tutorial = lvl.tutorial.length ? new Tutorial(this, lvl.tutorial, touch) : null;

    // Automatisch pausieren, wenn das Fenster den Fokus verliert oder das Smartphone ins Hochformat gedreht wird
    const onBlur = () => this.openPause();
    this.game.events.on(Phaser.Core.Events.BLUR, onBlur);
    this.game.events.on(Phaser.Core.Events.HIDDEN, onBlur);
    const portrait = window.matchMedia?.('(orientation: portrait) and (pointer: coarse)');
    const onTurn = (e) => e.matches && this.openPause();
    portrait?.addEventListener?.('change', onTurn);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, onBlur);
      this.game.events.off(Phaser.Core.Events.HIDDEN, onBlur);
      portrait?.removeEventListener?.('change', onTurn);
      this.flowFx.stop();
      AudioManager.setFlow(false);
      AudioManager.setDucked(false);
    });

    if (DEBUG) this.setupDebug();
    AudioManager.music(`music_l${this.levelNum}`);
    this.time.delayedCall(50, () => this.hud?.showBanner(de.hud.ready));
  }

  /** Ende der Startphase */
  go() {
    this.state = 'run';
    this.baseSpeed = speedAt(this.lvl, this.player.y);
    this.ghost?.start();
    this.collapse.arm(this.now);
    this.hud?.showBanner(de.hud.go);
    AudioManager.sfx('sfx_checkpoint', { volume: 0.6, rate: 1.3 });
  }

  /** Sichtbarer Weltausschnitt (auch direkt nach dem Setzen der Kamera gültig) */
  view() {
    const cam = this.cameras.main;
    const { width, height } = this.scale;
    return { x: cam.scrollX, y: cam.scrollY, right: cam.scrollX + width, bottom: cam.scrollY + height };
  }

  setupDebug() {
    this.debug = new DebugOverlay(this);
    const kb = this.input.keyboard;
    kb.on('keydown-ONE', () => startLevel(this, 1));
    kb.on('keydown-TWO', () => hasLevel(2) && startLevel(this, 2));
    kb.on('keydown-THREE', () => hasLevel(3) && startLevel(this, 3));
    kb.on('keydown-I', () => {
      this.invincible = !this.invincible;
      this.hud?.showBanner(this.invincible ? de.debug.invincibleOn : de.debug.invincibleOff);
    });
    kb.on('keydown-N', () => {
      const next = this.checkpoints.find((c) => !c.reached);
      if (!next || this.state !== 'run') return;
      this.reachCheckpoint(next);
      this.respawn();
    });
  }

  /* ---------------- Zustand für das HUD ---------------- */

  hudState() {
    const lvl = this.lvl;
    return {
      lives: this.lives,
      maxLives: CFG.lives,
      score: this.score.score,
      meters: Math.max(0, Math.floor((lvl.startY - this.player.y) / CFG.pxPerMeter)),
      progress: heightProgress(lvl, this.player.y),
      flow: this.flow.value,
      flowFull: this.flow.full,
      flowActive: this.flow.active,
      marks: this.marks,
      ghostProgress: this.ghost ? this.ghost.progress : undefined,
      shoes: this.lvl.oldShoes ? this.score.oldShoes : undefined,
      shoe: this.player.shoe,
      shoeCount: this.ownedShoes().length,
      dashCharge: this.player.dashCharge(this.now),
      collapseProgress: this.collapse.started ? heightProgress(lvl, this.collapse.y) : undefined,
      collapseDanger: this.state === 'run' ? this.collapse.danger(this.player.y) : 0,
    };
  }

  /* ---------------- Schuhe ---------------- */

  /** Freigeschaltete Schuhe (im Debug-Modus alle) */
  ownedShoes() {
    return DEBUG ? CFG.shoes.order : CFG.shoes.order.filter((k) => SaveManager.shoes().includes(k));
  }

  equipShoe(key, announce = true) {
    this.player.shoe = key;
    this.player.setShoeTint();
    SaveManager.setShoe(key);
    if (announce) {
      const a = de.abilities[key];
      this.hud?.showBanner(`${a.name}: ${a.ability}`);
    }
  }

  /** Q bzw. Tippen auf das Schuh-Symbol: nächster freigeschalteter Schuh */
  cycleShoe() {
    const owned = this.ownedShoes();
    if (owned.length < 2) return;
    const next = owned[(owned.indexOf(this.player.shoe) + 1) % owned.length];
    this.equipShoe(next);
    AudioManager.sfx('sfx_switch');
    this.fx.puffs.explode(this.fx.count(8), this.player.x, this.player.y);
  }

  onDash() {
    const p = this.player;
    this.fx.startTrail(this.now, CFG.shoes.boom.dashMs + 60, CFG.ui.flowColor, 28);
    this.fx.puffs.explode(this.fx.count(10), p.x, p.y - 30);
    AudioManager.sfx('sfx_dash', { volume: 0.8 });
  }

  /** Neuer Schuh aus dem Schuhkarton */
  onShoeFound(key) {
    SaveManager.unlockShoe(key);
    this.equipShoe(key, false);
    const a = de.abilities[key];
    this.hud?.showBanner(de.abilities.found(a.name));
    const touch = this.sys.game.device.input.touch;
    const text = key === 'boom' && touch ? de.abilities.boomTouch : a.text;
    this.hud?.showHint(`${a.ability}: ${text}\n${touch ? de.abilities.switchTouch : de.abilities.switchKey}`);
    this.time.delayedCall(CFG.hintMs + 1500, () => this.hud?.hideHint());
    AudioManager.sfx('sfx_element');
    this.fx.particles.explode(this.fx.count(30), this.player.x, this.player.y - 60);
  }

  /** Tempo-Faktor: Flow oder Speed-Wolke (es gilt das Grössere) */
  speedFactor() {
    const boost = this.now < this.boostUntil ? CFG.cloud.speed.boostFactor : 1;
    return Math.max(this.flow.speedFactor, boost);
  }

  /* ---------------- Ereignisse ---------------- */

  onLand(cloud, slammed = false) {
    const p = this.player;
    this.ring.start(this.now, cloud.timingOverrides);
    this.fx.land(p.x, p.y);
    AudioManager.sfx('sfx_land', { volume: 0.5 });
    AudioManager.sfx('sfx_spring', { volume: 0.45 });
    if (slammed) {
      // Stampf-Landung: mehr Staub, tieferer Ton, kurzes Wackeln
      this.fx.puffs.explode(this.fx.count(16), p.x, p.y);
      AudioManager.sfx('sfx_impact', { volume: 0.9 });
      if (!this.fx.reduced) this.cameras.main.shake(CFG.slam.shakeMs, CFG.slam.shakeIntensity);
    }
    this.tutorial?.onLand();
  }

  onSlam() {
    const p = this.player;
    this.fx.startTrail(this.now, 260, 0xffffff, 18);
    this.fx.puffs.explode(this.fx.count(6), p.x, p.y - 60);
    AudioManager.sfx('sfx_slam', { volume: 0.7 });
    this.tutorial?.onSlam();
  }

  onJump(result, ms, cloud) {
    const p = this.player;
    // Speed-Wolke: Perfect-Absprung beschleunigt sofort
    if (cloud?.type === 'speed' && result.rating === RATING.PERFECT) {
      this.boostUntil = this.now + CFG.cloud.speed.boostMs;
      p.speed = this.baseSpeed * this.speedFactor();
      p.vx = p.facing * p.speed;
      p.keepMomentum = true;
      AudioManager.sfx('sfx_dash', { volume: 0.55, rate: 1.25 });
    }
    this.ring.stop();
    this.score.jump(result.rating, this.flow.scoreFactor);
    if (this.debug && Number.isFinite(ms)) this.debug.jumped(ms);
    this.perfectStreak = result.rating === RATING.PERFECT ? this.perfectStreak + 1 : 0;
    if (result.rating === RATING.PERFECT) {
      this.flow.add(CFG.flow.perfect);
      this.fx.perfect(p, this.now, this.perfectStreak);
      // Serien klingen immer höher
      AudioManager.sfx('sfx_perfect', { rate: 1 + Math.min(this.perfectStreak - 1, 6) * 0.04 });
      AudioManager.sfx('sfx_jump', { volume: 0.5, rate: 1.2 });
    } else if (result.rating === RATING.GOOD) {
      this.flow.add(CFG.flow.good);
      this.fx.good(p);
      AudioManager.sfx('sfx_good', { volume: 0.8 });
      AudioManager.sfx('sfx_jump', { volume: 0.6, rate: 1.1 });
    } else if (result.soft) {
      // Federwolke ohne Cloudmonster: federt kaum
      this.fx.popup(p, de.hud.soft, '#A995FF', 0.8);
      AudioManager.sfx('sfx_jump', { volume: 0.5, rate: 0.75 });
    } else if (result.slip) {
      // Eis ohne Grip: kein richtiger Absprung
      this.fx.popup(p, de.hud.slip, '#3EF0FF', 0.8);
      AudioManager.sfx('sfx_jump', { volume: 0.5, rate: 0.8 });
    } else {
      AudioManager.sfx('sfx_jump', { volume: 0.7 });
    }
    // Federwolke mit Cloudmonster: Mega-Sprung
    if (result.spring) {
      if (result.rating !== RATING.PERFECT) this.fx.popup(p, de.hud.spring, '#D4FF3A', 0.9);
      AudioManager.sfx('sfx_dash', { volume: 0.5, rate: 0.8 });
    }
    this.tutorial?.onJump(result.rating);
  }

  onCollect({ def, x, y }) {
    if (def.kind === 'pickup') return this.onShoeFound(def.shoe);
    const f = this.flow.scoreFactor;
    if (def.kind === 'feather') {
      this.score.feather(f);
      this.flow.add(CFG.flow.feather);
      // schnelle Folgen klingen immer höher
      this.featherCombo = this.now - this.lastFeatherAt < 700 ? this.featherCombo + 1 : 0;
      this.lastFeatherAt = this.now;
      AudioManager.sfx('sfx_feather', { volume: 0.6, rate: 1 + Math.min(this.featherCombo, 8) * 0.05 });
    } else if (def.kind === 'shoe') {
      this.score.oldShoe(f);
      AudioManager.sfx('sfx_feather', { volume: 0.7, rate: 0.7 });
    } else if (def.kind === 'element') {
      const pts = this.score.element(def.id, f);
      AudioManager.sfx('sfx_element');
      this.fx.particles.explode(this.fx.count(30), x, y);
      this.floatText(x, y - 40, `+${pts}`);
      this.hud?.showBanner(`${de.hud.element} ${this.score.elements.length} / ${this.lvl.elements.length}`);
    }
  }

  /** Der Zerfall beginnt: Ansage, Grollen, kurzes Wackeln, in Level 1 ein Hinweis */
  onCollapseStart() {
    this.hud?.showBanner(de.hud.collapse);
    AudioManager.sfx('sfx_thunder', { volume: 0.7, rate: 0.6 });
    if (!this.fx.reduced) this.cameras.main.shake(CFG.collapse.startShakeMs, CFG.collapse.shakeIntensity * 2);
    this.tutorial?.trigger('collapse', this.now);
  }

  onDissolve(cloud) {
    this.fx.puffs.explode(this.fx.count(14), cloud.x, cloud.surface + 40);
    AudioManager.sfx('sfx_land', { volume: 0.4, rate: 0.6 });
  }

  /** Gewitterwolken: Blitz, Donner, Treffer */
  updateHazards(now, cam, running) {
    const view = cam.worldView;
    for (const h of this.hazards) {
      const visible = h.x > view.x - 300 && h.x < view.right + 300 && h.y > view.y - 300 && h.y < view.bottom + 300;
      h.setVisible(visible);
      if (!visible) continue;
      if (h.update(now)) AudioManager.sfx('sfx_thunder', { volume: CFG.hazard.thunderVolume });
      if (!running || !h.hits(this.player)) continue;
      if (this.flow.active || this.player.isInvulnerable(now) || this.invincible) {
        // Im Flow-Modus immun: kurzer Funkenregen statt Treffer
        if (this.flow.active && now - this.immuneFxAt > 500) {
          this.immuneFxAt = now;
          this.fx.particles.explode(this.fx.count(16), this.player.x, this.player.y - 60);
        }
        continue;
      }
      this.loseLife();
      return;
    }
  }

  /** Speedlines während des Speed-Boosts */
  updateSpeedLines(dt) {
    const g = this.speedLines;
    g.clear();
    if (this.now >= this.boostUntil || this.fx.reduced) return;
    const left = (this.boostUntil - this.now) / CFG.cloud.speed.boostMs;
    const a = Math.min(1, left * 2);
    for (const l of this.lines) {
      l.x -= 2400 * dt;
      if (l.x + l.len < 0) l.x += 1280 + l.len;
    }
    // dunkler Rand und helle Linie: sichtbar auf dunklem und hellem Himmel
    g.lineStyle(6, CFG.ui.ink, 0.22 * a);
    for (const l of this.lines) g.lineBetween(l.x, l.y, l.x + l.len, l.y);
    g.lineStyle(3, 0xffffff, 0.75 * a);
    for (const l of this.lines) g.lineBetween(l.x, l.y, l.x + l.len, l.y);
  }

  /** Regentropfen unter den Regenwolken im Bild */
  updateRain(dt) {
    const rate = CFG.cloud.rain.dropsPerSecond * dt * (this.fx.reduced ? 0.3 : 1);
    for (const c of this.clouds.active) {
      if (c.type !== 'rain') continue;
      let n = rate * (c.cloudW / 256);
      while (n > 0) {
        if (n < 1 && Math.random() > n) break;
        n -= 1;
        this.rain.emitParticleAt(c.left + 30 + Math.random() * (c.cloudW - 60), c.y - 20);
      }
    }
  }

  floatText(x, y, text) {
    const t = this.worldText.find((w) => !w.visible) || this.worldText[0];
    this.tweens.killTweensOf(t);
    t.setText(text).setPosition(x, y).setAlpha(1).setScale(0.6).setVisible(true);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, delay: 500, duration: 500, onComplete: () => t.setVisible(false) });
  }

  reachCheckpoint(cp) {
    cp.reach();
    this.marks[cp.index].reached = true;
    this.respawnPoint = { x: cp.def.x, def: cp.def.cloud };
    AudioManager.sfx('sfx_checkpoint');
    this.hud?.showBanner(de.hud.checkpoint);
  }

  tryFlow() {
    if (!this.flow.activate(this.now)) return;
    this.flowFx.start();
    this.hud?.showBanner(de.hud.superJump);
    this.tutorial?.onFlow();
  }

  endFlow() {
    this.flowFx.stop();
  }

  /* ---------------- Zeit ---------------- */

  slowMotion(scale, ms) {
    this.setTimeScale(scale);
    this.slowMoUntil = performance.now() + ms;
  }

  setTimeScale(s) {
    this.timeScale = s;
    this.tweens.timeScale = s;
  }

  /* ---------------- Leben, Neustart, Ziel ---------------- */

  loseLife() {
    const p = this.player;
    this.state = 'respawn';
    this.ring.stop();
    if (this.flow.active) this.flow.reset();
    this.endFlow();
    this.fx.hurt();
    this.hud?.flashHurt();
    AudioManager.sfx('sfx_hurt');
    this.perfectStreak = 0;
    if (!this.fx.reduced) navigator.vibrate?.(CFG.audio.hurtVibrateMs);
    if (!this.invincible) this.lives--;
    if (this.lives <= 0) return this.gameOver();
    p.hurt(this.now);
    const cam = this.cameras.main;
    cam.fadeOut(CFG.respawn.fadeMs, 11, 18, 48);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.respawn();
      cam.fadeIn(CFG.respawn.fadeMs, 11, 18, 48);
      this.time.delayedCall(CFG.respawn.pauseMs, () => (this.state = 'run'));
    });
  }

  respawn() {
    const { width, height } = this.scale;
    const { x, def } = this.respawnPoint;
    const cam = this.cameras.main;
    cam.scrollX = x - width * CAM.screenX;
    this.lookAhead = 0;
    cam.scrollY = def.y - height * CAM.groundScreenY;
    this.clouds.update(this.now, this.view());
    this.clouds.resetStorms(def.y);
    this.clouds.update(this.now, this.view());
    this.player.placeOn(this.clouds.byDef.get(def), x);
    this.player.hurt(this.now);
    this.baseSpeed = speedAt(this.lvl, def.y);
    this.player.speed = this.baseSpeed;
    this.wind.reset();
    this.collapse.reset(def.y);
    this.cameraGroundY = def.y;
    this.lastGroundY = def.y;
    this.controls.reset();
  }

  /** Level 3: der Pace-Ghost war zuerst im Ziel */
  ghostWins() {
    this.state = 'over';
    this.player.speed = 0;
    this.endFlow();
    AudioManager.stopMusic();
    AudioManager.sfx('sfx_lose');
    this.hud?.showBanner(de.ghostWon.title);
    this.time.delayedCall(CFG.respawn.gameOverDelayMs, () => {
      this.hud?.clearEffects();
      this.scene.pause();
      this.scene.pause('HUD');
      this.scene.launch('GameOver', { level: this.levelNum, reason: 'ghost' });
    });
  }

  gameOver() {
    this.state = 'over';
    this.player.speed = 0;
    this.player.hurt(this.now);
    AudioManager.stopMusic();
    AudioManager.sfx('sfx_lose');
    this.time.delayedCall(CFG.respawn.gameOverDelayMs, () => {
      this.hud?.clearEffects();
      this.scene.pause();
      this.scene.pause('HUD');
      this.scene.launch('GameOver', { level: this.levelNum });
    });
  }

  startFinish() {
    this.state = 'finish';
    if (this.flow.active) this.flow.reset();
    this.endFlow();
    this.ring.stop();
    AudioManager.sfx('sfx_win');
    const f = this.lvl.finish;
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 160, () => this.fx.particles.explode(this.fx.count(28), f.x + (i - 1) * 90, f.y - 300));
    }
    // Nimbus läuft unter dem Bogen aus (keine Eingabe mehr)
    this.player.moveDir = 0;
    this.time.delayedCall(CFG.finish.completeDelayMs, () => this.complete());
  }

  complete() {
    const n = this.levelNum;
    this.score.livesBonus(this.lives);
    const ghostLead = this.ghost ? Math.floor(this.ghost.secondsLeft) : undefined;
    const ghostBonus = this.ghost ? this.score.ghostBonus(ghostLead) : 0;
    const s = this.score;
    const saved = SaveManager.getLevel(n).elements || [];
    const allElements = new Set([...saved, ...s.elements]);
    const stars = computeStars(s.score, s.elements.length, this.lvl.elements.length, CFG.stars[n]);
    const isBest = SaveManager.recordResult(n, { score: s.score, stars, elements: s.elements });
    AudioManager.stopMusic();
    this.scene.pause();
    this.scene.stop('HUD');
    this.scene.launch('LevelComplete', {
      level: n,
      score: s.score,
      stars,
      isBest,
      best: SaveManager.getLevel(n).best,
      feathers: s.feathers,
      featherTotal: this.featherTotal,
      elements: s.elements,
      elementTotal: this.lvl.elements.length,
      shoeUnlocked: allElements.size >= this.lvl.elements.length,
      perfect: s.perfect,
      good: s.good,
      lives: this.lives,
      oldShoes: this.lvl.oldShoes ? s.oldShoes : undefined,
      shoeTotal: this.shoeTotal,
      ghostLead,
      ghostBonus,
    });
  }

  /* ---------------- Pause ---------------- */

  openPause() {
    if (!this.scene.isActive() || !['ready', 'run', 'finish'].includes(this.state)) return;
    this.hud?.clearEffects();
    this.scene.pause();
    this.scene.pause('HUD');
    this.scene.launch('Pause', { level: this.levelNum });
  }

  resumeFromPause() {
    this.controls.reset();
    this.scene.resume('HUD');
    this.scene.resume();
  }

  /* ---------------- Kamera ---------------- */

  updateCamera(dt) {
    const cam = this.cameras.main;
    const { width, height } = this.scale;
    const p = this.player;
    // Blick in Laufrichtung, weich nachgeführt
    const lookTarget = Math.abs(p.vx) > P.idleBelow ? Math.sign(p.vx) * CAM.lookAhead : this.lookAhead;
    this.lookAhead += (lookTarget - this.lookAhead) * (1 - Math.pow(1 - CAM.lookAheadLerp, dt * 60));
    const targetX = p.x - width * CAM.screenX + this.lookAhead;
    cam.scrollX += (targetX - cam.scrollX) * (1 - Math.pow(1 - CAM.lerpX, dt * 60));
    // Die Kamera richtet sich nach der Wolke, auf der Nimbus steht (mit Totzone)
    if (p.ground && Math.abs(p.ground.def.y - this.cameraGroundY) > CAM.deadzoneHeight / 2) {
      this.cameraGroundY = p.ground.def.y;
    }
    let target = this.cameraGroundY - height * CAM.groundScreenY;
    const headY = p.y - p.displayHeight;
    target = Math.min(target, headY - CAM.topMargin);
    // Beim Fallen bleibt Nimbus im Bild
    target = Math.max(target, p.y - height * CAM.fallScreenY);
    const k = 1 - Math.pow(1 - CAM.lerpY, dt * 60);
    cam.scrollY += (target - cam.scrollY) * k;
  }

  /* ---------------- Spielschleife ---------------- */

  update(_time, delta) {
    if (this.slowMoUntil && performance.now() > this.slowMoUntil) {
      this.slowMoUntil = 0;
      this.setTimeScale(1);
    }
    const dt = (Math.min(delta, 50) / 1000) * this.timeScale;
    this.now += dt * 1000;
    const now = this.now;
    const cam = this.cameras.main;
    const p = this.player;
    const running = this.state === 'run';

    if (this.controls.consumePause()) return this.openPause();
    const jump = this.controls.consumeJump();
    const flowKey = this.controls.consumeFlow();
    const move = this.controls.moveDir;
    if (this.state === 'ready' && (jump || move !== 0 || now >= CFG.start.delayMs)) this.go();
    p.moveDir = running ? move : 0;
    if (running) {
      if (jump) p.pressJump(now);
      if (flowKey) this.tryFlow();
      if (this.flow.update(now) === 'ended') this.endFlow();
      if (this.controls.consumeSwitch()) this.cycleShoe();
      if (this.controls.consumeDash()) p.dash(now);
      if (this.controls.consumeSlam()) p.slam(now);
      // Tempo wechselt weich zwischen den Abschnitten
      const target = speedAt(this.lvl, p.y);
      this.baseSpeed += (target - this.baseSpeed) * Math.min(1, CFG.speedSmoothing * dt);
      // In der Luft bleibt der Schwung erhalten: Tempowechsel (Flow-Ende, Abschnitt) erst am Boden
      if (p.ground) p.speed = this.baseSpeed * this.speedFactor();
    }
    this.updateSpeedLines(dt);
    if (this.ghost && (running || this.state === 'respawn')) {
      this.ghost.update(dt);
      if (this.ghost.finished) this.ghostWins();
    }
    this.windOut = running ? { ...this.wind.update(dt, p, cam, this.baseSpeed) } : { vx: 0, ay: 0 };
    // Cloudultra: Grip gegen seitlichen Wind
    if (p.shoe === 'ultra') this.windOut.vx *= CFG.shoes.ultra.windFactor;

    this.clouds.update(now, this.view());
    // Flow: Super-Federung
    p.superJump = this.flow.active;
    if (this.state !== 'respawn') p.step(dt, now, this.controls.jumpHeld, this.clouds.active, this.windOut);
    p.updateVisual(now);

    const got = this.collectibles.update(now, this.view(), running ? p : null);
    if (p.ground) this.lastGroundY = p.ground.def.y;
    for (const c of got) this.onCollect(c);

    if (running) {
      this.score.distance((this.lvl.startY - p.y) / CFG.pxPerMeter, this.flow.scoreFactor);
      // Checkpoint, Schuhkarton und Ziel zählen, sobald Nimbus auf dieser Höhe oder höher steht
      const standY = p.ground ? p.ground.def.y : Infinity;
      for (const cp of this.checkpoints) if (!cp.reached && standY <= cp.def.y) this.reachCheckpoint(cp);
      // Schuhkarton ist nötig zum Weiterkommen: wird auch beim Überspringen eingesammelt
      const box = this.collectibles.defs.find((d) => d.kind === 'pickup' && !d.collected);
      if (box && standY <= box.cloudY) {
        this.collectibles.collectDef(box);
        this.onShoeFound(box.shoe);
      }
      if (standY <= this.lvl.finish.y) this.startFinish();
      this.tutorial?.update(p, this.flow, now);
    }
    this.updateHazards(now, cam, running);
    const immune = this.flow.active || p.isInvulnerable(now) || this.invincible;
    if (this.bolts.update(now, p, cam, running && !immune) && this.state === 'run') this.loseLife();
    // Zerfall: holt ein, wer zu lange steht. Flow schützt nicht (nur Debug-Unverwundbarkeit).
    const caught = this.collapse.update(dt, now, p.y, this.lastGroundY, running, this.clouds.active, this.fx.reduced);
    if (caught && this.state === 'run' && !this.invincible) {
      this.hud?.showBanner(de.hud.collapsed);
      this.loseLife();
    }
    const danger = this.collapse.danger(p.y);
    if (running && danger > CFG.collapse.shakeFrom && !this.fx.reduced) cam.shake(80, CFG.collapse.shakeIntensity * danger);
    this.updateRain(dt);

    this.ring.update(now, p.x, p.y);
    this.fx.update(now, p);
    this.flowFx.update(now);
    if (this.state !== 'respawn') this.updateCamera(dt);
    this.parallax.update(cam);

    // Zu tief gefallen (auch bevor der Zerfall beginnt)
    const killY = this.lastGroundY + CAM.fallKill;
    if (running && p.y > killY) this.loseLife();
    if (this.debug) this.debug.update(now, this.clouds.active, p, killY, { hazards: this.hazards, wind: this.lvl.wind });
  }
}
