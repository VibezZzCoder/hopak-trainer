// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import type { Pose } from './types';
import { BODY } from './moves';
import { MATS } from './looks';
import { ease, LAG, trail } from './hd/rig';

export type Group = 'core' | 'legs' | 'arms';
/** side: 0 for a part of the dancer's right arm or leg, 1 for the left, -1 for the middle of the body. */
export interface Part { mesh: T.Mesh; wire: T.Mesh; role: string; group: Group; gv: number; side: number;
  /** The material this part wears in the costume look (a key of MATS.folk), and whether it is shown only in that look (1)
   *  or only outside it (-1). */
  dress: string; only: number;
  /** For the small face features: the material they wear in every look (a key of that look's MATS), so eyes stay eyes. */
  tone?: string }

/** A rounded, tapered limb grown along +y from its joint. */
function limb(len: number, r0: number, rm: number, r1: number, seg = 20) {
  const pts: T.Vector2[] = [], N = 16;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    let r = u < 0.35 ? r0 + (rm - r0) * Math.sin((u / 0.35) * Math.PI / 2)
      : rm + (r1 - rm) * (1 - Math.cos(((u - 0.35) / 0.65) * Math.PI / 2));
    const a = Math.min(1, (u * len) / (r0 * 0.9)), b = Math.min(1, ((1 - u) * len) / (r1 * 0.9));
    r *= Math.sqrt(1 - (1 - a) * (1 - a)) * Math.sqrt(1 - (1 - b) * (1 - b));
    pts.push(new T.Vector2(Math.max(r, 0.0006), u * len));
  }
  return new T.LatheGeometry(pts, seg);
}

/** A rounded limb whose radius follows a smooth profile of [u, r] points (u from 0 at the joint to 1 at the far end). */
function profile(len: number, prof: [number, number][], seg = 20) {
  const pts: T.Vector2[] = [], N = 20, r0 = prof[0][1], r1 = prof[prof.length - 1][1];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    let k = 0;
    while (k < prof.length - 2 && u > prof[k + 1][0]) k++;
    const [ua, ra] = prof[k], [ub, rb] = prof[k + 1], f = Math.min(1, Math.max(0, (u - ua) / (ub - ua)));
    let r = ra + (rb - ra) * (0.5 - 0.5 * Math.cos(f * Math.PI));
    const a = Math.min(1, (u * len) / (r0 * 0.9)), b = Math.min(1, ((1 - u) * len) / (r1 * 0.9));
    r *= Math.sqrt(1 - (1 - a) * (1 - a)) * Math.sqrt(1 - (1 - b) * (1 - b));
    pts.push(new T.Vector2(Math.max(r, 0.0006), u * len));
  }
  return new T.LatheGeometry(pts, seg);
}
/** An open band, like a collar or a sash, wrapped round the y axis. */
function band(h: number, r0: number, rm: number, r1: number) {
  const pts: T.Vector2[] = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(new T.Vector2(r0 + (r1 - r0) * u + (rm - (r0 + r1) / 2) * Math.sin(u * Math.PI), u * h)); }
  return new T.LatheGeometry(pts, 28);
}

/** The chest: a turned barrel, widest at the shoulders and narrowing to the waist, centred on its joint like the
 *  ball it replaces (a ball read as a snowman). Front-to-back it is flattened by the part's scale. */
function chestBarrel() {
  const geo = profile(0.46, [[0, 0.11], [0.3, 0.122], [0.56, 0.156], [0.87, 0.184], [0.955, 0.15], [1, 0.07]], 44);
  geo.translate(0, -0.26, 0);
  return geo;
}
/** Hair: a smooth cap a little larger than the head, its edge tilted so the hairline is high at the brow and low at
 *  the nape. A whole second ball, as before, left a jagged line where it cut through the head. */
function hairCap() {
  const geo = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, 1.48);
  geo.rotateX(-0.44);
  return geo;
}
/** Where the front of the head's surface is, at a point x across and y up from its middle (the head is an ellipsoid). */
const HEAD = { x: 0.095, y: 0.122, z: 0.105 };
const surfZ = (x: number, y: number) => HEAD.z * Math.sqrt(Math.max(0, 1 - (x / HEAD.x) ** 2 - (y / HEAD.y) ** 2));
/** A face feature, held in the head's own frame: x toward the dancer's left, y up the head, z where he looks. */
interface Feature { part: Part; at: T.Vector3; rot: T.Quaternion }

