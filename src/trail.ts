// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import type { Figure, Group } from './figure';
import type { Look } from './looks';

// Ghost trail: frozen afterimages that fade.
// Built the way action games build afterimages. Every STEP seconds of dance time the whole
// figure is frozen into a ghost: a baked copy of its real shape in that pose. A ghost never
// moves again. It only fades out over LIFE seconds of dance time. Spawn times are tied to
// dance time, so slow motion and pause show the same trail.
// Each ghost is drawn as one clean see-through layer (depth pass, then colour) with a brighter
// rim, oldest first, so ghosts never fight each other for pixels.
const STEP = 0.09, LIFE = 0.66, GHOSTS = Math.ceil(LIFE / STEP) + 1;

const VS = `
attribute float aGroup;
varying vec3 vN; varying vec3 vV; varying float vGroup;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalMatrix * normal; vV = -mv.xyz; vGroup = aGroup;
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
uniform vec3 uColor; uniform float uAlpha; uniform float uBase; uniform float uRim; uniform float uPow; uniform float uOnly;
varying vec3 vN; varying vec3 vV; varying float vGroup;
void main(){
  if (uOnly > 0.5 && abs(vGroup - uOnly) > 0.5) discard;
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  gl_FragColor = vec4(uColor, uAlpha * (uBase + uRim * pow(f, uPow)));
  #include <colorspace_fragment>
}`;
const GROUP_ID: Record<Group, number> = { core: 0, legs: 1, arms: 2 };

interface Slot { idx: number | null; alpha: number; age: number; x: number; z: number; pos: T.BufferAttribute; nor: T.BufferAttribute; mesh: T.Mesh }
export interface GhostStyle { base: number; rim: number; pow: number }

/** A body the ghosts can be frozen from: its vertex count, its triangles over all its vertices, each vertex's group
 *  (0 the trunk, 1 the legs, 2 the arms), and a way to write down its shape as it is now, in world space. */
export interface GhostSource {
  readonly count: number; readonly index: Uint32Array; readonly groups: Float32Array;
  bake(pos: Float32Array, nor: Float32Array): void;
}

/** The mannequin as a source of ghosts: all its parts as one shape, each part carried by its own placement. */
export class FigureSource implements GhostSource {
  readonly count: number; readonly index: Uint32Array; readonly groups: Float32Array;
  private nm = new T.Matrix3();
  constructor(private fig: Figure) {
    let nV = 0, nI = 0;
    for (const p of fig.parts) { const g = p.mesh.geometry; p.gv = nV; nV += g.attributes.position.count; nI += g.index!.count; }
    const idx = new Uint32Array(nI), grp = new Float32Array(nV);
    let o = 0;
    for (const p of fig.parts) {
      const g = p.mesh.geometry, src = g.index!.array;
      for (let i = 0; i < src.length; i++) idx[o++] = src[i] + p.gv;
      grp.fill(GROUP_ID[p.group], p.gv, p.gv + g.attributes.position.count);
    }
    this.count = nV; this.index = idx; this.groups = grp;
  }

  bake(pos: Float32Array, nor: Float32Array) {
    this.fig.root.updateMatrixWorld(true);
    for (const p of this.fig.parts) {
      const g = p.mesh.geometry, sp = g.attributes.position.array, sn = g.attributes.normal.array, n = sp.length;
      let o = p.gv * 3;
      if (!p.mesh.visible) { pos.fill(0, o, o + n); continue; }
      const e = p.mesh.matrixWorld.elements, ne = this.nm.getNormalMatrix(p.mesh.matrixWorld).elements;
      for (let i = 0; i < n; i += 3, o += 3) {
        let x = sp[i], y = sp[i + 1], z = sp[i + 2];
        pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
        pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        x = sn[i]; y = sn[i + 1]; z = sn[i + 2];
        nor[o] = ne[0] * x + ne[3] * y + ne[6] * z;
        nor[o + 1] = ne[1] * x + ne[4] * y + ne[7] * z;
        nor[o + 2] = ne[2] * x + ne[5] * y + ne[8] * z;
      }
    }
  }
}

