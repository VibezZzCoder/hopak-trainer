// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// One of the two women. Behind him she dances the round of the duet; in the middle, alone, she shows her steps (steps.ts). Her clothes, ribbons and braids move as the cloth of the duet film did: the
// film's bake is carried by a hundred-odd free "bones" (fort/tools/fit_woman.py), each a full 3 x 4 matrix a picture, so
// she is drawn as an ordinary skinned figure and her whole dance is only those matrices. For her steps the bones are kept as
// they sit on her limbs (segments.ts): put on the limbs of any pose, they carry her clothes along.
import * as T from 'three';
import { copyPose, sideKeys } from '../blend';
import type { Group } from '../figure';
import { makePose } from '../moves';
import type { GhostSource } from '../trail';
import type { Pose } from '../types';
import type { Pack } from './pack';
import { LIMBS, limbFrames, limbGroup } from './segments';
import type { StepsMeta } from './steps';

interface GroupLook { baseColor?: [number, number, number]; roughness?: number; metalness?: number; normalScale?: number;
  color?: string; normal?: string; orm?: string; alpha?: string; alphaTest?: number; doubleSide?: boolean }
export interface WomanMeta {
  groups: { mat: string; v: [number, number]; i: [number, number]; look: GroupLook }[];
  lo: number[]; size: number; uv: [number, number, number]; bones: number; mid: number[]; frames: number; fps: number; turnStep: number; shiftStep: number;
}

/** Bone moves as whole numbers, unpacked: each three columns and a shift, taken from where the bone's middle goes to where the origin would. */
function unpack(turn: ArrayLike<number>, shift: ArrayLike<number>, mid: number[], q: { turnStep: number; shiftStep: number }): Float32Array {
  const n = shift.length / 3, B = mid.length / 3, m = new Float32Array(n * 12);
  for (let i = 0; i < n; i++) {
    const o = i * 12, t = i * 9, s = i * 3, b = (i % B) * 3;
    for (let e = 0; e < 9; e++) m[o + e] = turn[t + e] * q.turnStep;
    for (let e = 0; e < 3; e++) m[o + 9 + e] = shift[s + e] * q.shiftStep - (mid[b] * m[o + e] + mid[b + 1] * m[o + 3 + e] + mid[b + 2] * m[o + 6 + e]);
  }
  return m;
}
/** Picture f (whole and part) of a round of F pictures, S numbers each. A smooth curve runs through the pictures (Catmull and Rom's): in a
 *  spin she turns 25 degrees from one to the next, and straight lines between them would draw her in and out as she goes. */
function between(m: Float32Array, F: number, S: number, f: number, out: Float32Array) {
  f = ((f % F) + F) % F;
  const i = Math.floor(f) % F, a = f - Math.floor(f);
  const p0 = ((i + F - 1) % F) * S, p1 = i * S, p2 = ((i + 1) % F) * S, p3 = ((i + 2) % F) * S;
  const w0 = ((2 - a) * a - 1) * a / 2, w1 = ((3 * a - 5) * a * a + 2) / 2, w2 = ((4 - 3 * a) * a + 1) * a / 2, w3 = (a - 1) * a * a / 2;
  for (let k = 0; k < S; k++) out[k] = m[p0 + k] * w0 + m[p1 + k] * w1 + m[p2 + k] * w2 + m[p3 + k] * w3;
  return out;
}
/** What is worn over the legs, or hangs from the waist or the head: no limb of its own for the highlights. */
const LOOSE = /apron|braid|coral|gold|lining|petticoat|plakhta|pompom|ribbon|silver|vest|wreath|hair|lash|eye|teeth|headskin/;
const LIT: Record<Group, number> = { core: 0, legs: 1, arms: 2 };

