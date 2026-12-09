import { gameConfig } from '../config/gameConfig.js';
import { SaveManager } from './SaveManager.js';
import { clampVolume } from '../ui/sliderMath.js';

// Musik und Effekte mit getrennter Lautstärke (gespeichert). Musik startet erst,
// wenn der Browser den Ton freigegeben hat (erste Interaktion), und wird weich überblendet.
// Im Flow-Modus wird die Musik lauter und schneller, in der Pause leiser.

const A = gameConfig.audio;

let game = null;
let music = null;
let musicKey = null;
let boost = 1; // Flow: lauter
let duck = 1; // Pause: leiser

const settings = () => SaveManager.getSettings();
const sound = () => game.sound;

function musicVolume() {
  return settings().muted ? 0 : Math.min(1, settings().musicVolume * boost * duck);
}

function sfxVolume() {
  return settings().muted ? 0 : settings().sfxVolume;
}

function applyMusicVolume() {
  if (music) music.setVolume(musicVolume());
}

export const AudioManager = {
  init(g) {
    game = g;
  },

  sfx(key, { volume = 1, rate = 1, detune = 0 } = {}) {
    if (!game || sfxVolume() === 0 || !game.cache.audio.exists(key)) return;
    sound().play(key, { volume: volume * sfxVolume(), rate, detune });
  },

  music(key) {
    if (!game || musicKey === key) return;
    // Level-Musik wird erst vor dem Level geladen: noch nicht da, später nochmals aufrufen
    if (!game.cache.audio.exists(key)) return;
    musicKey = key;
    boost = 1;
    duck = 1;
    const start = () => {
      if (musicKey !== key || music?.key === key) return;
      const old = music;
      if (old) fadeTo(old, 0, A.crossfadeMs, () => old.destroy());
      music = sound().add(key, { loop: true, volume: 0 });
      music.play();
      fadeTo(music, musicVolume(), A.crossfadeMs);
    };
    if (sound().locked) sound().once('unlocked', start);
    else start();
  },

  stopMusic() {
    if (!music) return;
    const old = music;
    music = null;
    musicKey = null;
    fadeTo(old, 0, A.crossfadeMs, () => old.destroy());
  },

  /** Flow-Modus: Musik schneller und lauter (an/aus) */
  setFlow(on) {
    boost = on ? A.flowMusicBoost : 1;
    if (music) music.setRate(on ? A.flowMusicRate : 1);
    applyMusicVolume();
  },

  /** Pause: Musik leiser (an/aus) */
  setDucked(on) {
    duck = on ? A.pauseDuck : 1;
    applyMusicVolume();
  },

  /** kind: 'music' oder 'sfx', value 0 bis 1 */
  setVolume(kind, value) {
    const v = clampVolume(value);
    SaveManager.setSetting(kind === 'music' ? 'musicVolume' : 'sfxVolume', v);
    applyMusicVolume();
    return v;
  },

  getVolume(kind) {
    return kind === 'music' ? settings().musicVolume : settings().sfxVolume;
  },

  setMuted(muted) {
    SaveManager.setSetting('muted', muted);
    applyMusicVolume();
  },

  isMuted() {
    return settings().muted;
  },
};

// Lautstärke über die Zeit ändern, ohne Szene (Musik läuft über Szenenwechsel hinweg)
function fadeTo(snd, target, ms, done) {
  const from = snd.volume;
  const t0 = performance.now();
  const tick = () => {
    if (!snd || snd.pendingRemove) return;
    const p = Math.min(1, (performance.now() - t0) / ms);
    snd.setVolume(from + (target - from) * p);
    if (p < 1) requestAnimationFrame(tick);
    else if (done) done();
  };
  tick();
}
