// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The fortress above the Dnipro from the duet film: a round oak dance floor inside a Cossack fort, at sunset or by the
// light of its fires at night. Its light was worked out beforehand (in Blender) and is stored as pictures; one small
// shader draws every material with it. The website's address is part of the place: carved into the gate's beam and the
// floor's ring, and woven into the hanging cloth.
import * as T from 'three';
import type { Pack } from './pack';

export type Hour = 'sunset' | 'night';
/** How far the fort is turned about him (radians), so that the gate and the river are behind him in the views the app
 *  opens with. All the light above is worked out in the fort's own space, where the gate stands to the north (-z). */
export const TURN = 0.4;
type RGB = [number, number, number];
interface State {
  lightScale: number; sunDir: RGB; sunRadiance: RGB; skyFill: RGB; groundFill: RGB; fogDensity: number; fogColor: RGB; fogSunColor: RGB;
  exposure: number; skyScale: number; discDir: RGB;
}
interface Material {
  color?: string; normal?: string; orm?: string; roughness?: number; metalness?: number; normalScale?: number;
  alphaTest?: number; doubleSide?: boolean; translucent?: number; transparent?: boolean; polygonOffset?: [number, number];
}
export interface PlaceMeta {
  pieces: { mat: string; v: [number, number]; i: [number, number]; at: RGB; size: number; uv: [number, number, number] }[];
  materials: Record<string, Material>;
  glow: Record<string, RGB>;
  sway: Record<string, { amplitude: number; hz: number }>;
  states: Record<Hour, State>;
  fire: { lightScale: number; radiance: RGB; flicker: number; torches: RGB[]; bonfires: RGB[] };
}

const COMMON = /* glsl */`
  uniform sampler2D lightT, partT, fireT, skyT; uniform float lightS, fireS, skyS, fogD, time;
  uniform vec3 part, sun, sunC, fireC, fogC, fogSunC, fogDir, eye;
  vec3 skyAt(vec3 d, float lod) {
    vec2 q = vec2(atan(d.x, -d.z) / 6.2831853 + .5, acos(clamp(d.y, -1., 1.)) / 3.14159265);
    return textureLod(skyT, q, lod).rgb * skyS;
  }
  vec3 fogged(vec3 c, vec3 v, float dist) {
    float g = pow(max(dot(v, fogDir) * .5 + .5, 0.), 40.);
    return mix(c, mix(fogC, fogSunC, g), 1. - exp(-dist * fogD));
  }`;

const VERT = /* glsl */`
  attribute vec2 aLight; attribute vec4 tint;
  varying vec2 vU; centroid varying vec2 vL; varying vec3 vN, vP; varying vec4 vC; uniform float time;      // (centroid: at an outline, never the light of the patch next to its own)
  void main() {
    vU = uv; vL = aLight; vC = vec4(tint.rgb * 2., tint.a); vec4 w = vec4(position, 1.); vN = normal;
    #ifdef SWAY
      float a = tint.a * tint.a;                       // (the alpha of what moves in the wind says how far)
      w.x += a * SWAY * (sin(time * SWAYHZ * 6.283 + w.x * .9 + w.z * .7) + .5 * sin(time * SWAYHZ * 11.7 + w.z * 2.1));
      w.z += a * SWAY * .6 * sin(time * SWAYHZ * 8.1 + w.x * 1.3); vC.a = 1.;
    #endif
    vP = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * w;
  }`;

