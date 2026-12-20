// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';

// Reads the compact mesh files made by hd/blender/pack.py (the dancer) and near.py (the setting's props) from the
// Blender models (see pack.py for the layout).

export interface HdmPiece {
  name: string; mat: string; geometry: T.BufferGeometry;
  /** For a skinned piece, each vertex's share of the arms and of the legs (0 to 1), for the Highlight tool. */
  member?: Uint8Array;
  /** For a shape drawn many times (the setting's balusters): where each copy stands, x y z after another. */
  instances?: number[];
  /** With instances: how far each copy is turned about the vertical (radians), when the file says. */
  turns?: number[];
  /** Shape fixes that switch on with the pose (hd/blender/fix.py): each target's moves of every vertex (bind
   *  frame, x y z after another), the side and the name of the direction it belongs to, and all the directions. */
  fixes?: HdmFixes;
}
export interface HdmFixes {
  sigma: number;
  /** What the directions are of: the upper arms in the chest's frame (left out), or the thighs in the pelvis's ('leg'). */
  driver?: string;
  dirs: Record<'R' | 'L', Record<string, number[]>>;
  /** For fixes worked out with the arm turned about its own line as well: that turn (radians) by side and name, and
   *  over which difference from it (radians) the fix fades out. */
  twist?: Record<'R' | 'L', Record<string, number>>; twistFade?: number[];
  targets: { side: 'R' | 'L'; name: string; moves: Float32Array }[];
}
export interface Hdm { bones: string[]; pieces: HdmPiece[]; meta: Record<string, unknown> }

interface Rec { name: string; mat: string; nv: number; ni: number; lo: number[]; hi: number[]; pos: number; nor: number;
  uv?: number; uvlo?: number[]; uvhi?: number[]; uv1?: number; uv1lo?: number[]; uv1hi?: number[]; col?: number;
  skin?: number; wt?: number; grp?: number; idx: number; i32: boolean; inst?: number[]; rot?: number[];
  fix?: { sigma: number; driver?: string; dirs: HdmFixes['dirs']; twist?: HdmFixes['twist']; twistFade?: number[]; targets: { label: string; n: number; scale: number; idx: number; d?: number; d8?: number }[] } }

function dequant(src: Uint16Array, n: number, k: number, lo: number[], hi: number[]) {
  const out = new Float32Array(n * k);
  for (let c = 0; c < k; c++) {
    const a = lo[c], s = (hi[c] - lo[c]) / 65535;
    for (let i = c; i < n * k; i += k) out[i] = a + src[i] * s;
  }
  return out;
}

export function readHdm(buf: ArrayBuffer): Hdm {
  const head = new Uint8Array(buf, 0, 4);
  if (String.fromCharCode(...head) !== 'HDM1') throw new Error('not a mesh file');
  const len = new DataView(buf).getUint32(4, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len))) as { bones: string[]; pieces: Rec[] } & Record<string, unknown>;
  const base = 8 + len;
  const pieces = meta.pieces.map(r => {
    const g = new T.BufferGeometry(), n = r.nv;
    g.setAttribute('position', new T.BufferAttribute(dequant(new Uint16Array(buf, base + r.pos, n * 3), n, 3, r.lo, r.hi), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int16Array(buf, base + r.nor, n * 3), 3, true));
    if (r.uv !== undefined && r.uvlo && r.uvhi) g.setAttribute('uv', new T.BufferAttribute(dequant(new Uint16Array(buf, base + r.uv, n * 2), n, 2, r.uvlo, r.uvhi), 2));
    // a second set of coordinates (the paving's light map), and baked occlusion as a grey vertex colour
    if (r.uv1 !== undefined && r.uv1lo && r.uv1hi) g.setAttribute('aLight', new T.BufferAttribute(dequant(new Uint16Array(buf, base + r.uv1, n * 2), n, 2, r.uv1lo, r.uv1hi), 2));
    if (r.col !== undefined) {
      const a = new Uint8Array(buf, base + r.col, n), c = new Uint8Array(n * 3);
      for (let i = 0; i < n; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = a[i];
      g.setAttribute('color', new T.BufferAttribute(c, 3, true));
    }
    if (r.skin !== undefined && r.wt !== undefined) {
      g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(buf, base + r.skin, n * 4), 4));
      g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(buf, base + r.wt, n * 4), 4, true));
    }
    g.setIndex(new T.BufferAttribute(r.i32 ? new Uint32Array(buf, base + r.idx, r.ni) : new Uint16Array(buf, base + r.idx, r.ni), 1));
    const p: HdmPiece = { name: r.name, mat: r.mat, geometry: g };
    if (r.grp !== undefined) p.member = new Uint8Array(buf, base + r.grp, n * 2);
    if (r.inst) p.instances = r.inst;
    if (r.rot) p.turns = r.rot;
    if (r.fix) p.fixes = { sigma: r.fix.sigma, driver: r.fix.driver, dirs: r.fix.dirs, twist: r.fix.twist, twistFade: r.fix.twistFade, targets: r.fix.targets.map(t => {
      const at = n > 65535 ? new Uint32Array(buf, base + t.idx, t.n) : new Uint16Array(buf, base + t.idx, t.n);
      const d = t.d8 !== undefined ? new Int8Array(buf, base + t.d8, t.n * 3) : new Int16Array(buf, base + t.d!, t.n * 3);
      const moves = new Float32Array(n * 3);
      for (let i = 0; i < t.n; i++) for (let c = 0; c < 3; c++) moves[at[i] * 3 + c] = d[i * 3 + c] * t.scale;
      const [side, name] = t.label.split(' ');
      return { side: side as 'R' | 'L', name, moves };
    }) };
    return p;
  });
  const { bones, pieces: _p, ...rest } = meta;
  return { bones, pieces, meta: rest };
}

