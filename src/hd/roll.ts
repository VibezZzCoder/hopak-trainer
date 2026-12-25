// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// How each upper arm, thigh and foot is turned about its own line, over a whole move. The data says where a limb
// points; how far it is rolled about that line shows only in the way its elbow or knee bends, and a limb held straight
// shows nothing. Read moment by moment, the roll snapped round whenever an arm passed straight or a foot pointed along
// its shin: a sleeve or a boot spun a third of a turn in one picture. Here the whole move is read at once: each cue
// counts by how clear it is, and between clear cues the limb turns as slowly as it can.
import { Vector3 } from 'three';
import type { Pose } from '../types';

/** The two arms, the two legs and the two feet (his right first). */
export const ROLLS = 6;
/** Weights. arm, leg: a clear bend of the elbow and of the knee (and the sines of the bend it counts from and is clear
 *  at); toe: a straight leg turned as its foot points; own: the way the limb hangs from the trunk with no turn of its
 *  own; hinge: a foot square to the knee's hinge; floor: a foot on the floor with its top up (and the toe's height, m,
 *  at which that starts and is whole). still, calm: how much a turn's change of speed, and its speed, cost. */
const W = { arm: 1, leg: 3, bend: [0.06, 0.4], toe: 0.35, own: 0.02, hinge: 0.8, floor: 2.5, down: [0.14, 0.05], still: 5, calm: 0.05, limit: 3 };
/** How far (radians) an arm and a leg (hanging, and raised as in a squat with the knees out) turn from the way they hang
 *  by themselves, and a foot from its leg, before a joint would have to give: past it the track is held back (W.limit).
 *  A cue that asks for more is the tracing's noise. */
const LIMIT = { arm: 2, leg: [0.6, 1.1], foot: 0.6 };
/** How far (radians) from upright on its leg a foot may be for the floor to turn it: whole, and not at all. */
const TOP_UP = [0.87, 1.65];
const smooth = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

/** The trunk's frame at P (across, up the spine, forward): the chest's for an arm, the hips' for a leg. */
export function trunk(P: Pose, arm: boolean, x: Vector3, y: Vector3, z: Vector3) {
  y.copy(P.sd).normalize();
  const a = arm ? P.shAxis : P.hipAxis;
  x.copy(a).addScaledVector(y, -a.dot(y));
  if (x.lengthSq() < 1e-10) x.set(1, 0, 0);
  x.normalize();
  z.crossVectors(x, y);
}

/** Solves A x = b, A symmetric with two bands beside its middle one: a[i] = A(i,i), b1[i] = A(i,i+1), b2[i] = A(i,i+2). */
function solve(a: Float64Array, b1: Float64Array, b2: Float64Array, b: Float64Array) {
  const n = b.length, D = new Float64Array(n), l1 = new Float64Array(n), l2 = new Float64Array(n), x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = i > 0 ? l1[i - 1] : 0, q = i > 1 ? l2[i - 2] : 0;          // A's row i under the diagonal, over D
    D[i] = a[i] - (i > 0 ? p * p * D[i - 1] : 0) - (i > 1 ? q * q * D[i - 2] : 0);
    l1[i] = (b1[i] - (i > 0 ? l2[i - 1] * D[i - 1] * p : 0)) / D[i];
    l2[i] = b2[i] / D[i];
    x[i] = b[i] - (i > 0 ? p * x[i - 1] : 0) - (i > 1 ? q * x[i - 2] : 0);
  }
  for (let i = 0; i < n; i++) x[i] /= D[i];
  for (let i = n - 1; i >= 0; i--) x[i] -= (i + 1 < n ? l1[i] * x[i + 1] : 0) + (i + 2 < n ? l2[i] * x[i + 2] : 0);
  return x;
}

interface Cue { at: Float64Array; w: Float64Array; lim?: Float64Array; most?: Float64Array }
/** The angle that keeps nearest to the cues with the least change of speed. A cue that faces away from the track it
 *  would join (an elbow pushed a little past straight) counts for little. The first cue is the limb's own way, from
 *  which it goes no further than its `most`, as far as lim says that way is sure. */
