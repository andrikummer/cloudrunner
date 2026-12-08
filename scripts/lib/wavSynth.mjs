// Synthetische Musik und Soundeffekte als WAV (16 Bit, mono), ohne Abhängigkeiten.
// Stil: Cyberpunk / Synthwave. Kleiner Synthesizer mit Oszillatoren ohne Aliasing (PolyBLEP),
// resonantem Filter, Hüllkurven, Sidechain-Pumpen, Echo und Hall. Musik ist nahtlos loopbar:
// Nachklänge (Echo, Hall, lange Töne) laufen über das Ende hinaus wieder am Anfang weiter.
// Alles eigene Kompositionen.

export const SR = 22050;
const TAU = Math.PI * 2;

export function encodeWav(samples, sr = SR) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Deterministischer Zufall (jeder Build klingt gleich)
function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Bausteine                                                            */
/* ------------------------------------------------------------------ */

// PolyBLEP: glättet die Sprünge von Sägezahn und Rechteck (weniger Klirren)
function blep(t, dt) {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

function wave(type, p, dt, pw = 0.5) {
  switch (type) {
    case 'sine':
      return Math.sin(TAU * p);
    case 'tri':
      return 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5);
    case 'saw':
      return 2 * p - 1 - blep(p, dt);
    case 'square':
    case 'pulse': {
      let v = p < pw ? 1 : -1;
      v += blep(p, dt);
      v -= blep((p + 1 - pw) % 1, dt);
      return v * 0.8;
    }
    default:
      return 0;
  }
}

// Zustandsvariabler Filter (stabil auch bei hoher Resonanz). mode: low, band, high
function makeFilter() {
  return { ic1: 0, ic2: 0, g: 0, k: 2, fc: -1, res: -1 };
}
function filterStep(f, x, fc, res, mode = 'low') {
  fc = Math.max(20, Math.min(fc, SR * 0.45));
  if (fc !== f.fc || res !== f.res) {
    f.g = Math.tan((Math.PI * fc) / SR);
    f.k = 2 - 2 * Math.min(res, 0.97);
    f.fc = fc;
    f.res = res;
  }
  const { g, k } = f;
  const a1 = 1 / (1 + g * (g + k));
  const a2 = g * a1;
  const a3 = g * a2;
  const v3 = x - f.ic2;
  const v1 = a1 * f.ic1 + a2 * v3;
  const v2 = f.ic2 + a2 * f.ic1 + a3 * v3;
  f.ic1 = 2 * v1 - f.ic1;
  f.ic2 = 2 * v2 - f.ic2;
  if (mode === 'band') return v1;
  if (mode === 'high') return x - k * v1 - v2;
  return v2;
}

function adsr(t, dur, { a = 0.005, d = 0.1, s = 1, r = 0.1 }) {
  let env;
  if (t < a) env = t / a;
  else if (t < a + d) env = 1 - (1 - s) * ((t - a) / d);
  else env = s;
  if (t > dur) env *= Math.max(0, 1 - (t - dur) / r);
  return env;
}

const SUPER = [-0.011, -0.0045, 0, 0.005, 0.0115];

/**
 * Ein Synth-Ton. Schreibt in buf (wrap = über das Ende an den Anfang, für Loops).
 * o: { start, dur, freq, to (Glide-Ziel), glide (s), wave, pw, voices (Supersaw), gain,
 *      env {a,d,s,r}, cutoff, res, fenv (Hz extra), fdecay, mode, pitch (Halbtöne Start-Abweichung),
 *      pdecay, vib (Tiefe in Halbtönen), drive, crush (Bits) }
 */
function voice(buf, o) {
  const env = o.env || {};
  const r = env.r ?? 0.1;
  const n = Math.floor((o.dur + r) * SR);
  const s0 = Math.floor(o.start * SR);
  const voices = o.voices ? SUPER : [0];
  const R = rng(o.seed ?? Math.floor(o.freq * 7));
  const phases = voices.map(() => (o.voices ? R() : 0));
  const f = makeFilter();
  const gain = (o.gain ?? 0.2) / Math.sqrt(voices.length);
  let fc = o.cutoff || 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let freq = o.freq;
    if (o.to) freq = o.freq * (o.to / o.freq) ** Math.min(1, t / (o.glide ?? o.dur));
    if (o.pitch) freq *= 2 ** ((o.pitch * Math.exp(-t / (o.pdecay ?? 0.05))) / 12);
    if (o.vib) freq *= 2 ** ((o.vib * Math.sin(TAU * 5.5 * t) * Math.min(1, t / 0.3)) / 12);
    let v = 0;
    for (let k = 0; k < voices.length; k++) {
      const fk = freq * (1 + voices[k]);
      const dt = fk / SR;
      phases[k] = (phases[k] + dt) % 1;
      v += wave(o.wave || 'saw', phases[k], dt, o.pw);
    }
    if (o.cutoff) {
      if ((i & 15) === 0) fc = o.cutoff + (o.fenv || 0) * Math.exp(-t / (o.fdecay ?? 0.15));
      v = filterStep(f, v, fc, o.res ?? 0.2, o.mode);
    }
    if (o.drive) v = Math.tanh(v * o.drive) / Math.tanh(o.drive);
    if (o.crush) v = Math.round(v * 2 ** o.crush) / 2 ** o.crush;
    let idx = s0 + i;
    if (o.wrap) idx = ((idx % buf.length) + buf.length) % buf.length;
    else if (idx >= buf.length) break;
    buf[idx] += v * adsr(t, o.dur, env) * gain;
  }
}