/** Undo hd/blender/hdmz.py: an 'HDM2' file's body is deflated, and each of its arrays is stored as planes of
 *  bytes, the stepped ones as folded steps from the value before. Gives back the plain 'HDM1' file. */
export async function unpackHdm(buf: ArrayBuffer): Promise<ArrayBuffer> {
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'HDM2') return buf;
  const len = new DataView(buf).getUint32(4, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len))) as { pieces: Rec[] };
  const stream = new Blob([new Uint8Array(buf, 8 + len)]).stream().pipeThrough(new DecompressionStream('deflate'));
  const body = new Uint8Array(await new Response(stream).arrayBuffer());
  const out = new Uint8Array(8 + len + body.length);
  out.set(new Uint8Array(buf, 0, 8 + len));
  out.set([72, 68, 77, 49], 0);                 // 'HDM1'
  const dst = out.subarray(8 + len);
  dst.set(body);                                // arrays it does not know (the shape fixes) are stored plain
  for (const r of meta.pieces) {
    const n = r.nv;
    const arrays: [number | undefined, number, number, number, boolean][] = [[r.pos, n, 3, 2, true], [r.nor, n, 3, 2, true],
      [r.uv, n, 2, 2, true], [r.uv1, n, 2, 2, true], [r.col, n, 1, 1, true], [r.skin, n, 4, 1, false], [r.wt, n, 4, 1, false],
      [r.grp, n, 2, 1, false], [r.idx, r.ni, 1, r.i32 ? 4 : 2, true]];
    for (const [off, count, k, w, stepped] of arrays) {
      if (off === undefined) continue;
      const mask = w === 4 ? -1 : (1 << (8 * w)) - 1;
      for (let c = 0; c < k; c++) {
        const p = off + c * w * count;           // this component's first plane; its other bytes follow, count apart
        let prev = 0;
        for (let i = 0; i < count; i++) {
          let v = body[p + i];
          if (w > 1) v |= body[p + count + i] << 8;
          if (w > 2) v |= body[p + 2 * count + i] << 16 | body[p + 3 * count + i] << 24;
          if (stepped) { prev = (prev + ((v >>> 1) ^ -(v & 1))) & mask; v = prev; }
          const at = off + (i * k + c) * w;
          dst[at] = v;
          if (w > 1) dst[at + 1] = v >>> 8;
          if (w > 2) { dst[at + 2] = v >>> 16; dst[at + 3] = v >>> 24; }
        }
      }
    }
  }
  return out.buffer;
}

/** How far the fetched files have come, for the loading meter: bytes in, and files started, sized (their length is
 * known from the answer) and finished. A file put in the page as a data: address is not fetched and not counted. */
export const meter = { got: 0, sized: 0, files: 0, known: 0, done: 0, onChange: null as null | (() => void) };
/** The share of the bytes in so far, 0 to 1, or -1 before anything is known. A file whose length is not known yet
 * counts as the average of those that are. */
export function meterShare() {
  const m = meter;
  if (!m.known) return -1;
  const total = m.sized + (m.files - m.known) * (m.sized / m.known);
  return total > 0 ? Math.min(1, m.got / total) : -1;
}

/** The bytes of a file the build put in the page as a data: address, or the app's own file to fetch. */
export async function loadBytes(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    const s = atob(url.slice(url.indexOf(',') + 1)), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out.buffer;
  }
  const m = meter, tell = () => m.onChange?.();
  m.files++;
  const r = await fetch(url);
  if (!r.ok) throw new Error('could not load ' + url);
  // A compressed answer's length is not the length of what is read, so it is not used.
  const len = r.headers.get('content-encoding') ? 0 : Number(r.headers.get('content-length')) || 0;
  if (len) { m.sized += len; m.known++; }
  tell();
  if (!r.body) { const b = await r.arrayBuffer(); m.got += b.byteLength; m.done++; tell(); return b; }
  const reader = r.body.getReader(), parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); n += value.length; m.got += value.length; tell();
  }
  if (!len) { m.sized += n; m.known++; }
  m.done++; tell();
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out.buffer;
}

/** A picture for a texture, decoded from its bytes without an address, so it works under the page's strict rules. */
export async function loadBitmap(url: string): Promise<ImageBitmap> {
  const bytes = await loadBytes(url);
  const type = url.startsWith('data:') ? url.slice(5, url.indexOf(';')) : url.endsWith('.png') ? 'image/png' : url.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  // Rows stay as stored (the atlas's first row is v = 0) and no colour is converted: three.js is told what each holds.
  return createImageBitmap(new Blob([bytes], { type }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'from-image' });
}