export class Figure {
  root = new T.Group();
  parts: Part[] = [];
  private P: Record<string, Part>;
  private S: Record<string, Part>[];
  private F: Feature[] = [];

  constructor() {
    const ball = new T.SphereGeometry(1, 24, 16);
    const add = (geo: T.BufferGeometry, role: string, group: Group, sx = 1, sy = 1, sz = 1): Part => {
      const m = new T.Mesh(geo, MATS.studio.body);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      m.layers.set(1);      // drawn once a frame, over his afterimages (src/main.ts)
      const w = new T.Mesh(geo, MATS.blueprint.wire);
      w.layers.set(1);
      w.visible = false;
      m.add(w);
      this.root.add(m);
      const p: Part = { mesh: m, wire: w, role, group, gv: 0, side: -1, dress: '', only: 0 };
      this.parts.push(p);
      return p;
    };
    this.P = {
      pelvis: add(ball, 'hips', 'core', 0.155, 0.105, 0.115),
      abdomen: add(limb(0.365, 0.115, 0.12, 0.135, 44), 'torso', 'core', 1, 1, 0.8),       // fine rings: its seam with the chest stays clean
      chest: add(chestBarrel(), 'torso', 'core', 1, 1, 0.72),
      // Costume only: a wide woven sash with its two ends hanging at the left hip, an embroidered collar, hair and a moustache.
      sash: add(band(0.1, 0.13, 0.137, 0.128), 'sash', 'core', 1, 1, 0.84),
      tailA: add(new T.BoxGeometry(0.012, 0.19, 0.06), 'sash', 'core'),
      tailB: add(new T.BoxGeometry(0.012, 0.145, 0.055), 'sash', 'core'),
      neck: add(limb(0.16, 0.066, 0.057, 0.054), 'head', 'core'),
      collar: add(band(0.095, 0.07, 0.068, 0.063), 'torso', 'core', 1, 1, 0.92),
      head: add(ball, 'head', 'core', HEAD.x, HEAD.y, HEAD.z),
      hair: add(hairCap(), 'head', 'core', HEAD.x * 1.05, HEAD.y * 1.04, HEAD.z * 1.05),
      nose: add(ball, 'head', 'core', 0.02, 0.026, 0.03),
    };
    // The face: eyes with a glint, brows, ears, and (in the costume) a drooping Cossack moustache. Small and dark
    // enough to read on a phone, where the head is 30 to 50 pixels across; the eyes show where he looks.
    const dot = new T.SphereGeometry(1, 12, 8), tiny = new T.SphereGeometry(1, 8, 6);
    const feature = (geo: T.BufferGeometry, role: string, at: T.Vector3, rot: T.Quaternion, sx: number, sy: number, sz: number) => {
      const part = add(geo, role, 'core', sx, sy, sz);
      this.F.push({ part, at, rot });
      return part;
    };
    const turn = (yaw: number, roll = 0, pitch = 0) => new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'));
    for (const sgn of [1, -1]) {          // 1: the dancer's left, -1: his right
      const ex = 0.033 * sgn, ey = 0.013;
      const eye = feature(dot, 'face', new T.Vector3(ex, ey, surfZ(ex, ey) - 0.002), turn(0.36 * sgn), 0.0105, 0.0145, 0.006);
      eye.dress = eye.tone = 'eye';
      const glint = feature(tiny, 'face', new T.Vector3(ex + 0.004 * sgn, ey + 0.005, surfZ(ex, ey) + 0.0035), turn(0), 0.0033, 0.0033, 0.002);
      glint.dress = glint.tone = 'glint';
      const bx = 0.036 * sgn, by = 0.046;
      const brow = feature(dot, 'face', new T.Vector3(bx, by, surfZ(bx, by) + 0.001), turn(0.38 * sgn, 0.03 * sgn), 0.019, 0.0048, 0.0065);     // nearly level: slanted either way read as worried or stern
      brow.dress = 'hair'; brow.tone = 'brow';
      const ear = feature(dot, 'head', new T.Vector3(0.09 * sgn, -0.012, -0.006), turn(0.12 * sgn), 0.009, 0.03, 0.018);
      ear.dress = 'ear';
      // The moustache: a tapered strand from under the nose, sweeping out and down past the corner of the mouth,
      // lying on the face (its end sinks back with the curve of the cheek).
      const a = new T.Vector3(0.004 * sgn, -0.044, 0), b = new T.Vector3(0.052 * sgn, -0.078, 0);
      a.z = surfZ(a.x, a.y) + 0.009; b.z = surfZ(b.x, b.y) + 0.007;
      const dir = b.clone().sub(a), len = dir.length();
      const tache = feature(limb(len, 0.0115, 0.0125, 0.0035), 'face', a, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()), 1, 1, 0.75);
      tache.dress = 'hair'; tache.tone = ''; tache.only = 1;
      // Short sideburns down to the ear, so the hair reads as hair and not a cap.
      const burn = feature(dot, 'head', new T.Vector3(0.088 * sgn, 0.02, 0.024), turn(0.5 * sgn), 0.012, 0.03, 0.016);
      burn.dress = 'hair'; burn.only = 1;
    }
    // A small smile under the moustache: half a ring, ends up.
    const smile = new T.TorusGeometry(1, 0.24, 6, 14, Math.PI);
    smile.rotateZ(Math.PI);
    const mouth = feature(smile, 'face', new T.Vector3(0, -0.064, surfZ(0, -0.072) + 0.001), turn(0, 0, -0.35), 0.017, 0.011, 0.015);
    mouth.dress = mouth.tone = 'mouth';
    this.S = [0, 1].map(() => ({
      upper: add(limb(BODY.upper, 0.05, 0.052, 0.04), 'arm', 'arms'),
      fore: add(limb(BODY.fore, 0.042, 0.044, 0.03), 'arm', 'arms'),
      hand: add(ball, 'hand', 'arms', 0.036, 0.062, 0.022),
      shoulder: add(ball, 'jointUp', 'arms', 0.06, 0.06, 0.06),
      elbow: add(ball, 'jointUp', 'arms', 0.043, 0.043, 0.043),
      thigh: add(limb(BODY.thigh, 0.082, 0.086, 0.058), 'leg', 'legs'),
      shin: add(limb(BODY.shin, 0.056, 0.064, 0.04), 'leg', 'legs'),
      // Costume only: sharovary, full in the thigh, narrow at the knee so the bend reads, bloused over a boot that reaches mid-calf.
      shar: add(profile(BODY.thigh, [[0, 0.094], [0.3, 0.104], [0.75, 0.088], [1, 0.064]]), 'leg', 'legs'),
      sharShin: add(profile(BODY.shin, [[0, 0.062], [0.25, 0.068], [0.5, 0.08], [0.6, 0.074], [0.68, 0.05], [1, 0.044]]), 'leg', 'legs'),
      boot: add(profile(0.2, [[0, 0.05], [0.5, 0.055], [1, 0.062]]), 'foot', 'legs'),
      heel: add(new T.BoxGeometry(0.048, 0.04, 0.05), 'foot', 'legs'),
      // Costume only: a dark leather sole the length of the foot, so a flat foot and a pointed one are told apart.
      sole: add(new T.BoxGeometry(0.06, BODY.foot * 0.78, 0.009), 'foot', 'legs'),
      foot: add(limb(BODY.foot, 0.05, 0.05, 0.038), 'foot', 'legs', 1.05, 1, 0.68),
      hip: add(ball, 'jointLeg', 'legs', 0.078, 0.078, 0.078),
      knee: add(ball, 'jointKnee', 'legs', 0.06, 0.06, 0.06),
      ankle: add(ball, 'jointFoot', 'legs', 0.047, 0.047, 0.047),
    }));
    this.S.forEach((m, i) => { for (const k in m) m[k].side = i; });
    // What each part wears in the costume look. Right is cool (green), left warm (red), as in every look.
    const C = this.P;
    for (const k of ['sash', 'tailA', 'tailB', 'collar', 'hair']) C[k].only = 1;
    Object.assign(C.pelvis, { dress: 'trouser' }); Object.assign(C.abdomen, { dress: 'shirt' });
    Object.assign(C.chest, { dress: 'shirtChest' }); Object.assign(C.collar, { dress: 'collar' });
    for (const k of ['sash', 'tailA', 'tailB']) C[k].dress = 'sash';
    for (const k of ['neck', 'head', 'nose']) C[k].dress = 'skin';
    C.hair.dress = 'hair';
    this.S.forEach((m, i) => {
      const s = i ? 'L' : 'R';
      m.upper.dress = 'sleeveUp' + s; m.fore.dress = 'sleeveFore' + s; m.shoulder.dress = 'shirt'; m.elbow.dress = 'shirt';
      m.hand.dress = 'skin';
      m.thigh.only = -1; m.shin.only = -1; m.shar.only = 1; m.sharShin.only = 1; m.boot.only = 1; m.heel.only = 1; m.sole.only = 1;
      m.thigh.dress = m.shin.dress = m.hip.dress = 'trouser';
      m.shar.dress = m.sharShin.dress = 'shar' + s;            // a lampas down the outer seam in the side's colour
      m.knee.dress = 'knee' + s;
      m.boot.dress = m.foot.dress = m.ankle.dress = 'boot' + s; m.heel.dress = m.sole.dress = 'heel';
    });
  }

  /** The costume: sharovary, boots, sash, collar and hair shown, the plain legs hidden, sleeves a little fuller. */
  setCostume(folk: boolean) {
    for (const p of this.parts) if (p.only) p.mesh.visible = folk === (p.only > 0);
    for (const m of this.S) {
      m.upper.mesh.scale.set(folk ? 1.14 : 1, 1, folk ? 1.14 : 1);
      m.fore.mesh.scale.set(folk ? 1.12 : 1, 1, folk ? 1.12 : 1);
      m.hip.mesh.scale.setScalar(folk ? 0.095 : 0.078);
      m.shoulder.mesh.scale.setScalar(folk ? 0.058 : 0.05);        // just covers the top of the sleeve, so it reads as a shoulder, not a pad
      m.elbow.mesh.scale.setScalar(folk ? 0.05 : 0.043);           // as full as the sleeves meeting there, so the arm has no waist at the elbow
      m.knee.mesh.scale.setScalar(folk ? 0.06 : 0.06);          // a knee patch flush with the trousers
      m.ankle.mesh.scale.setScalar(folk ? 0.05 : 0.047);
    }
    this.P.pelvis.mesh.scale.set(folk ? 0.165 : 0.155, 0.105, folk ? 0.122 : 0.115);
  }

  /** lag: the pose a moment earlier (LAG), from which the sash's ends trail. */
  apply(P: Pose, lag?: Pose) {
    const { P: C, S } = this;
    place(C.pelvis, P.pel, P.sd, P.hipAxis);
    h1.copy(P.hipAxis).lerp(P.shAxis, 0.5);
    place(C.abdomen, d1.copy(P.pel).addScaledVector(P.sd, 0.02), P.sd, h1);
    place(C.chest, d1.copy(P.chest).addScaledVector(P.sd, 0.02), P.sd, P.shAxis);
    // The sash wraps the waist; its two ends hang over the seat from a knot behind the dancer's left hip,
    // where a kicking or squatting leg does not reach them.
    place(C.sash, d1.copy(P.pel).addScaledVector(P.sd, 0.07), P.sd, P.hipAxis);
    fw.crossVectors(P.hipAxis, P.sd).normalize();                 // the way the hips face
    // The ends hang straight down, except where that would run into the body: then they slide out over the seat
    // and off the left hip, as cloth would. nm is the way out of the body at the knot.
    nm.copy(fw).multiplyScalar(-0.8).addScaledVector(P.hipAxis, 0.6).normalize();
    knot(d1, P); vel.set(0, 0, 0);
    if (lag) { vel.subVectors(d1, knot(d2, lag)).divideScalar(LAG); ease(vel); }
    trail(d2, vel, nm, h1.copy(P.hipAxis).add(fw).multiplyScalar(0.707)).negate();      // pointing up from the tip to the knot
    place(C.tailA, d1.copy(P.pel).addScaledVector(P.sd, 0.11).addScaledVector(P.hipAxis, 0.055).addScaledVector(fw, -0.128).addScaledVector(d2, -0.095), d2, fw);
    place(C.tailB, d1.copy(P.pel).addScaledVector(P.sd, 0.11).addScaledVector(P.hipAxis, 0.105).addScaledVector(fw, -0.116).addScaledVector(d2, -0.0725), d2, fw);
    place(C.neck, d1.copy(P.neck).addScaledVector(P.sd, -0.03), P.headDir, P.shAxis);
    place(C.collar, d1.copy(P.neck).addScaledVector(P.sd, -0.035), P.headDir, P.shAxis);
    h1.crossVectors(P.headUp, P.face);             // ear-to-ear axis, so the face looks where the dancer looks
    place(C.head, P.head, P.headUp, h1.lengthSq() > 0.01 ? h1 : P.shAxis);
    d1.copy(P.face).addScaledVector(P.headUp, -P.face.dot(P.headUp)).normalize();
    place(C.nose, d2.copy(P.head).addScaledVector(d1, 0.096).addScaledVector(P.headUp, -0.012), P.headUp, h1);
    place(C.hair, d2.copy(P.head).addScaledVector(d1, -0.004).addScaledVector(P.headUp, 0.006), P.headUp, h1);
    // The face features ride on the head: hq turns the head's own frame (x left, y up, z forward) into the world.
    quatFor(hq, P.headUp, h1.lengthSq() > 0.01 ? h1 : P.shAxis);
    for (const f of this.F) {
      f.part.mesh.position.copy(f.at).applyQuaternion(hq).add(P.head);
      f.part.mesh.quaternion.copy(hq).multiply(f.rot);
    }
    for (let i = 0; i < 2; i++) {
      const q = P.side[i], m = S[i];
      place(m.upper, q.sh, d1.subVectors(q.el, q.sh));
      place(m.fore, q.el, d1.subVectors(q.ha, q.el));
      place(m.hand, q.tip, d1.subVectors(q.tip, q.ha), UP);
      m.shoulder.mesh.position.copy(q.sh).lerp(P.chest, 0.08).addScaledVector(P.sd, -0.012);      // sunk a little into the shirt, so it reads as a shoulder
      m.elbow.mesh.position.copy(q.el);
      place(m.thigh, q.hip, d1.subVectors(q.kn, q.hip));
      place(m.shin, q.kn, d1.subVectors(q.an, q.kn));
      place(m.shar, q.hip, d2.subVectors(q.kn, q.hip), P.hipAxis);
      place(m.sharShin, q.kn, d1, P.hipAxis);
      place(m.boot, q.an, d2.subVectors(q.kn, q.an), P.hipAxis);
      // The top of the foot faces the shin; on a pointed foot, in line with the shin, it faces the way the hips do.
      // Weighing the two together turns the sole smoothly from one case to the other, so it never flips to the top.
      d2.subVectors(q.to, q.an); tq.copy(d2).normalize();
      d1.subVectors(q.kn, q.an);
      nm.copy(d1).addScaledVector(tq, -d1.dot(tq)).divideScalar(Math.max(1e-6, d1.length()));
      h1.copy(fw).addScaledVector(tq, -fw.dot(tq));
      nm.addScaledVector(h1, 0.5);
      if (nm.lengthSq() < 1e-6) nm.copy(P.sd);
      nm.normalize();
      h1.crossVectors(nm, tq).normalize();                 // across the foot, so the sole stays flat
      place(m.foot, d1.copy(q.an).addScaledVector(d2, -0.12), d2, h1);
      // A dark heel under the back of the boot and a sole along it, so the way the foot points shows from any side.
      place(m.heel, d1.copy(q.an).addScaledVector(d2, -0.05).addScaledVector(nm, -0.04), nm, d2);
      place(m.sole, d1.copy(q.an).addScaledVector(d2, -0.12).addScaledVector(tq, 0.42 * BODY.foot).addScaledVector(nm, -0.03), d2, h1);
      m.hip.mesh.position.copy(q.hip);
      m.knee.mesh.position.copy(q.kn);
      m.ankle.mesh.position.copy(q.an);
    }
  }
}