/** Rauschen mit Filter und Hüllkurve. gate: hartes Ende (Gated-Snare) */
function noise(buf, o) {
  const R = rng(o.seed ?? 7);
  const n = Math.floor(o.dur * SR);
  const s0 = Math.floor(o.start * SR);
  const f = makeFilter();
  const f2 = makeFilter();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = R() * 2 - 1;
    if (o.cutoff) {
      const fc = o.sweepTo ? o.cutoff * (o.sweepTo / o.cutoff) ** (t / o.dur) : o.cutoff;
      v = filterStep(f, v, fc, o.res ?? 0.1, o.mode || 'low');
    }
    if (o.highpass) v = filterStep(f2, v, o.highpass, 0.1, 'high');
    let env;
    if (o.swell) env = Math.sin(Math.PI * (t / o.dur));
    else if (o.rise) env = (t / o.dur) ** 2;
    else env = Math.min(1, t / (o.attack ?? 0.001)) * Math.exp(-t / (o.decay ?? 0.05));
    if (o.gate && t > o.gate) env *= Math.max(0, 1 - (t - o.gate) / 0.012);
    let idx = s0 + i;
    if (o.wrap) idx = ((idx % buf.length) + buf.length) % buf.length;
    else if (idx >= buf.length) break;
    buf[idx] += v * env * (o.gain ?? 0.2);
  }
}

/* ---------------- Schlagzeug ---------------- */

const drum = {
  kick(b, t, g = 0.9, wrap = false) {
    voice(b, { start: t, dur: 0.28, freq: 48, wave: 'sine', pitch: 30, pdecay: 0.035, gain: g, env: { a: 0.001, d: 0.28, s: 0, r: 0.05 }, wrap });
    noise(b, { start: t, dur: 0.012, gain: g * 0.35, decay: 0.004, highpass: 1500, wrap });
  },
  snare(b, t, g = 0.5, wrap = false, gate = 0.22) {
    voice(b, { start: t, dur: 0.12, freq: 185, wave: 'tri', pitch: 7, pdecay: 0.02, gain: g * 0.5, env: { a: 0.001, d: 0.12, s: 0, r: 0.03 }, wrap });
    noise(b, { start: t, dur: gate + 0.02, gain: g, decay: 0.35, cutoff: 6500, highpass: 900, gate, wrap, seed: 11 });
  },
  clap(b, t, g = 0.4, wrap = false) {
    [[0, 1, 0.01], [0.011, 0.8, 0.01], [0.022, 0.9, 0.09]].forEach(([o, k, d], i) =>
      noise(b, { start: t + o, dur: 0.16, gain: g * k, decay: d, cutoff: 1700, mode: 'band', res: 0.5, wrap, seed: 5 + i }),
    );
  },
  hat(b, t, g = 0.12, open = false, wrap = false) {
    noise(b, { start: t, dur: open ? 0.3 : 0.06, gain: g, decay: open ? 0.12 : 0.022, highpass: 7000, wrap, seed: 23 });
  },
  tom(b, t, m, g = 0.45, wrap = false) {
    voice(b, { start: t, dur: 0.3, freq: hz(m), wave: 'sine', pitch: 7, pdecay: 0.08, gain: g, env: { a: 0.001, d: 0.3, s: 0, r: 0.05 }, wrap });
  },
  crash(b, t, g = 0.18, wrap = false) {
    noise(b, { start: t, dur: 1.6, gain: g, decay: 0.5, highpass: 6000, wrap, seed: 31 });
  },
};

/* ---------------- Effekte auf ganzen Spuren (loopbar) ---------------- */

/** Echo mit Abschwächung, kreisförmig (fügt sich am Loop-Anfang an) */
function delay(src, sec, fb = 0.45, taps = 5, damp = 2500) {
  const len = src.length;
  const d = Math.round(sec * SR);
  const wet = new Float32Array(len);
  for (let k = 1; k <= taps; k++) {
    const g = fb ** k;
    const off = (d * k) % len;
    for (let i = 0; i < len; i++) wet[(i + off) % len] += src[i] * g;
  }
  const f = makeFilter();
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < len; i++) {
      const v = filterStep(f, wet[i], damp, 0.05);
      if (pass === 1) wet[i] = v;
    }
  }
  return wet;
}

/** Hall (Schroeder: 4 Kammfilter, 2 Allpässe), zweimal durchlaufen = nahtlos im Loop */
function reverb(src, size = 1, damp = 0.35, fb = 0.8) {
  const len = src.length;
  const combs = [558, 594, 638, 678].map((d) => ({ buf: new Float32Array(Math.round(d * size)), i: 0, lp: 0 }));
  const alls = [278, 220].map((d) => ({ buf: new Float32Array(d), i: 0 }));
  const out = new Float32Array(len);
  for (let pass = 0; pass < 2; pass++) {
    for (let n = 0; n < len; n++) {
      const x = src[n];
      let y = 0;
      for (const c of combs) {
        const v = c.buf[c.i];
        c.lp = v * (1 - damp) + c.lp * damp;
        c.buf[c.i] = x + c.lp * fb;
        c.i = (c.i + 1) % c.buf.length;
        y += v;
      }
      y *= 0.25;
      for (const a of alls) {
        const v = a.buf[a.i];
        const w = y + v * 0.5;
        a.buf[a.i] = w;
        a.i = (a.i + 1) % a.buf.length;
        y = v - w * 0.5;
      }
      if (pass === 1) out[n] = y;
    }
  }
  return out;
}

