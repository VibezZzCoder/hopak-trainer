// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// Follow along as a timeline: a count-in before each move, then the move a few times, each repeat starting on the beat.
// One pure step function moves it on. The viewer steps the real workout with it every frame, and the music steps a
// copy a little ahead to know which beats to play, so the two can never disagree about what comes next.
import type { LoopDef, Move } from './types';
import beatsJson from './beats.json';
import { isDownbeat } from './titlemusic';

const BEATS = beatsJson as Record<string, { beats: number[]; bpm: number; even?: boolean }>;
const beatsOf = (m: Move) => m.beats ?? BEATS[m.id];
/** Beats of the count-in before each move. */
export const COUNT_IN = 4;
/** The shortest rest between two repeats, in seconds of dance: he turns back to the first pose in it, and any less is a scramble. */
const MIN_REST = 0.25;

export interface Phase { kind: 'count' | 'dance' | 'rest' | 'done' }
export interface FollowSim {
  /** Which move (index in the list), what it is doing, and where it is in the move (seconds of dance). */
  mi: number; kind: Phase['kind']; t: number;
  /** Real seconds left of a count-in or a rest, how long the rest is, and whether the next move's count-in follows
   *  it. A count-in may start with a short silence (`lead`), so the first click is never lost while sound starts up. */
  left: number; restLen: number; thenCount: boolean; lead: number;
  reps: number; target: number;
  /** Counts every count-in, repeat and rest, so a beat can be named by where it falls. */
  seg: number;
  /** Beats played since the workout started (picks the bar of the tune), and since this repeat started (the count). */
  k: number; n: number;
}
export interface BeatEvent {
  kind: 'count' | 'beat';
  /** Real seconds from the start of the step to the beat. */
  off: number;
  /** A name unique in the workout. */
  key: string;
  /** Count-in: 0 to 3. Beat: beats played since the workout (k) and the repeat (n) started, before this one. */
  j: number; k: number; n: number;
  /** The first beat of a move: the band marks it. */
  first: boolean;
  /** Real seconds to the next beat, and the one after. */
  len: number; nextLen: number;
  move: string;
}

/** A move's beats inside the loop that Follow along plays, in seconds of dance from the start of the move. */
export function loopBeats(m: Move, L: LoopDef = m.loops[0]): number[] {
  const b = beatsOf(m)?.beats ?? [];
  return b.filter(x => x >= L.t0 - 1e-6 && x < L.t1 - 1e-6);
}
/** How many beats have gone by at dance time t (from the start of the move, parts of a beat too), and how long the beat there lasts. */
export function beatAt(m: Move, t: number): { at: number; len: number } {
  const b = beatsOf(m)?.beats ?? [], P = beatOf(m);
  if (b.length < 2) return { at: (t - (b[0] ?? 0)) / P, len: P };
  let i = 0;
  while (i < b.length - 2 && t >= b[i + 1]) i++;
  const len = b[i + 1] - b[i];
  return { at: i + (t - b[i]) / len, len };
}
/** The move's beat, in seconds of dance. */
export function beatOf(m: Move): number { return 60 / (beatsOf(m)?.bpm ?? 120); }
/** A loop that plays on the spot and splits into whole beats runs straight on; any other rests at its end. */
export const runsOn = (m: Move, L: LoopDef) => L.inPlace && !!beatsOf(m)?.even;

/** How long to rest on the last pose before the next repeat, in real seconds, so its first beat comes on time. */
export function restFor(m: Move, speed: number, L: LoopDef = m.loops[0]): number {
  if (runsOn(m, L)) return 0;
  const b = loopBeats(m, L);
  if (!b.length) return 0.35;
  const P = b.length > 1 ? b[b.length - 1] - b[b.length - 2] : beatOf(m);
  const gap = (L.t1 - b[b.length - 1]) + (b[0] - L.t0);
  const n = Math.max(1, Math.ceil((gap + MIN_REST) / P - 1e-9));
  return (n * P - gap) / speed;
}
/** The count-in: its four beats are this far apart (real seconds), and the dance starts this long after the first. */
export function countIn(m: Move, speed: number, L: LoopDef = m.loops[0]) {
  const b = loopBeats(m, L), P = b.length > 1 ? b[1] - b[0] : beatOf(m);
  const f = b.length ? b[0] - L.t0 : 0;
  return { gap: P / speed, len: Math.max(0.05, (COUNT_IN * P - f) / speed) };
}
/** How many times a move repeats: at least twice, and about eight seconds of dancing. */
export const repsFor = (L: LoopDef) => Math.max(2, Math.min(6, Math.ceil(8 / (L.t1 - L.t0))));

/** A workout from move `mi`, with `lead` seconds of silence before the count-in. */
export function startAt(moves: Move[], mi: number, speed: number, seg = 0, lead = 0.45): FollowSim {
  const m = moves[mi], L = m.loops[0];
  return { mi, kind: 'count', t: L.t0, left: countIn(m, speed).len + lead, restLen: 0, thenCount: false, lead, reps: 0, target: repsFor(L), seg: seg + 1, k: 0, n: 0 };
}
/** A repeat starts on the first beat of a bar of the tune, so the count's 1 and the music's 1 come together. */
function toBar(s: FollowSim) { for (let i = 0; i < 2 && !isDownbeat(s.k); i++) s.k++; }
/** The move's beat spacing at its end, in seconds of dance. */
function lastGap(m: Move, L: LoopDef) {
  const b = loopBeats(m, L);
  return b.length > 1 ? b[b.length - 1] - b[b.length - 2] : beatOf(m);
}
export const copy = (s: FollowSim): FollowSim => ({ ...s });