const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1), UP = new T.Vector3(0, 1, 0);
const bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3(), bm = new T.Matrix4();
const d1 = new T.Vector3(), d2 = new T.Vector3(), h1 = new T.Vector3(), fw = new T.Vector3(), nm = new T.Vector3();
const vel = new T.Vector3(), kf = new T.Vector3();
/** Where the sash's knot is in pose P. */
const knot = (out: T.Vector3, P: Pose) => out.copy(P.pel).addScaledVector(P.sd, 0.11).addScaledVector(P.hipAxis, 0.08)
  .addScaledVector(kf.crossVectors(P.hipAxis, P.sd).normalize(), -0.12);
const hq = new T.Quaternion(), tq = new T.Vector3();
/** Turn a part so its length runs along ydir and its width along hint. */
function quatFor(q: T.Quaternion, ydir: T.Vector3, hint: T.Vector3 = X) {
  by.copy(ydir).normalize();
  let h = hint;
  if (Math.abs(by.dot(h)) > 0.92 * h.length()) h = Math.abs(by.dot(Z)) > 0.92 ? X : Z;
  bz.crossVectors(h, by).normalize();
  bx.crossVectors(by, bz);
  bm.makeBasis(bx, by, bz);
  q.setFromRotationMatrix(bm);
}
function place(part: Part, pos: T.Vector3, ydir: T.Vector3, hint?: T.Vector3) {
  quatFor(part.mesh.quaternion, ydir, hint);
  part.mesh.position.copy(pos);
}