/** Hüllkurve fürs Pumpen: duckt nach jedem Kick und erholt sich (kreisförmig) */
function duckEnvelope(len, kicks, rel = 0.16) {
  const env = new Float32Array(len);
  const ks = [...new Set(kicks.map((t) => Math.round(t * SR) % len))].sort((a, b) => a - b);
  if (!ks.length) return env;
  let p = -1; // letzter Kick bis i
  for (let i = 0; i < len; i++) {
    while (p + 1 < ks.length && ks[p + 1] <= i) p++;
    const last = p >= 0 ? ks[p] : ks[ks.length - 1] - len;
    const t = (i - last) / SR;
    env[i] = Math.exp(-t / rel) * Math.min(1, t / 0.004 + 0.6);
  }
  return env;
}

function sidechain(buf, env, depth) {
  for (let i = 0; i < buf.length; i++) buf[i] *= 1 - depth * env[i];
}

function add(dst, src, g = 1) {
  for (let i = 0; i < dst.length; i++) dst[i] += src[i] * g;
}

function master(buf, peak = 0.88, drive = 1.3) {
  let max = 0;
  for (let i = 0; i < buf.length; i++) {
    buf[i] = Math.tanh(buf[i] * drive);
    max = Math.max(max, Math.abs(buf[i]));
  }
  const k = max > 0 ? peak / max : 1;
  for (let i = 0; i < buf.length; i++) buf[i] *= k;
  return buf;
}

/* ------------------------------------------------------------------ */
/* Musik                                                                */
/* ------------------------------------------------------------------ */

// Akkorde: [Grundton Bass, [Töne der Fläche]]. Melodien: pro Takt [Start in 16teln, Länge in 16teln, MIDI-Ton]
const TRACKS = {
  // Titel: ruhig, Neon-Skyline. a-Moll
  music_title: {
    bpm: 100, bars: 8,
    chords: [[45, [57, 60, 64, 67]], [41, [53, 57, 60, 64]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]]],
    bass: 'long', arp: { div: 8, oct: 12, pattern: [0, 2, 1, 3, 2, 1, 3, 0] }, drums: 'title', pump: 0.3,
    lead: { from: 4, wave: 'bell', bars: [
      [[0, 6, 76], [6, 2, 74], [8, 8, 72]],
      [[0, 6, 72], [6, 2, 74], [8, 8, 69]],
      [[0, 4, 67], [4, 4, 72], [8, 8, 76]],
      [[0, 6, 74], [6, 2, 71], [8, 8, 67]],
    ] },
  },
  // Level 1, City Run: Nacht über den Dächern, klassischer Synthwave. e-Moll
  music_l1: {
    bpm: 110, bars: 16,
    chords: [[40, [55, 59, 64, 67]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]], [38, [54, 57, 62, 66]]],
    bass: 'octave8', arp: { div: 16, oct: 12, pattern: [0, 1, 2, 3, 2, 1, 2, 3] }, drums: 'synthwave', pump: 0.38,
    lead: { from: 8, wave: 'saw', bars: [
      [[0, 4, 79], [4, 2, 78], [6, 2, 76], [8, 6, 71], [14, 2, 74]],
      [[0, 4, 76], [4, 2, 74], [6, 2, 72], [8, 8, 67]],
      [[0, 4, 74], [4, 2, 76], [6, 2, 79], [8, 4, 83], [12, 4, 81]],
      [[0, 6, 78], [6, 2, 76], [8, 8, 74]],
      [[0, 4, 79], [4, 2, 78], [6, 2, 76], [8, 6, 71], [14, 2, 83]],
      [[0, 4, 84], [4, 4, 83], [8, 8, 79]],
      [[0, 4, 79], [4, 4, 81], [8, 4, 83], [12, 4, 86]],
      [[0, 8, 86], [8, 8, 78]],
    ] },
  },
  // Level 2, Trail Run: dunkler, rollender Bass, Toms. d-Moll
  music_l2: {
    bpm: 118, bars: 16,
    chords: [[38, [53, 57, 62, 65]], [46, [53, 58, 62, 65]], [43, [55, 58, 62, 67]], [45, [52, 57, 61, 64]]],
    bass: 'roll16', arp: { div: 16, oct: 12, pattern: [0, 2, 3, 1, 2, 3, 0, 3] }, drums: 'trail', pump: 0.42,
    lead: { from: 8, wave: 'pulse', bars: [
      [[0, 3, 74], [3, 3, 77], [6, 2, 81], [8, 6, 79], [14, 2, 77]],
      [[0, 4, 77], [4, 4, 74], [8, 8, 70]],
      [[0, 3, 70], [3, 3, 74], [6, 2, 79], [8, 4, 77], [12, 4, 74]],
      [[0, 6, 73], [6, 2, 76], [8, 8, 81]],
      [[0, 2, 86], [2, 2, 84], [4, 4, 81], [8, 4, 77], [12, 4, 81]],
      [[0, 8, 82], [8, 4, 81], [12, 4, 77]],
      [[0, 4, 79], [4, 4, 77], [8, 4, 74], [12, 4, 70]],
      [[0, 12, 73], [12, 4, 76]],
    ] },
  },
  // Level 3, Race Day: Darksynth, verzerrter Bass, Four-on-the-floor. c-Moll
  music_l3: {
    bpm: 128, bars: 16,
    chords: [[36, [55, 60, 63, 67]], [44, [56, 60, 63, 68]], [39, [55, 58, 63, 67]], [46, [53, 58, 62, 65]]],
    bass: 'gallop', arp: { div: 16, oct: 24, pattern: [0, 3, 1, 3, 2, 3, 1, 3] }, drums: 'race', pump: 0.55,
    lead: { from: 8, wave: 'hard', bars: [
      [[0, 2, 72], [3, 2, 75], [6, 2, 79], [8, 2, 77], [10, 2, 75], [12, 4, 72]],
      [[0, 2, 72], [3, 2, 75], [6, 2, 80], [8, 2, 79], [10, 2, 75], [12, 4, 72]],
      [[0, 2, 75], [3, 2, 79], [6, 2, 82], [8, 2, 84], [10, 2, 82], [12, 4, 79]],
      [[0, 2, 77], [3, 2, 74], [6, 2, 70], [8, 4, 74], [12, 4, 77]],
      [[0, 2, 84], [3, 2, 87], [6, 2, 91], [8, 2, 89], [10, 2, 87], [12, 4, 84]],
      [[0, 2, 84], [3, 2, 87], [6, 2, 92], [8, 2, 91], [10, 2, 87], [12, 4, 84]],
      [[0, 2, 75], [3, 2, 79], [6, 2, 82], [8, 2, 84], [10, 2, 82], [12, 4, 79]],
      [[0, 8, 79], [8, 8, 74]],
    ] },
  },
  // Finale: Ziel erreicht, hell und gross. F-Dur
  music_finale: {
    bpm: 96, bars: 8,
    chords: [[41, [57, 60, 65, 69]], [36, [55, 60, 64, 67]], [38, [57, 62, 65, 69]], [46, [58, 62, 65, 70]]],
    bass: 'long', arp: { div: 8, oct: 12, pattern: [0, 1, 2, 3, 2, 3, 1, 2] }, drums: 'finale', pump: 0.3,
    lead: { from: 0, wave: 'saw', bars: [
      [[0, 4, 72], [4, 4, 77], [8, 6, 81], [14, 2, 79]],
      [[0, 8, 79], [8, 4, 76], [12, 4, 72]],
      [[0, 4, 74], [4, 4, 77], [8, 8, 81]],
      [[0, 4, 82], [4, 4, 81], [8, 8, 77]],
      [[0, 4, 84], [4, 4, 81], [8, 8, 77]],
      [[0, 4, 79], [4, 4, 76], [8, 8, 72]],
      [[0, 4, 77], [4, 4, 81], [8, 4, 86], [12, 4, 84]],
      [[0, 16, 82]],
    ] },
  },
};