/** A fixed number of frozen copies of a body, each baked from its real shape in one pose and
 *  drawn as one clean see-through layer. Geometry and materials are made once and reused. */
class GhostBank {
  protected U = { uColor: { value: new T.Color() }, uAlpha: { value: 1 }, uBase: { value: 0.2 }, uRim: { value: 0.7 },
    uPow: { value: 2 }, uOnly: { value: 0 } };
  private mat = new T.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
    side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  private depthMat = new T.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: FS, colorWrite: false, side: T.DoubleSide });
  private scene = new T.Scene();
  protected slots: Slot[] = [];
  /** Where the dancer stands now. Given one, a copy that comes well in front of the dancer fades, or it would hide the step. */
  behind: T.Vector3 | null = null;

  /** poseAt puts the body into its pose at a given dance time. */
  constructor(private src: GhostSource, private poseAt: (t: number) => void, count: number) {
    const nV = src.count;
    const index = new T.BufferAttribute(src.index, 1), group = new T.BufferAttribute(src.groups, 1);
    for (let i = 0; i < count; i++) {
      const geo = new T.BufferGeometry();
      const pos = new T.BufferAttribute(new Float32Array(nV * 3), 3), nor = new T.BufferAttribute(new Float32Array(nV * 3), 3);
      pos.setUsage(T.DynamicDrawUsage); nor.setUsage(T.DynamicDrawUsage);
      geo.setIndex(index); geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('aGroup', group);
      const mesh = new T.Mesh(geo, this.mat);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.slots.push({ idx: null, alpha: 0, age: 1, x: 0, z: 0, pos, nor, mesh });
    }
  }

  /** Forget every frozen copy (after the move, loop, mirror or costume changes). */
  reset() { for (const s of this.slots) s.idx = null; }
  setBlending(additive: boolean) { this.mat.blending = additive ? T.AdditiveBlending : T.NormalBlending; }

  protected freeze(slot: Slot, t: number) {
    this.poseAt(t);
    this.src.bake(slot.pos.array as Float32Array, slot.nor.array as Float32Array);
    slot.pos.needsUpdate = true; slot.nor.needsUpdate = true;
    if (!this.behind) return;
    const p = slot.pos.array, n = p.length / 3;
    let k = 0; slot.x = slot.z = 0;
    for (let i = 0; i < n; i += 23, k++) { slot.x += p[i * 3]; slot.z += p[i * 3 + 2]; }
    slot.x /= k; slot.z /= k;
  }
  /** How much of a copy to show, for where it stands: all of it level with the dancer or behind, nearly none a metre nearer to the camera. */
  protected room(slot: Slot, cam: T.Camera) {
    if (!this.behind) return 1;
    const x = this.behind.x - cam.position.x, z = this.behind.z - cam.position.z, far = Math.hypot(x, z) || 1;
    const u = Math.min(1, Math.max(0, (far - ((slot.x - cam.position.x) * x + (slot.z - cam.position.z) * z) / far - 0.25) / 0.75));
    return 1 - 0.92 * u * u * (3 - 2 * u);
  }

  protected drawSlot(renderer: T.WebGLRenderer, cam: T.Camera, slot: Slot, color: T.Color, alpha: number, st: GhostStyle, only: Group | null) {
    const U = this.U;
    U.uBase.value = st.base; U.uRim.value = st.rim; U.uPow.value = st.pow;
    U.uOnly.value = only ? GROUP_ID[only] : 0;
    for (const s of this.slots) s.mesh.visible = s === slot;
    U.uAlpha.value = alpha;
    U.uColor.value.copy(color);
    renderer.clearDepth();
    this.scene.overrideMaterial = this.depthMat; renderer.render(this.scene, cam);
    this.scene.overrideMaterial = null; renderer.render(this.scene, cam);
  }
}

/** Afterimages: a frozen copy every STEP seconds of dance time, fading over LIFE seconds. */
export class Trail extends GhostBank {
  private drawList: Slot[] = [];
  private c0 = new T.Color(); private c1 = new T.Color(); private c = new T.Color();
  constructor(src: GhostSource, poseAt: (t: number) => void) { super(src, poseAt, GHOSTS); }

