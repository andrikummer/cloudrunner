import { describe, expect, it } from 'vitest';
import { assetSpec } from '../src/config/assetSpec.js';
import { buildPng } from '../scripts/lib/pixelPlaceholders.mjs';
import { readPng } from '../scripts/lib/imageSize.mjs';

describe('assetSpec', () => {
  it('hat eindeutige Schlüssel', () => {
    const keys = assetSpec.map((a) => a.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('Spritesheets: Breite = Frame-Breite × Frames', () => {
    for (const a of assetSpec.filter((x) => x.type === 'spritesheet')) {
      expect(a.width, a.key).toBe(a.frameWidth * a.frames);
      expect(a.height, a.key).toBe(a.frameHeight);
    }
  });

  it('enthält alle Assets aus dem Auftrag', () => {
    const keys = new Set(assetSpec.map((a) => a.key));
    const required = [
      'nimbus_run', 'nimbus_jump', 'nimbus_fall', 'nimbus_land', 'nimbus_hurt', 'thunder',
      'feather', 'cloud_element', 'old_shoe', 'checkpoint', 'finish', 'title_logo', 'title_bg', 'finale_bg',
      'icon_heart', 'icon_flow', 'icon_pause', 'icon_sound', 'particle_spark', 'particle_rain', 'particle_leaf',
      ...['normal', 'storm', 'rain', 'speed'].flatMap((t) => ['s', 'm', 'l'].map((s) => `cloud_${t}_${s}`)),
      ...[1, 2, 3].flatMap((n) => [`bg_l${n}_sky`, `bg_l${n}_far`, `bg_l${n}_mid`, `bg_l${n}_near`, `shoe_l${n}`, `music_l${n}`]),
      'music_title', 'music_finale',
    ];
    for (const k of required) expect(keys.has(k), k).toBe(true);
  });

  it('Platzhalter-PNGs haben exakt die Zielmasse', () => {
    for (const a of assetSpec.filter((x) => x.type !== 'audio')) {
      const size = readPng(buildPng(a, true));
      expect(size, a.key).toEqual({ width: a.width, height: a.height });
    }
  });
});
