import { Howl, Howler } from 'howler';

const SR = 22050;
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* WAV encoding                                                       */
/* ------------------------------------------------------------------ */

function encodeWav(samples: Float32Array): string {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const dv = new DataView(bytes.buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) dv.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  dv.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, SR, true);
  dv.setUint32(28, SR * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  writeStr(36, 'data');
  dv.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    dv.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const sub = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...sub);
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

/* ------------------------------------------------------------------ */
/* Tiny synth                                                         */
/* ------------------------------------------------------------------ */

function makeBuffer(seconds: number): Float32Array {
  return new Float32Array(Math.ceil(seconds * SR));
}

function osc(type: 'sine' | 'square' | 'saw' | 'triangle', phase: number): number {
  const p = phase - Math.floor(phase);
  switch (type) {
    case 'sine':
      return Math.sin(p * TAU);
    case 'square':
      return p < 0.5 ? 1 : -1;
    case 'saw':
      return p * 2 - 1;
    case 'triangle':
      return 1 - 4 * Math.abs(p - 0.5);
  }
}

interface ToneOpts {
  type?: 'sine' | 'square' | 'saw' | 'triangle';
  volume?: number;
  attack?: number;
  release?: number;
  slideTo?: number;
  vibrato?: number;
}

function addTone(
  buf: Float32Array,
  startSec: number,
  durSec: number,
  freq: number,
  opts: ToneOpts = {}
): void {
  const { type = 'sine', volume = 0.2, attack = 0.004, release = 0.06, slideTo, vibrato = 0 } = opts;
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= buf.length) continue;
    const t = i / SR;
    const rel = Math.max(0, 1 - t / durSec);
    const env = Math.min(1, t / Math.max(attack, 1e-4)) * (release > 0 ? Math.pow(rel, release) : 1);
    const f = slideTo === undefined ? freq : freq + (slideTo - freq) * (i / len);
    const vm = vibrato ? 1 + Math.sin(t * 42) * vibrato : 1;
    phase += (f * vm) / SR;
    buf[idx] += osc(type, phase) * env * volume;
  }
}

function addNoise(
  buf: Float32Array,
  startSec: number,
  durSec: number,
  volume: number,
  decay = 2,
  seed = 1
): void {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  let rng = seed >>> 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= buf.length) break;
    rng = (rng * 1664525 + 1013904223) >>> 0;
    const raw = rng / 0x100000000 * 2 - 1;
    prev = prev * 0.4 + raw * 0.6;
    const env = Math.pow(1 - i / len, decay);
    buf[idx] += (raw * 0.65 + prev * 0.35) * env * volume;
  }
}

/* ------------------------------------------------------------------ */
/* Sound design                                                       */
/* ------------------------------------------------------------------ */

function synthShot(): string {
  const b = makeBuffer(0.1);
  addTone(b, 0, 0.09, 1500, { type: 'square', volume: 0.15, slideTo: 520, release: 1.6 });
  addTone(b, 0, 0.06, 2400, { type: 'sine', volume: 0.1, slideTo: 900, release: 2 });
  addNoise(b, 0, 0.03, 0.05, 2.5, 7);
  return encodeWav(b);
}

function synthHit(): string {
  const b = makeBuffer(0.07);
  addNoise(b, 0, 0.06, 0.22, 3, 11);
  addTone(b, 0, 0.05, 320, { type: 'square', volume: 0.08, slideTo: 160, release: 2 });
  return encodeWav(b);
}

function synthExplosion(): string {
  const b = makeBuffer(0.65);
  addNoise(b, 0, 0.6, 0.42, 2.2, 23);
  addNoise(b, 0.02, 0.3, 0.2, 3, 91);
  addTone(b, 0, 0.5, 130, { type: 'sine', volume: 0.35, slideTo: 38, release: 2 });
  addTone(b, 0, 0.18, 70, { type: 'triangle', volume: 0.22, slideTo: 30, release: 3 });
  return encodeWav(b);
}

function synthBigExplosion(): string {
  const b = makeBuffer(1.3);
  addNoise(b, 0, 1.2, 0.5, 1.6, 57);
  addNoise(b, 0.05, 0.7, 0.28, 2.8, 133);
  addTone(b, 0, 1.1, 95, { type: 'sine', volume: 0.4, slideTo: 24, release: 2 });
  addTone(b, 0.1, 0.7, 180, { type: 'saw', volume: 0.12, slideTo: 40, release: 2 });
  return encodeWav(b);
}

