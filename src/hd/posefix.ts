// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import type { HdmFixes } from './hdm';

// The share of each shape fix (hd/blender/fix.py) for the arms as they are. Each fix belongs to one direction of one
// upper arm in the chest's frame. Over the arm's direction the shares are interpolated with radial basis functions
// (a bell of width sigma round each listed direction): a fix counts fully at its own direction and not at all at any
// other listed one, those with no fix included (the bind pose, the arms hanging, the hands on the hips), and eases
// between them.

/** Solve A X = B for X (A n by n, B n by m), by elimination with the largest pivot. */
function solve(A: number[][], B: number[][]) {
  const n = A.length, m = B[0].length, a = A.map((r, i) => [...r, ...B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k < n + m; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((r, i) => r.slice(n).map(v => v / a[i][i]));
}

export class PoseFix {
  private sides: { centers: T.Vector3[]; coef: number[][]; target: number[]; twist: number[] }[] = [];
  private sigma: number;
  private twistFade: number[];

  constructor(f: HdmFixes) {
    this.sigma = f.sigma;
    this.twistFade = f.twistFade ?? [0.3, 0.7];
    for (const s of ['R', 'L'] as const) {
      const names = Object.keys(f.dirs[s]), centers = names.map(k => new T.Vector3().fromArray(f.dirs[s][k]).normalize());
      const target = f.targets.map((t, k) => t.side === s ? k : -1).filter(k => k >= 0);
      const phi = centers.map(a => centers.map(b => this.bell(a, b)));
      const want = names.map(k => target.map(j => f.targets[j].name === k ? 1 : 0));
      // a fix worked out with the arm turned about its own line too counts only near that turn (NaN: any turn)
      const twist = target.map(j => f.twist?.[s]?.[f.targets[j].name] ?? NaN);
      this.sides.push({ centers, coef: solve(phi, want), target, twist });
    }
  }

  private bell(a: T.Vector3, b: T.Vector3) {
    const t = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) / this.sigma;
    return Math.exp(-t * t);
  }

  /** Each fix's share (written into out by the fix's number) for one side (0 his right, 1 his left), from the upper
   *  arm's direction in the chest's bind frame (unit) and its turn about its own line (radians, rig.ts armTwist). */
  shares(side: number, dir: T.Vector3, out: number[], twist = 0) {
    const s = this.sides[side], phi = s.centers.map(c => this.bell(dir, c)), [f0, f1] = this.twistFade;
    let sum = 0;
    s.target.forEach((k, j) => {
      let w = 0;
      for (let i = 0; i < phi.length; i++) w += phi[i] * s.coef[i][j];
      // (gated by the turn: with the hands on the hips the arm is turned 59 degrees on itself, and that fix, pulled
      // onto an arm hanging the same way unturned, would move the cloth the wrong way; gated off, the direction
      // keeps no fix, as before it had one)
      if (!Number.isNaN(s.twist[j])) {
        const u = Math.min(1, Math.max(0, (Math.abs(twist - s.twist[j]) - f0) / (f1 - f0)));
        w *= 1 - u * u * (3 - 2 * u);
      }
      out[k] = Math.max(0, Math.min(1, w));
      sum += out[k];
    });
    // (between two neighbouring fixes the blend can give both nearly all their share, and the two pulls added moved
    // the cloth twice as far: the shares together are kept to one)
    if (sum > 1) s.target.forEach(k => { out[k] /= sum; });
  }
}