function track(cues: Cue[], n: number) {
  const fit = (wt: (c: Cue, i: number) => number, to: (c: Cue, i: number) => number) => {
    const a = new Float64Array(n), b1 = new Float64Array(n), b2 = new Float64Array(n), b = new Float64Array(n);
    for (let i = 0; i < n; i++) for (const c of cues) { const w = wt(c, i); a[i] += w; b[i] += w * to(c, i); }
    for (let i = 0; i + 1 < n; i++) { a[i] += W.calm; a[i + 1] += W.calm; b1[i] -= W.calm; }
    for (let i = 0; i + 2 < n; i++) {
      a[i] += W.still; a[i + 1] += 4 * W.still; a[i + 2] += W.still;
      b1[i] -= 2 * W.still; b1[i + 1] -= 2 * W.still; b2[i] += W.still;
    }
    return solve(a, b1, b2, b);
  };
  // First as points on a circle, which finds the way round; then as an angle, a few times over.
  const c = fit((q, i) => q.w[i], (q, i) => Math.cos(q.at[i])), s = fit((q, i) => q.w[i], (q, i) => Math.sin(q.at[i]));
  let th = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    th[i] = Math.atan2(s[i], c[i]);
    if (i > 0) th[i] += 2 * Math.PI * Math.round((th[i - 1] - th[i]) / (2 * Math.PI));
  }
  const own = cues[0], held: Cue = { at: new Float64Array(n), w: new Float64Array(n) };
  cues = [...cues, held];                                                 // (never let go, however far off the track is)
  for (let k = 0; k < 24; k++) {
    const old = th, off = (q: Cue, i: number) => { const d = q.at[i] - old[i]; return d - 2 * Math.PI * Math.round(d / (2 * Math.PI)); };
    for (let i = 0; i < n; i++) {
      const d = -off(own, i), most = own.most![i];
      held.w[i] = Math.abs(d) > most ? W.limit * own.lim![i] : 0; held.at[i] = own.at[i] + Math.sign(d) * most;
    }
    th = fit((q, i) => { const d = off(q, i); return q.w[i] * (q === held || Math.abs(d) < 1e-3 ? 1 : Math.sin(d) / d); }, (q, i) => old[i] + off(q, i));
  }
  return th;
}

const X = new Vector3(), Y = new Vector3(), E = new Vector3(), H = new Vector3(), A = new Vector3();

/** For n moments of a move (pose(i) gives each), the unit vector across each limb that says how it is rolled, in its
 *  trunk's own frame: the hinge of each elbow and knee (upper bone x lower bone), and the way each foot's top faces.
 *  rest: how each arm and leg hangs as built (its way, and its hinge). */
