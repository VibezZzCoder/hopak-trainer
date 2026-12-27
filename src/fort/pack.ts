// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// Reads a .pack file (written by fort/tools/packfile.py, which describes the layout): the pictures and the number arrays
// of one part of the fortress look in a single file, so the app fetches four files and not a hundred and eighty.
import { loadBytes } from '../hd/hdm';

interface Column { at: number; n: number; k: number; t: 'u1' | 'i1' | 'u2' | 'i2' | 'u4'; step: number }
type Numbers = Uint8Array | Int8Array | Uint16Array | Int16Array | Uint32Array;

export class Pack<M = Record<string, unknown>> {
  private constructor(readonly meta: M, private files: Record<string, [number, number]>, private arrays: Record<string, Column>,
    private body: Uint8Array, private block: Uint8Array) {}

  static async load<M>(url: string): Promise<Pack<M>> {
    const buf = await loadBytes(url);
    if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'HPK1') throw new Error('not a pack file');
    const len = new DataView(buf).getUint32(4, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len)));
    const body = new Uint8Array(buf, 8 + len), [at, size] = head.block as number[];
    const stream = new Blob([body.slice(at, at + size)]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Pack<M>(head, head.files, head.arrays, body, new Uint8Array(await new Response(stream).arrayBuffer()));
  }

  has(name: string) { return name in this.files; }

  /** A picture for a texture: rows as stored, and no colour converted (three.js is told what each holds). */
  picture(name: string, flip = false): Promise<ImageBitmap> {
    const f = this.files[name];
    if (!f) throw new Error('no picture ' + name);
    return createImageBitmap(new Blob([this.body.slice(f[0], f[0] + f[1])], { type: 'image/webp' }),
      { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: flip ? 'flipY' : 'from-image' });
  }

  /** An array, rows one after another: its columns are put back together from their bytes and steps. */
  numbers(name: string): Numbers {
    const a = this.arrays[name], src = this.block;
    if (!a) throw new Error('no array ' + name);
    const { n, k, t } = a, N = n * k, w = Number(t[1]);
    const out = new ({ u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array }[t])(N);
    for (let c = 0; c < k; c++) {
      const p = a.at + c * w * n;
      let prev = 0;
      for (let i = 0, o = c; i < n; i++, o += k) {
        let v = src[p + i];
        if (w > 1) v |= src[p + n + i] << 8;
        if (w > 2) v |= src[p + 2 * n + i] << 16 | src[p + 3 * n + i] << 24;
        if (a.step) v = prev = (prev + ((v >>> 1) ^ -(v & 1))) | 0;
        out[o] = v;                      // a typed array keeps the low bytes, which is where the steps wrap round
      }
    }
    return out;
  }
}
