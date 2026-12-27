// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The Fortress look: the place, its light, and the two women who dance behind him. main.ts keeps one of these beside
// the Moscow 1965 setting and, while the look is on, tells it each frame where he dances, how the camera stands and how
// far his beat has come. (When one of them shows her own steps, she stands in his place and this only lights her.) The women keep clear of him: they stand behind him as the camera sees it, stay where they are
// while a move repeats, and fade away before they would hide him.
import * as T from 'three';
import { Pack } from './pack';
import { Place, TURN, type Hour, type PlaceMeta } from './place';
import type { Woman } from './woman';

/** Seconds of the women's dance to one beat. */
const HER_BEAT = 60 / 122.03;
/** The dance floor's boards end at about 5.6 m; the women keep inside this. */
const FLOOR_EDGE = 4.9;

export interface Stage {
  /** Where he goes in this loop (x and z in turn), and a name for it that changes with the move or the part. */
  path: Float32Array; name: string;
  /** Where he is now. */
  x: number; z: number;
  /** How far his lower foot is off the floor. */
  lift: number;
  /** His beat: how far through the beats he is, and how long one lasts, in seconds of dance. Null while he rests or counts in. */
  beat: { at: number; len: number } | null; len: number;
  /** Seconds since the last picture, and seconds of dance in them (none while paused). */
  dt: number; danced: number;
}

/** A place in the fort, turned as the fort is. */
const turned = (x: number, y: number, z: number) => new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), TURN);

/** A soft dark patch for the floor under a dancer. */
export function softPatch(color: number) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]]) r.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color, map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.005; m.renderOrder = 4;
  return m;
}

interface Dancer { w: Woman; side: 1 | -1; back: number; at: T.Vector2; want: T.Vector2; turn: number; fade: number }

export class Fort {
  readonly root = new T.Group();
  /** The women are shown (the person can send them away). */
  company = true;
  /** One of the women is in the middle herself, showing her steps: she is not placed or posed here. */
  lead: Woman | null = null;
  private fill = new T.DirectionalLight(0xffffff, 1);
  private floor: T.Mesh;
  private shade = new T.ShadowMaterial({ opacity: 0.3, depthWrite: false });
  private hers: Dancer[];
  /** A soft patch of shade under each of the three: the low light throws their shadows far off, and a jump needs one below him. */
  private patches: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[];
  private clock = 0; private time = 0; private rate = 1;
  private stands = ''; private az = 0; private rest = 0; private shape = 1; private moving = false; private restless_ = false;

  private constructor(readonly place: Place, z: Woman, k: Woman) {
    // The women stand at slightly different depths, so they do not look like a pair of columns.
    this.hers = [{ w: z, side: -1, back: 0, at: new T.Vector2(), want: new T.Vector2(), turn: 0, fade: 0 }, { w: k, side: 1, back: 0.35, at: new T.Vector2(), want: new T.Vector2(), turn: 0, fade: 0 }];
    this.floor = new T.Mesh(new T.CircleGeometry(5.45, 64), this.shade);
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = 0.004; this.floor.receiveShadow = true; this.floor.renderOrder = 4;
    this.patches = [0, 1, 2].map(() => softPatch(0x140700));
    this.fill.layers.enableAll();
    this.root.add(place.root, this.floor, ...this.patches, this.fill, this.fill.target);
  }

  /** The women are loaded beside it: they are in the scene themselves, since each can also dance alone, and on the terrace. */
  static async load(renderer: T.WebGLRenderer, url: string, zlata: Promise<Woman>, kalyna: Promise<Woman>): Promise<Fort> {
    const [p, z, k] = await Promise.all([Pack.load<PlaceMeta>(url).then(b => Place.load(renderer, b)), zlata, kalyna]);
    return new Fort(p, z, k);
  }

  /** Night is one more file, fetched the first time it is asked for. */
  async addNight(url: string) { if (!this.place.hasNight) await this.place.addNight(await Pack.load(url)); }