// Schlagzeug-Muster pro Takt (16tel): Kick, Snare, Clap, Hi-Hat ('1' = zu), offene Hi-Hat
const GROOVES = {
  title: { kick: [0, 10], snare: [8], hat: '1.1.1.1.1.1.1.1.', soft: true, gate: 0.32 },
  synthwave: { kick: [0, 8, 10], snare: [4, 12], hat: '1.1.1.1.1.1.1.1.', open: [6, 14], gate: 0.22 },
  trail: { kick: [0, 6, 8, 14], snare: [4, 12], hat: '1111111111111111', open: [10], gate: 0.2 },
  race: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hat: '1111111111111111', open: [2, 6, 10, 14], gate: 0.18 },
  finale: { kick: [0, 7, 10], snare: [8], hat: '1.1.1.1.1.1.1.1.', open: [14], gate: 0.34 },
};

function renderMusic(def) {
  const beat = 60 / def.bpm;
  const bar = beat * 4;
  const st = bar / 16;
  const len = Math.round(def.bars * bar * SR);
  const W = true;
  const bus = {};
  for (const k of ['drums', 'bass', 'pad', 'arp', 'lead', 'fx']) bus[k] = new Float32Array(len);
  const kicks = [];
  const groove = GROOVES[def.drums];
  const half = def.bars / 2;

  for (let b = 0; b < def.bars; b++) {
    const [root, notes] = def.chords[b % def.chords.length];
    const t0 = b * bar;
    const intro = def.bars === 16 && b < 2; // erste zwei Takte etwas leerer
    const lastBar = b === def.bars - 1;
    const second = b >= half;

    // Fläche: Supersaw, in der zweiten Hälfte heller
    for (const m of notes) {
      voice(bus.pad, { start: t0, dur: bar * 0.98, freq: hz(m), wave: 'saw', voices: true, gain: 0.07, cutoff: 900, res: 0.15, fenv: second ? 900 : 400, fdecay: bar * 0.6, env: { a: 0.08, d: 0.3, s: 0.85, r: 0.4 }, wrap: W });
    }

    // Bass: gefilterter Sägezahn plus Sinus-Sub
    const gallop = def.bass === 'gallop';
    const bassNote = (s, l, m, accent = 1) =>
      voice(bus.bass, { start: t0 + s * st, dur: l * st * 0.9, freq: hz(m), wave: 'saw', gain: 0.32 * accent, cutoff: gallop ? 260 : 320, res: 0.35, fenv: gallop ? 1600 : 1100, fdecay: 0.07, drive: gallop ? 3.5 : 1.4, env: { a: 0.003, d: 0.15, s: 0.6, r: 0.04 }, wrap: W });
    const sub = () => voice(bus.bass, { start: t0, dur: bar * 0.95, freq: hz(root - 12), wave: 'sine', gain: 0.3, env: { a: 0.004, d: 0.1, s: 0.9, r: 0.05 }, wrap: W });
    if (def.bass === 'long') {
      voice(bus.bass, { start: t0, dur: bar * 0.95, freq: hz(root), wave: 'saw', gain: 0.22, cutoff: 260, res: 0.3, fenv: 500, fdecay: 0.5, env: { a: 0.01, d: 0.4, s: 0.7, r: 0.2 }, wrap: W });
    } else if (def.bass === 'octave8') {
      for (let s = 0; s < 16; s += 2) bassNote(s, 2, root + (s % 4 === 2 ? 12 : 0), s % 4 === 0 ? 1 : 0.8);
    } else if (def.bass === 'roll16') {
      for (let s = 0; s < 16; s++) bassNote(s, 1, root + (s % 4 === 3 ? 12 : 0), s % 4 === 0 ? 1 : 0.7);
    } else if (gallop) {
      for (const s of [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15]) bassNote(s, 1, root + (s === 15 ? 12 : 0), s % 4 === 0 ? 1 : 0.75);
    }
    sub();

    // Arpeggio: Pulswelle mit wanderndem Pulsbreite, Echo kommt später auf die ganze Spur
    if (!intro || b === 1) {
      const n = def.arp.div;
      const stepLen = bar / n;
      for (let s = 0; s < n; s++) {
        const idx = def.arp.pattern[s % def.arp.pattern.length];
        const m = notes[idx % notes.length] + def.arp.oct + (second && s % 8 >= 6 ? 12 : 0);
        voice(bus.arp, { start: t0 + s * stepLen, dur: stepLen * 0.55, freq: hz(m), wave: 'pulse', pw: 0.3 + 0.2 * Math.sin((b * n + s) * 0.21), gain: 0.085, cutoff: 1400, res: 0.3, fenv: 2600, fdecay: 0.05, env: { a: 0.002, d: 0.08, s: 0.3, r: 0.05 }, wrap: W });
      }
    }

    // Melodie
    const L = def.lead;
    if (b >= L.from) {
      for (const [s, l, m] of L.bars[(b - L.from) % L.bars.length]) {
        const start = t0 + s * st;
        const dur = l * st * 0.92;
        if (L.wave === 'bell') {
          voice(bus.lead, { start, dur, freq: hz(m), wave: 'sine', gain: 0.18, env: { a: 0.002, d: 0.6, s: 0.2, r: 0.4 }, wrap: W });
          voice(bus.lead, { start, dur: dur * 0.5, freq: hz(m) * 3.01, wave: 'sine', gain: 0.05, env: { a: 0.001, d: 0.25, s: 0, r: 0.2 }, wrap: W });
        } else if (L.wave === 'hard') {
          voice(bus.lead, { start, dur, freq: hz(m), wave: 'saw', voices: true, gain: 0.16, cutoff: 1800, res: 0.35, fenv: 2500, fdecay: 0.12, drive: 2, vib: 0.15, env: { a: 0.004, d: 0.2, s: 0.75, r: 0.12 }, wrap: W });
        } else {
          voice(bus.lead, { start, dur, freq: hz(m), wave: L.wave, pw: 0.42, voices: L.wave === 'saw', gain: L.wave === 'saw' ? 0.15 : 0.13, cutoff: 2200, res: 0.25, fenv: 1800, fdecay: 0.2, vib: 0.2, env: { a: 0.01, d: 0.3, s: 0.7, r: 0.18 }, wrap: W });
        }
      }
    }

    // Schlagzeug
    const soft = groove.soft && b < half;
    for (let s = 0; s < 16; s++) {
      const t = t0 + s * st;
      if (groove.kick.includes(s) && !(intro && s !== 0)) {
        drum.kick(bus.drums, t, soft ? 0.6 : 0.95, W);
        kicks.push(t);
      }
      if (!intro && !soft && groove.snare.includes(s)) drum.snare(bus.drums, t, 0.5, W, groove.gate);
      if (!intro && groove.clap?.includes(s)) drum.clap(bus.drums, t, 0.35, W);
      if (groove.hat[s] === '1' && !(intro && s % 4)) drum.hat(bus.drums, t, s % 4 === 2 ? 0.13 : 0.075, false, W);
      if (!intro && second && groove.open?.includes(s)) drum.hat(bus.drums, t, 0.1, true, W);
    }
    // Tom-Fill im letzten Takt jeder Hälfte, Becken am Anfang jeder Hälfte
    if ((b === half - 1 || lastBar) && def.drums !== 'title') {
      [[12, 50], [13, 47], [14, 43], [15, 40]].forEach(([s, m]) => drum.tom(bus.drums, t0 + s * st, m, 0.4, W));
    }
    if ((b === 0 || b === half) && def.bars === 16) drum.crash(bus.drums, t0, 0.09, W);
    // Anlauf in den Loop-Anfang: Rauschen steigt im letzten Takt
    if (lastBar) noise(bus.fx, { start: t0, dur: bar, gain: 0.12, rise: true, cutoff: 600, sweepTo: 8000, res: 0.4, mode: 'band', wrap: W });
  }

  // Pumpen nach dem Kick
  const duck = duckEnvelope(len, kicks);
  sidechain(bus.bass, duck, def.pump * 0.8);
  sidechain(bus.pad, duck, def.pump);
  sidechain(bus.arp, duck, def.pump);

  const out = new Float32Array(len);
  add(out, bus.drums, 0.9);
  add(out, bus.bass, 0.9);
  add(out, bus.pad, 0.75);
  add(out, bus.arp, 0.6);
  add(out, bus.lead, 0.75);
  add(out, bus.fx, 0.8);
  // Echo (punktierte Achtel) für Arpeggio und Melodie, Hall für alles Melodische und die Snare
  add(out, delay(bus.arp, beat * 0.75, 0.42, 4, 2200), 0.3);
  add(out, delay(bus.lead, beat * 0.75, 0.38, 4, 3000), 0.32);
  const send = new Float32Array(len);
  add(send, bus.pad, 0.5);
  add(send, bus.lead, 0.6);
  add(send, bus.arp, 0.3);
  add(send, bus.drums, 0.18);
  add(out, reverb(send, 1.2, 0.4, 0.82), 0.5);
  return master(out, 0.86, 1.25);
}