function synthPickup(): string {
  const b = makeBuffer(0.26);
  addTone(b, 0, 0.09, 880, { type: 'triangle', volume: 0.24, release: 1 });
  addTone(b, 0.08, 0.16, 1318.5, { type: 'triangle', volume: 0.22, release: 1.5 });
  addTone(b, 0.08, 0.16, 1760, { type: 'sine', volume: 0.1, release: 2 });
  return encodeWav(b);
}

function synthBomb(): string {
  const b = makeBuffer(1.2);
  addTone(b, 0, 0.9, 420, { type: 'saw', volume: 0.22, slideTo: 30, release: 1.4 });
  addTone(b, 0, 0.35, 880, { type: 'square', volume: 0.08, slideTo: 120, release: 2 });
  addNoise(b, 0, 0.9, 0.35, 1.8, 71);
  addTone(b, 0.05, 0.9, 60, { type: 'sine', volume: 0.35, slideTo: 28, release: 2 });
  return encodeWav(b);
}

function synthWarning(): string {
  const b = makeBuffer(1.5);
  for (let i = 0; i < 6; i++) {
    addTone(b, i * 0.24, 0.2, i % 2 === 0 ? 620 : 415, {
      type: 'square',
      volume: 0.14,
      release: 0.7,
      vibrato: 0.01
    });
    addTone(b, i * 0.24, 0.2, i % 2 === 0 ? 1240 : 830, {
      type: 'sine',
      volume: 0.06,
      release: 1
    });
  }
  return encodeWav(b);
}

function synthLaser(): string {
  const b = makeBuffer(0.34);
  addTone(b, 0, 0.3, 1900, { type: 'saw', volume: 0.14, slideTo: 320, release: 1.8 });
  addTone(b, 0, 0.24, 950, { type: 'square', volume: 0.08, slideTo: 180, release: 2 });
  addNoise(b, 0, 0.12, 0.06, 2.4, 41);
  return encodeWav(b);
}

function synthMissile(): string {
  const b = makeBuffer(0.3);
  addNoise(b, 0, 0.26, 0.16, 1.8, 53);
  addTone(b, 0, 0.24, 240, { type: 'saw', volume: 0.1, slideTo: 90, release: 2 });
  return encodeWav(b);
}

function synthUpgrade(): string {
  const b = makeBuffer(0.7);
  const notes = [659.25, 880, 1174.66];
  notes.forEach((f, i) => {
    addTone(b, i * 0.08, 0.34, f, { type: 'triangle', volume: 0.16, release: 1.4 });
    addTone(b, i * 0.08, 0.34, f * 2, { type: 'sine', volume: 0.05, release: 2 });
  });
  return encodeWav(b);
}

function synthShield(): string {
  const b = makeBuffer(0.45);
  addTone(b, 0, 0.4, 600, { type: 'sine', volume: 0.18, slideTo: 1600, release: 1.2 });
  addTone(b, 0.02, 0.35, 1200, { type: 'triangle', volume: 0.12, slideTo: 2400, release: 1.5 });
  addNoise(b, 0, 0.2, 0.05, 3, 19);
  return encodeWav(b);
}

function synthGameOver(): string {
  const b = makeBuffer(1.3);
  const notes = [523.25, 392, 329.63, 261.63];
  notes.forEach((f, i) => {
    addTone(b, i * 0.24, 0.5, f, { type: 'triangle', volume: 0.2, release: 1.5 });
    addTone(b, i * 0.24, 0.5, f / 2, { type: 'sine', volume: 0.12, release: 1.5 });
  });
  return encodeWav(b);
}

function synthVictory(): string {
  const b = makeBuffer(1.8);
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => {
    addTone(b, i * 0.13, 0.6, f, { type: 'triangle', volume: 0.17, release: 1.2 });
    addTone(b, i * 0.13, 0.6, f * 2, { type: 'sine', volume: 0.06, release: 2 });
  });
  addTone(b, 0.65, 1.1, 261.63, { type: 'saw', volume: 0.08, release: 1.5 });
  addTone(b, 0.65, 1.1, 392, { type: 'saw', volume: 0.06, release: 1.5 });
  return encodeWav(b);
}