  get hasNight() { return this.place.hasNight; }
  get hour(): Hour { return this.place.hour; }
  get exposure() { return this.place.state.exposure; }
  /** Something is still on its way (a woman fading or about to move), so a paused picture has to go on being drawn. */
  get restless() { return this.restless_; }
  /** What a paused picture depends on. */
  get sig() { return `${this.place.hour}${+this.company}`; }

  /** Sets the app's three lights, which light him and the women, for this hour. */
  light(hour: Hour, hemi: T.HemisphereLight, key: T.DirectionalLight, rim: T.DirectionalLight): void {
    this.place.set(hour);
    this.shade.opacity = this.place.hour === 'night' ? 0.2 : 0.3;       // (between two fires no shadow is deep)
    const s = this.place.state, night = this.place.hour === 'night', c = (o: T.Color, v: number[], g: number) => o.setRGB(v[0] * g, v[1] * g, v[2] * g);
    hemi.intensity = 1; rim.visible = true;
    if (night) {
      c(hemi.color, s.skyFill, 7); hemi.groundColor.setRGB(0.4, 0.18, 0.08);
      key.color.setRGB(1, 0.47, 0.17); key.intensity = 3.4;
      rim.color.setRGB(1, 0.46, 0.17); rim.intensity = 3; rim.position.copy(turned(8.5, 3, -2.5));
      this.fill.color.setRGB(1, 0.62, 0.36); this.fill.intensity = 0.8;
    } else {
      c(hemi.color, s.skyFill, 5.2); c(hemi.groundColor, s.groundFill, 5);
      key.color.setRGB(1, 0.56, 0.24); key.intensity = 9;
      rim.color.setRGB(1, 0.62, 0.34); rim.intensity = 3.2; rim.position.copy(turned(-6, 3, -3.5));
      this.fill.color.setRGB(1, 0.82, 0.66); this.fill.intensity = 3.4;
    }
  }
  /** Where the sun or the nearer bonfire stands from the dancer: shadows fall away from it. */
  get keyFrom() { return turned(...(this.place.hour === 'night' ? [-8.5, 3.2, -2.5] : [1.2, 2.6, -9]) as [number, number, number]); }

  update(cam: T.PerspectiveCamera, target: T.Vector3, s: Stage) {
    this.clock += s.dt;
    this.place.update(this.clock, cam);
    // the soft light comes from beside the camera, so faces are never lost against the sunset
    this.fill.position.copy(cam.position).add(new T.Vector3(0, 0.8, 0)); this.fill.target.position.copy(target);

    // Their dance runs on his beat: as fast as it, and a little faster or slower until the beats fall together.
    let rate = HER_BEAT / s.len;
    rate = rate > 1.45 ? rate / 2 : rate < 0.7 ? rate * 2 : rate;        // (a very quick or slow beat is danced at half or double time)
    if (s.beat) { const d = s.beat.at - this.time / HER_BEAT, off = d - Math.round(d); rate *= 1 + Math.max(-0.12, Math.min(0.12, off * 0.6)); }
    this.rate += (rate - this.rate) * Math.min(1, s.dt * 4);
    this.time += s.danced * this.rate;

    this.stand(cam, s);
    for (const d of this.hers) if (d.fade > 0 && d.w !== this.lead) d.w.pose(this.time);
    const up = Math.min(1, Math.max(0, s.lift) / 1.1), patch = (i: number, x: number, z: number, size: number, a: number) => {
      const m = this.patches[i]; m.visible = a > 0.01; m.position.x = x; m.position.z = z; m.scale.setScalar(size); m.material.opacity = a;
    };
    patch(0, s.x, s.z, 1.25 + 0.7 * up, (this.place.hour === 'night' ? 0.68 : 0.52) - 0.2 * up);
    this.hers.forEach((d, i) => patch(i + 1, d.at.x, d.at.y, 1.05, 0.42 * d.fade));
  }

