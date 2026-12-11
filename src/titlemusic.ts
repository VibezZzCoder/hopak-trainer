// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The title screen's music: an original tune, played by synthesizers built here with Web Audio (no recordings,
// no samples). A hard-bass kick and pumping off-beat bass under a folk-style melody on a bayan-like reed voice and
// a plucked balalaika-like string, in D minor, two beats to the bar like a hopak.
//
// The music keeps the dancer's time, not its own. Every beat is a moment of the title medley (a landing, a kick at
// full stretch, the bottom of a squat), so the tempo moves with the steps, from about 105 to 140 beats a minute,
// the way a band follows a dancer. While the music plays it is also the dancer's clock: the title asks it where
// the round has got to, as heard through the speakers, so the two can never drift apart.
import type { Beat } from './titleart';

// ---------- The tune ----------
// One round of the medley is 24 beats. The bars follow the steps, two beats to a bar as in a hopak, so every new
// step starts a new bar and a new chord: the split jumps get three bars and a one-beat bar, the next three steps two
// bars each, the leaning kicks two bars and a one-beat bar. The last beat of each step is where the tempo moves to
// the next step's, so that beat carries a fill fitted to its own length instead of the steady pulse.
// Each bar is written in sixteenths (four to a beat). Five rounds make the whole piece (about 58 s): A, B (the
// answer, higher), the balalaika taking A, the third tune with the reed doubled, and a lighter round on B with a soft
// kick that rises back into the top.
type Bar = string;
const BARS = [2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1];
const TUNE_A: Bar[] = [
  'D5:2 A4:2 D5:2 E5:1 F5:1', 'E5:2 D5:2 C#5:2 D5:2', 'Bb4:2 D5:2 G5:2 F5:1 E5:1', 'E5:1 D5:1 C#5:1 E5:1',
  'F5:2 A5:2 F5:1 E5:1 D5:2', 'E5:1 F5:1 G5:2 E5:2 C5:2',
  'A5:2 F5:2 C6:2 A5:2', 'G5:1 F5:1 E5:1 F5:1 E5:2 C#5:2',
  'D5:1 E5:1 F5:1 G5:1 A5:2 D6:2', 'D6:1 C6:1 Bb5:1 A5:1 Bb5:2 F5:2',
  'G5:2 Bb5:2 A5:1 G5:1 F5:1 E5:1', 'E5:2 C#5:2 E5:2 A5:2', 'G5:1 F5:1 E5:1 C#5:1',
];
const TUNE_B: Bar[] = [
  'F5:1 E5:1 F5:1 A5:1 D6:2 A5:2', 'F5:1 E5:1 F5:1 A5:1 D5:4', 'G5:1 A5:1 Bb5:1 A5:1 G5:2 D5:2', 'C#5:1 E5:1 A5:1 G5:1',
  'F5:2 D5:2 A5:2 F5:2', 'G5:1 E5:1 C5:1 E5:1 G5:2 C6:2',
  'A5:1 G5:1 F5:1 A5:1 C6:2 A5:2', 'E5:1 A5:1 C#6:2 E6:2 C#6:2',
  'D6:2 A5:2 F5:2 D5:2', 'F5:1 Bb5:1 D6:1 Bb5:1 F5:2 D5:2',
  'G5:1 Bb5:1 D6:1 Bb5:1 G5:2 Bb5:2', 'A5:2 E5:2 C#5:2 E5:2', 'A5:1 G5:1 E5:1 C#5:1',
];
// The third tune: repeated-note figures, and on each step's last beat a long note held through the change of tempo.
const TUNE_C: Bar[] = [
  'A5:1 A5:1 F5:1 D5:1 A5:2 F5:2', 'G5:1 F5:1 E5:1 D5:1 E5:1 F5:1 D5:2', 'D6:2 Bb5:1 G5:1 D5:2 G5:2', 'A5:1 G5:1 F5:1 E5:1',
  'F5:1 F5:1 A5:1 F5:1 D6:2 A5:2', 'G5:1 G5:1 C6:1 G5:1 E5:4',
  'C6:1 A5:1 F5:1 A5:1 C6:2 A5:2', 'C#6:2 A5:2 E5:4',
  'D5:1 F5:1 A5:1 D6:1 C#6:1 D6:1 A5:2', 'Bb5:1 A5:1 G5:1 F5:1 D5:4',
  'G5:1 A5:1 Bb5:1 C6:1 D6:2 Bb5:2', 'A5:1 Bb5:1 A5:1 G5:1 E5:2 C#5:2', 'E5:1 G5:1 E5:1 C#5:1',
];
// One chord to a bar: root for the bass, and the notes the balalaika strums.
const Dm = { root: 38, tones: [62, 65, 69] }, Gm = { root: 43, tones: [62, 67, 70] }, Amaj = { root: 45, tones: [61, 64, 69] },
  A7 = { root: 45, tones: [61, 64, 67] }, C = { root: 36, tones: [60, 64, 67] }, F = { root: 41, tones: [60, 65, 69] }, Bb = { root: 46, tones: [62, 65, 70] };
