// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import { makePose, samplePose, type SampleOpts } from './moves';
import type { LoopDef, Move } from './types';

// Ribbons and footprints. Both are worked out from the move itself, once, for the part that is
// playing: where six points of the body are at every film frame, and where each foot lands. What is
// drawn at any moment depends only on the dance time, so slow motion, pause, stepping and dragging
// the slider backward all show the same thing.

/** Points of the body that can draw a ribbon. side: 0 the dancer's right, 1 left, -1 the middle. */
export const POINTS = [
  { id: 'handR', part: 'hands', side: 0 }, { id: 'handL', part: 'hands', side: 1 },
  { id: 'footR', part: 'feet', side: 0 }, { id: 'footL', part: 'feet', side: 1 },
  { id: 'head', part: 'head', side: -1 }, { id: 'hips', part: 'hips', side: -1 },
] as const;
export type RibbonPart = 'hands' | 'feet' | 'head' | 'hips';

export interface Print { side: 0 | 1; t: number; tEnd: number; x: number; z: number; ang: number; num: number }
export interface Tracks { fps: number; frames: number; pts: Float32Array[]; prints: Print[] }

/** Where the six points are at every frame, and where the feet land, for one loop of one move. */
export function buildTracks(m: Move, o: SampleOpts): Tracks {
  const d = m.data, n = d.frames, P = makePose();
  const pts = POINTS.map(() => new Float32Array(n * 3));
  const sole = [new Float32Array(n * 4), new Float32Array(n * 4)];      // per foot: ankle x z, toe x z
  for (let f = 0; f < n; f++) {
    samplePose(m, f / d.fps, P, o);
    const R = P.side[0], L = P.side[1];
    const put = (k: number, v: T.Vector3) => { pts[k][f * 3] = v.x; pts[k][f * 3 + 1] = v.y; pts[k][f * 3 + 2] = v.z; };
    put(0, R.ha); put(1, L.ha);
    put(2, tmp.copy(R.an).lerp(R.to, 0.6)); put(3, tmp.copy(L.an).lerp(L.to, 0.6));
    put(4, P.head); put(5, P.pel);
    for (let s = 0; s < 2; s++) { const q = P.side[s]; sole[s].set([q.an.x, q.an.z, q.to.x, q.to.z], f * 4); }
  }
  // Landings: each stretch of frames in which a foot stands on one spot. The contact flags say when a boot is on
  // the floor, but a boot can stay flagged through quick low steps (crossing jumps, shuffles, a slide), so a
  // flagged stretch is also cut wherever the boot moves on: one print is one place the foot stood.
  const L = o.loop, f0 = Math.max(0, Math.round(L.t0 * d.fps)), f1 = Math.min(n - 1, Math.round(L.t1 * d.fps));
  const prints: Print[] = [];
  const STEP = 0.02, AWAY = 0.12;           // metres a frame the boot may drift while standing; how far from where it landed
  for (let s = 0; s < 2; s++) {
    const c = (s === 0) !== o.mirror ? d.contact.r : d.contact.l;       // side 0 is the right foot of the figure as shown
    const S = sole[s], mx = (f: number) => (S[f * 4] + S[f * 4 + 2]) / 2, mz = (f: number) => (S[f * 4 + 1] + S[f * 4 + 3]) / 2;
    const runs: [number, number][] = [];
    for (let f = f0, a = -1; f <= f1 + 1; f++) {
      let on = f <= f1 && c[f] > 0;
      if (on && a >= 0 && f > a && (Math.hypot(mx(f) - mx(f - 1), mz(f) - mz(f - 1)) > STEP || Math.hypot(mx(f) - mx(a), mz(f) - mz(a)) > AWAY)) {
        runs.push([a, f - 1]); a = -1;
        if (Math.hypot(mx(f) - mx(f - 1), mz(f) - mz(f - 1)) > STEP) on = false;     // moving: not standing anywhere yet
      }
      if (on && a < 0) a = f;
      if (!on && a >= 0) { runs.push([a, f - 1]); a = -1; }
    }
    // Two stretches a blink apart on the same spot are one (a flag that flickers off for a frame or two).
    // A one-frame touch is tracker noise, except where the loop starts. Where the foot lands is read from the
    // first few frames it stands.
    const joined: [number, number, number][] = [];
    for (const [a, b] of runs) {
      if (b - a < 1 && a > f0) continue;
      const p = joined[joined.length - 1];
      if (p && a - p[1] <= 4 && Math.hypot(mx(a) - mx(p[0]), mz(a) - mz(p[0])) <= AWAY) p[1] = b; else joined.push([a, b, Math.min(b, a + 3)]);
    }
    for (const [a, b, e] of joined) {
      let ax = 0, az = 0, tx = 0, tz = 0;
      for (let f = a; f <= e; f++) { ax += S[f * 4]; az += S[f * 4 + 1]; tx += S[f * 4 + 2]; tz += S[f * 4 + 3]; }
      const k = e - a + 1;
      ax /= k; az /= k; tx /= k; tz /= k;
      prints.push({ side: s as 0 | 1, t: a / d.fps, tEnd: b / d.fps, x: ax + (tx - ax) * 0.5, z: az + (tz - az) * 0.5,
        ang: Math.atan2(tx - ax, tz - az), num: a <= f0 ? 0 : 1 });
    }
  }
  prints.sort((p, q) => p.t - q.t || p.side - q.side);
  // Numbered by landing, in order. Both feet coming down together are one landing and share a number.
  // The stance the loop starts in carries no number.
  let num = 0, last = -1;
  for (const p of prints) if (p.num) { if (p.t - last > 0.07) num++; p.num = num; last = p.t; }
  return { fps: d.fps, frames: n, pts, prints };
}
const tmp = new T.Vector3();

