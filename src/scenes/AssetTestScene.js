import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig.js';
import { de } from '../i18n/de.js';
import { DEBUG } from '../systems/Debug.js';
import { textStyle } from '../ui/textStyle.js';

// Testszene (Meilenstein 1): zeigt alle Assets in einem Raster.
// Spritesheets laufen als Animation, Töne lassen sich per Klick abspielen.

const GROUPS = [
  ['nimbus', (k) => k.startsWith('nimbus_')],
  ['cloud', (k) => (k.startsWith('cloud_') && k !== 'cloud_element') || k === 'thunder'],
  ['items', (k) => ['feather', 'cloud_element', 'old_shoe', 'checkpoint', 'finish'].includes(k)],
  ['bg', (k) => k.startsWith('bg_')],
  ['menu', (k) => k.startsWith('title_') || k.startsWith('finale_') || k.startsWith('shoe_') || k.startsWith('story_')],
  ['hud', (k) => k.startsWith('icon_') || k.startsWith('particle_')],
  ['music', (k) => k.startsWith('music_')],
  ['sfx', (k) => k.startsWith('sfx_')],
];

const LAYOUT = {
  margin: 32,
  top: 110,
  gap: 14,
  cell: { w: 184, h: 168, thumbH: 110 },
  wideCell: { w: 382, h: 168, thumbH: 110 },
  audioCell: { w: 184, h: 64 },
  headerH: 84,
};

const STATUS_COLOR = { placeholder: 0xffb347, final: 0x6ee7a0, wrong: 0xff5a5a };

export class AssetTestScene extends Phaser.Scene {
  constructor() {
    super('AssetTest');
  }

  create() {
    const { width, height } = this.scale;
    const manifest = this.registry.get('manifest');
    this.cameras.main.setBackgroundColor('#141a3a');
    this.playing = null;

    let y = LAYOUT.top;
    for (const [group, test] of GROUPS) {
      const items = manifest.assets.filter((a) => test(a.key));
      if (!items.length) continue;
      this.add.text(LAYOUT.margin, y, de.assetTest.groups[group], textStyle(22, { color: '#ffd23f' }));
      y += 40;
      let x = LAYOUT.margin;
      let rowH = 0;
      for (const a of items) {
        const size = this.cellSize(a);
        if (x + size.w > width - LAYOUT.margin) {
          x = LAYOUT.margin;
          y += rowH + LAYOUT.gap;
          rowH = 0;
        }
        this.drawCell(a, x, y, size);
        x += size.w + LAYOUT.gap;
        rowH = Math.max(rowH, size.h);
      }
      y += rowH + 36;
    }
    this.contentHeight = y;
    this.setupScrolling();
    this.drawHeader(manifest);

    // L: Etiketten über die Adresse umschalten (?labels=0 / 1)
    this.input.keyboard.on('keydown-L', () => {
      const url = new URL(window.location.href);
      url.searchParams.set('labels', this.registry.get('showLabels') ? '0' : '1');
      window.location.href = url.toString();
    });

    if (DEBUG) {
      this.fps = this.add.text(width - 12, height - 10, '', textStyle(14, { color: '#9be564' })).setOrigin(1, 1).setScrollFactor(0).setDepth(20);
    }
  }

  cellSize(a) {
    if (a.type === 'audio') return LAYOUT.audioCell;
    const wide = a.type === 'spritesheet' || a.width / a.height > 2.2;
    return wide ? LAYOUT.wideCell : LAYOUT.cell;
  }

  statusOf(a) {
    if (a.sizeMismatch) return 'wrong';
    return a.source;
  }

  drawCell(a, x, y, size) {
    const status = this.statusOf(a);
    const bg = this.add.graphics();
    bg.fillStyle(0x1f2752, 1);
    bg.fillRoundedRect(x, y, size.w, size.h, 12);
    bg.fillStyle(STATUS_COLOR[status], 1);
    bg.fillCircle(x + size.w - 14, y + 14, 6);

    if (a.type === 'audio') return this.drawAudioCell(a, x, y, size, bg);

    // Schachbrett zeigt Transparenz
    const tx = x + 8;
    const ty = y + 8;
    const tw = size.w - 16;
    const th = size.thumbH;
    const checker = this.add.graphics();
    const sq = 10;
    for (let i = 0; i < tw / sq; i++) {
      for (let j = 0; j < th / sq; j++) {
        checker.fillStyle((i + j) % 2 ? 0x2a3366 : 0x323c75, 1);
        checker.fillRect(tx + i * sq, ty + j * sq, Math.min(sq, tw - i * sq), Math.min(sq, th - j * sq));
      }
    }

    if (a.type === 'spritesheet') {
      // links die Animation, rechts das ganze Blatt
      const anim = this.add.sprite(tx + th / 2, ty + th / 2, a.key, 0);
      anim.setScale(Math.min(th / a.frameHeight, th / a.frameWidth));
      const animKey = a.key === 'thunder' ? 'thunder_idle' : `${a.key}_test`;
      if (!this.anims.exists(animKey)) {
        this.anims.create({ key: animKey, frames: this.anims.generateFrameNumbers(a.key), frameRate: 8, repeat: -1 });
      }
      anim.play(animKey);
      const sheetW = tw - th - 8;
      const sheet = this.add.image(tx + th + 8 + sheetW / 2, ty + th / 2, a.key).setFrame('__BASE');
      sheet.setScale(Math.min(sheetW / a.width, th / a.height));
    } else {
      const img = this.add.image(tx + tw / 2, ty + th / 2, a.key);
      img.setScale(Math.min(tw / a.width, th / a.height, 1.5));
    }

    const dims = a.frames ? `${a.width} × ${a.height}, ${a.frames} Frames` : `${a.width} × ${a.height}`;
    this.add.text(x + 10, y + th + 14, a.key, textStyle(14, { color: '#ffffff' }));
    const statusText = status === 'wrong' ? de.assetTest.wrongSize : de.assetTest[a.source];
    this.add.text(x + 10, y + th + 32, `${dims}  ${statusText}`, textStyle(12, { color: '#aab4e8', weight: '500' }));
  }

