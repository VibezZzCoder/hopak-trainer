// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The fifteen limbs of a body as places of their own, read from a pose. A woman's bones are kept as they sit on the limb they
// belong to, so when one step passes into another, or a part comes round to its start, her limbs turn as his do and her clothes
// go with them. The frames follow from the pose alone: each limb is its parent turned the shortest way.
import type { Pose, SideJoints } from '../types';

type V = { x: number; y: number; z: number };
type Numbers = Float32Array | Float64Array;
/** Hips, chest, head, then for the right side and the left: upper arm, forearm, hand, thigh, shin, foot. */
export const LIMBS = 15;
/** 0 the trunk, 1 a leg, 2 an arm (as the highlights count them). */
export const limbGroup = (i: number) => i < 3 ? 0 : (i - 3) % 6 < 3 ? 2 : 1;

const len = (v: V) => Math.hypot(v.x, v.y, v.z) || 1;
/** Frame i: x along `x`, y as near `y` as square to it allows, at `at`. Twelve numbers: three columns, then the place. */
function square(o: Numbers, i: number, x: V, y: V, at: V) {
  const k = i * 12, n = len(x), ax = x.x / n, ay = x.y / n, az = x.z / n, d = y.x * ax + y.y * ay + y.z * az;
  let bx = y.x - ax * d, by = y.y - ay * d, bz = y.z - az * d; const m = Math.hypot(bx, by, bz) || 1; bx /= m; by /= m; bz /= m;
  o[k] = ax; o[k + 1] = ay; o[k + 2] = az; o[k + 3] = bx; o[k + 4] = by; o[k + 5] = bz;
  o[k + 6] = ay * bz - az * by; o[k + 7] = az * bx - ax * bz; o[k + 8] = ax * by - ay * bx;
  o[k + 9] = at.x; o[k + 10] = at.y; o[k + 11] = at.z;
}
/** Frame i: its parent p, turned the shortest way that takes the direction r (in the parent) onto the way from a to b; at a. */
function turned(o: Numbers, i: number, p: number, rx: number, ry: number, rz: number, a: V, b: V) {
  const P = p * 12, k = i * 12, ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, n = Math.hypot(ux, uy, uz) || 1;
  const dx = (ux * o[P] + uy * o[P + 1] + uz * o[P + 2]) / n, dy = (ux * o[P + 3] + uy * o[P + 4] + uz * o[P + 5]) / n, dz = (ux * o[P + 6] + uy * o[P + 7] + uz * o[P + 8]) / n;
  const vx = ry * dz - rz * dy, vy = rz * dx - rx * dz, vz = rx * dy - ry * dx, c = rx * dx + ry * dy + rz * dz, h = 1 / Math.max(1e-3, 1 + c);
  const R = [c + vx * vx * h, vz + vx * vy * h, -vy + vx * vz * h, -vz + vx * vy * h, c + vy * vy * h, vx + vy * vz * h, vy + vx * vz * h, -vx + vy * vz * h, c + vz * vz * h];
  for (let q = 0; q < 3; q++) for (let e = 0; e < 3; e++) o[k + q * 3 + e] = o[P + e] * R[q * 3] + o[P + 3 + e] * R[q * 3 + 1] + o[P + 6 + e] * R[q * 3 + 2];
  o[k + 9] = a.x; o[k + 10] = a.y; o[k + 11] = a.z;
}
const UP = { x: 0, y: 1, z: 0 }, unit = (x: number, y: number, z: number) => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n] as const; };
const ARM = [-1, 1].map(s => unit(s * 0.95, -0.2, 0.25)), FOOT = unit(0, -0.35, 0.94);
const across: V = { x: 0, y: 0, z: 0 };

/** The fifteen frames of a pose, twelve numbers each, one after another. */
export function limbFrames(P: Pose, o: Numbers) {
  square(o, 0, P.hipAxis, UP, P.pel);
  square(o, 1, P.shAxis, P.sd, P.neck);
  const u = P.headUp, f = P.face; across.x = u.y * f.z - u.z * f.y; across.y = u.z * f.x - u.x * f.z; across.z = u.x * f.y - u.y * f.x;
  square(o, 2, across, u, P.head);
  P.side.forEach((q: SideJoints, s) => {
    const i = 3 + s * 6, [ax, ay, az] = ARM[s];
    turned(o, i, 1, ax, ay, az, q.sh, q.el); turned(o, i + 1, i, ax, ay, az, q.el, q.ha); turned(o, i + 2, i + 1, ax, ay, az, q.ha, q.tip);
    turned(o, i + 3, 0, 0, -1, 0, q.hip, q.kn); turned(o, i + 4, i + 3, 0, -1, 0, q.kn, q.an); turned(o, i + 5, i + 4, FOOT[0], FOOT[1], FOOT[2], q.an, q.to);
  });
  return o;
}