  /** Where the women stand, and how much of each is there. */
  private stand(cam: T.PerspectiveCamera, s: Stage) {
    const e = cam.matrixWorld.elements, rl = Math.hypot(e[0], e[2]) || 1, rx = e[0] / rl, rz = e[2] / rl;      // the camera's right hand, along the floor
    const az = Math.atan2(-rz, rx), off = Math.abs(Math.atan2(Math.sin(az - this.az), Math.cos(az - this.az)));
    // a new move, a camera that has come round, or a window of another shape (a phone turned over) gives them new places
    const other = Math.abs(Math.log(cam.aspect / this.shape)) > 0.1;
    if (this.stands !== s.name) { this.spots(cam, s, rx, rz, az, false); this.stands = s.name; this.rest = 0; }
    else if (off > 0.32 || other) { this.rest += s.dt; if (this.rest > 0.5) { this.spots(cam, s, rx, rz, az, off > 0.32); this.rest = 0; } }
    else this.rest = 0;

    const step = s.dt / 0.28;
    let busy = this.rest > 0;
    // Both leave before either moves, and come back together.
    if (this.moving && this.hers.every(d => d.fade <= 0)) {
      for (const d of this.hers) { d.at.copy(d.want); d.turn = this.az - d.side * 0.12; }       // turned a little toward the middle
      this.moving = false;
    }
    for (const d of this.hers) {
      const x = d.at.x, z = d.at.y;
      // never between him and the camera, nor right in front of it
      const tx = cam.position.x - s.x, tz = cam.position.z - s.z, tl = Math.hypot(tx, tz) || 1, hx = x - s.x, hz = z - s.z;
      const nearer = (hx * tx + hz * tz) / tl, aside = Math.abs(hx * tz - hz * tx) / tl;
      const hides = nearer > 0.1 && aside < 1.25 * (1 - nearer / (tl + 1)) + 0.25 || Math.hypot(hx, hz) < 0.75 || Math.hypot(cam.position.x - x, cam.position.y - 1, cam.position.z - z) < 1.6;
      const goal = this.company && !this.lead && !this.moving && !hides ? 1 : 0;
      d.fade = this.lead ? 0 : goal > d.fade ? Math.min(1, d.fade + step) : Math.max(0, d.fade - step);
      if (d.fade !== goal || this.moving) busy = true;
      if (d.w === this.lead) continue;
      d.w.fade = d.fade;
      d.w.root.position.set(d.at.x, 0, d.at.y); d.w.root.rotation.y = d.turn;
    }
    this.restless_ = busy;
  }

  private spots(cam: T.PerspectiveCamera, s: Stage, rx: number, rz: number, az: number, round: boolean) {
    this.shape = cam.aspect;
    const bx = rz, bz = -rx;                    // away from the camera, along the floor
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < s.path.length; i += 2) { x0 = Math.min(x0, s.path[i]); x1 = Math.max(x1, s.path[i]); z0 = Math.min(z0, s.path[i + 1]); z1 = Math.max(z1, s.path[i + 1]); }
    const hx = (x0 + x1) / 2, hz = (z0 + z1) / 2;
    let deep = 0;                               // how far from the middle of his path he comes toward them
    for (let i = 0; i < s.path.length; i += 2) deep = Math.max(deep, (s.path[i] - hx) * bx + (s.path[i + 1] - hz) * bz);
    const first = this.stands === '';
    let far = 0;
    const narrow = cam.aspect < 1.1;            // on a phone held upright they stand further back, clear of his arms
    for (const d of this.hers) {
      const back = deep + (narrow ? 2 : 1.4) + d.back;
      const away = Math.hypot(cam.position.x - hx, cam.position.z - hz) + back, half = away * Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
      const aside = Math.max(0.8, Math.min(1.95, half * (narrow ? 0.68 : 0.6)));
      d.want.set(hx + bx * back + rx * aside * d.side, hz + bz * back + rz * aside * d.side);
      const r = d.want.length();
      if (r > FLOOR_EDGE) d.want.multiplyScalar(FLOOR_EDGE / r);
      far = Math.max(far, d.want.distanceTo(d.at));
    }
    if (first || round || far > 0.45) { this.moving = true; this.az = az; }
  }
}
