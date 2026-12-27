// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The title screen's picture: an original cartoon, painted in code on a 2D canvas. A hopak dancer in the app's own
// costume leaps on a sunny hilltop in front of a line of the ensemble, under a big summer sky. Nothing is copied
// from the 1965 film: the scene is its own drawing, and the dancers move with the app's own captured moves.
// Blending one pose into another with every limb keeping its length: the title's changes of step, and the
// viewer's loop seams, where the end of a repeat runs into the start of the next.
import { Vector3 } from 'three';
import { bodyOf, seatHead } from './moves';
import type { Pose } from './types';

export const sideKeys = ['sh', 'el', 'ha', 'tip', 'hip', 'kn', 'an', 'to'] as const;
export function copyPose(out: Pose, p: Pose) {
  const o = out as unknown as Record<string, Vector3>, a = p as unknown as Record<string, Vector3>;
  for (const key of ['pel', 'sd', 'chest', 'neck', 'head', 'headDir', 'headUp', 'face', 'hipAxis', 'shAxis']) o[key].copy(a[key]);
  for (let s = 0; s < 2; s++) for (const key of sideKeys) out.side[s][key].copy(p.side[s][key]);
  out.body = p.body;
}
/** The pose on the straight line through poses a and b, u of the way from a to b (less than none: before a). */
export function extendPose(out: Pose, a: Pose, b: Pose, u: number) {
  const o = out as unknown as Record<string, Vector3>, A = a as unknown as Record<string, Vector3>, B = b as unknown as Record<string, Vector3>;
  for (const key of ['pel', 'chest', 'neck', 'head']) o[key].lerpVectors(A[key], B[key], u);
  for (const key of ['sd', 'headDir', 'headUp', 'face', 'hipAxis', 'shAxis']) o[key].lerpVectors(A[key], B[key], u).normalize();
  for (let s = 0; s < 2; s++) for (const key of sideKeys) out.side[s][key].lerpVectors(a.side[s][key], b.side[s][key], u);
}
/** Moves the whole body across the floor (not up or down). */
export function shiftPose(P: Pose, dx: number, dz: number) {
  for (const v of [P.pel, P.chest, P.neck, P.head]) { v.x += dx; v.z += dz; }
  for (const q of P.side) for (const key of sideKeys) { q[key].x += dx; q[key].z += dz; }
}
const ta = new Vector3(), tb = new Vector3(), tc = new Vector3();
const ANKLE = Math.cos(62 * Math.PI / 180), ANKLE_S = Math.sin(62 * Math.PI / 180);
const td = new Vector3();
/** A foot never folds up against its own shin: for the frame or two where a traced foot does, the ankle is opened
 *  again, toward the front of the shin (where the knee points), smoothly, so the foot never flips from side to side. */