/* ------------------------------------------------------------------ */
/* Soundeffekte                                                         */
/* ------------------------------------------------------------------ */

// Für Effekte: Echo und Hall ohne Loop
function delayOnce(src, sec, fb, taps) {
  const d = Math.round(sec * SR);
  const wet = new Float32Array(src.length);
  for (let k = 1; k <= taps; k++) for (let i = 0; i + d * k < src.length; i++) wet[i + d * k] += src[i] * fb ** k;
  return wet;
}
function reverbTail(src) {
  const len = src.length;
  const combs = [558, 594, 638, 678].map((d) => ({ buf: new Float32Array(Math.round(d * 0.9)), i: 0, lp: 0 }));
  const alls = [278, 220].map((d) => ({ buf: new Float32Array(d), i: 0 }));
  const out = new Float32Array(len);
  for (let n = 0; n < len; n++) {
    let y = 0;
    for (const c of combs) {
      const v = c.buf[c.i];
      c.lp = v * 0.65 + c.lp * 0.35;
      c.buf[c.i] = src[n] + c.lp * 0.75;
      c.i = (c.i + 1) % c.buf.length;
      y += v;
    }
    y *= 0.25;
    for (const a of alls) {
      const v = a.buf[a.i];
      const w = y + v * 0.5;
      a.buf[a.i] = w;
      a.i = (a.i + 1) % a.buf.length;
      y = v - w * 0.5;
    }
    out[n] = y;
  }
  return out;
}