export class Woman {
  readonly root = new T.Group();
  /** Length of her dance, in seconds at its own tempo. */
  readonly length: number;
  private skeleton: T.Skeleton;
  private frames: Float32Array;            // frames x bones x 12: three columns and the shift
  private n: number;
  private fadeU = { value: 1 };
  private sideU = { uGreen: { value: 0 } };      // which boot is green: 0 neither, -1 the one on the right of her mesh, 1 the other (she is mirrored)
  private litU = { uLit: { value: 0 }, uDim: { value: new T.Color(0x76839A) } };      // the highlighted limbs; the rest in his highlight's grey
  private now: Float32Array;               // bones x 12, for the round
  // her steps: each a round of bone moves on the limbs, and which limb each bone is on
  private steps: { limbs: number[]; tracks: Map<string, { n: number; m: Float32Array }> } | null = null;
  private seam: Float32Array; private last: Float32Array;
  private limbs = new Float64Array(LIMBS * 12);
  private casting: T.Mesh[] = [];

  private constructor(private meta: WomanMeta, pack: Pack<WomanMeta>) {
    const B = this.n = meta.bones, turn = pack.numbers('turn'), shift = pack.numbers('shift');
    this.length = meta.frames / meta.fps;
    this.frames = unpack(turn, shift, meta.mid, meta);
    this.now = new Float32Array(B * 12); this.seam = new Float32Array(B * 12); this.last = new Float32Array(B * 12);
    this.skeleton = new T.Skeleton(Array.from({ length: B }, () => new T.Bone()));
    this.skeleton.update = () => { /* pose() writes the matrices */ };
  }