function tidyFeet(P: Pose) {
  const BODY = bodyOf(P);
  for (const q of P.side) {
    ta.subVectors(q.kn, q.an).normalize(); tb.subVectors(q.to, q.an).normalize();
    const c = ta.dot(tb);
    if (c <= ANKLE) continue;
    // The front of the shin: the way the knee bends, or the way the hips face when the leg is straight.
    td.subVectors(q.kn, q.hip).normalize().add(ta).addScaledVector(tc.crossVectors(P.hipAxis, P.sd), 0.3);
    td.addScaledVector(ta, -td.dot(ta));
    if (td.lengthSq() < 1e-6) td.copy(P.face).addScaledVector(ta, -P.face.dot(ta));
    td.normalize();
    tc.copy(tb).addScaledVector(ta, -c).addScaledVector(td, (c - ANKLE) / (1 - ANKLE));
    if (tc.lengthSq() < 1e-8) tc.copy(td);
    tc.normalize();
    tb.copy(ta).multiplyScalar(ANKLE).addScaledVector(tc, ANKLE_S);
    q.to.copy(q.an).addScaledVector(tb, BODY.foot);
    if (q.to.y < BODY.toeH) { q.to.y = BODY.toeH; tb.subVectors(q.to, q.an).normalize(); q.to.copy(q.an).addScaledVector(tb, BODY.foot); }
  }
}
export const lowest = (P: Pose) => Math.min(P.side[0].an.y, P.side[1].an.y, P.side[0].to.y, P.side[1].to.y);
/** Turns one direction toward another at a steady rate, so a limb that has far to go does not whip through the middle. */
export function mixDir(out: Vector3, a: Vector3, b: Vector3, k: number) {
  const th = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  if (th < 1e-3) return out.copy(a).lerp(b, k).normalize();
  if (th > 3.1) return out.copy(k < 0.5 ? a : b);
  const sn = Math.sin(th), wa = Math.sin((1 - k) * th) / sn, wb = Math.sin(k * th) / sn;
  return out.set(a.x * wa + b.x * wb, a.y * wa + b.y * wb, a.z * wa + b.z * wb).normalize();
}
// A pose as the way each of its bones points: spine, head, face, hips, shoulders, then thigh, shin, foot, upper arm,
// forearm and hand of the right side and the left. A body built from these has every limb at its own length.
const BONES = 17, dirs = () => Array.from({ length: BONES }, () => new Vector3());
function readDirs(d: Vector3[], P: Pose) {
  d[0].copy(P.sd); d[1].copy(P.headDir); d[2].copy(P.face); d[3].copy(P.hipAxis); d[4].copy(P.shAxis);
  for (let s = 0; s < 2; s++) {
    const q = P.side[s], o = 5 + s * 6;
    d[o].subVectors(q.kn, q.hip).normalize(); d[o + 1].subVectors(q.an, q.kn).normalize(); d[o + 2].subVectors(q.to, q.an).normalize();
    d[o + 3].subVectors(q.el, q.sh).normalize(); d[o + 4].subVectors(q.ha, q.el).normalize(); d[o + 5].subVectors(q.tip, q.ha).normalize();
  }
}
/** Builds the body around the hips from the way its bones point, and sets it down so that its lowest foot is at `low`. */
function build(out: Pose, d: Vector3[], low: number) {
  const BODY = bodyOf(out);
  out.sd.copy(d[0]); out.headDir.copy(d[1]); out.face.copy(d[2]); out.hipAxis.copy(d[3]); out.shAxis.copy(d[4]);
  out.chest.copy(out.pel).addScaledVector(out.sd, BODY.chest);
  out.neck.copy(out.pel).addScaledVector(out.sd, BODY.spine);
  seatHead(out);
  for (let s = 0; s < 2; s++) {
    const sx = s === 0 ? -1 : 1, q = out.side[s], o = 5 + s * 6;
    q.hip.copy(out.pel).addScaledVector(out.hipAxis, sx * BODY.hipHalf); q.hip.y -= BODY.hipDrop;
    q.kn.copy(q.hip).addScaledVector(d[o], BODY.thigh);
    q.an.copy(q.kn).addScaledVector(d[o + 1], BODY.shin);
    q.to.copy(q.an).addScaledVector(d[o + 2], BODY.foot);
    q.sh.copy(out.neck).addScaledVector(out.sd, -BODY.shDrop).addScaledVector(out.shAxis, sx * BODY.shHalf);
    q.el.copy(q.sh).addScaledVector(d[o + 3], BODY.upper);
    q.ha.copy(q.el).addScaledVector(d[o + 4], BODY.fore);
    q.tip.copy(q.ha).addScaledVector(d[o + 5], BODY.hand);
  }
  const dy = low - lowest(out);
  for (const v of [out.pel, out.chest, out.neck, out.head]) v.y += dy;
  for (const q of out.side) for (const key of sideKeys) q[key].y += dy;
  tidyFeet(out);
}
const dA = dirs(), dB = dirs(), dO = dirs();
/** Between two steps. The bones turn from one pose toward the other and the body is built again from them, so
 *  every limb keeps its length; then the body is set down so the feet are as near the ground as the two poses say. */
