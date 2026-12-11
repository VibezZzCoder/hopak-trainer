// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The music for Follow along: the title's tune and band (src/titlemusic.ts), played one beat at a time on the beats
// of whichever move is being danced, with woodblock clicks for the count-in. The viewer says which beats are coming
// and when; this only makes the sound. While it plays, its clock (what the speakers are sounding now) is also the
// dancer's clock, so the two stay together however busy the phone is.
import { makeBus, makeRig, playBeat, type Bus, type Rig } from './titlemusic';

const KEY = 'hopak-follow-music';
/** A woodblock-like click for the count-in; the last of the four is higher, leading into the dance. */
function clickAt(c: BaseAudioContext, bus: Bus, at: number, j: number) {
  const o = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter(), last = j === 3;
  o.type = 'triangle'; o.frequency.setValueAtTime(last ? 1560 : 1180, at); o.frequency.exponentialRampToValueAtTime(last ? 1320 : 980, at + 0.05);
  bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.2;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(last ? 1.7 : 1.3, at + 0.002); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
  o.connect(bp).connect(g).connect(bus.drums); o.start(at); o.stop(at + 0.11);
}
/** Seconds of music made ahead of the speakers. */
export const LEAD = 0.3;
/** A workout wants it a little louder than the title; the desk's limiter keeps the peaks in hand. */
const LEVEL = 1.45;

export class FollowMusic {
  private ctx: AudioContext | null = null;
  private rig: Rig | null = null;
  private bus: Bus | null = null;
  private done = new Set<string>();
  private wanted = false;
  /** Set once the device has refused to make sound; the music button is then hidden. */
  broken = false;
  enabled: boolean;
  onChange: () => void = () => {};

  constructor() {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
    this.enabled = saved !== 'off';
    document.addEventListener('visibilitychange', () => this.apply());
  }
  /** Sounding now, and its clock can be trusted. */
  get playing() { return !!this.bus && this.ctx?.state === 'running'; }

  /** Call from inside a tap or key press: browsers only let sound start from one. */
  unlock() {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = W.AudioContext ?? W.webkitAudioContext;
    if (!AC || this.broken || !this.enabled) return;
    try {
      if (!this.ctx) {
        // On iPhone, sound from a page is silenced by the ring/silent switch unless it says it is music.
        const nav = navigator as unknown as { audioSession?: { type: string } };
        try { if (nav.audioSession) nav.audioSession.type = 'playback'; } catch { /* older Safari */ }
        const ctx = new AC({ latencyHint: 'interactive' });
        try { this.rig = makeRig(ctx); } catch (err) { ctx.close().catch(() => {}); throw err; }
        this.ctx = ctx;
      }
      if (this.ctx.state !== 'running') this.ctx.resume().then(() => this.apply(), () => {});
      const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate); s.connect(this.ctx.destination); s.start();
      this.apply();
    } catch (err) { this.fail(err); }
  }
  private fail(err: unknown) {
    console.warn('follow-along music: no sound on this device', err);
    try { this.bus?.out.disconnect(); } catch { /* already gone */ }
    this.bus = null; this.rig = null;
    this.ctx?.close().catch(() => {}); this.ctx = null;
    this.broken = true;
    this.onChange();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
    if (on) this.unlock(); else this.apply();
    this.onChange();
  }
  /** Whether the workout wants music now (playing, in view, page showing). */
  want(on: boolean) {
    if (on === this.wanted) return;
    this.wanted = on;
    this.apply();
  }
  private apply() {
    try {
      const ctx = this.ctx, go = this.wanted && this.enabled && !!ctx && !document.hidden;
      if (go && ctx!.state !== 'running') ctx!.resume().catch(() => {});
      if (go && !this.bus) {
        this.bus = makeBus(ctx!, ctx!.currentTime, this.rig!, LEVEL);
        this.done.clear();
      } else if (!go && this.bus) {
        const bus = this.bus, t = ctx!.currentTime;
        bus.out.gain.cancelScheduledValues(t); bus.out.gain.setValueAtTime(bus.out.gain.value, t); bus.out.gain.linearRampToValueAtTime(0, t + 0.08);
        setTimeout(() => { bus.out.disconnect(); bus.verb.disconnect(); if (!this.bus && ctx!.state === 'running') ctx!.suspend().catch(() => {}); }, 300);
        this.bus = null;
      }
    } catch (err) { this.fail(err); }
    this.onChange();
  }

  /** The audio time the listener is hearing now (the speakers run a little behind what is being made). */
  heard() {
    const c = this.ctx!;
    const ts = c.getOutputTimestamp?.();
    let a = c.currentTime - (c.outputLatency || 0) - c.baseLatency;
    if (ts && ts.contextTime && ts.performanceTime) a = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
    return Math.min(a, c.currentTime);
  }
  /** The latest audio time worth making sound for now. */
  horizon() { return this.ctx!.currentTime + LEAD; }

  /** A count-in click (j = 0 to 3; the last is higher, leading into the dance). */
  click(key: string, at: number, j: number) {
    if (!this.take(key, at)) return;
    try { clickAt(this.ctx!, this.bus!, at, j); } catch (err) { this.fail(err); }
  }
  /** One beat of the band: `k` picks the bar of the tune, `first` marks the start of a move. */
  beat(key: string, at: number, k: number, len: number, nextLen: number, first: boolean, move: string) {
    if (!this.take(key, at)) return;
    try {
      playBeat(this.rig!.kit, this.bus!, k, len, nextLen, x => at + x * len, first, false, move);
    } catch (err) { this.fail(err); }
  }
  /** Each beat is played once, and only if it can still sound on time. */
  private take(key: string, at: number) {
    if (!this.bus || this.done.has(key) || at < this.ctx!.currentTime + 0.003) return false;
    this.done.add(key);
    if (this.done.size > 256) this.done = new Set([...this.done].slice(-64));
    return true;
  }
}

/** For checking by ear and by eye: the music for a stretch of a workout, made offline. `events` are the beats in
 *  order, each at its time in seconds from the start of the stretch. */
export async function renderOffline(events: { kind: 'count' | 'beat'; at: number; j: number; k: number; len: number; nextLen: number; first: boolean; move: string }[],
  seconds: number, sampleRate = 44100) {
  const ctx = new OfflineAudioContext(2, Math.round(seconds * sampleRate), sampleRate);
  const rig = makeRig(ctx), bus = makeBus(ctx, 0, rig, LEVEL);
  for (const e of events) {
    if (e.kind === 'beat') playBeat(rig.kit, bus, e.k, e.len, e.nextLen, x => e.at + x * e.len, e.first, false, e.move);
    else clickAt(ctx, bus, e.at, e.j);
  }
  return ctx.startRendering();
}