export function rollsOf(n: number, pose: (i: number) => Pose, rest: { u: Vector3; h: Vector3 }[]) {
  const out = new Float32Array(n * ROLLS * 3), dir = Array.from({ length: ROLLS }, () => new Float64Array(n * 3));
  const base = Array.from({ length: ROLLS }, () => new Float64Array(n * 3));
  const cues = Array.from({ length: ROLLS }, () => [0, 1, 2].map((): Cue => ({ at: new Float64Array(n), w: new Float64Array(n), lim: new Float64Array(n), most: new Float64Array(n) })));
  const shin: Vector3[] = Array.from({ length: 2 * n }, () => new Vector3()), up: Vector3[] = Array.from({ length: n }, () => new Vector3());
  /** The line across dir d that angles are counted from, carried along from moment to moment without a turn of its own. */
  const carry = (k: number, i: number, d: Vector3, start: Vector3) => {
    const b = base[k], q = dir[k];
    if (i === 0) A.copy(start);
    else {
      A.fromArray(b, 3 * i - 3); E.fromArray(q, 3 * i - 3);
      const c = 1 + E.dot(d), w = H.crossVectors(E, d);                   // the shortest turn from the last way to this one
      if (c > 1e-6) A.addScaledVector(X.crossVectors(w, A), 1).addScaledVector(Y.crossVectors(w, X), 1 / c);
    }
    A.addScaledVector(d, -A.dot(d));
    if (A.lengthSq() < 1e-8) A.set(d.y, -d.x, 0).addScaledVector(d, 0);
    A.normalize().toArray(b, 3 * i); d.toArray(q, 3 * i);
  };
  const set = (k: number, c: number, i: number, v: Vector3, w: number) => {
    const b = A.fromArray(base[k], 3 * i), d = E.fromArray(dir[k], 3 * i);
    cues[k][c].at[i] = Math.atan2(X.crossVectors(b, v).dot(d), b.dot(v)); cues[k][c].w[i] = w;
  };
  const D = new Vector3(), S = new Vector3(), F = new Vector3(), V = new Vector3(), hinge = Array.from({ length: ROLLS }, () => new Vector3());
  const TX = new Vector3(), TY = new Vector3(), TZ = new Vector3();
  const local = (v: Vector3) => v.set(v.dot(TX), v.dot(TY), v.dot(TZ));
  for (let i = 0; i < n; i++) {
    const P = pose(i);
    for (let k = 0; k < 4; k++) {
      const arm = k < 2, J = P.side[k & 1];
      if ((k & 1) === 0) trunk(P, arm, TX, TY, TZ);
      D.copy(local(D.subVectors(arm ? J.el : J.kn, arm ? J.sh : J.hip))).normalize();
      S.copy(local(S.subVectors(arm ? J.ha : J.an, arm ? J.el : J.kn))).normalize();
      const r = rest[k], near = r.u.dot(D);
      // (the way it hangs with no turn of its own: the shortest swing from how it is built)
      V.copy(r.h);
      if (near > -0.999) { H.crossVectors(r.u, D); X.crossVectors(H, V); V.add(X).addScaledVector(Y.crossVectors(H, X), 1 / (1 + near)); }
      carry(k, i, D, V);
      set(k, 0, i, V, W.own * smooth(-0.95, -0.5, near)); cues[k][0].lim![i] = smooth(-0.95, -0.5, near);
      cues[k][0].most![i] = arm ? LIMIT.arm : LIMIT.leg[0] + (LIMIT.leg[1] - LIMIT.leg[0]) * smooth(0.95, 0.5, near);
      V.crossVectors(D, S);
      const s = V.length(), bent = smooth(W.bend[0], W.bend[1], s);
      set(k, 1, i, V, (arm ? W.arm : W.leg) * bent);
      if (arm) continue;
      F.copy(local(F.subVectors(J.to, J.an))).normalize();
      V.copy(F).addScaledVector(D, -F.dot(D));
      const t = V.length();
      set(k, 2, i, V.cross(D), W.toe * (1 - bent) * smooth(0.3, 0.7, t));
      const f = k + 2;
      V.crossVectors(F, hinge[k].copy(r.h));
      carry(f, i, F, V.lengthSq() > 1e-6 ? V.normalize() : V.set(0, 1, 0));
      shin[(k - 2) * n + i].copy(F);
      up[i].set(TX.y, TY.y, TZ.y);
      V.copy(up[i]).addScaledVector(F, -up[i].dot(F));
      set(f, 1, i, V, W.floor * smooth(W.down[0], W.down[1], J.to.y) * smooth(0.12, 0.5, V.length()));
    }
  }
  const write = (k: number) => {
    const th = track(cues[k], n);
    for (let i = 0; i < n; i++) {
      A.fromArray(base[k], 3 * i); D.fromArray(dir[k], 3 * i);
      A.multiplyScalar(Math.cos(th[i])).addScaledVector(X.fromArray(base[k], 3 * i).cross(D), -Math.sin(th[i]));
      A.toArray(out, (i * ROLLS + k) * 3);
    }
  };
  for (let k = 0; k < 4; k++) write(k);
  for (let k = 2; k < 4; k++) {
    for (let i = 0; i < n; i++) {
      F.copy(shin[(k - 2) * n + i]);
      V.fromArray(out, (i * ROLLS + k) * 3);
      V.crossVectors(F, V);
      const l = V.length();
      const f = cues[k + 2];
      set(k + 2, 0, i, V, W.hinge * l * l); f[0].lim![i] = l * l; f[0].most![i] = LIMIT.foot;
      // (a foot trailing behind on its instep lies top down: the floor turns only a foot that is near upright on its leg)
      const d = f[1].at[i] - f[0].at[i];
      f[1].w[i] *= smooth(TOP_UP[1], TOP_UP[0], Math.abs(d - 2 * Math.PI * Math.round(d / (2 * Math.PI))));
    }
    write(k + 2);
  }
  return out;
}

/** The rolls at moment x (in the moments of rollsOf), read smoothly between them, added times k to out. */
export function rollsAt(v: Float32Array, x: number, out: Vector3[], k = 1) {
  const n = v.length / (ROLLS * 3), j = Math.min(n - 2, Math.max(0, Math.floor(x))), u = Math.min(1, Math.max(0, x - j));
  const u2 = u * u, u3 = u2 * u, w = [-0.5 * u3 + u2 - 0.5 * u, 1.5 * u3 - 2.5 * u2 + 1, -1.5 * u3 + 2 * u2 + 0.5 * u, 0.5 * u3 - 0.5 * u2];
  for (let m = 0; m < 4; m++) {
    const at = Math.min(n - 1, Math.max(0, j - 1 + m)) * ROLLS * 3, f = w[m] * k;
    for (let i = 0; i < ROLLS; i++) { const o = out[i], c = at + 3 * i; o.x += f * v[c]; o.y += f * v[c + 1]; o.z += f * v[c + 2]; }
  }
}
