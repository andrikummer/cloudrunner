import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { evaluateJump, RATING } from '../systems/TimingSystem.js';
import { airStep, bounceVelocity, slamStep } from '../systems/JumpPhysics.js';
import { nimbusOrigin } from '../systems/animations.js';

const P = gameConfig.player;
const SH = gameConfig.shoes;
const NO_WIND = { vx: 0, ay: 0 };
const PH = gameConfig.physics;
const SL = gameConfig.slam;
const ICE = gameConfig.cloud.ice;
const SPRING = gameConfig.cloud.spring;

// Nimbus. Die Bewegung wird hier selbst gerechnet (Laufen mit Anlauf und Bremsen,
// variable Schwerkraft beim Halten, einseitige Wolken mit Einfedern). Der Arcade-Body
// folgt dem Sprite und dient für Überlappungen mit Objekten und die Debug-Ansicht.
//
// Ereignisse: 'land' (cloud, ausSturzflug), 'slam', 'jump' (result, msSinceLanding, cloud), 'leave' (cloud)
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'nimbus_run', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    // Ursprung auf Höhe der Füsse: player.y ist immer die Fusshöhe
    this.anchor = nimbusOrigin(scene);
    this.setOrigin(this.anchor.x, this.anchor.y);
    this.body.setSize(P.body.width, P.body.height).setOffset(P.body.offsetX, P.body.offsetY);
    this.body.setAllowGravity(false);
    this.body.moves = false;
    this.setDepth(10);

    // speed = Höchsttempo, vx = aktuelles Tempo, moveDir = Eingabe (-1, 0, 1)
    this.speed = 0;
    this.vx = 0;
    this.moveDir = 0;
    this.facing = 1;
    this.vy = 0;
    // Schuh und Fähigkeiten
    this.shoe = 'monster';
    this.dashUntil = -Infinity;
    this.dashReadyAt = 0;
    this.airDashUsed = false;
    this.keepMomentum = false;
    this.superJump = false;
    this.slamming = false;
    this.ground = null;
    this.lastCloud = null;
    this.landedAt = -Infinity;
    this.leftGroundAt = -Infinity;
    this.jumpAt = -Infinity;
    this.jumpedSinceGround = false;
    this.bufferUntil = -Infinity;
    this.holdUntil = -Infinity;
    this.invulnerableUntil = -Infinity;
    this.hurtUntil = -Infinity;
    this.juice = null;
    this.play('nimbus_run');

    // Schuh-Ebene: nur die Schuhe, deckungsgleich darüber, in der Farbe des getragenen Schuhs.
    // Abgleich kurz vor dem Zeichnen, damit sie nie einen Frame hinterherhinkt.
    this.shoeLayer = scene.add.image(x, y, 'nimbus_run_shoes', 0).setDepth(10);
    this.setShoeTint();
    scene.events.on('prerender', this.syncShoeLayer, this);
  }

  setShoeTint() {
    this.shoeLayer.setTint(SH[this.shoe]?.tint ?? 0xffffff);
  }

  syncShoeLayer() {
    const L = this.shoeLayer;
    const key = `${this.texture.key}_shoes`;
    if (!this.visible || !this.scene.textures.exists(key)) {
      L.setVisible(false);
      return;
    }
    if (L.texture.key !== key || L.frame.name !== this.frame.name) L.setTexture(key, this.frame.name);
    L.setVisible(true)
      .setPosition(this.x, this.y)
      .setOrigin(this.originX, this.originY)
      .setFlipX(this.flipX)
      .setScale(this.scaleX, this.scaleY)
      .setRotation(this.rotation)
      .setAlpha(this.alpha)
      .setDepth(this.depth);
  }

  preDestroy() {
    this.scene?.events.off('prerender', this.syncShoeLayer, this);
    this.shoeLayer?.destroy();
    super.preDestroy?.();
  }

  /** Auf eine Wolke setzen (Start, Neustart nach Sturz) */
  placeOn(cloud, x) {
    this.x = x;
    this.y = cloud.surface;
    this.vy = 0;
    this.vx = 0;
    this.setFacing(1);
    this.ground = cloud;
    this.lastCloud = cloud;
    this.landedAt = -Infinity;
    this.bufferUntil = -Infinity;
    this.slamming = false;
  }

  /** Sturzflug: in der Luft sofort steil nach unten. Gibt true zurück, wenn er startet. */
  slam(now) {
    if (this.ground || this.slamming || now < this.dashUntil) return false;
    this.slamming = true;
    this.vy = Math.max(this.vy, SL.speed);
    this.holdUntil = -Infinity;
    this.bufferUntil = -Infinity;
    this.squashStretch(SL.startStretch);
    this.emit('slam');
    return true;
  }

  canJump(now) {
    if (this.ground) return true;
    return !this.jumpedSinceGround && now - this.leftGroundAt <= P.coyoteMs;
  }

  /** Taste gedrückt: sofort springen oder für die Landung vormerken */
  pressJump(now) {
    if (this.canJump(now)) this.jump(now);
    else this.bufferUntil = now + P.jumpBufferMs;
  }

  /** Auf Eis ohne Grip-Schuh (Cloudultra): kein Halt */
  slipping(cloud = this.ground) {
    return cloud?.type === 'ice' && this.shoe !== 'ultra';
  }

  jump(now) {
    const cloud = this.ground || this.lastCloud;
    const slip = this.slipping(cloud);
    const ms = now - this.landedAt;
    const overrides = { ...(cloud?.timingOverrides || {}) };
    // Cloudmonster: grösseres Perfect-Fenster und stärkerer Perfect-Sprung
    const monster = this.shoe === 'monster';
    if (monster) overrides.perfectWindowMs = (overrides.perfectWindowMs ?? gameConfig.timing.perfectWindowMs) + SH.monster.perfectBonusMs;
    const result = evaluateJump(ms, gameConfig.timing, overrides);
    // Flow: Super-Federung, jeder Absprung zählt als Perfect und federt stärker
    if (this.superJump) {
      result.rating = 'perfect';
      result.multiplier = gameConfig.timing.perfectMultiplier * gameConfig.flow.jumpFactor;
      result.superJump = true;
    }
    if (monster && result.rating === 'perfect') result.multiplier *= SH.monster.perfectBoost;
    // Federwolke: mit Cloudmonster immer ein Mega-Sprung, sonst federt sie kaum
    if (cloud?.type === 'spring') {
      if (monster) result.multiplier = Math.max(result.multiplier, SPRING.monsterBoost);
      result.spring = monster;
      result.soft = !monster;
    }
    // Eis ohne Grip: die Füsse rutschen weg, nur ein schwacher Absprung ohne Bonus
    if (slip) {
      result.rating = RATING.NORMAL;
      result.multiplier = gameConfig.timing.normalMultiplier;
      result.superJump = false;
      result.slip = true;
      this.airDashUsed = true;
    }
    let bounce = (cloud ? cloud.bounceFactor : 1) * (slip ? ICE.slipJump : 1);
    if (result.soft) bounce *= bounceVelocity(SPRING.softBounce);
    this.vy = P.jumpVelocity * result.multiplier * bounce;
    if (this.ground) this.ground.release(now, result.rating);
    this.ground = null;
    this.jumpedSinceGround = true;
    this.jumpAt = now;
    this.holdUntil = now + PH.holdMaxMs;
    this.bufferUntil = -Infinity;
    this.squashStretch(P.jumpStretch);
    this.emit('jump', result, ms, cloud);
  }

  land(cloud, now) {
    this.ground = cloud;
    this.lastCloud = cloud;
    this.y = cloud.surface;
    this.vy = 0;
    this.landedAt = now;
    this.jumpedSinceGround = false;
    this.airDashUsed = false;
    this.keepMomentum = false;
    const slammed = this.slamming;
    this.slamming = false;
    cloud.land(now, this.shoe === 'ultra' ? SH.ultra.stormFactor : 1);
    this.squashStretch(slammed ? SL.landSquash : P.landSquash);
    this.emit('land', cloud, slammed);
    if (now <= this.bufferUntil) this.jump(now);
  }

  /** Bewegung für einen Frame. held: Sprungtaste gehalten */
  /** wind: { vx, ay } aus dem WindSystem */
  step(dt, now, held, clouds, wind = NO_WIND) {
    const fx = P.footHalfWidth;
    const dashing = now < this.dashUntil;
    if (this.wasDashing && !dashing) {
      // nach dem Dash zurück aufs Lauftempo
      this.vx = Math.sign(this.vx) * Math.min(Math.abs(this.vx), this.speed);
    }
    this.wasDashing = dashing;
    if (!dashing) this.runStep(dt);
    // Eis ohne Grip: Cloudi rutscht immer weiter und kann nicht anhalten
    if (this.ground && !dashing && this.slipping()) {
      const s = Math.sign(this.vx) || this.facing;
      if (Math.abs(this.vx) < ICE.slideMin) this.vx = s * ICE.slideMin;
    }
    // Sturzflug: Vorwärtstempo gedrosselt
    if (this.slamming && !this.ground) {
      const cap = this.speed * SL.horizontalFactor;
      if (Math.abs(this.vx) > cap) this.vx = Math.sign(this.vx) * cap;
    }
    this.x += (this.vx + wind.vx) * dt;
    if (dashing && !this.ground) {
      // Dash in der Luft: schräg nach oben, ohne Schwerkraft
      this.vy = 0;
      this.y -= SH.boom.airDashRise * dt;
      return;
    }

    if (this.ground) {
      // bewegte Wolke nimmt Nimbus mit
      this.x += this.ground.dx || 0;
      if (!this.ground.active || !this.ground.walkable(this.x - fx, this.x + fx)) {
        // Über die Kante gelaufen: Coyote Time beginnt
        const left = this.ground;
        this.ground = null;
        this.leftGroundAt = now;
        this.vy = 0;
        this.emit('leave', left);
      } else {
        this.y = this.ground.surface;
        return;
      }
    }

    const holding = held && now < this.holdUntil && this.vy < 0;
    const prevY = this.y;
    if (this.slamming) slamStep(this, dt, gameConfig);
    else airStep(this, dt, holding, PH, wind.ay, gameConfig.wind.maxRise, wind.maxSink);

    // Einseitige Plattform: nur von oben kommend landen
    if (this.vy >= 0) {
      const tol = gameConfig.cloud.landingTolerance;
      for (const c of clouds) {
        if (!c.walkable(this.x - fx, this.x + fx)) continue;
        if (prevY <= c.prevSurface + tol && this.y >= c.surface) {
          this.land(c, now);
          break;
        }
      }
    }
  }

  /** Tempo Richtung Ziel (moveDir × speed) anpassen: am Boden direkt, in der Luft träger */
  runStep(dt) {
    const dir = this.moveDir;
    const target = dir * this.speed;
    let accel;
    if (this.ground) accel = dir === 0 ? P.decelGround : Math.sign(this.vx) === -dir ? P.turnGround : P.accelGround;
    else accel = dir === 0 ? P.decelAir : P.accelAir;
    // Eis: rutschig, ausser mit Cloudultra (Grip)
    if (this.slipping()) accel *= ICE.grip;
    // Speed-Boost: in der Luft bleibt der Schwung bis zur Landung
    if (this.keepMomentum && !this.ground && Math.abs(this.vx) > this.speed && Math.sign(this.vx) === dir) return;
    const diff = target - this.vx;
    const step = accel * dt;
    this.vx = Math.abs(diff) <= step ? target : this.vx + Math.sign(diff) * step;
    if (dir !== 0) this.setFacing(dir);
  }

  /** Cloudboom Strike: Sprint nach vorne. Gibt true zurück, wenn gedasht wurde. */
  dash(now) {
    if (this.shoe !== 'boom' || now < this.dashReadyAt) return false;
    if (!this.ground && this.airDashUsed) return false;
    if (!this.ground) this.airDashUsed = true;
    this.dashUntil = now + SH.boom.dashMs;
    this.dashReadyAt = now + SH.boom.cooldownMs;
    this.vx = this.facing * SH.boom.dashSpeed;
    if (!this.ground) this.vy = 0;
    this.emit('dash');
    return true;
  }

  /** Anteil bis der Dash wieder bereit ist (1 = bereit) */
  dashCharge(now) {
    if (this.shoe !== 'boom') return 1;
    return Math.min(1, 1 - (this.dashReadyAt - now) / SH.boom.cooldownMs);
  }

  /** Blickrichtung: Spiegeln um die Kopfmitte (Ursprung liegt nicht in der Bildmitte) */
  setFacing(dir) {
    if (dir === this.facing && this.flipX === dir < 0) return;
    this.facing = dir;
    this.setFlipX(dir < 0);
    this.setOrigin(dir < 0 ? 1 - this.anchor.x : this.anchor.x, this.anchor.y);
    // Kollisionsbox mitspiegeln
    const b = P.body;
    this.body?.setOffset(dir < 0 ? this.frame.width - b.offsetX - b.width : b.offsetX, b.offsetY);
  }

  squashStretch({ x, y, ms }) {
    if (this.juice) this.juice.stop();
    this.setScale(x, y);
    this.juice = this.scene.tweens.add({ targets: this, scaleX: 1, scaleY: 1, duration: ms, ease: 'Back.Out' });
  }

  hurt(now) {
    this.hurtUntil = now + P.hurtPoseMs;
    this.invulnerableUntil = now + P.invulnerableMs;
  }

  isInvulnerable(now) {
    return now < this.invulnerableUntil;
  }

  /** Bild passend zum Zustand wählen */
  updateVisual(now) {
    let want;
    if (now < this.hurtUntil) want = 'nimbus_hurt';
    else if (this.ground && Math.abs(this.vx) < P.idleBelow) want = 'idle';
    else if (this.ground) want = now - this.landedAt < gameConfig.timing.lowPointMs ? 'nimbus_land' : 'nimbus_run';
    else if (this.vy < 0 && !this.slamming) want = 'nimbus_jump';
    else want = 'nimbus_fall';

    if (want !== this.visual) {
      this.visual = want;
      if (want === 'nimbus_run' || want === 'nimbus_jump') this.play(want);
      else if (want === 'idle') this.stop().setTexture('nimbus_run', gameConfig.anims.idleFrame);
      else {
        this.stop();
        this.setTexture(want);
      }
    }
    // Laufanimation passt sich dem Tempo an
    if (this.visual === 'nimbus_run' && this.anims.isPlaying) {
      this.anims.timeScale = Phaser.Math.Clamp(Math.abs(this.vx) / Math.max(1, this.speed), 0.5, 1.4);
    }
    // Blinken während der Unverwundbarkeit
    if (this.isInvulnerable(now)) {
      this.setAlpha(Math.floor(now / P.blinkIntervalMs) % 2 ? 0.25 : 1);
    } else if (this.alpha !== 1) {
      this.setAlpha(1);
    }
  }
}