/** A smooth curve through the per-frame points (Catmull-Rom), read at any frame position. */
function curveAt(a: Float32Array, n: number, f: number, out: Float32Array, o: number) {
  const g = Math.min(n - 1, Math.max(0, f)), i1 = Math.min(n - 2, Math.floor(g)), u = g - i1;
  const i0 = Math.max(0, i1 - 1), i2 = i1 + 1, i3 = Math.min(n - 1, i1 + 2), u2 = u * u, u3 = u2 * u;
  const w0 = -0.5 * u3 + u2 - 0.5 * u, w1 = 1.5 * u3 - 2.5 * u2 + 1, w2 = -1.5 * u3 + 2 * u2 + 0.5 * u, w3 = 0.5 * u3 - 0.5 * u2;
  for (let k = 0; k < 3; k++) out[o + k] = w0 * a[i0 * 3 + k] + w1 * a[i1 * 3 + k] + w2 * a[i2 * 3 + k] + w3 * a[i3 * 3 + k];
}

// ---------- Ribbons ----------
const SEG = 44, SPAN = 0.75;       // pieces per ribbon, and how many seconds of dance time it reaches back
const RVS = `
attribute vec3 aPrev; attribute vec3 aNext; attribute float aSide; attribute float aU; attribute float aOn;
uniform float uWidth;
varying float vU; varying float vSide; varying float vOn;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 a = (modelViewMatrix * vec4(aPrev, 1.0)).xyz, b = (modelViewMatrix * vec4(aNext, 1.0)).xyz;
  vec3 n = cross(b - a, mv.xyz); float l = length(n);
  n = l > 1e-7 ? n / l : vec3(0.0);
  mv.xyz += n * aSide * uWidth * (0.22 + 0.78 * pow(1.0 - aU, 0.8));
  vU = aU; vSide = aSide; vOn = aOn;
  gl_Position = projectionMatrix * mv;
}`;
const RFS = `
uniform vec3 uColor; uniform float uAlpha;
varying float vU; varying float vSide; varying float vOn;
void main(){
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
  float a = uAlpha * vOn * edge * pow(1.0 - vU, 1.25) * smoothstep(0.0, 0.05, vU);
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}`;