const CHORDS = [Dm, Dm, Gm, Amaj, Dm, C, F, Amaj, Dm, Bb, Gm, Amaj, A7];
export const BEATS = BARS.reduce((a, b) => a + b, 0);
const ROUNDS = 5;
const SCALE = [2, 4, 5, 7, 9, 10, 0, 1];   // D minor, with both C and C sharp
/** For each beat of the round: its bar, and whether it is the bar's first beat. */
const BAR_OF: number[] = [], DOWN: boolean[] = [], BAR_AT: number[] = [];
BARS.forEach((n, b) => { BAR_AT.push(BAR_OF.length); for (let j = 0; j < n; j++) { BAR_OF.push(b); DOWN.push(j === 0); } });
/** Whether beat `k` of the piece starts a bar of the tune (Follow along starts each repeat on one). */
export const isDownbeat = (k: number) => DOWN[((k % BEATS) + BEATS) % BEATS];

interface Note { at: number; len: number; midi: number }   // in sixteenths from the start of the round
const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiOf(n: string) {
  const m = n.match(/^([A-G])(#|b)?(\d)$/);
  if (!m) throw new Error('bad note ' + n);
  return 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
function parse(bars: Bar[]): Note[] {
  const out: Note[] = [];
  bars.forEach((bar, b) => {
    const from = BAR_AT[b] * 4, size = BARS[b] * 4;
    let at = from;
    for (const tok of bar.split(' ')) {
      const [n, d] = tok.split(':'), len = +d;
      if (n !== 'r') out.push({ at, len, midi: midiOf(n) });
      at += len;
    }
    if (at !== from + size) throw new Error(`bar ${b + 1} is ${at - from} sixteenths, not ${size}`);
  });
  return out;
}
const A = parse(TUNE_A), B = parse(TUNE_B), TC = parse(TUNE_C);
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** The chord tone a little below a melody note, for the second voice. */
function under(midi: number, bar: number) {
  let best = midi - 12;
  for (const t of CHORDS[bar].tones) for (let o = -24; o <= 24; o += 12) { const c = t + o; if (c <= midi - 3 && c > best) best = c; }
  return best;
}

// ---------- Sounds ----------
type Ctx = BaseAudioContext;
export interface Bus { out: GainNode; drums: GainNode; pump: GainNode; lead: GainNode; verb: GainNode }

export class Kit {
  private noise: AudioBuffer;
  private plucks = new Map<number, AudioBuffer>();
  private reed: PeriodicWave;
  private drive: Float32Array<ArrayBuffer>; private grit: Float32Array<ArrayBuffer>;
  constructor(private ctx: Ctx) {
    const sr = ctx.sampleRate, n = sr;
    this.noise = ctx.createBuffer(1, n, sr);
    const d = this.noise.getChannelData(0);
    let seed = 1965;
    for (let i = 0; i < n; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }
    // A free-reed voice: a buzzy tone, strong low partials, the even ones a little weaker.
    const H = 24, re = new Float32Array(H + 1), im = new Float32Array(H + 1);
    for (let h = 1; h <= H; h++) im[h] = (h % 2 ? 1 : 0.62) / h ** 0.85 * (h > 9 ? 0.7 : 1);
    this.reed = ctx.createPeriodicWave(re, im);
    this.drive = curve(5); this.grit = curve(6);
  }
  /** A plucked string, made once per note by the Karplus-Strong method: a burst of noise in a short delay line. */
  private pluck(midi: number) {
    let buf = this.plucks.get(midi);
    if (buf) return buf;
    const sr = this.ctx.sampleRate, f = hz(midi), len = Math.round(sr * 0.7), N = sr / f, Ni = Math.floor(N), fr = N - Ni;
    buf = this.ctx.createBuffer(1, len, sr);
    const y = buf.getChannelData(0);
    let seed = midi * 7919;
    for (let i = 0; i < Ni + 2; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; y[i] = (seed / 2147483648 - 1) * (i < Ni * 0.5 ? 1 : 0.4); }
    // Damping a touch stronger high up, as on a short nylon-strung neck; the fractional delay keeps it in tune.
    const keep = 0.996 - Math.max(0, midi - 60) * 0.0004;
    for (let i = Ni + 2; i < len; i++) {
      const a = y[i - Ni] * (1 - fr) + y[i - Ni - 1] * fr, b = y[i - Ni - 1] * (1 - fr) + y[i - Ni - 2] * fr;
      y[i] = keep * 0.5 * (a + b);
    }
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(y[i]));
    for (let i = 0; i < len; i++) y[i] /= peak || 1;
    this.plucks.set(midi, buf);
    return buf;
  }
  private noiseSrc(t: number, dur: number) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise; s.start(t, Math.random() * 0.5, dur + 0.05); s.stop(t + dur + 0.05);
    return s;
  }
  private env(t: number, peak: number, attack: number, decay: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0005, t + attack + decay); g.gain.setValueAtTime(0, t + attack + decay + 0.01);
    return g;
  }

  kick(bus: Bus, t: number, vel = 1) {
    const c = this.ctx, o = c.createOscillator(), sh = c.createWaveShaper(), lp = c.createBiquadFilter();
    // The boom ends on A, the key's fifth, so its tail never clashes with the bass.
    o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.05); o.frequency.exponentialRampToValueAtTime(55, t + 0.1);
    const g = this.env(t, 0.66 * vel, 0.002, 0.19);
    sh.curve = this.drive; lp.type = 'lowpass'; lp.frequency.value = 4200;
    o.connect(g).connect(sh).connect(lp).connect(bus.drums);
    o.start(t); o.stop(t + 0.4);
    // The beater and the body: a knock and a punch a phone speaker can carry when the boom itself is too low for it.
    const n = this.noiseSrc(t, 0.04), bp = c.createBiquadFilter(), ng = this.env(t, 3 * vel, 0.0005, 0.035);
    bp.type = 'bandpass'; bp.frequency.value = 1600; bp.Q.value = 0.7;
    n.connect(bp).connect(ng).connect(bus.drums);
    const b = c.createOscillator(), bg = this.env(t, 1.7 * vel, 0.001, 0.09);
    b.type = 'sawtooth'; b.frequency.setValueAtTime(400, t); b.frequency.exponentialRampToValueAtTime(200, t + 0.1);
    const bl = c.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 1400; b.connect(bl);
    bl.connect(bg).connect(bus.drums); b.start(t); b.stop(t + 0.14);
  }
  clap(bus: Bus, t: number, vel = 1) {
    const c = this.ctx, bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 0.9;
    g.gain.setValueAtTime(0, t);
    for (const [dt, v] of [[0, 1], [0.011, 0.85], [0.022, 0.95]]) { g.gain.setValueAtTime(v * 0.5 * vel, t + dt); g.gain.exponentialRampToValueAtTime(0.06 * vel, t + dt + 0.009); }
    g.gain.setValueAtTime(0.42 * vel, t + 0.031); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.19); g.gain.setValueAtTime(0, t + 0.2);
    const n = this.noiseSrc(t, 0.2);
    n.connect(bp).connect(g); g.connect(bus.drums); g.connect(bus.verb);
  }
  hat(bus: Bus, t: number, open: boolean, vel = 1) {
    const c = this.ctx, hp = c.createBiquadFilter(), dur = open ? 0.16 : 0.035;
    hp.type = 'highpass'; hp.frequency.value = open ? 6500 : 8200;
    const g = this.env(t, (open ? 0.13 : 0.12) * vel, 0.001, dur);
    this.noiseSrc(t, dur + 0.01).connect(hp).connect(g).connect(bus.drums);
  }
  crash(bus: Bus, t: number, vel = 1) {
    const c = this.ctx, hp = c.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 4200;
    const g = this.env(t, 0.13 * vel, 0.002, 1.3 * vel);
    const n = this.noiseSrc(t, 1.35); n.connect(hp).connect(g); g.connect(bus.drums); g.connect(bus.verb);
  }
  /** A tambourine-like jingle: bright noise with a little ring. */
  jingle(bus: Bus, t: number, vel = 1) {
    const c = this.ctx, bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 1.4;
    const g = this.env(t, 0.32 * vel, 0.001, 0.09);
    this.noiseSrc(t, 0.1).connect(bp).connect(g).connect(bus.drums);
  }
  /** A rising wash of noise into the top of the next round. */
  riser(bus: Bus, t: number, dur: number) {
    const c = this.ctx, bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = 'bandpass'; bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(7000, t + dur);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.3, t + dur); g.gain.setValueAtTime(0, t + dur + 0.01);
    this.noiseSrc(t, dur).connect(bp).connect(g).connect(bus.drums);
  }
  /** The hard-bass voice: two buzzing saws, a filter that snaps shut, and plenty of drive. */
  bass(bus: Bus, t: number, midi: number, dur: number, vel = 1) {
    const c = this.ctx, f = hz(midi), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), post = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(420, t + Math.min(0.16, dur * 0.8));
    sh.curve = this.grit; post.type = 'lowpass'; post.frequency.value = 1250;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15 * vel, t + 0.004);
    g.gain.setValueAtTime(0.13 * vel, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    for (const det of [-9, 9]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.02);
    }
    // An octave above, so the bass line still reads on a phone; the drive goes in first so its buzz is filtered.
    const up = c.createOscillator(); up.type = 'sawtooth'; up.frequency.value = f * 2;
    const ug = c.createGain(); ug.gain.value = 0.2; up.connect(ug).connect(lp); up.start(t); up.stop(t + dur + 0.02);
    const pre = c.createGain(); pre.gain.value = 1.6;
    // A midrange lift after the drive, so the pump still reads on a phone speaker.
    const mid = c.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 700; mid.Q.value = 0.8; mid.gain.value = 3;
    lp.connect(pre).connect(sh).connect(post).connect(mid).connect(g).connect(bus.pump);
  }
  /** The bayan-like reed: two reeds tuned a hair apart (the "musette" shimmer of a folk accordion), one an octave down. */
  reedNote(bus: Bus, t: number, midi: number, dur: number, vel = 1, grace = 0) {
    const c = this.ctx, f = hz(midi), lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), g = c.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3600; pk.type = 'peaking'; pk.frequency.value = 1250; pk.gain.value = 5; pk.Q.value = 1.1;
    const end = t + Math.max(0.06, dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * vel, t + 0.012);
    g.gain.setValueAtTime(0.27 * vel, Math.max(t + 0.013, end - 0.05)); g.gain.linearRampToValueAtTime(0, end + 0.04);
    const parts: [number, number, number, number][] = [[1, -12, 1, -0.35], [1, 12, 1, 0.35], [0.5, 0, 0.45, 0]];
    for (const [mul, det, lvl, pan] of parts) {
      const o = c.createOscillator(); o.setPeriodicWave(this.reed);
      o.frequency.setValueAtTime(f * mul, t); o.detune.value = det;
      // A grace note: a flick from the note above, as a folk player would decorate a long note.
      if (grace) { o.frequency.setValueAtTime(hz(grace) * mul, t); o.frequency.setValueAtTime(f * mul, t + 0.045); }
      const og = c.createGain(); og.gain.value = lvl * 0.34;
      const p = c.createStereoPanner(); p.pan.value = pan;
      o.connect(og).connect(p).connect(lp); o.start(t); o.stop(end + 0.06);
    }
    lp.connect(pk).connect(g); g.connect(bus.lead); g.connect(bus.verb);
  }
  pluckNote(bus: Bus, t: number, midi: number, vel = 1, ring = 0.45) {
    const c = this.ctx, s = c.createBufferSource(), hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.pluck(midi);
    hp.type = 'highpass'; hp.frequency.value = 170; pk.type = 'peaking'; pk.frequency.value = 2400; pk.gain.value = 4;
    g.gain.setValueAtTime(0.34 * vel, t); g.gain.setValueAtTime(0.34 * vel, t + ring); g.gain.linearRampToValueAtTime(0, t + ring + 0.06);
    const p = c.createStereoPanner(); p.pan.value = ((midi * 5) % 7) / 7 * 0.5 - 0.25;
    s.connect(hp).connect(pk).connect(g).connect(p); p.connect(bus.pump); p.connect(bus.verb);
    s.start(t); s.stop(t + ring + 0.08);
  }
  strum(bus: Bus, t: number, tones: number[], vel = 1, ring = 0.2) {
    tones.forEach((m, i) => this.pluckNote(bus, t + i * 0.007, m, vel * 0.3, ring));
  }
}
function curve(k: number) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}
function impulse(ctx: Ctx, secs: number) {
  const sr = ctx.sampleRate, n = Math.round(sr * secs), b = ctx.createBuffer(2, n, sr);
  let seed = 7;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = (seed / 2147483648 - 1) * (1 - i / n) ** 3.2; }
  }
  return b;
}