function synthMusic(): string {
  const bpm = 132;
  const step = 60 / bpm / 4;
  const steps = 64;
  const b = makeBuffer(step * steps);
  const chords = [
    [110, 130.81, 164.81, 220],
    [87.31, 110, 130.81, 174.61],
    [130.81, 164.81, 196, 261.63],
    [98, 123.47, 146.83, 196]
  ];
  const arpShape = [0, 2, 1, 3, 2, 1, 3, 2];

  for (let s = 0; s < steps; s++) {
    const t = s * step;
    const bar = Math.floor(s / 16);
    const chord = chords[bar];
    const root = chord[0];

    // bass pulse
    if (s % 16 === 0 || s % 16 === 6 || s % 16 === 10 || s % 16 === 14) {
      addTone(b, t, step * 1.6, root / 2, {
        type: 'saw',
        volume: 0.16,
        attack: 0.005,
        release: 1.4
      });
      addTone(b, t, step * 1.2, root, { type: 'square', volume: 0.035, release: 2 });
    }

    // arpeggio
    const note = chord[arpShape[s % 8]] * (s % 16 >= 8 ? 2 : 1);
    addTone(b, t, step * 0.92, note, {
      type: 'triangle',
      volume: 0.075,
      attack: 0.003,
      release: 1.1
    });
    addTone(b, t, step * 0.55, note * 2, { type: 'sine', volume: 0.035, release: 1.6 });

    // pad at bar start
    if (s % 16 === 0) {
      for (const f of chord) {
        addTone(b, t, step * 15.5, f, {
          type: 'sine',
          volume: 0.05,
          attack: 0.25,
          release: 0.35
        });
      }
    }

    // kick + hat
    if (s % 4 === 0) {
      addTone(b, t, 0.14, 140, { type: 'sine', volume: 0.42, slideTo: 42, release: 2.4 });
    }
    if (s % 4 === 2) {
      addNoise(b, t, 0.05, 0.09, 2.6, 900 + s);
    }
    if (s % 2 === 1) {
      addNoise(b, t, 0.022, 0.035, 2.2, 300 + s);
    }
  }

  // soft limiter / fade loop edges
  for (let i = 0; i < b.length; i++) {
    b[i] = Math.tanh(b[i] * 1.15) * 0.85;
  }
  return encodeWav(b);
}

/* ------------------------------------------------------------------ */
/* Audio manager                                                      */
/* ------------------------------------------------------------------ */

type SfxName =
  | 'shot'
  | 'hit'
  | 'explosion'
  | 'bigExplosion'
  | 'pickup'
  | 'bomb'
  | 'warning'
  | 'shield'
  | 'laser'
  | 'missile'
  | 'upgrade'
  | 'gameover'
  | 'victory';

const SFX_VOLUME: Record<SfxName, number> = {
  shot: 0.16,
  hit: 0.22,
  explosion: 0.4,
  bigExplosion: 0.6,
  pickup: 0.4,
  bomb: 0.55,
  warning: 0.4,
  shield: 0.4,
  laser: 0.32,
  missile: 0.26,
  upgrade: 0.42,
  gameover: 0.5,
  victory: 0.5
};

class GameAudio {
  private sfx: Partial<Record<SfxName, Howl>> = {};
  private music?: Howl;
  private initialized = false;
  private _muted = false;

  constructor() {
    try {
      this._muted = localStorage.getItem('neonwing.muted') === '1';
    } catch {
      this._muted = false;
    }
  }

  get muted(): boolean {
    return this._muted;
  }

  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    Howler.volume(0.85);

    const sources: Array<[SfxName, () => string]> = [
      ['shot', synthShot],
      ['hit', synthHit],
      ['explosion', synthExplosion],
      ['bigExplosion', synthBigExplosion],
      ['pickup', synthPickup],
      ['bomb', synthBomb],
      ['warning', synthWarning],
      ['shield', synthShield],
      ['laser', synthLaser],
      ['missile', synthMissile],
      ['upgrade', synthUpgrade],
      ['gameover', synthGameOver],
      ['victory', synthVictory]
    ];
    for (const [name, make] of sources) {
      this.sfx[name] = new Howl({
        src: [make()],
        format: ['wav'],
        volume: SFX_VOLUME[name],
        preload: true
      });
    }

    this.music = new Howl({
      src: [synthMusic()],
      format: ['wav'],
      loop: true,
      volume: 0.34,
      preload: true
    });
    Howler.mute(this._muted);
  }

  play(name: SfxName, rate = 1): void {
    if (this._muted) return;
    const s = this.sfx[name];
    if (!s) return;
    s.rate(rate);
    s.play();
  }

  startMusic(): void {
    if (!this.music || this.music.playing()) return;
    this.music.volume(0.34);
    this.music.play();
  }

  duckMusic(ducked: boolean): void {
    if (!this.music) return;
    this.music.volume(ducked ? 0.1 : 0.34);
  }

  unlock(): void {
    const ctx = Howler.ctx as AudioContext | undefined;
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    this.startMusic();
  }

  toggleMute(): boolean {
    this._muted = !this._muted;
    Howler.mute(this._muted);
    try {
      localStorage.setItem('neonwing.muted', this._muted ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
    return this._muted;
  }
}

export const audio = new GameAudio();