const FRAG = /* glsl */`
  varying vec2 vU; centroid varying vec2 vL; varying vec3 vN, vP; varying vec4 vC;
  uniform sampler2D map, nmap, orm; uniform float rough, bump, metal, glow; uniform vec4 fires[FIRES];
  ${COMMON}
  vec3 perturb(vec3 N, vec2 u, float k) {
    vec3 m = texture2D(nmap, u).xyz * 2. - 1.; m.y = -m.y; m.xy *= k;
    vec3 q0 = dFdx(vP), q1 = dFdy(vP); vec2 s0 = dFdx(u), s1 = dFdy(u);
    vec3 a = cross(q1, N), b = cross(N, q0), t = a * s0.x + b * s1.x, e = a * s0.y + b * s1.y;
    float d = max(dot(t, t), dot(e, e)), s = d == 0. ? 0. : inversesqrt(d);
    return normalize(t * (m.x * s) + e * (m.y * s) + N * m.z);
  }
  float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * d * d); }
  void main() {
    vec3 V = normalize(eye - vP), N = normalize(vN); float dist = length(eye - vP), ao = 1., R = rough;
    vec4 t = vec4(vC.rgb, 1.);
    #ifdef DOUBLE
      if (!gl_FrontFacing) N = -N;
    #endif
    #ifdef TEX
      vec4 c = texture2D(map, vU); t = vec4(c.rgb * vC.rgb, c.a);
      #ifdef CUT
        if (t.a < CUT) discard;
      #endif
    #endif
    #ifdef GLOW
      gl_FragColor = vec4(fogged(mix(vec3(.004, .004, .005) + .05 * skyAt(reflect(-V, N), 4.), vC.rgb * GLOW, glow), -V, dist), 1.);
    #else
      vec3 n = N;
      #ifdef TEX
        n = perturb(N, vU, bump);
      #endif
      #ifdef ORM
        vec3 o = texture2D(orm, vU).rgb; ao = o.r; R = o.g;
      #endif
      // the stored light of this hour, and how much of it comes straight from the sun or the moon
      vec3 all = texture2D(lightT, vL).rgb * lightS; float share = dot(texture2D(partT, vL).rgb, part); vec3 direct = all * share, light;
      #ifdef THIN
        // blades and cloth: the picture holds the ground's light, a blade faces the low sun and shines through
        light = all - direct * .5 + direct / max(sun.y, .09) * THIN * (.55 + .9 * pow(max(dot(-V, sun), 0.), 4.));
      #else
        float rel = clamp(dot(n, sun) / max(dot(N, sun), .08), 0., 2.6), soft = .55 + .45 * clamp(n.y / max(N.y, .3), 0., 1.3);
        light = (all - direct) * mix(1., ao, .8) * soft + direct * rel;
      #endif
      vec3 spec = vec3(0.); float a = max(R * R, .02), nv = max(dot(n, V), .02); vec3 f0 = metal > .5 ? t.rgb * .6 : vec3(.04);
      #ifdef NIGHT
        vec3 fl = texture2D(fireT, vL).rgb * fireS;
        #ifdef THIN
          fl *= 1.5;
        #else
          float got = 0., flat_ = 1e-4;
          for (int i = 0; i < FIRES; i++) {
            vec3 l = fires[i].xyz - vP; float d2 = dot(l, l); l *= inversesqrt(d2); float w = fires[i].w / d2;
            got += w * max(dot(n, l), 0.); flat_ += w * max(dot(N, l), 0.);
            #ifdef SHINY
              vec3 h = normalize(l + V);
              spec += fireC * (.33 * fireS / FIRESCALE) * w * ggx(max(dot(n, h), 0.), a) * max(dot(n, l), 0.) * (f0 + (1. - f0) * pow(1. - max(dot(V, h), 0.), 5.)) * 3.14 / 4.;
            #endif
          }
          fl *= clamp(got / flat_, 0., 2.2) * mix(1., ao, .5);
        #endif
        light += fl;
      #endif
      vec3 col = t.rgb * (1. - metal) * light;
      #ifdef SHINY
        vec3 r = reflect(-V, n); r.y = abs(r.y); vec3 fr = f0 + (max(vec3(1. - R), f0) - f0) * pow(1. - nv, 5.);
        float open = clamp(dot(all - direct, vec3(.33)) / (dot(skyAt(vec3(0., 1., 0.), 9.), vec3(.33)) + 1e-4), 0., 1.);
        col += skyAt(r, 2. + 6. * R) * fr * open * ao;
        vec3 h = normalize(sun + V); float seen = clamp(share * dot(all, vec3(.33)) / (dot(sunC, vec3(.33)) * max(dot(N, sun), .05) + 1e-4), 0., 1.);
        spec += sunC * seen * ggx(max(dot(n, h), 0.), max(a, .06)) * max(dot(n, sun), 0.) * (f0 + (1. - f0) * pow(1. - max(dot(V, h), 0.), 5.)) * 3.14 / (4. * max(nv, .12));
        col += min(spec * ao * SHINY, vec3(3.));
      #endif
      gl_FragColor = vec4(fogged(col, -V, dist), t.a);
      #ifdef BLEND
        gl_FragColor.a = smoothstep(.12, .62, vC.a * (.55 + 1.1 * dot(t.rgb, vec3(.8))));
      #endif
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const SKY_FRAG = /* glsl */`
  varying vec3 d; ${COMMON}
  void main() {
    gl_FragColor = vec4(skyAt(normalize(d), 0.), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const FLAME_VERT = /* glsl */`
  attribute vec4 q; varying vec3 v; uniform vec3 eye;
  void main() {                                         // a flat picture that turns to the camera about its upright
    vec3 w = position, r = normalize(cross(vec3(0., 1., 0.), eye - w));
    w += r * q.x * 1.25; w.y += q.y * q.z; v = vec3(sign(q.x), q.y, q.w); gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.);
  }`;
const FLAME_FRAG = /* glsl */`
  uniform float time; varying vec3 v;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
  void main() {
    float y = v.y, t = time * 1.9 + v.z * 7.; vec2 p = vec2(v.x * 1.7 + v.z * 13., y * 2.6 - t);
    float k = n(p) * .6 + n(p * 2.3 + 4.) * .3 + n(p * 5.) * .1, x = v.x + (k - .5) * 1.5 * y;
    float body = 1. - abs(x) / (.62 * pow(1. - y, .7) * (.55 + .6 * smoothstep(0., .22, y)) + .02);
    float a = smoothstep(0., .55, body - (k - .35) * y * 1.5) * smoothstep(0., .06, y);
    vec3 c = mix(vec3(.55, .07, .008), vec3(.8, .30, .04), smoothstep(.25, .95, a * (1.15 - y)));
    gl_FragColor = vec4(c * a, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const v3 = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);
/** Materials that mirror the sky, the sun and the fires, and how strongly: the worn floor and the carved letters, the gilding, a little of the rest. */
const SHINY: Record<string, string> = { floor: '1.', floor_mid: '1.', addr_ring: '1.', addr_lintel: '1.', gilt: '1.', misc: '.15' };

export class Place {
  readonly root = new T.Group();
  hour: Hour = 'sunset';
  /** Soft light and reflections for the dancer's costume, from this hour's sky over the brown ground. */
  readonly env: Partial<Record<Hour, T.Texture>> = {};
  private u: Record<string, T.IUniform>;
  private glow: T.IUniform[] = [];
  private shaders: T.ShaderMaterial[] = [];
  private night: { light: T.Texture; fire: T.Texture; sky: T.Texture } | null = null;
  private day!: { light: T.Texture; sky: T.Texture };
  private sun!: T.Sprite;
  private flames!: T.Mesh;

  private constructor(private meta: PlaceMeta, private renderer: T.WebGLRenderer) {
    this.root.rotation.y = TURN; this.root.updateMatrixWorld();
    const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    this.u = {
      lightT: { value: blank }, partT: { value: blank }, fireT: { value: blank }, skyT: { value: blank }, lightS: { value: 1 }, fireS: { value: 0 }, skyS: { value: 1 }, fogD: { value: 0 }, time: { value: 0 },
      part: { value: new T.Vector3(1, 0, 0) }, sun: { value: new T.Vector3(0, 1, 0) }, sunC: { value: new T.Vector3() }, fireC: { value: v3(meta.fire.radiance) },
      fogC: { value: new T.Vector3() }, fogSunC: { value: new T.Vector3() }, fogDir: { value: new T.Vector3(0, 0, -1) }, eye: { value: new T.Vector3() },
      fires: { value: [...meta.fire.torches.map(p => new T.Vector4(p[0], p[1], p[2], 1)), ...meta.fire.bonfires.map(p => new T.Vector4(p[0], p[1] + 1.6, p[2], 1))] },
    };
  }

  static async load(renderer: T.WebGLRenderer, pack: Pack<PlaceMeta>): Promise<Place> {
    const s = new Place(pack.meta, renderer), M = pack.meta;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const had = new Map<string, Promise<T.Texture>>();
    const tile = (f: string, srgb: boolean) => {
      if (!had.has(f)) had.set(f, pack.picture(f).then(b => {
        const t = texture(b, srgb); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; return t;
      }));
      return had.get(f)!;
    };
    const names = Object.keys(M.materials), white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    const [light, part, sky, ...maps] = await Promise.all([pack.picture('light/sunset.webp').then(plain), pack.picture('light/sunpart.webp').then(plain), pack.picture('sky/sunset.webp').then(dome),
      ...names.map(async n => {
        const m = M.materials[n];
        return { map: m.color ? await tile(m.color, true) : null, normal: m.normal ? await tile(m.normal, false) : null, orm: m.orm ? await tile(m.orm, false) : null };
      })]);
    s.day = { light, sky }; s.u.partT.value = part;
    const mats: Record<string, T.ShaderMaterial> = {};
    names.forEach((n, i) => {
      const m = M.materials[n], x = maps[i], D: Record<string, string | number> = { FIRES: s.u.fires.value.length, FIRESCALE: M.fire.lightScale.toFixed(3) }, sway = M.sway[n], glow = M.glow[n];
      const u: Record<string, T.IUniform> = { ...s.u, rough: { value: m.roughness ?? 1 }, bump: { value: m.normalScale ?? 1 }, metal: { value: m.metalness ?? 0 }, glow: { value: 0 },
        map: { value: x.map ?? white }, nmap: { value: x.normal ?? white }, orm: { value: x.orm ?? white } };
      if (x.map) D.TEX = 1;
      if (x.orm) D.ORM = 1;
      if (m.alphaTest) D.CUT = m.alphaTest.toFixed(2);
      if (m.doubleSide) D.DOUBLE = 1;
      if (m.translucent) D.THIN = n === 'grass' || n === 'foliage' ? '.16' : '.14';
      if (m.transparent) D.BLEND = 1;
      if (SHINY[n]) D.SHINY = SHINY[n];
      if (sway) { D.SWAY = sway.amplitude.toFixed(3); D.SWAYHZ = sway.hz.toFixed(3); }
      if (glow) { D.GLOW = `vec3(${glow.map(q => q.toFixed(4)).join(', ')})`; s.glow.push(u.glow); }
      mats[n] = new T.ShaderMaterial({ name: n, defines: D, uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: m.doubleSide ? T.DoubleSide : T.FrontSide,
        transparent: !!m.transparent, depthWrite: !m.transparent, polygonOffset: !!m.polygonOffset, polygonOffsetFactor: m.polygonOffset?.[0] ?? 0, polygonOffsetUnits: m.polygonOffset?.[1] ?? 0 });
      s.shaders.push(mats[n]);
    });
    // the lamps in the windows are lit at any hour
    mats.lamp = mats.glow.clone(); mats.lamp.uniforms = { ...mats.glow.uniforms, glow: { value: 1 } };
    s.build(pack, mats);
    s.fires();
    s.env.sunset = s.surroundings(await pack.picture('sky/sunset.webp'), '#6b4630');
    s.set('sunset');
    return s;
  }

  private build(pack: Pack<PlaceMeta>, mats: Record<string, T.ShaderMaterial>) {
    const pos = pack.numbers('pos'), nor = pack.numbers('nor') as Int8Array, uv = pack.numbers('uv'), uv1 = pack.numbers('uv1') as Uint16Array, col = pack.numbers('col') as Uint8Array, idx = pack.numbers('idx') as Uint16Array;
    for (const p of this.meta.pieces) {
      const [a, n] = p.v, g = new T.BufferGeometry(), xyz = new Float32Array(n * 3), st = new Float32Array(n * 2), k = p.size / 65535;
      for (let i = 0; i < n * 3; i++) xyz[i] = p.at[i % 3] + pos[a * 3 + i] * k;
      for (let i = 0; i < n * 2; i++) st[i] = p.uv[i & 1] + uv[a * 2 + i] * p.uv[2];
      g.setAttribute('position', new T.BufferAttribute(xyz, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor.slice(a * 3, (a + n) * 3), 3, true));
      g.setAttribute('uv', new T.BufferAttribute(st, 2));
      g.setAttribute('aLight', new T.BufferAttribute(uv1.slice(a * 2, (a + n) * 2), 2, true));
      g.setAttribute('tint', new T.BufferAttribute(col.slice(a * 4, (a + n) * 4), 4, true));
      g.setIndex(new T.BufferAttribute(idx.slice(p.i[0], p.i[0] + p.i[1]), 1));
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, mats[p.mat]);
      mesh.renderOrder = p.mat === 'turf' ? 1 : p.mat === 'track' ? 2 : p.mat === 'straw' ? 3 : 0;
      this.root.add(mesh);
    }
    // a dark board behind each side wall of the gate, or the bright river shows as dots along the joints of its planks
    for (const side of [-1, 1]) {
      const board = new T.Mesh(new T.BoxGeometry(0.06, 5.2, 3.9), new T.MeshBasicMaterial({ color: 0x120a05 }));
      board.position.set(side * 2.66, 2.4, -16.1); this.root.add(board);
    }
    const sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = (projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.)).xyww; }', fragmentShader: SKY_FRAG }));
    sky.frustumCulled = false; sky.renderOrder = 5; this.root.add(sky);
    // the sun's disc and its glow over the river
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d')!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(0.09, 'rgba(255,240,190,1)'); r.addColorStop(0.12, 'rgba(255,196,110,.55)'); r.addColorStop(0.35, 'rgba(255,140,60,.2)'); r.addColorStop(1, 'rgba(255,90,30,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    this.sun = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, transparent: true, color: new T.Color(2.4, 2.2, 2) }));
    const d = this.meta.states.sunset.discDir; this.sun.position.set(d[0], d[1] + 0.012, d[2]).multiplyScalar(300); this.sun.scale.setScalar(75); this.sun.renderOrder = 6;
    this.root.add(this.sun);
  }

  /** The night's flames: one on each torch, three to a bonfire. Middle of the foot, half width, height. */
  private fires() {
    const F = this.meta.fire, all = [...F.torches.map(p => [p[0], p[1] - 0.12, p[2], 0.30, 0.78]),
      ...F.bonfires.flatMap(b => [[b[0], b[1] + 0.1, b[2], 1.15, 2.9], [b[0] - 0.5, b[1] + 0.05, b[2] + 0.25, 0.7, 1.9], [b[0] + 0.5, b[1] + 0.05, b[2] + 0.2, 0.75, 2.1]])];
    const at: number[] = [], q: number[] = [], idx: number[] = [];
    all.forEach((f, i) => {
      for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(f[0], f[1], f[2]); q.push(a * f[3], b, f[4], i * 1.7); }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('q', new T.Float32BufferAttribute(q, 4)); g.setIndex(idx);
    this.flames = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { time: this.u.time, eye: this.u.eye }, vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG }));
    this.flames.frustumCulled = false; this.flames.renderOrder = 7; this.root.add(this.flames);
  }

  private surroundings(sky: ImageBitmap, ground: string) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    // three.js starts its round picture a quarter turn from ours, and the fort itself is turned
    const g = c.getContext('2d')!, x = -512 * (0.25 + TURN / (2 * Math.PI));
    g.drawImage(sky, x, 0, 512, 256); g.drawImage(sky, x + 512, 0, 512, 256); g.fillStyle = ground; g.fillRect(0, 132, 512, 124); sky.close();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(this.renderer), env = pm.fromEquirectangular(t).texture;
    pm.dispose(); t.dispose();
    return env;
  }

  get hasNight() { return this.night !== null; }
  async addNight(pack: Pack) {
    const [light, fire, sky, again] = await Promise.all([pack.picture('light/night.webp').then(plain), pack.picture('light/fire.webp').then(plain), pack.picture('sky/night.webp').then(dome), pack.picture('sky/night.webp')]);
    this.env.night = this.surroundings(again, '#3a1c0c');
    this.night = { light, fire, sky };
  }

  get state() { return this.meta.states[this.hour]; }
  set(hour: Hour) {
    const dark = hour === 'night' && this.night !== null, S = this.meta.states[this.hour = dark ? 'night' : 'sunset'], u = this.u, x = dark ? this.night! : this.day;
    u.lightT.value = x.light; u.skyT.value = x.sky; if (dark) u.fireT.value = this.night!.fire;
    u.lightS.value = S.lightScale; u.skyS.value = S.skyScale; u.fogD.value = S.fogDensity; u.part.value.set(dark ? 0 : 1, 0, dark ? 1 : 0);
    u.sun.value.fromArray(S.sunDir); u.sunC.value.fromArray(S.sunRadiance); u.fogC.value.fromArray(S.fogColor); u.fogSunC.value.fromArray(S.fogSunColor);
    const low = this.meta.states.sunset.sunDir; u.fogDir.value.set(low[0], 0, low[2]).normalize();
    for (const m of this.shaders) if (!!m.defines.NIGHT !== dark) { if (dark) m.defines.NIGHT = 1; else delete m.defines.NIGHT; m.needsUpdate = true; }
    for (const g of this.glow) g.value = dark ? 1 : 0;
    this.sun.visible = !dark; this.flames.visible = dark;
  }

  update(time: number, cam: T.Camera) {
    this.root.worldToLocal((this.u.eye.value as T.Vector3).copy(cam.position));
    this.u.time.value = time;
    this.u.fireS.value = this.hour === 'night' ? this.meta.fire.lightScale * (1 + this.meta.fire.flicker * 0.6 * (0.5 * Math.sin(time * 14.5) + 0.3 * Math.sin(time * 32) + 0.2 * Math.sin(time * 61))) : 0;
  }
}

function texture(b: ImageBitmap, srgb: boolean) {
  const t = new T.Texture(b as unknown as HTMLImageElement);
  t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.needsUpdate = true;
  return t;
}
/** A picture of stored light: read between its points, never from a smaller copy (its patches would run together). */
const plain = (b: ImageBitmap) => { const t = texture(b, true); t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; };
const dome = (b: ImageBitmap) => { const t = texture(b, true); t.wrapS = T.RepeatWrapping; t.anisotropy = 2; return t; };