  /** Call before the figure takes its present pose: freezing borrows the figure for a moment. */
  update(t: number) {
    const head = Math.floor(t / STEP);
    this.drawList.length = 0;
    for (let j = GHOSTS - 1; j >= 0; j--) {          // oldest first
      const idx = head - j, slot = this.slots[((idx % GHOSTS) + GHOSTS) % GHOSTS];
      if (slot.idx !== idx) { this.freeze(slot, idx * STEP); slot.idx = idx; }
      const a = (t - idx * STEP) / LIFE;
      slot.age = Math.min(1, Math.max(0, a));
      const fadeIn = Math.min(1, Math.max(0, a / 0.14));
      slot.alpha = a >= 1 || a < 0 ? 0 : fadeIn * fadeIn * (3 - 2 * fadeIn) * Math.pow(1 - a, 1.4);
      this.drawList.push(slot);
    }
  }

  draw(renderer: T.WebGLRenderer, cam: T.Camera, look: Look, only: Group | null) {
    const G = look.ghost;
    this.c0.setHex(look.trail[0]); this.c1.setHex(look.trail[1]);
    for (const slot of this.drawList) {
      if (slot.alpha < 0.004) continue;
      this.drawSlot(renderer, cam, slot, this.c.copy(this.c0).lerp(this.c1, slot.age), slot.alpha * G.peak * this.room(slot, cam), G, only);
    }
  }
}

// Key poses (onion skins spaced by position, not by frame): the last few key positions of the move
// stay behind as faint figures, the newest strongest. "Next" is the key position still to come, drawn
// as an outline in another colour. Both depend only on the dance time, so they are the same when
// the move is slowed, paused, stepped or dragged backward.
const KEEP = 4, KEY_SLOTS = KEEP + 3;
const smooth = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

export class KeyGhosts extends GhostBank {
  private list: { slot: Slot; alpha: number; next: boolean }[] = [];
  private cp = new T.Color(); private cn = new T.Color();
  constructor(src: GhostSource, poseAt: (t: number) => void) { super(src, poseAt, KEY_SLOTS); }

  /** keys: times of the key positions in the part that is playing, in order. Call before the figure takes its present pose. */
  update(t: number, keys: number[], past: boolean, next: boolean) {
    this.list.length = 0;
    let n = 0;
    while (n < keys.length && keys[n] <= t + 1e-4) n++;
    const s = n ? smooth((t - keys[n - 1]) / 0.18) : 1;       // how far the newest key position has "arrived"
    const use = (i: number) => {
      const slot = this.slots[i % KEY_SLOTS];
      if (slot.idx !== i) { this.freeze(slot, keys[i]); slot.idx = i; }
      return slot;
    };
    if (past) for (let r = Math.min(KEEP, n - 1); r >= 0; r--) {           // oldest first
      const x = r === 0 ? 0 : r - 1 + s;
      const alpha = 0.5 * Math.pow(0.62, x) * Math.min(1, Math.max(0, KEEP - x)) * (r === 0 ? s : 1);
      if (alpha > 0.004) this.list.push({ slot: use(n - 1 - r), alpha, next: false });
    }
    if (next && n < keys.length) {
      const alpha = 0.75 * s * smooth((keys[n] - t) / 0.1);
      if (alpha > 0.004) this.list.push({ slot: use(n), alpha, next: true });
    }
  }

  draw(renderer: T.WebGLRenderer, cam: T.Camera, look: Look, only: Group | null) {
    this.cp.setHex(look.pose); this.cn.setHex(look.next);
    const solid = { base: look.ghost.add ? 0.1 : 0.34, rim: look.poseRim ?? 0.5, pow: 1.6 }, outline = { base: 0.07, rim: 1, pow: 2.2 };
    const k = look.poseAlpha ?? 1;
    for (const g of this.list) this.drawSlot(renderer, cam, g.slot, g.next ? this.cn : this.cp, (g.next ? g.alpha : Math.min(1, g.alpha * k)) * this.room(g.slot, cam), g.next ? outline : solid, only);
  }
}