interface Ribbon { mesh: T.Mesh; pos: T.BufferAttribute; prev: T.BufferAttribute; next: T.BufferAttribute; on: T.BufferAttribute; U: { uColor: { value: T.Color }; uAlpha: { value: number }; uWidth: { value: number } } }

export class Ribbons {
  private scene = new T.Scene();
  private ribbons: Ribbon[] = [];
  private line = new Float32Array((SEG + 1) * 3);
  private live = new Float32Array(SEG + 1);

  constructor() {
    const nv = (SEG + 1) * 2, side = new Float32Array(nv), u = new Float32Array(nv), idx: number[] = [];
    for (let i = 0; i <= SEG; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; u[i * 2] = u[i * 2 + 1] = i / SEG; }
    for (let i = 0; i < SEG; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const aSide = new T.BufferAttribute(side, 1), aU = new T.BufferAttribute(u, 1);
    for (let k = 0; k < POINTS.length; k++) {
      const dyn = (size: number) => { const b = new T.BufferAttribute(new Float32Array(nv * size), size); b.setUsage(T.DynamicDrawUsage); return b; };
      const geo = new T.BufferGeometry(), pos = dyn(3), prev = dyn(3), next = dyn(3), on = dyn(1);
      geo.setIndex(idx); geo.setAttribute('position', pos); geo.setAttribute('aPrev', prev); geo.setAttribute('aNext', next);
      geo.setAttribute('aOn', on); geo.setAttribute('aSide', aSide); geo.setAttribute('aU', aU);
      const U = { uColor: { value: new T.Color() }, uAlpha: { value: 1 }, uWidth: { value: 0.03 } };
      const mesh = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: U, vertexShader: RVS, fragmentShader: RFS, transparent: true,
        depthWrite: false, depthTest: false, side: T.DoubleSide }));
      mesh.frustumCulled = false; mesh.visible = false;
      this.scene.add(mesh);
      this.ribbons.push({ mesh, pos, prev, next, on, U });
    }
  }

  /** Lay every chosen ribbon from the present moment back along the path its point has taken. */
  update(tr: Tracks, t: number, loop: LoopDef, parts: Record<RibbonPart, boolean>) {
    const len = loop.t1 - loop.t0, line = this.line, live = this.live;
    POINTS.forEach((pt, k) => {
      const R = this.ribbons[k];
      R.mesh.visible = parts[pt.part];
      if (!R.mesh.visible) return;
      for (let i = 0; i <= SEG; i++) {
        let tau = t - SPAN * i / SEG, ok = 1;
        if (tau < loop.t0) {
          if (loop.inPlace) tau += len; else { tau = loop.t0; ok = 0; }       // a loop on the spot shows the end of the last round
          if (tau < loop.t0) { tau = loop.t0; ok = 0; }
        }
        curveAt(tr.pts[k], tr.frames, tau * tr.fps, line, i * 3);
        live[i] = ok;
      }
      // Where a loop on the spot wraps, the end pose and the start pose are not the same place: leave a gap there.
      if (loop.inPlace) for (let i = 1; i <= SEG; i++) {
        const j = (i - 1) * 3, q = i * 3;
        if (Math.hypot(line[q] - line[j], line[q + 1] - line[j + 1], line[q + 2] - line[j + 2]) > 0.12 && t - SPAN * i / SEG < loop.t0 && t - SPAN * (i - 1) / SEG >= loop.t0) {
          live[i] = 0; live[i - 1] = 0;
        }
      }
      const pos = R.pos.array as Float32Array, prev = R.prev.array as Float32Array, next = R.next.array as Float32Array, on = R.on.array as Float32Array;
      for (let i = 0; i <= SEG; i++) {
        const a = Math.max(0, i - 1) * 3, b = Math.min(SEG, i + 1) * 3, c = i * 3;
        for (let v = 0; v < 2; v++) {
          const o = (i * 2 + v) * 3;
          pos[o] = line[c]; pos[o + 1] = line[c + 1]; pos[o + 2] = line[c + 2];
          prev[o] = line[b]; prev[o + 1] = line[b + 1]; prev[o + 2] = line[b + 2];      // "prev" in time is further down the ribbon
          next[o] = line[a]; next[o + 1] = line[a + 1]; next[o + 2] = line[a + 2];
          on[i * 2 + v] = live[i];
        }
      }
      R.pos.needsUpdate = R.prev.needsUpdate = R.next.needsUpdate = R.on.needsUpdate = true;
    });
  }

  draw(renderer: T.WebGLRenderer, cam: T.Camera, colors: [number, number, number], additive: boolean) {
    POINTS.forEach((pt, k) => {
      const R = this.ribbons[k], m = R.mesh.material as T.ShaderMaterial;
      R.U.uColor.value.setHex(colors[pt.side === 0 ? 0 : pt.side === 1 ? 1 : 2]);
      R.U.uAlpha.value = additive ? 0.95 : 0.85;
      R.U.uWidth.value = pt.part === 'hips' || pt.part === 'head' ? 0.022 : 0.03;
      m.blending = additive ? T.AdditiveBlending : T.NormalBlending;
    });
    renderer.render(this.scene, cam);
  }
}