/** Everything that sounds in one beat of the piece. `k` counts beats from the start of the piece; `at(x)` gives
 *  the audio time of a point `x` beats into this beat (0 is the beat itself, 0.5 the off-beat). `first` and `turn`
 *  say whether this beat starts a step of the dance or is the last one before the next step. */
export function playBeat(kit: Kit, bus: Bus, k: number, len: number, nextLen: number, at: (x: number) => number, first: boolean, turn: boolean, step: string) {
  const i = ((k % BEATS) + BEATS) % BEATS, round = Math.floor(k / BEATS) % ROUNDS, bar = BAR_OF[i], down = DOWN[i];
  const ch = CHORDS[bar], tune = round === 1 || round === 4 ? B : round === 3 ? TC : A;
  const pluckTune = round === 2, light = round === 4, busy = round === 1 || round === 3;
  const spin = step === 'squat-spin';
  // Drums. The kick on every beat, the first beat of a bar the stronger, the first of a step stronger still; softer
  // in the squat spin, where the dancer turns smoothly, and in the lighter round.
  const t = at(0);
  {
    const v = (first ? 1.12 : down ? 1 : 0.75) * (spin ? 0.7 : 1) * (turn ? 0.8 : 1) * (light ? 0.45 : 1);
    kit.kick(bus, t, v);
    // The bass and the strings dip a little under each kick and swell straight back: the hard-bass pump. The reed
    // keeps its level, so the tune stays steady.
    const pg = bus.pump.gain;
    pg.setValueAtTime(1, t); pg.linearRampToValueAtTime(0.8, t + 0.006); pg.linearRampToValueAtTime(1, t + 0.065);
  }
  if (!down || light) kit.clap(bus, t, light ? (down ? 0.6 : 0.85) : 1.25);
  // A cymbal marks each new step, the loudest at the top of the round.
  if (first && !light) kit.crash(bus, t, i === 0 ? 1 : 0.55);
  // Before the next step, a clap an eighth ahead of its first beat, at the new step's tempo, so the ear hears the
  // change coming.
  if (turn) { const x = 1 - nextLen / 2 / len; if (x > 0.3) kit.clap(bus, at(x), 0.55); }
  // Hats keep the pulse, except on a step's last beat, where the fill takes over. The lighter round has a jingle on
  // the beat, like a tambourine, so the pulse stays clear on a phone.
  const stop = turn && (i === 10 || i === BEATS - 1);
  if (!turn) {
    kit.hat(bus, at(0.5), busy, light ? 0.6 : 1);
    if (!light && round !== 3) { kit.hat(bus, at(0.25), false, 0.45); kit.hat(bus, at(0.75), false, 0.55); }
  }
  if (light) kit.jingle(bus, t, down ? 1 : 0.7);
  // Out of the lighter round, back into the top: a rising wash and a roll over the last step.
  if (light && i === BEATS - 5) kit.riser(bus, t, at(5) - t);
  if (light && i >= BEATS - 5) for (let s = 1; s < 4; s++) kit.clap(bus, at(s / 4), 0.3 + 0.14 * (i - (BEATS - 5)));
  // The bass: the pumping off-beat figure, rolling in the busier rounds. It stops for the two biggest changes of
  // tempo (into the spin, and back to the top), and plays on through the others.
  if (!stop) {
    const bl = 0.42 * len, rv = light ? 0.6 : 1;
    if (busy) { kit.bass(bus, at(0.25), ch.root + 12, 0.18 * len, 0.6); kit.bass(bus, at(0.5), ch.root, bl * 0.8, 1); kit.bass(bus, at(0.75), ch.root + 12, 0.2 * len, 0.7); }
    else kit.bass(bus, at(0.5), ch.root, bl, rv);
  }
  // The balalaika: um-pa chords on the off-beat; on a step's last beat, a quick run up the chord fitted to the
  // beat's own length, which carries the ear over the change of tempo.
  if (stop) {
    const run = [ch.tones[0], ch.tones[1], ch.tones[2], ch.tones[0] + 12, ch.tones[1] + 12, ch.tones[2] + 12];
    run.forEach((m, r) => kit.pluckNote(bus, at(r / 6), m - (pluckTune ? 12 : 0), 0.5 + r * 0.07, len / 6 + 0.04));
  } else if (!pluckTune && !turn) kit.strum(bus, at(0.5), ch.tones, down ? 1 : 0.85, 0.16 * len + 0.05);
  // A step starts with a chord stab on the reed.
  if (first && !pluckTune) for (const m of ch.tones) kit.reedNote(bus, t, m - 12, 0.16 * len, 0.38);
  // The melody for this beat (four sixteenths).
  for (const n of tune) {
    if (n.at < i * 4 || n.at >= i * 4 + 4) continue;
    const x = (n.at - i * 4) / 4, t0 = at(x), t1 = at(x + n.len / 4) - 0.012;
    if (pluckTune) {
      // Tremolo: the string picked six times a beat for the length of the note.
      const reps = Math.max(1, Math.round(n.len / 4 * 6));
      for (let r = 0; r < reps; r++) kit.pluckNote(bus, at(x + r / 6), n.midi, r ? 0.8 : 1.05, len / 6 + 0.03);
      continue;
    }
    const grace = n.len >= 4 ? n.midi + (SCALE.includes((n.midi + 2) % 12) ? 2 : 1) : 0;
    kit.reedNote(bus, t0, n.midi, t1 - t0, 1, grace);
    if (round === 1) kit.reedNote(bus, t0, under(n.midi, bar), t1 - t0, 0.5);
    if (round === 3) kit.reedNote(bus, t0, n.midi + 12, t1 - t0, 0.42);
  }
}

