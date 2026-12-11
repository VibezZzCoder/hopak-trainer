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
import { BODY } from './moves';
import type { Pose } from './types';

export const sideKeys = ['sh', 'el', 'ha', 'tip', 'hip', 'kn', 'an', 'to'] as const;
export function copyPose(out: Pose, p: Pose) {
  const o = out as unknown as Record<string, Vector3>, a = p as unknown as Record<string, Vector3>;
  for (const key of ['pel', 'sd', 'chest', 'neck', 'head', 'headDir', 'face', 'hipAxis', 'shAxis']) o[key].copy(a[key]);
  for (let s = 0; s < 2; s++) for (const key of sideKeys) out.side[s][key].copy(p.side[s][key]);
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
/** Between two steps. The bones turn from one pose toward the other and the body is built again from them, so
 *  every limb keeps its length; then the body is set down so the feet are as near the ground as the two poses say. */
export function blendPose(out: Pose, A: Pose, B: Pose, k: number) {
  out.pel.lerpVectors(A.pel, B.pel, k);
  mixDir(out.sd, A.sd, B.sd, k); mixDir(out.headDir, A.headDir, B.headDir, k); mixDir(out.face, A.face, B.face, k);
  mixDir(out.hipAxis, A.hipAxis, B.hipAxis, k); mixDir(out.shAxis, A.shAxis, B.shAxis, k);
  out.chest.copy(out.pel).addScaledVector(out.sd, BODY.chest);
  out.neck.copy(out.pel).addScaledVector(out.sd, BODY.spine);
  out.head.copy(out.neck).addScaledVector(out.headDir, BODY.head);
  for (let s = 0; s < 2; s++) {
    const sx = s === 0 ? -1 : 1, q = out.side[s], a = A.side[s], b = B.side[s];
    const bone = (to: Vector3, from: Vector3, a0: Vector3, a1: Vector3, b0: Vector3, b1: Vector3, len: number) => {
      ta.subVectors(a1, a0).normalize(); tb.subVectors(b1, b0).normalize();
      to.copy(from).addScaledVector(mixDir(tc, ta, tb, k), len);
    };
    q.hip.copy(out.pel).addScaledVector(out.hipAxis, sx * BODY.hipHalf); q.hip.y -= BODY.hipDrop;
    bone(q.kn, q.hip, a.hip, a.kn, b.hip, b.kn, BODY.thigh);
    bone(q.an, q.kn, a.kn, a.an, b.kn, b.an, BODY.shin);
    bone(q.to, q.an, a.an, a.to, b.an, b.to, BODY.foot);
    q.sh.copy(out.neck).addScaledVector(out.sd, -BODY.shDrop).addScaledVector(out.shAxis, sx * BODY.shHalf);
    bone(q.el, q.sh, a.sh, a.el, b.sh, b.el, BODY.upper);
    bone(q.ha, q.el, a.el, a.ha, b.el, b.ha, BODY.fore);
    bone(q.tip, q.ha, a.ha, a.tip, b.ha, b.tip, BODY.hand);
  }
  const dy = lowest(A) + (lowest(B) - lowest(A)) * k - lowest(out);
  for (const v of [out.pel, out.chest, out.neck, out.head]) v.y += dy;
  for (const q of out.side) for (const key of sideKeys) q[key].y += dy;
  tidyFeet(out);
}