export function blendPose(out: Pose, A: Pose, B: Pose, k: number) {
  readDirs(dA, A); readDirs(dB, B);
  const low = lowest(A) + (lowest(B) - lowest(A)) * k;
  out.body = B.body;
  out.pel.lerpVectors(A.pel, B.pel, k);
  for (let i = 0; i < BONES; i++) mixDir(dO[i], dA[i], dB[i], k);
  build(out, dO, low);
}
/** Turns the whole body on the spot, by an angle in radians to his left. */
export function turnPose(P: Pose, ang: number) {
  const s = Math.sin(ang), c = Math.cos(ang), ox = P.pel.x, oz = P.pel.z;
  const dir = (v: Vector3) => v.set(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
  const at = (v: Vector3) => { v.x -= ox; v.z -= oz; dir(v); v.x += ox; v.z += oz; };
  for (const v of [P.chest, P.neck, P.head]) at(v);
  for (const v of [P.sd, P.headDir, P.headUp, P.face, P.hipAxis, P.shAxis]) dir(v);
  for (const q of P.side) for (const key of sideKeys) at(q[key]);
}
/** The angle from the way one pose faces to the way another does, the short way round. */
export function turnBetween(A: Pose, B: Pose) {
  const d = Math.atan2(-B.hipAxis.z, B.hipAxis.x) - Math.atan2(-A.hipAxis.z, A.hipAxis.x);
  return Math.atan2(Math.sin(d), Math.cos(d));
}
/** blendPose for two poses that may face different ways: he turns as one body from the one to the other while the
 *  limbs change, instead of hips, chest and each limb taking its own way round. A and B are used up. */
export function blendTurning(out: Pose, A: Pose, B: Pose, k: number, by = turnBetween(A, B)) {
  turnPose(A, by * k); turnPose(B, by * (k - 1));
  blendPose(out, A, B, k);
}
const UP = new Vector3(0, 1, 0);
/** The bone a foot or a hand hangs on, -1 for the rest. */
const OF = (i: number) => (i >= 5 && (i - 5) % 3 === 2 ? i - 1 : -1);
/** Passes from the pose a dancer was in when another move was picked into that move, which goes on meanwhile. What
 *  each bone was off by at the change dies away about an axis of its own that stays put, so a limb that has half a
 *  circle to go still takes one clear way there while its goal moves. Feet and hands turn with the shin and the
 *  forearm, and only the rest is their own. */
export class Carry {
  private axis = dirs(); private angle = new Float64Array(BONES); private low = 0;
  /** How far he has to turn on the spot, in radians. */
  by = 0;
  start(A: Pose, B: Pose) {
    this.by = turnBetween(A, B); this.low = lowest(A) - lowest(B);
    readDirs(dA, A); readDirs(dB, B);
    for (let i = 0; i < BONES; i++) {
      const a = dA[i].applyAxisAngle(UP, this.by), b = dB[i], x = this.axis[i], o = OF(i);      // both as the new move faces
      if (o >= 0) a.applyAxisAngle(this.axis[o], -this.angle[o]);
      x.crossVectors(b, a); this.angle[i] = Math.atan2(x.length(), a.dot(b));
      if (x.lengthSq() < 1e-8) x.set(Math.abs(b.y) > 0.9 ? 1 : 0, Math.abs(b.y) > 0.9 ? 0 : 1, 0).addScaledVector(b, -(Math.abs(b.y) > 0.9 ? b.x : b.y));
      x.normalize();
    }
  }
  /** P, a pose of the new move, with the share `left` (1 to 0) of the old pose still in it. */
  apply(P: Pose, left: number) {
    readDirs(dO, P);
    const low = lowest(P) + this.low * left;
    for (let i = 0; i < BONES; i++) {
      const o = OF(i), d = dO[i].applyAxisAngle(this.axis[i], this.angle[i] * left);
      if (o >= 0) d.applyAxisAngle(this.axis[o], this.angle[o] * left);
      d.applyAxisAngle(UP, -this.by * left);
    }
    build(P, dO, low);
  }
}