export interface Rig { kit: Kit; comp: DynamicsCompressorNode; verbIn: GainNode }
/** The mixing desk shared by the title music and Follow along: glue compressor, limiter and a small room. */
export function makeRig(ctx: BaseAudioContext): Rig {
  const comp = ctx.createDynamicsCompressor();
  // A gentle glue compressor (hard enough to pump everything off each kick would lose the beat on small
  // speakers), then a fast limiter that only catches peaks.
  comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 2.5; comp.attack.value = 0.01; comp.release.value = 0.08;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.05;
  const master = ctx.createGain(), hp = ctx.createBiquadFilter(); master.gain.value = 0.4;
  hp.type = 'highpass'; hp.frequency.value = 22; hp.Q.value = 0.6;
  comp.connect(hp).connect(master).connect(lim).connect(ctx.destination);
  const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 1.1);
  const verbIn = ctx.createGain(); verbIn.gain.value = 0.16;
  verbIn.connect(verb).connect(comp);
  return { kit: new Kit(ctx), comp, verbIn };
}
/** One player's channel into the desk, faded in from `at`. */
export function makeBus(ctx: BaseAudioContext, at: number, rig: Rig, level = 1): Bus {
  const out = ctx.createGain(), drums = ctx.createGain(), pump = ctx.createGain(), lead = ctx.createGain(), verb = ctx.createGain();
  out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(level, at + 0.08);
  drums.gain.value = 0.9; drums.connect(out); pump.connect(out); lead.connect(out); verb.connect(rig.verbIn);
  out.connect(rig.comp);
  return { out, drums, pump, lead, verb };
}