  drawAudioCell(a, x, y, size, bg) {
    const icon = this.add.graphics();
    const cx = x + 30;
    const cy = y + size.h / 2;
    const drawIcon = (playing) => {
      icon.clear();
      icon.fillStyle(playing ? gameConfig.ui.accent : 0xffffff, 1);
      icon.fillCircle(cx, cy, 18);
      icon.fillStyle(gameConfig.ui.ink, 1);
      if (playing) {
        icon.fillRect(cx - 6, cy - 7, 12, 14);
      } else {
        icon.fillTriangle(cx - 5, cy - 8, cx - 5, cy + 8, cx + 9, cy);
      }
    };
    drawIcon(false);
    this.add.text(x + 58, y + 14, a.key, textStyle(14));
    this.add.text(x + 58, y + 34, a.loop ? 'Loop' : de.assetTest[a.source], textStyle(12, { color: '#aab4e8', weight: '500' }));

    const zone = this.add.zone(x, y, size.w, size.h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerup', (p) => {
      if (this.dragged) return;
      if (this.playing) {
        const wasSame = this.playing.key === a.key;
        this.playing.sound.stop();
        this.playing.drawIcon(false);
        this.playing = null;
        if (wasSame) return;
      }
      const sound = this.sound.add(a.key, { loop: a.loop, volume: a.loop ? gameConfig.audio.musicVolume : gameConfig.audio.sfxVolume });
      sound.play();
      this.playing = { key: a.key, sound, drawIcon };
      drawIcon(true);
      sound.once('complete', () => {
        if (this.playing?.sound === sound) {
          drawIcon(false);
          this.playing = null;
        }
      });
    });
  }

  drawHeader(manifest) {
    const { width } = this.scale;
    const header = this.add.graphics().setScrollFactor(0).setDepth(10);
    header.fillStyle(0x0d1230, 0.94);
    header.fillRect(0, 0, width, LAYOUT.headerH);
    const st = (s) => s.setScrollFactor(0).setDepth(11);
    st(this.add.text(LAYOUT.margin, 16, de.assetTest.title, textStyle(28)));
    st(this.add.text(LAYOUT.margin, 54, de.assetTest.help, textStyle(14, { color: '#aab4e8', weight: '500' })));
    st(this.add.text(width - LAYOUT.margin, 20, de.assetTest.status(manifest.final, manifest.total), textStyle(18, { color: '#6ee7a0' })).setOrigin(1, 0));
    st(
      this.add
        .text(width - LAYOUT.margin, 50, this.registry.get('showLabels') ? de.assetTest.labelsOn : de.assetTest.labelsOff, textStyle(14, { color: '#aab4e8', weight: '500' }))
        .setOrigin(1, 0),
    );
  }

  setupScrolling() {
    const cam = this.cameras.main;
    const maxScroll = Math.max(0, this.contentHeight - this.scale.height);
    const clamp = () => (cam.scrollY = Phaser.Math.Clamp(cam.scrollY, 0, maxScroll));
    this.input.on('wheel', (_p, _o, _dx, dy) => {
      cam.scrollY += dy * 0.8;
      clamp();
    });
    let startY = 0;
    let startScroll = 0;
    this.input.on('pointerdown', (p) => {
      startY = p.y;
      startScroll = cam.scrollY;
      this.dragged = false;
    });
    this.input.on('pointermove', (p) => {
      if (!p.isDown) return;
      if (Math.abs(p.y - startY) > 8) this.dragged = true;
      cam.scrollY = startScroll - (p.y - startY);
      clamp();
    });
    const keys = this.input.keyboard.createCursorKeys();
    this.events.on('update', () => {
      if (keys.down.isDown) cam.scrollY += 12;
      if (keys.up.isDown) cam.scrollY -= 12;
      clamp();
    });
  }

  update() {
    if (this.fps) this.fps.setText(`${Math.round(this.game.loop.actualFps)} fps`);
  }
}