const fx = (sec, fn, { verb = 0, echo = 0 } = {}) => {
  let buf = new Float32Array(Math.round(sec * SR));
  fn(buf);
  if (echo) add(buf, delayOnce(buf, echo, 0.35, 3), 1);
  if (verb) add(buf, reverbTail(buf), verb);
  buf = master(buf, 0.9, 1.1);
  // weiche Ränder gegen Knacksen
  const n = Math.floor(0.003 * SR);
  for (let i = 0; i < n && i < buf.length; i++) {
    buf[i] *= i / n;
    buf[buf.length - 1 - i] *= i / n;
  }
  return buf;
};

const SFX = {
  // Sprung: kurzer Laser-Chirp nach oben mit Luftzug
  sfx_jump: () => fx(0.24, (b) => {
    voice(b, { start: 0, dur: 0.11, freq: hz(64), to: hz(83), glide: 0.09, wave: 'pulse', pw: 0.25, gain: 0.3, cutoff: 1800, res: 0.4, fenv: 4000, fdecay: 0.06, env: { a: 0.001, d: 0.1, s: 0.3, r: 0.06 } });
    noise(b, { start: 0, dur: 0.18, gain: 0.12, swell: true, cutoff: 1500, sweepTo: 6000, mode: 'band', res: 0.3 });
  }),
  // Landung: dumpfer Kick mit Klick
  sfx_land: () => fx(0.2, (b) => {
    drum.kick(b, 0, 0.8);
    noise(b, { start: 0, dur: 0.08, gain: 0.15, decay: 0.02, cutoff: 2500 });
  }),
  // Einfedern: steigender Bit-Blip
  sfx_spring: () => fx(0.18, (b) => {
    voice(b, { start: 0, dur: 0.13, freq: hz(70), to: hz(86), wave: 'square', gain: 0.18, cutoff: 3000, res: 0.5, env: { a: 0.01, d: 0.1, s: 0.5, r: 0.04 }, crush: 5 });
  }),
  // Good: zwei digitale Töne
  sfx_good: () => fx(0.4, (b) => {
    voice(b, { start: 0, dur: 0.06, freq: hz(76), wave: 'pulse', pw: 0.35, gain: 0.28, cutoff: 3500, env: { a: 0.001, d: 0.1, s: 0.3, r: 0.05 } });
    voice(b, { start: 0.07, dur: 0.12, freq: hz(83), wave: 'pulse', pw: 0.35, gain: 0.28, cutoff: 3500, env: { a: 0.001, d: 0.15, s: 0.3, r: 0.08 } });
  }, { echo: 0.09 }),
  // Perfect: helles Arpeggio, Laser-Zischen, Echo
  sfx_perfect: () => fx(0.9, (b) => {
    [79, 83, 86, 91, 95].forEach((m, i) => voice(b, { start: i * 0.035, dur: 0.09, freq: hz(m), wave: 'saw', voices: true, gain: 0.24, cutoff: 2500, res: 0.4, fenv: 5000, fdecay: 0.08, env: { a: 0.001, d: 0.2, s: 0.2, r: 0.15 } }));
    voice(b, { start: 0, dur: 0.25, freq: hz(96), to: hz(108), wave: 'sine', gain: 0.1, env: { a: 0.001, d: 0.25, s: 0, r: 0.1 } });
    noise(b, { start: 0.1, dur: 0.5, gain: 0.06, decay: 0.2, highpass: 8000 });
  }, { echo: 0.11, verb: 0.35 }),
  // Feder: Kristall-Blip
  sfx_feather: () => fx(0.3, (b) => {
    voice(b, { start: 0, dur: 0.04, freq: hz(93), wave: 'sine', gain: 0.3, env: { a: 0.001, d: 0.12, s: 0, r: 0.1 } });
    voice(b, { start: 0.035, dur: 0.06, freq: hz(100), wave: 'pulse', pw: 0.2, gain: 0.12, cutoff: 6000, env: { a: 0.001, d: 0.1, s: 0, r: 0.1 } });
  }, { echo: 0.07 }),
  // Cloud-Element: Power-up, Aufwärts-Sweep und Akkord
  sfx_element: () => fx(1.3, (b) => {
    voice(b, { start: 0, dur: 0.35, freq: hz(55), to: hz(79), wave: 'saw', voices: true, gain: 0.18, cutoff: 600, res: 0.6, fenv: 6000, fdecay: 0.3, env: { a: 0.01, d: 0.3, s: 0.6, r: 0.1 } });
    [79, 83, 86, 91].forEach((m, i) => voice(b, { start: 0.3 + i * 0.06, dur: 0.5, freq: hz(m), wave: 'pulse', pw: 0.3, gain: 0.14, cutoff: 3500, env: { a: 0.002, d: 0.5, s: 0.3, r: 0.3 } }));
  }, { echo: 0.13, verb: 0.4 }),
  // Treffer: Glitch nach unten
  sfx_hurt: () => fx(0.45, (b) => {
    voice(b, { start: 0, dur: 0.32, freq: 520, to: 70, wave: 'square', gain: 0.3, cutoff: 2500, res: 0.5, crush: 3, drive: 3, env: { a: 0.001, d: 0.3, s: 0.4, r: 0.08 } });
    for (let i = 0; i < 4; i++) noise(b, { start: i * 0.05, dur: 0.03, gain: 0.25, decay: 0.01, cutoff: 3000 - i * 500, seed: 40 + i });
  }),
  // Checkpoint: Synth-Glocke und Akkord
  sfx_checkpoint: () => fx(1.1, (b) => {
    [[81, 0], [88, 0.09], [93, 0.18]].forEach(([m, t]) => {
      voice(b, { start: t, dur: 0.1, freq: hz(m), wave: 'sine', gain: 0.28, env: { a: 0.001, d: 0.6, s: 0, r: 0.3 } });
      voice(b, { start: t, dur: 0.05, freq: hz(m) * 3.5, wave: 'sine', gain: 0.07, env: { a: 0.001, d: 0.2, s: 0, r: 0.1 } });
    });
    [69, 73, 76].forEach((m) => voice(b, { start: 0.2, dur: 0.6, freq: hz(m), wave: 'saw', voices: true, gain: 0.07, cutoff: 1500, env: { a: 0.05, d: 0.4, s: 0.5, r: 0.3 } }));
  }, { verb: 0.4 }),
  // Flow: Turbo-Anlauf, steigender Supersaw-Akkord
  sfx_flow: () => fx(1.2, (b) => {
    noise(b, { start: 0, dur: 0.9, gain: 0.25, rise: true, cutoff: 400, sweepTo: 9000, mode: 'band', res: 0.5 });
    [48, 55, 60, 64, 67].forEach((m) => voice(b, { start: 0.1, dur: 0.75, freq: hz(m), to: hz(m + 12), glide: 0.7, wave: 'saw', voices: true, gain: 0.08, cutoff: 500, res: 0.4, fenv: 0, env: { a: 0.3, d: 0.2, s: 1, r: 0.3 } }));
    drum.kick(b, 0.85, 0.7);
  }, { verb: 0.3 }),
  // Wind: Rauschen mit wanderndem Resonanzfilter
  sfx_wind: () => fx(1.3, (b) => {
    noise(b, { start: 0, dur: 1.3, gain: 0.5, swell: true, cutoff: 300, sweepTo: 1800, mode: 'band', res: 0.75 });
    noise(b, { start: 0, dur: 1.3, gain: 0.12, swell: true, highpass: 3000 });
  }),
  // Donner/Blitz: elektrisches Knistern, dann Tiefe
  sfx_thunder: () => fx(1.7, (b) => {
    for (let i = 0; i < 9; i++) noise(b, { start: i * 0.017 * (1 + (i % 3)), dur: 0.03, gain: 0.45, decay: 0.008, highpass: 2000, seed: 60 + i });
    voice(b, { start: 0, dur: 0.18, freq: 1200, to: 90, wave: 'saw', gain: 0.25, crush: 3, env: { a: 0.001, d: 0.15, s: 0.2, r: 0.05 } });
    noise(b, { start: 0.04, dur: 1.6, gain: 0.7, decay: 0.55, cutoff: 240, seed: 5 });
    voice(b, { start: 0.04, dur: 0.7, freq: 55, to: 32, wave: 'sine', gain: 0.5, env: { a: 0.002, d: 0.6, s: 0.2, r: 0.3 } });
  }),
  // Level geschafft: Synthwave-Fanfare
  sfx_win: () => fx(1.8, (b) => {
    [72, 76, 79, 84].forEach((m, i) => voice(b, { start: i * 0.1, dur: 0.09, freq: hz(m), wave: 'pulse', pw: 0.3, gain: 0.22, cutoff: 3500, env: { a: 0.001, d: 0.15, s: 0.3, r: 0.08 } }));
    [60, 64, 67, 72, 76].forEach((m) => voice(b, { start: 0.42, dur: 0.9, freq: hz(m), wave: 'saw', voices: true, gain: 0.08, cutoff: 1200, res: 0.3, fenv: 3000, fdecay: 0.4, env: { a: 0.02, d: 0.5, s: 0.6, r: 0.4 } }));
    drum.kick(b, 0.42, 0.8);
    drum.snare(b, 0.42, 0.4, false, 0.3);
  }, { echo: 0.14, verb: 0.35 }),
  // Verloren: absteigend, endet wie ein Bandstopp
  sfx_lose: () => fx(1.3, (b) => {
    [67, 63, 60, 55].forEach((m, i) => voice(b, { start: i * 0.18, dur: 0.16, freq: hz(m), wave: 'saw', voices: true, gain: 0.14, cutoff: 1400, res: 0.3, env: { a: 0.005, d: 0.3, s: 0.4, r: 0.1 } }));
    voice(b, { start: 0.72, dur: 0.5, freq: hz(43), to: hz(24), wave: 'saw', gain: 0.25, cutoff: 900, drive: 2, env: { a: 0.005, d: 0.5, s: 0.5, r: 0.1 } });
  }, { verb: 0.3 }),
  // Knopf: kurzer UI-Blip
  sfx_click: () => fx(0.07, (b) => {
    voice(b, { start: 0, dur: 0.025, freq: hz(88), wave: 'pulse', pw: 0.25, gain: 0.3, cutoff: 5000, env: { a: 0.001, d: 0.03, s: 0, r: 0.02 } });
  }),
  // Dash (Cloudboom Strike): Laser-Sprint
  sfx_dash: () => fx(0.4, (b) => {
    voice(b, { start: 0, dur: 0.22, freq: hz(88), to: hz(52), glide: 0.2, wave: 'saw', voices: true, gain: 0.22, cutoff: 3500, res: 0.6, env: { a: 0.001, d: 0.2, s: 0.5, r: 0.08 } });
    noise(b, { start: 0, dur: 0.3, gain: 0.25, decay: 0.12, cutoff: 5000, sweepTo: 500, mode: 'band', res: 0.5 });
  }, { echo: 0.06 }),
  // Sturzflug: Pfeifen nach unten
  sfx_slam: () => fx(0.35, (b) => {
    voice(b, { start: 0, dur: 0.3, freq: hz(84), to: hz(48), wave: 'square', pw: 0.3, gain: 0.18, cutoff: 2500, res: 0.5, env: { a: 0.002, d: 0.3, s: 0.6, r: 0.04 } });
    noise(b, { start: 0, dur: 0.32, gain: 0.25, rise: true, cutoff: 3000, sweepTo: 700, mode: 'band', res: 0.4 });
  }),
  // Stampf-Landung: schwerer Aufprall
  sfx_impact: () => fx(0.6, (b) => {
    drum.kick(b, 0, 1);
    voice(b, { start: 0, dur: 0.4, freq: 70, to: 38, wave: 'saw', gain: 0.35, cutoff: 400, drive: 3, env: { a: 0.001, d: 0.35, s: 0.1, r: 0.1 } });
    noise(b, { start: 0, dur: 0.4, gain: 0.4, decay: 0.12, cutoff: 1800, sweepTo: 300 });
  }, { verb: 0.25 }),
  // Schuhwechsel: Einrasten mit Synth-Bestätigung
  sfx_switch: () => fx(0.3, (b) => {
    noise(b, { start: 0, dur: 0.02, gain: 0.4, decay: 0.006, highpass: 3000 });
    voice(b, { start: 0.02, dur: 0.05, freq: hz(76), wave: 'pulse', pw: 0.3, gain: 0.22, cutoff: 4000, env: { a: 0.001, d: 0.06, s: 0, r: 0.03 } });
    voice(b, { start: 0.08, dur: 0.08, freq: hz(83), wave: 'pulse', pw: 0.3, gain: 0.22, cutoff: 4000, env: { a: 0.001, d: 0.1, s: 0, r: 0.05 } });
  }, { echo: 0.06 }),
  // Blitz-Warnung: kurzer Alarm-Piep
  sfx_warn: () => fx(0.16, (b) => {
    voice(b, { start: 0, dur: 0.07, freq: hz(93), wave: 'square', gain: 0.2, cutoff: 4500, env: { a: 0.001, d: 0.06, s: 0.6, r: 0.03 } });
  }),
};

export function buildWav(asset) {
  if (TRACKS[asset.key]) return encodeWav(renderMusic(TRACKS[asset.key]));
  if (SFX[asset.key]) return encodeWav(SFX[asset.key]());
  // Unbekannter Schlüssel: kurzer neutraler Ton
  return encodeWav(fx(0.2, (b) => voice(b, { start: 0, dur: 0.15, freq: 660, wave: 'sine', gain: 0.3, env: { d: 0.1, s: 0 } })));
}