  static async load(pack: Pack<WomanMeta>): Promise<Woman> {
    const h = pack.meta, w = new Woman(h, pack);
    const pos = pack.numbers('pos'), nor = pack.numbers('nor') as Int8Array, uv = pack.numbers('uv'), bone = pack.numbers('bone') as Uint8Array, share = pack.numbers('share') as Uint8Array, idx = pack.numbers('idx') as Uint16Array;
    const had = new Map<string, Promise<T.Texture>>();
    const tex = (f: string | undefined, srgb = false) => {
      if (!f) return Promise.resolve(null);
      if (!had.has(f)) had.set(f, pack.picture(f, true).then(b => {
        const t = new T.Texture(b as unknown as HTMLImageElement);
        t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
        return t;
      }));
      return had.get(f)!;
    };
    await Promise.all(h.groups.map(async q => {
      const L = q.look, name = q.mat, [a, n] = q.v;
      const [map, normalMap, orm, alphaMap] = await Promise.all([tex(L.color, true), tex(L.normal), tex(L.orm), tex(L.alpha)]);
      const m = new T.MeshStandardMaterial({ name, color: new T.Color(...(L.baseColor ?? [1, 1, 1])), roughness: L.roughness ?? 0.8, metalness: L.metalness ?? 0,
        side: L.doubleSide || name === 'boot' || name === 'sole' ? T.DoubleSide : T.FrontSide, map, normalMap, roughnessMap: orm, metalnessMap: L.metalness ? orm : null, alphaMap, alphaTest: alphaMap ? L.alphaTest ?? 0.4 : 0 });
      if (normalMap) m.normalScale.setScalar(L.normalScale ?? 1);
      const under = { legskin: 2400, stocking: 2400, petticoat: 900, plakhta: 300, apron: 120, boot: 300, sole: 200, lining: 60 }[name];      // what is worn underneath never shows through what is over it
      if (under) { m.polygonOffset = true; m.polygonOffsetFactor = 1.5; m.polygonOffsetUnits = under; }
      if (name === 'eye') m.color.setScalar(0.95);
      if (name === 'teeth') m.color.multiplyScalar(0.8);
      if (/skin/.test(name)) { m.emissive.setRGB(0.10, 0.035, 0.02); m.emissiveMap = map; }      // stands in for the light that goes through skin
      const gleam = { pompom: 0.1, sole: 0.25, vest: 0.12 }[name];      // against the low sun wool, velvet and the dark soles would turn the colour of the sky
      m.customProgramCacheKey = () => 'woman' + (gleam ?? '') + (name === 'boot' ? 'boot' : '');
      m.onBeforeCompile = sh => {
        sh.uniforms.uFade = w.fadeU; Object.assign(sh.uniforms, w.litU, w.sideU);
        // at an outline the colour and the slope are read inside the cloth, not beyond its edge, or the low sun sets dots of light there
        const inside = (src: string, stage: 'vertex' | 'fragment') => (['normal_pars_', 'uv_pars_'] as const).reduce((t, c) => t.replace(`#include <${c}${stage}>`,
          T.ShaderChunk[`${c}${stage}`].replace('varying vec3 vNormal;', 'centroid varying vec3 vNormal;').replace('varying vec2 vMapUv;', 'centroid varying vec2 vMapUv;')), src);
        sh.vertexShader = inside(sh.vertexShader, 'vertex').replace('#include <common>', '#include <common>\nattribute vec2 aLimb;\nuniform float uLit;\nvarying float vDim;\nvarying float vSide;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSide = position.x;\nvDim = uLit < .5 ? 0. : 1. - (uLit < 1.5 ? aLimb.x : aLimb.y);');
        sh.fragmentShader = 'uniform float uFade;\nuniform vec3 uDim;\nuniform float uGreen;\nvarying float vDim;\nvarying float vSide;\n' + inside(sh.fragmentShader, 'fragment').replace('#include <map_fragment>', `#include <map_fragment>
          if (uFade < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= uFade) discard;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), uDim, .75) * .13, vDim);`)
          .replace('#include <color_fragment>', name === 'boot' ? '#include <color_fragment>\nif (vSide * uGreen > 0.) diffuseColor.rgb = diffuseColor.r * vec3(.03, .62, .27) + diffuseColor.gbb * .5;' : '#include <color_fragment>')
          .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>${gleam ? `\nmaterial.specularColor *= ${gleam}; material.specularF90 = ${gleam};` : ''}`);
      };
      const g = new T.BufferGeometry(), xyz = new Float32Array(n * 3), st = new Float32Array(n * 2), k = h.size / 65535;
      for (let i = 0; i < n * 3; i++) xyz[i] = h.lo[i % 3] + pos[a * 3 + i] * k;
      for (let i = 0; i < n * 2; i++) st[i] = h.uv[i & 1] + uv[a * 2 + i] * h.uv[2];
      g.setAttribute('position', new T.BufferAttribute(xyz, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor.slice(a * 3, (a + n) * 3), 3, true));
      g.setAttribute('uv', new T.BufferAttribute(st, 2));
      g.setAttribute('skinIndex', new T.BufferAttribute(bone.slice(a * 4, (a + n) * 4), 4));
      g.setAttribute('skinWeight', new T.BufferAttribute(share.slice(a * 4, (a + n) * 4), 4, true));
      g.setIndex(new T.BufferAttribute(idx.slice(q.i[0], q.i[0] + q.i[1]), 1));
      g.setAttribute('aLimb', new T.BufferAttribute(new Uint8Array(n * 2), 2, true));
      const mesh = new T.SkinnedMesh(g, m);
      mesh.bindMode = 'detached'; mesh.bind(w.skeleton, new T.Matrix4());
      mesh.frustumCulled = false; mesh.name = name; mesh.receiveShadow = false;
      if (!/eye|lash|coral|teeth|gold|silver/.test(name)) { mesh.castShadow = true; w.casting.push(mesh); }      // (the rest is too small to show in it)
      w.root.add(mesh);
    }));
    w.pose(0);
    return w;
  }

  /** Her round behind him at t seconds; it comes round again. */
  pose(t: number) {
    between(this.frames, this.meta.frames, this.n * 12, t * this.meta.fps, this.now);
    const M = this.skeleton.boneMatrices as Float32Array;
    for (let b = 0, k = 0; b < this.n; b++) for (let c = 0, o = b * 16; c < 4; c++, o++) {
      for (let e = 0; e < 3; e++, k++, o++) M[o] = this.now[k];
      M[o] = c === 3 ? 1 : 0;
    }
    if (this.skeleton.boneTexture) this.skeleton.boneTexture.needsUpdate = true;
  }

  get hasSteps() { return this.steps !== null; }
  /** Her steps, from their own file. */
  addSteps(pack: Pack<StepsMeta>) {
    const h = pack.meta, tracks = new Map(Object.entries(h.steps).map(([id, s]) => [id, { n: s.pictures, m: unpack(pack.numbers('turn_' + id), pack.numbers('shift_' + id), h.mid, h) }] as const));
    this.steps = { limbs: h.limbs, tracks };
    // now that each bone has a limb, each point has one too, for the highlights
    for (const o of this.root.children) {
      const g = (o as T.SkinnedMesh).geometry, a = g.attributes.aLimb as T.BufferAttribute, S = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array;
      if (LOOSE.test(o.name)) continue;
      const all = /boot|sole|stocking|legskin/.test(o.name) ? 1 : o.name === 'handskin' ? 2 : 0;
      for (let i = 0; i < a.count; i++) {
        let arm = 0;
        for (let k = i * 4; k < i * 4 + 4; k++) if (limbGroup(h.limbs[S[k]]) === 2) arm += W[k];
        a.array[i * 2] = all === 1 ? 255 : 0; a.array[i * 2 + 1] = all === 2 ? 255 : all === 1 ? 0 : arm;
      }
      a.needsUpdate = true;
    }
  }
  /** Which bones' moves to wear next: step `id` at t seconds, and, where one end of a part turns into its start, share k of it at t2. */
  read(id: string, t: number, k = 0, t2 = 0) {
    const s = this.steps!.tracks.get(id)!, S = this.n * 12;
    between(s.m, s.n, S, t * 15, this.now);
    if (k > 0) { between(s.m, s.n, S, t2 * 15, this.seam); for (let i = 0; i < S; i++) this.now[i] += (this.seam[i] - this.now[i]) * k; }
  }
  /** Keep what she wears now, to pass out of it into another step. */
  keep() { this.last.set(this.now); }
  /** Leave the share `left` of what was kept in what is worn next. */
  carry(left: number) { for (let i = 0; i < this.n * 12; i++) this.now[i] += (this.last[i] - this.now[i]) * left; }
  /** Put what was read on the limbs of the pose. In the mirror the pose comes mirrored; she is drawn by turning the picture over. */
  wear(P: Pose, mirror: boolean, M = this.skeleton.boneMatrices as Float32Array) {
    limbFrames(mirror ? unmirror(P) : P, this.limbs);
    const L = this.limbs, m = this.now, at = this.steps!.limbs;
    for (let b = 0; b < this.n; b++) {
      const l = at[b] * 12, k = b * 12, o = b * 16;
      for (let c = 0; c < 4; c++) {
        const x = m[k + c * 3], y = m[k + c * 3 + 1], z = m[k + c * 3 + 2];
        for (let e = 0; e < 3; e++) M[o + c * 4 + e] = L[l + e] * x + L[l + 3 + e] * y + L[l + 6 + e] * z + (c === 3 ? L[l + 9 + e] : 0);
        M[o + c * 4 + 3] = c === 3 ? 1 : 0;
      }
    }
    this.root.scale.x = mirror ? -1 : 1; this.sideU.uGreen.value = mirror ? 1 : -1;
    if (this.skeleton.boneTexture && M === this.skeleton.boneMatrices) this.skeleton.boneTexture.needsUpdate = true;
  }

  /** In the middle, in his place: drawn over the trails, as he is; or behind him again, with the scenery. */
  set lead(on: boolean) {
    for (const o of this.root.children) o.layers.set(on ? 1 : 0);
    if (on) { this.root.position.set(0, 0, 0); this.root.rotation.y = 0; } else { this.root.scale.x = 1; this.sideU.uGreen.value = 0; this.setHighlight(null); }
  }
  setHighlight(g: Group | null) { this.litU.uLit.value = g ? LIT[g] : 0; }
  /** Light and reflections from the surroundings. */
  setEnv(tex: T.Texture | null, intensity: number) {
    for (const o of this.root.children) { const m = (o as T.Mesh).material as T.MeshStandardMaterial; if (m.envMap !== tex) { m.envMap = tex; m.needsUpdate = true; } m.envMapIntensity = intensity; }
  }

  /** A lighter copy of her for the afterimages: one point for each `cell` of space, limb and piece of clothing. It is written down
   *  as she was last dressed by dress() (read, then wear onto `shape`), not as she is drawn. */
  readonly shape = { m: new Float32Array(0) };
  lite(cell: number): GhostSource {
    const pos: number[] = [], nor: number[] = [], skin: number[] = [], wt: number[] = [], groups: number[] = [], index: number[] = [];
    for (const o of this.root.children) {
      if (/eye|lash|teeth|gold|silver|coral|lining|legskin|stocking|sole|ribbon/.test(o.name)) continue;      // (small, hidden, or too thin to be merged)
      const g = (o as T.SkinnedMesh).geometry, P = g.attributes.position.array, N = g.attributes.normal.array, S = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, A = g.attributes.aLimb.array;
      const n = P.length / 3, ids = new Map<string, number>(), to = new Int32Array(n), first = groups.length;
      for (let i = 0; i < n; i++) {
        const key = `${S[i * 4]}|${Math.floor(P[i * 3] / cell)}|${Math.floor(P[i * 3 + 1] / cell)}|${Math.floor(P[i * 3 + 2] / cell)}`;
        let c = ids.get(key);
        if (c === undefined) {
          c = first + ids.size; ids.set(key, c);
          for (let e = 0; e < 3; e++) { pos.push(P[i * 3 + e]); nor.push(N[i * 3 + e] / 127); }
          for (let e = 0; e < 4; e++) { skin.push(S[i * 4 + e]); wt.push(W[i * 4 + e] / 255); }
          groups.push(A[i * 2] > 127 ? 1 : A[i * 2 + 1] > 127 ? 2 : 0);
        }
        to[i] = c;
      }
      const I = g.index!.array, had = new Set<string>();
      for (let t = 0; t < I.length; t += 3) {
        const a = to[I[t]], b = to[I[t + 1]], c = to[I[t + 2]];
        if (a === b || b === c || a === c) continue;
        const key = [a, b, c].sort((x, y) => x - y).join();
        if (!had.has(key)) { had.add(key); index.push(a, b, c); }
      }
    }
    const M = this.shape.m = new Float32Array(this.n * 16), root = this.root;
    return { count: groups.length, index: Uint32Array.from(index), groups: Float32Array.from(groups), bake(out, on) {
      const flip = root.scale.x;
      for (let i = 0; i < groups.length; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], u = nor[i * 3], v = nor[i * 3 + 1], w = nor[i * 3 + 2];
        let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
        for (let k = i * 4; k < i * 4 + 4; k++) {
          const q = wt[k], o = skin[k] * 16;
          if (!q) continue;
          px += q * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]); py += q * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); pz += q * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]);
          nx += q * (M[o] * u + M[o + 4] * v + M[o + 8] * w); ny += q * (M[o + 1] * u + M[o + 5] * v + M[o + 9] * w); nz += q * (M[o + 2] * u + M[o + 6] * v + M[o + 10] * w);
        }
        const l = Math.hypot(nx, ny, nz) || 1;
        out[i * 3] = px * flip; out[i * 3 + 1] = py; out[i * 3 + 2] = pz; on[i * 3] = nx / l * flip; on[i * 3 + 1] = ny / l; on[i * 3 + 2] = nz / l;
      }
    } };
  }

  /** 1 = there, 0 = not drawn; in between she is drawn in part of the pixels. */
  set fade(v: number) {
    if (v === this.fadeU.value) return;
    this.fadeU.value = v; this.root.visible = v > 0.01;
    for (const m of this.casting) m.castShadow = v > 0.5;
  }
  get fade() { return this.fadeU.value; }
}

const turnedOver = makePose();
/** A mirrored pose the right way round again. */
function unmirror(P: Pose): Pose {
  const Q = turnedOver;
  copyPose(Q, P);
  for (const v of [Q.pel, Q.sd, Q.chest, Q.neck, Q.head, Q.headDir, Q.headUp, Q.face]) v.x = -v.x;
  for (const v of [Q.hipAxis, Q.shAxis]) { v.y = -v.y; v.z = -v.z; }
  for (let s = 0; s < 2; s++) for (const k of sideKeys) { Q.side[s][k].copy(P.side[1 - s][k]); Q.side[s][k].x *= -1; }
  return Q;
}