// ---------- Footprints ----------
const SHOWN = 8;                    // newest prints kept on the floor
/** A shoe sole seen from above, toe toward +y, about 25 cm long. */
function soleShape() {
  const s = new T.Shape();
  s.moveTo(0, -0.125);
  s.bezierCurveTo(0.042, -0.125, 0.045, -0.07, 0.036, -0.02);
  s.bezierCurveTo(0.03, 0.02, 0.055, 0.06, 0.05, 0.095);
  s.bezierCurveTo(0.045, 0.13, -0.045, 0.13, -0.05, 0.095);
  s.bezierCurveTo(-0.055, 0.06, -0.03, 0.02, -0.036, -0.02);
  s.bezierCurveTo(-0.045, -0.07, -0.042, -0.125, 0, -0.125);
  return s;
}
function numberTexture(n: number, rim = false) {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, rim ? 42 : 44, 0, Math.PI * 2); g.fill();
  if (rim) { g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; g.stroke(); }
  g.fillStyle = '#000'; g.font = `700 ${n > 9 ? 50 : 60}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 48, 52);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

interface Mark { fill: T.Mesh; edge: T.Mesh; tag: T.Sprite; fm: T.MeshBasicMaterial; em: T.MeshBasicMaterial; tm: T.SpriteMaterial }
const EDGE_COLOR = 0x161616;

export class Footprints {
  private scene = new T.Scene();
  private marks: Mark[] = [];
  private ahead: { line: T.Mesh; mat: T.MeshBasicMaterial }[] = [];
  private tex = new Map<number, T.Texture>();
  private order: Print[] = [];
  /** Bolder prints for a busy floor (the HD look's granite): a little larger, each with a dark edge, and larger
   *  number discs with a dark rim, standing higher, clear of the boots. */
  bold = false;

  constructor() {
    const shape = soleShape(), geo = new T.ShapeGeometry(shape, 10);
    geo.rotateX(-Math.PI / 2);                      // flat on the floor, toe toward -z before turning
    geo.rotateY(Math.PI);                           // toe toward +z, to match the heading angle
    for (let i = 0; i < SHOWN; i++) {
      const fm = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false });
      const fill = new T.Mesh(geo, fm);
      const em = new T.MeshBasicMaterial({ color: EDGE_COLOR, transparent: true, depthWrite: false, depthTest: false });
      const edge = new T.Mesh(geo, em);
      const tm = new T.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false });
      const tag = new T.Sprite(tm);
      tag.scale.setScalar(0.15);
      fill.visible = tag.visible = edge.visible = false;
      this.scene.add(edge, fill, tag);
      this.marks.push({ fill, edge, tag, fm, em, tm });
    }
    // The step still to come is the same sole, hollow.
    const rim = soleShape();
    rim.holes.push(new T.Path(shape.getPoints(10).map(p => new T.Vector2(p.x * 0.66, p.y * 0.86)).reverse()));
    const outline = new T.ShapeGeometry(rim, 10);
    outline.rotateX(-Math.PI / 2); outline.rotateY(Math.PI);
    for (let s = 0; s < 2; s++) {
      const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false });
      const line = new T.Mesh(outline, mat);
      line.visible = false;
      this.scene.add(line);
      this.ahead.push({ line, mat });
    }
  }

  /** past: prints of landings that have happened. next: an outline where each foot comes down next. */
  update(tr: Tracks, t: number, past: boolean, next: boolean, colors: [number, number, number]) {
    const order = this.order; order.length = 0;
    if (past) for (const p of tr.prints) if (p.t <= t + 1e-4) order.push(p);
    // A foot that lands again where it stood before replaces its older print.
    for (let i = order.length - 1; i >= 0; i--) {
      const p = order[i];
      for (let j = order.length - 1; j > i; j--) {
        const q = order[j];
        if (q.side === p.side && Math.hypot(q.x - p.x, q.z - p.z) < 0.2) { order.splice(i, 1); break; }
      }
    }
    const first = Math.max(0, order.length - SHOWN);
    const bold = this.bold, size = bold ? 1.3 : 1;
    for (let k = 0; k < SHOWN; k++) {
      const M = this.marks[k], p = order[first + k];
      M.fill.visible = M.tag.visible = !!p;
      M.edge.visible = !!p && bold;
      if (!p) continue;
      const rank = order.length - 1 - (first + k), standing = t <= p.tEnd + 0.05;
      const arrive = Math.min(1, Math.max(0, (t - p.t) / 0.12)), pop = 1 + 0.3 * (1 - arrive) * (p.num ? 1 : 0);
      const fade = (bold ? (standing ? 0.95 : 0.8) * Math.pow(0.92, rank) : (standing ? 0.92 : 0.68) * Math.pow(0.9, rank)) * (p.num ? arrive : 1);
      M.fill.position.set(p.x, 0.006, p.z); M.fill.rotation.y = p.ang; M.fill.scale.setScalar(pop * size);
      M.fm.color.setHex(colors[p.side]); M.fm.opacity = fade;
      // bold: each print over its own edge, the newer over the older, the numbers over all
      M.edge.renderOrder = bold ? 2 * k : 0; M.fill.renderOrder = bold ? 2 * k + 1 : 0; M.tag.renderOrder = bold ? 100 : 0;
      if (bold) {
        M.edge.position.set(p.x, 0.0055, p.z); M.edge.rotation.y = p.ang;
        M.edge.scale.set(pop * size * 1.2, 1, pop * size * 1.1);
        M.em.opacity = Math.min(1, fade * 1.05);
      }
      // A number is shown only where no newer landing sits on top of it, so jumps on the spot do not pile numbers up.
      let tagged = p.num > 0;
      for (let j = first + k + 1; tagged && j < order.length; j++) {
        const q = order[j];
        if (q.num !== p.num && Math.hypot(q.x - p.x, q.z - p.z) < 0.3) tagged = false;
      }
      M.tag.visible = tagged;
      if (tagged) {
        const key = bold ? -p.num : p.num;
        let tex = this.tex.get(key);
        if (!tex) { tex = numberTexture(p.num, bold); this.tex.set(key, tex); }
        if (M.tm.map !== tex) { M.tm.map = tex; M.tm.needsUpdate = true; }
        M.tm.opacity = Math.min(1, fade * 1.5);
        M.tag.scale.setScalar(bold ? 0.2 : 0.15);
        M.tag.position.set(p.x, bold ? 0.17 : 0.1, p.z);
      }
    }
    for (let s = 0; s < 2; s++) {
      const A = this.ahead[s], p = next ? tr.prints.find(q => q.side === s && q.t > t + 1e-4) : undefined;
      A.line.visible = !!p;
      if (!p) continue;
      A.line.position.set(p.x, 0.007, p.z); A.line.rotation.y = p.ang;
      A.mat.color.setHex(colors[s]);
      A.mat.opacity = 0.8 * Math.min(1, Math.max(0, (p.t - t) / 0.08));
    }
  }

  draw(renderer: T.WebGLRenderer, cam: T.Camera) { renderer.render(this.scene, cam); }
}