// ---------- The player ----------
const KEY = 'hopak-title-music';
const LEAD = 0.3;          // seconds of music scheduled ahead

export class TitleMusic {
  private ctx: AudioContext | null = null;
  private rig: Rig | null = null;
  private bus: Bus | null = null;
  private timer = 0;
  /** While playing, audio time `a0` is the moment `x0` seconds into the piece (counted over all its rounds). */
  private a0 = 0; private x0 = 0; private next = 0; private x = 0;
  private wanted = false; private at: () => number = () => 0;
  /** Set once the device has refused to make sound; the title then hides its music button. */
  broken = false;
  enabled: boolean;
  onChange: () => void = () => {};

  constructor(private beats: Beat[], private round: number) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
    this.enabled = saved !== 'off';
    // The tune is written for the medley's 24 beats; a changed medley needs the bars above rewritten to match.
    if (beats.length !== BEATS) console.warn(`title music: the medley has ${beats.length} beats, the tune ${BEATS}`);
  }

  get unlocked() { return !!this.ctx && this.ctx.state !== 'suspended' || this.playing; }
  get playing() { return !!this.bus; }

  /** Call from inside a tap or key press: browsers only let sound start from one. */
  unlock() {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = W.AudioContext ?? W.webkitAudioContext;
    if (!AC || this.broken) return;
    // The music is a nicety: a device that cannot make sound (no audio output, too many players open, an old
    // engine missing a node) leaves the title silent, and nothing else in the app depends on it.
    try {
      if (!this.ctx) {
        // On iPhone, sound from a page is silenced by the ring/silent switch unless it says it is music.
        const nav = navigator as unknown as { audioSession?: { type: string } };
        try { if (nav.audioSession) nav.audioSession.type = 'playback'; } catch { /* older Safari */ }
        const ctx = new AC({ latencyHint: 'interactive' });
        try { this.rig = this.build(ctx); } catch (err) { ctx.close().catch(() => {}); throw err; }
        this.ctx = ctx;
      }
      if (this.ctx.state !== 'running') this.ctx.resume().then(() => this.update(), () => {});
      // Older iPhones also want a sound to start inside the tap itself.
      const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate); s.connect(this.ctx.destination); s.start();
      this.update();
    } catch (err) { this.fail(err); }
  }
  /** Sound failed on this device: let go of what was made, stay silent from now on, and tell the title. */
  private fail(err: unknown) {
    console.warn('title music: no sound on this device', err);
    clearInterval(this.timer); this.timer = 0;
    try { this.bus?.out.disconnect(); } catch { /* already gone */ }
    this.bus = null; this.rig = null;
    this.ctx?.close().catch(() => {}); this.ctx = null;
    this.broken = true;
    this.onChange();
  }

  private build(ctx: BaseAudioContext) { return makeRig(ctx); }
  private newBus(ctx: BaseAudioContext, at: number, rig = this.rig!): Bus { return makeBus(ctx, at, rig); }

  setEnabled(on: boolean) {
    this.enabled = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
    this.update();
    this.onChange();
  }

  /** Whether the title wants music now (open, not behind the film, page showing), and where the dancer is. */
  want(on: boolean, clock: () => number) {
    this.wanted = on; this.at = clock;
    this.update();
  }

  private update() {
    try { this.apply(); } catch (err) { this.fail(err); }
  }
  private apply() {
    const ctx = this.ctx, go = this.wanted && this.enabled && !!ctx && !document.hidden;
    // A context the page put to sleep wakes without a tap once the page has had one; if the browser says no,
    // the button asks for a tap.
    if (go && ctx!.state !== 'running') { ctx!.resume().then(() => { if (ctx!.state === 'running') this.update(); }, () => {}); if (!this.bus) { this.onChange(); return; } }
    if (go && !this.bus) this.start();
    else if (!go && this.bus) this.stop();
    this.onChange();
  }

  private start() {
    const ctx = this.ctx!;
    const heard = this.heardTime(), T = this.at();
    // Carry on the piece from the round it had reached, at the dancer's place in the round.
    const r = Math.floor(this.x / this.round);
    this.x0 = r * this.round + T + (this.x - r * this.round > T + 0.5 ? this.round : 0);
    this.a0 = heard;
    this.bus = this.newBus(ctx, ctx.currentTime);
    this.next = this.beatAt(this.x0 + (ctx.currentTime + 0.03 - this.a0));
    this.pump();
    this.timer = window.setInterval(() => this.pump(), 40);
    this.onChange();
  }
  private stop() {
    const ctx = this.ctx!, bus = this.bus!;
    clearInterval(this.timer); this.timer = 0;
    this.x = this.clockX();
    const t = ctx.currentTime;
    bus.out.gain.cancelScheduledValues(t); bus.out.gain.setValueAtTime(bus.out.gain.value, t); bus.out.gain.linearRampToValueAtTime(0, t + 0.12);
    setTimeout(() => { bus.out.disconnect(); bus.verb.disconnect(); if (!this.bus && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 400);
    this.bus = null;
    this.onChange();
  }

  /** The audio time the listener is hearing now (the speakers run a little behind what is being made). */
  private heardTime() {
    const c = this.ctx!;
    const ts = c.getOutputTimestamp?.();
    let a = c.currentTime - (c.outputLatency || 0) - c.baseLatency;
    if (ts && ts.contextTime && ts.performanceTime) a = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
    return Math.min(a, c.currentTime);
  }
  private clockX() { return this.x0 + (this.heardTime() - this.a0); }
  /** Seconds into the round of the medley that the listener is hearing now; the dancer follows this. */
  clock(): number | null {
    if (!this.bus) return null;
    const X = this.clockX();
    return ((X % this.round) + this.round) % this.round;
  }

  private beatX(k: number) { const n = this.beats.length, i = ((k % n) + n) % n; return Math.floor(k / n) * this.round + this.beats[i].t; }
  /** The first beat at or after point `X` of the piece. */
  private beatAt(X: number) {
    let k = Math.floor(X / this.round) * this.beats.length;
    while (this.beatX(k) < X) k++;
    return k;
  }
  private pump() {
    const ctx = this.ctx!, bus = this.bus;
    if (!bus) return;
    const horizon = ctx.currentTime + LEAD;
    // A long stall (a phone busy elsewhere): skip what can no longer be played on time.
    if (this.a0 + this.beatX(this.next) - this.x0 < ctx.currentTime - 0.05) this.next = this.beatAt(this.x0 + (ctx.currentTime - this.a0));
    for (let guard = 0; guard < 16; guard++) {
      const X = this.beatX(this.next), a = this.a0 + X - this.x0;
      if (a > horizon) break;
      this.play(this.rig!.kit, bus, this.next, (X: number) => this.a0 + X - this.x0);
      this.next++;
    }
  }
  private play(kit: Kit, bus: Bus, k: number, toAudio: (X: number) => number) {
    const X = this.beatX(k), len = this.beatX(k + 1) - X, n = this.beats.length, i = ((k % n) + n) % n;
    const step = this.beats[i].step, first = this.beats[(i + n - 1) % n].step !== step, turn = this.beats[(i + 1) % n].step !== step;
    playBeat(kit, bus, k, len, this.beatX(k + 2) - this.beatX(k + 1), x => toAudio(X + x * len), first, turn, this.beats[i].name);
  }

  /** The whole piece, or a stretch of it, made offline, for checking by ear and by eye (`seconds` from round time `from`). */
  async render(seconds: number, from = 0, sampleRate = 44100, mute: string[] = []) {
    const ctx = new OfflineAudioContext(2, Math.round(seconds * sampleRate), sampleRate);
    const rig = this.build(ctx), bus = this.newBus(ctx, 0, rig);
    // For checking the mix part by part: the named voices (kick, clap, hat, bass, reedNote, pluckNote, ...) stay silent.
    for (const name of mute) (rig.kit as unknown as Record<string, () => void>)[name] = () => {};
    for (let k = this.beatAt(from); this.beatX(k) - from < seconds; k++) this.play(rig.kit, bus, k, X => X - from);
    return ctx.startRendering();
  }
}
