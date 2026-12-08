import Phaser from 'phaser';

// Sammelt Tastatur, Maus und Touch für das Spiel.
// Laufen: Pfeile links/rechts oder A/D. Springen: Leertaste, Pfeil hoch, W, Klick (nicht auf Knöpfen).
// Auf dem Handy: Pfeil-Knöpfe und Sprung-Knopf (TouchControls).
// Flow: F. Pause: Escape, P. Schuh wechseln: Q. Dash (Cloudboom Strike): Shift oder E.
// Sturzflug (in der Luft): Pfeil runter oder S, auf dem Handy der Knopf mit Pfeil nach unten.
export class InputController {
  constructor(scene) {
    this.scene = scene;
    this.jumpQueued = false;
    this.flowQueued = false;
    this.pauseQueued = false;
    this.pointerHeld = new Set();
    // Bildschirmbereiche mit Knöpfen (HUD): dort löst ein Tippen keinen Sprung aus
    this.blockers = [];

    const kb = scene.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    // Laufen: Pfeile oder A/D, auf dem Handy die Pfeil-Knöpfe
    this.leftKeys = [K.LEFT, K.A].map((k) => kb.addKey(k, true, false));
    this.rightKeys = [K.RIGHT, K.D].map((k) => kb.addKey(k, true, false));
    this.touchMove = { left: new Set(), right: new Set() };
    this.touchJump = new Set();
    this.jumpKeys = [K.SPACE, K.UP, K.W].map((k) => kb.addKey(k, true, false));
    for (const key of this.jumpKeys) key.on('down', () => (this.jumpQueued = true));
    kb.addKey(K.F).on('down', () => (this.flowQueued = true));
    // Schuhe: Q wechselt, Shift oder E löst die Fähigkeit aus (Dash)
    this.dashQueued = false;
    this.switchQueued = false;
    kb.addKey(K.Q).on('down', () => (this.switchQueued = true));
    kb.addKey(K.SHIFT).on('down', () => (this.dashQueued = true));
    kb.addKey(K.E).on('down', () => (this.dashQueued = true));
    this.slamQueued = false;
    for (const k of [K.DOWN, K.S]) kb.addKey(k, true, false).on('down', () => (this.slamQueued = true));
    kb.addKey(K.ESC).on('down', () => (this.pauseQueued = true));
    kb.addKey(K.P).on('down', () => (this.pauseQueued = true));

    scene.input.on('pointerdown', (pointer, over) => {
      if (over.length || this.blocked(pointer)) return;
      this.pointerHeld.add(pointer.id);
      this.jumpQueued = true;
    });
    const up = (pointer) => {
      this.pointerHeld.delete(pointer.id);
      this.touchUp(pointer.id);
    };
    scene.input.on('pointerup', up);
    scene.input.on('pointerupoutside', up);
  }

  addBlocker(rect) {
    this.blockers.push(rect);
  }

  blocked(pointer) {
    return this.blockers.some((r) => r.contains(pointer.x, pointer.y));
  }

  get jumpHeld() {
    return this.pointerHeld.size > 0 || this.touchJump.size > 0 || this.jumpKeys.some((k) => k.isDown);
  }

  /** -1 links, 1 rechts, 0 stehen */
  get moveDir() {
    const left = this.leftKeys.some((k) => k.isDown) || this.touchMove.left.size > 0;
    const right = this.rightKeys.some((k) => k.isDown) || this.touchMove.right.size > 0;
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  /** Touch-Knöpfe (TouchControls) */
  touchDown(button, pointerId) {
    if (button === 'dash') {
      this.dashQueued = true;
      return;
    }
    if (button === 'down') {
      this.slamQueued = true;
      return;
    }
    if (button === 'jump') {
      this.touchJump.add(pointerId);
      this.jumpQueued = true;
    } else this.touchMove[button].add(pointerId);
  }

  touchUp(pointerId) {
    this.touchJump.delete(pointerId);
    this.touchMove.left.delete(pointerId);
    this.touchMove.right.delete(pointerId);
  }

  queueFlow() {
    this.flowQueued = true;
  }

  queueSwitch() {
    this.switchQueued = true;
  }

  consumeDash() {
    const v = this.dashQueued;
    this.dashQueued = false;
    return v;
  }

  consumeSlam() {
    const v = this.slamQueued;
    this.slamQueued = false;
    return v;
  }

  consumeSwitch() {
    const v = this.switchQueued;
    this.switchQueued = false;
    return v;
  }

  /** Liefert true einmal pro Tastendruck */
  consumeJump() {
    const v = this.jumpQueued;
    this.jumpQueued = false;
    return v;
  }

  consumeFlow() {
    const v = this.flowQueued;
    this.flowQueued = false;
    return v;
  }

  consumePause() {
    const v = this.pauseQueued;
    this.pauseQueued = false;
    return v;
  }

  reset() {
    this.jumpQueued = this.flowQueued = this.pauseQueued = this.dashQueued = this.switchQueued = this.slamQueued = false;
    this.pointerHeld.clear();
    this.touchJump.clear();
    this.touchMove.left.clear();
    this.touchMove.right.clear();
    for (const k of [...this.jumpKeys, ...this.leftKeys, ...this.rightKeys]) k.reset();
  }
}