/** Move the workout on by `dt` real seconds at `speed`, calling `emit` for every beat passed on the way. */
export function step(moves: Move[], s: FollowSim, dt: number, speed: number, emit?: (e: BeatEvent) => void) {
  let used = 0, guard = 0;
  while (used < dt - 1e-9 && s.kind !== 'done' && guard++ < 64) {
    const m = moves[s.mi], L = m.loops[0];
    if (s.kind === 'count') {
      const c = countIn(m, speed), at = c.len + s.lead - s.left, adv = Math.min(dt - used, s.left);
      if (emit) for (let j = 0; j < COUNT_IN; j++) {
        const x = s.lead + j * c.gap;
        if (x >= at - 1e-9 && x < at + adv - 1e-9) emit({ kind: 'count', off: used + x - at, key: `${s.seg}c${j}`, j, k: s.k, n: 0, len: c.gap, nextLen: c.gap, move: m.id, first: false });
      }
      s.left -= adv; used += adv;
      if (s.left <= 1e-9) { s.kind = 'dance'; s.t = L.t0; s.left = 0; s.lead = 0; s.n = 0; s.seg++; toBar(s); }
    } else if (s.kind === 'rest') {
      // The band plays on through a rest: its beats keep the spacing of the move's last beats.
      const adv = Math.min(dt - used, s.left), b = loopBeats(m, L), P = lastGap(m, L) / speed;
      if (b.length) {
        const r0 = s.restLen - s.left, end0 = (L.t1 - b[b.length - 1]) / speed;      // the last beat, before the rest began
        for (let j = 1; j < 64; j++) {
          const x = j * P - end0;                    // seconds into the rest
          if (x >= s.restLen - 1e-6 || x >= r0 + adv - 1e-9) break;
          if (x < r0 - 1e-9) continue;
          if (emit) emit({ kind: 'beat', off: used + x - r0, key: `${s.seg}r${j}`, j: -1, k: s.k, n: s.n, len: P, nextLen: P, move: m.id, first: false });
          s.k++; s.n++;
        }
      }
      s.left -= adv; used += adv;
      if (s.left <= 1e-9) {
        if (s.thenCount) { const k = s.k, seg = s.seg; Object.assign(s, startAt(moves, s.mi + 1, speed, seg, 0), { k }); }
        else { s.kind = 'dance'; s.t = L.t0; s.left = 0; s.n = 0; s.seg++; toBar(s); }
      }
    } else {
      const b = loopBeats(m, L), advD = Math.min((dt - used) * speed, L.t1 - s.t);
      for (let i = 0; i < b.length; i++) {
        if (b[i] < s.t - 1e-9 || b[i] >= s.t + advD - 1e-9) continue;
        const sp = (q: number) => q + 1 < b.length ? b[q + 1] - b[q] : runsOn(m, L) ? b[0] + (L.t1 - L.t0) - b[q] : b.length > 1 ? b[q] - b[q - 1] : beatOf(m);
        if (emit) emit({ kind: 'beat', off: used + (b[i] - s.t) / speed, key: `${s.seg}b${i}`, j: i, k: s.k, n: s.n, len: sp(i) / speed, nextLen: sp((i + 1) % b.length) / speed, move: m.id, first: s.reps === 0 && s.n === 0 });
        s.k++; s.n++;
      }
      s.t += advD; used += advD / speed;
      if (s.t >= L.t1 - 1e-9) {
        s.reps++;
        if (s.reps >= s.target) {
          if (s.mi + 1 >= moves.length) { s.kind = 'done'; s.t = L.t1; break; }
          // Before the next move's count-in, wait out the beat, so its first click comes one beat after the last.
          const b = loopBeats(m, L), wait = b.length ? (runsOn(m, L) ? b[0] - L.t0 : Math.max(0, lastGap(m, L) - (L.t1 - b[b.length - 1]))) / speed : 0;
          if (wait > 0.02) Object.assign(s, { kind: 'rest', t: L.t1, left: wait, restLen: wait, thenCount: true, seg: s.seg + 1 });
          else { const k = s.k, seg = s.seg; Object.assign(s, startAt(moves, s.mi + 1, speed, seg, 0), { k }); }
        } else if (runsOn(m, L)) { s.t = L.t0; s.n = 0; s.seg++; toBar(s); }
        else { const r = restFor(m, speed); Object.assign(s, { kind: 'rest', t: L.t1, left: r, restLen: r, thenCount: false, seg: s.seg + 1 }); }
      }
    }
  }
}

/** Real seconds of the workout still to come. */
export function timeLeft(moves: Move[], s: FollowSim, speed: number) {
  if (s.kind === 'done') return 0;
  const m = moves[s.mi], L = m.loops[0];
  const rep = (x: Move) => (x.loops[0].t1 - x.loops[0].t0) / speed + restFor(x, speed);
  if (s.kind === 'rest' && s.thenCount) {
    let sec = s.left;
    for (const x of moves.slice(s.mi + 1)) sec += countIn(x, speed).len + ((x.loops[0].t1 - x.loops[0].t0) / speed + restFor(x, speed)) * repsFor(x.loops[0]) - restFor(x, speed);
    return sec;
  }
  let sec = s.kind === 'count' ? s.left + rep(m) * s.target - restFor(m, speed)
    : s.kind === 'rest' ? s.left + rep(m) * (s.target - s.reps) - restFor(m, speed)
    : (L.t1 - s.t) / speed + rep(m) * (s.target - s.reps - 1);
  for (const x of moves.slice(s.mi + 1)) sec += countIn(x, speed).len + rep(x) * repsFor(x.loops[0]) - restFor(x, speed);
  return Math.max(0, sec);
}
