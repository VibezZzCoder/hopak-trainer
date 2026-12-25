// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The title screen's picture: an original cartoon, painted in code on a 2D canvas. A hopak dancer in the app's own
// costume leaps on a sunny hilltop in front of a line of the ensemble, under a big summer sky. Nothing is copied
// from the 1965 film: the scene is its own drawing, and the dancers move with the app's own captured moves.
import { Vector3 } from 'three';
import { MOVES, makePose, samplePose } from './moves';
import type { LoopDef, Move, Pose } from './types';
import { blendPose, copyPose, lowest, sideKeys } from './blend';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

// ---------- Colours ----------
const INK = '#1B1612';
interface Pal { ink: string; shirt: string; shirtSh: string; blue: string; blueSh: string; sash: string; sashSh: string; skin: string; skinSh: string;
  hair: string; red: string; redSh: string; green: string; greenSh: string; gold: string; cheek: string }
const HERO: Pal = { ink: INK, shirt: '#FFFBF0', shirtSh: '#DDD3C0', blue: '#2747A8', blueSh: '#172F7A', sash: '#D0142F', sashSh: '#940D22',
  skin: '#F4BE94', skinSh: '#DA9C73', hair: '#2B1A11', red: '#D0142F', redSh: '#940D22', green: '#149257', greenSh: '#0B6239', gold: '#F6BE33', cheek: '#F08C7A' };
function mix(a: string, b: string, k: number) {
  const p = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
/** The ensemble behind the soloist: the same costume, paler, as if seen through summer haze. */
const HAZE = '#A9DBF3';
const CHORUS = Object.fromEntries(Object.entries(HERO).map(([k, v]) => [k, mix(v, HAZE, k === 'ink' ? 0.5 : 0.52)])) as unknown as Pal;

const sa = new Vector3(), sb = new Vector3(), sc = new Vector3(), sd0 = new Vector3(), se = new Vector3();

// ---------- Shapes ----------
/** Whether a point on the canvas lies inside a drawn limb (with its ink outline). */
function inCapsule(x: number, y: number, p: { ax: number; ay: number; ra: number; bx: number; by: number; rb: number }, ow: number) {
  const dx = p.bx - p.ax, dy = p.by - p.ay, L2 = dx * dx + dy * dy;
  const u = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - p.ax) * dx + (y - p.ay) * dy) / L2)) : 0;
  return Math.hypot(x - p.ax - dx * u, y - p.ay - dy * u) <= p.ra + (p.rb - p.ra) * u + ow;
}
/** A limb: two circles and the skin stretched between them. */
function capsule(g: G, ax: number, ay: number, ra: number, bx: number, by: number, rb: number) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  g.beginPath();
  if (d <= Math.abs(ra - rb) + 1e-3) {
    if (ra >= rb) g.arc(ax, ay, ra, 0, TAU); else g.arc(bx, by, rb, 0, TAU);
  } else {
    const ang = Math.atan2(dy, dx), off = Math.acos((ra - rb) / d);
    g.arc(ax, ay, ra, ang + off, ang - off + TAU);
    g.arc(bx, by, rb, ang - off, ang + off);
    g.closePath();
  }
  g.fill();
}
interface Part { ax: number; ay: number; ra: number; bx: number; by: number; rb: number; fill: string; shade?: string }
interface Group { z: number; parts: Part[]; after?: () => void; leg?: boolean }

/** One cartoon dancer, drawn from the joints of a pose. */
class Toon {
  private tails = [new Vector3(), new Vector3()];   // the tips of the two sash ends, which trail behind the knot
  private tailSet = false;
  private tailLen = [-1, -1];                   // how much of each sash end shows its full length (tucked behind a leg), eased
  private groups: Group[] = [];
  constructor(private pal: Pal, private detail: boolean) {}

  /** The sash ends: two flat woven tails with a gold stripe and a fringe, tied at the back of the left hip. They
   *  hang down and lag a little, so they swing on jumps and turns, but they always fall to the outside of the hip
   *  and behind it, never forward or in between the legs; a leg that swings out passes in front of them. Flat,
   *  of two lengths and fringed, so they read as cloth from any side. */
  private sash(groups: Group[], P: Pose, waist: Vector3, s: number, dt: number,
    X: (v: Vector3) => number, Y: (v: Vector3) => number, ow: number) {
    const pal = this.pal, g0 = this.g!;
    const fw = sa.crossVectors(P.hipAxis, P.sd).normalize();                         // the way the hips face
    const knot = sb.copy(waist).addScaledVector(P.hipAxis, 0.14).addScaledVector(fw, -0.07);
    const out = sc.copy(P.hipAxis).multiplyScalar(0.75).addScaledVector(fw, -0.65).normalize();   // out of the body at the knot
    const tips: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 2; i++) {
      const len = i === 0 ? 0.3 : 0.23, spread = i === 0 ? 0.28 : 0.42, rate = i === 0 ? 14 : 18;
      // Where the tail would hang at rest: down, pushed out of the body.
      sd0.set(0, -1, 0);
      const into = sd0.dot(out);
      if (into < spread) sd0.addScaledVector(out, spread - into);
      sd0.normalize();
      const T = this.tails[i], goal = se.copy(knot).addScaledVector(sd0, len);
      if (!this.tailSet) T.copy(goal); else T.lerp(goal, 1 - Math.exp(-dt * rate));
      // Never shorter or longer than the cloth, and never pointing into the body or across the legs.
      sd0.subVectors(T, knot);
      const o = sd0.dot(out);
      if (o < 0.6 * spread * sd0.length()) sd0.addScaledVector(out, 0.6 * spread * Math.max(sd0.length(), 1e-3) - o);
      sd0.normalize();
      if (sd0.y > -0.88) { sd0.y = -0.88; const h = Math.hypot(sd0.x, sd0.z) || 1, k = Math.sqrt(1 - 0.88 * 0.88) / h; sd0.x *= k; sd0.z *= k; }   // cloth falls: never flung up or out like a flag
      sd0.multiplyScalar(len);
      T.copy(knot).add(sd0);
      tips.push({ x: X(T), y: Y(T), z: T.z });
    }
    this.tailSet = true;
    const kx = X(knot), ky = Y(knot), kz = knot.z, z = Math.min(kz, (kz + tips[0].z + tips[1].z) / 3) - 0.02;
    groups.push({ z, parts: [], after: () => {
      const g = g0;
      // A leg (or the body) in front can hide most of a tail and leave only its end in sight: a stray fringe under a raised knee or
      // between the legs. Then that tail tucks its end in behind the leg (the cloth folds out of sight there) rather
      // than show a loose tuft. A tail that shows, or hides behind the leg whole, keeps its length.
      const hidden = (px: number, py: number) => groups.some(gr => gr.z > z && gr.parts.some(p => inCapsule(px, py, p, ow)));
      tips.forEach((t, i) => {
        const dx = t.x - kx, dy = t.y - ky, d = Math.hypot(dx, dy) || 1, fr = 0.055 * s / d;   // the fringe, as a share of the tail
        const nx = -dy / d, ny = dx / d, w1 = (i === 0 ? 0.064 : 0.058) * s, lean = (i === 0 ? -0.012 : 0.016) * s;
        // Whether the end of the tail at length u, fringe included, shows anywhere across its width.
        const endShows = (u: number) => [-0.9, 0, 0.9].some(v => { const o = v * w1 + lean * u;
          return [u, u + fr].some(e => !hidden(kx + dx * e + nx * o, ky + dy * e + ny * o)); });
        let hid = 0, n = 0;
        for (let u = 0.25; u < 0.99; u += 0.125, n++) if (hidden(kx + dx * u, ky + dy * u)) hid++;
        let want = 1;
        if (hid / n >= 0.4 && endShows(1)) {
          want = 0;                                   // nowhere to tuck it: hide it whole
          for (let u = 0.95; u >= 0.3; u -= 0.05) if (!endShows(u)) { want = u; break; }
        }
        // Tucks in at once, so no frame shows the tuft; lets the cloth back out smoothly.
        const L = this.tailLen;
        L[i] = L[i] < 0 || want < L[i] ? want : L[i] + (want - L[i]) * (1 - Math.exp(-dt * 7));
        t.x = kx + dx * L[i]; t.y = ky + dy * L[i];
      });
      // The longer tail behind, in the shade colour; the shorter one in front of it.
      for (let i = 0; i < 2; i++) {
        const t = tips[i], dx = t.x - kx, dy = t.y - ky, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
        if (Math.hypot(dx, dy) < 0.06 * s) continue;     // tucked away entirely
        const w0 = 0.042 * s, w1 = (i === 0 ? 0.064 : 0.058) * s, lean = (i === 0 ? -0.012 : 0.016) * s;
        const at = (u: number, side: number) => { const w = w0 + (w1 - w0) * u; return [kx + dx * u + nx * (side * w + lean * u), ky + dy * u + ny * (side * w + lean * u)]; };
        const quad = (u0: number, u1: number) => { const p = [at(u0, -1), at(u1, -1), at(u1, 1), at(u0, 1)]; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) g.lineTo(q[0], q[1]); g.closePath(); };
        // The fringe: short threads off the end.
        if (this.detail && d > 0.08 * s) {
          g.lineCap = 'round';
          for (const [col, lw] of [[pal.ink, Math.max(1, 0.012 * s) + ow], [pal.gold, Math.max(1, 0.012 * s)]] as const) {
            g.strokeStyle = col; g.lineWidth = lw;
            for (let k = 0; k < 5; k++) {
              const v = -0.8 + 1.6 * k / 4, [ex, ey] = at(1, v), fl = (0.045 + 0.008 * Math.sin(k * 2.3)) * s;
              g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + ux * fl + nx * v * 0.006 * s, ey + uy * fl + ny * v * 0.006 * s); g.stroke();
            }
          }
        }
        g.lineJoin = 'round'; g.strokeStyle = pal.ink; g.lineWidth = 2 * ow;
        quad(0, 1); g.stroke();
        g.fillStyle = i === 0 ? pal.sashSh : pal.sash; quad(0, 1); g.fill();
        if (d > 0.08 * s) {
          g.fillStyle = pal.gold; quad(0.7, 0.8); g.fill();
          g.fillStyle = INK; g.globalAlpha = 0.35; quad(0.84, 0.87); g.fill(); g.globalAlpha = 1;
        }
      }
      // The knot over the tops of the tails.
      // The knot over the tops of the tails: a flat wrap of cloth, not a ball.
      const kr = 0.042 * s;
      g.fillStyle = pal.ink; g.beginPath(); g.ellipse(kx, ky, kr * 1.3 + ow, kr * 0.62 + ow, 0, 0, TAU); g.fill();
      g.fillStyle = pal.sashSh; g.beginPath(); g.ellipse(kx, ky, kr * 1.3, kr * 0.62, 0, 0, TAU); g.fill();
    } });
  }

  private g: G | null = null;
  draw(g: G, P: Pose, ox: number, oy: number, s: number, dt: number) {
    this.g = g;
    const pal = this.pal, ow = Math.max(1.25, s * (this.detail ? 0.017 : 0.02));
    const X = (v: Vector3) => ox + v.x * s, Y = (v: Vector3) => oy - v.y * s;
    const groups = this.groups; groups.length = 0;
    const part = (a: Vector3, ra: number, b: Vector3, rb: number, fill: string, shade?: string): Part =>
      ({ ax: X(a), ay: Y(a), ra: ra * s, bx: X(b), by: Y(b), rb: rb * s, fill, shade });
    const a = new Vector3(), b = new Vector3(), c = new Vector3();

    // Legs: full blue sharovary gathered into boots. Red boot on the dancer's left, green on the right.
    for (let i = 0; i < 2; i++) {
      const q = P.side[i], boot = i === 0 ? pal.green : pal.red, bootSh = i === 0 ? pal.greenSh : pal.redSh;
      const tuck = a.copy(q.kn).lerp(q.an, 0.44).clone();
      groups.push({ leg: true, z: (q.hip.z + 2 * q.kn.z + tuck.z) / 4, parts: [
        part(q.hip, 0.108, q.kn, 0.118, pal.blue, pal.blueSh), part(q.kn, 0.118, tuck, 0.098, pal.blue, pal.blueSh)] });
      const cuff = b.copy(tuck).lerp(q.an, 0.16).clone();
      groups.push({ leg: true, z: (tuck.z + q.an.z + q.to.z) / 3 + 0.01, parts: [
        part(tuck, 0.082, cuff, 0.08, boot, bootSh), part(cuff, 0.07, q.an, 0.06, boot, bootSh), part(q.an, 0.06, q.to, 0.046, boot, bootSh)] });
    }

    // Body: a white embroidered shirt tucked into the sharovary, and a crimson sash round the waist.
    const front = new Vector3().crossVectors(P.shAxis, P.sd).normalize();
    const waist = a.copy(P.pel).addScaledVector(P.sd, 0.1).clone();
    const neckBase = b.copy(P.neck).addScaledVector(P.sd, -0.03).clone();
    const sashR = c.copy(waist).addScaledVector(P.hipAxis, -0.115).clone(), sashL = c.copy(waist).addScaledVector(P.hipAxis, 0.115).clone();
    const R = P.side[0], L = P.side[1];
    // The seat of the sharovary fills the gap at the top of the legs, so no shirt hangs down between them. It sits
    // behind both thighs and ends above their tops, so from no side does it bulge out below the sash.
    groups.push({ z: Math.min(P.pel.z, (R.hip.z + R.kn.z) / 2, (L.hip.z + L.kn.z) / 2) - 0.03, parts: [
      part(P.pel, 0.1, waist, 0.125, pal.blue)] });
    this.sash(groups, P, waist, s, dt, X, Y, ow);
    const shirtLow = b.copy(P.pel).addScaledVector(P.sd, 0.185).clone();
    const body: Group = { z: (P.pel.z + P.chest.z + P.neck.z) / 3, parts: [
      part(shirtLow, 0.15, P.chest, 0.172, pal.shirt, pal.shirtSh), part(P.chest, 0.172, neckBase, 0.1, pal.shirt, pal.shirtSh),
      part(R.sh, 0.078, L.sh, 0.078, pal.shirt, pal.shirtSh),
      part(sashR, 0.062, sashL, 0.062, pal.sash, pal.sashSh)] };
    body.after = () => {
      // A stitched collar, and the embroidered chest opening when the chest faces us.
      if (front.z > 0.12) {
        const r = 0.16, top = neckBase.clone().addScaledVector(front, r * 0.55), bot = P.chest.clone().addScaledVector(P.sd, -0.1).addScaledVector(front, r);
        g.lineCap = 'round'; g.strokeStyle = pal.red; g.lineWidth = Math.max(1.5, 0.05 * s * Math.min(1, front.z * 1.6));
        g.beginPath(); g.moveTo(X(top), Y(top)); g.lineTo(X(bot), Y(bot)); g.stroke();
        if (this.detail) {
          g.fillStyle = pal.ink;
          for (let i = 1; i <= 3; i++) {
            const u = i / 4, px = X(top) + (X(bot) - X(top)) * u, py = Y(top) + (Y(bot) - Y(top)) * u, d = 0.014 * s;
            g.beginPath(); g.moveTo(px, py - d); g.lineTo(px + d, py); g.lineTo(px, py + d); g.lineTo(px - d, py); g.closePath(); g.fill();
          }
        }
      }
    };
    groups.push(body);

    // Arms: full sleeves with an embroidered band above the elbow and at the cuff, in the colour of that side.
    for (let i = 0; i < 2; i++) {
      const q = P.side[i], band = i === 0 ? pal.green : pal.red, bandSh = i === 0 ? pal.greenSh : pal.redSh;
      const b0 = a.copy(q.sh).lerp(q.el, 0.56).clone(), b1 = a.copy(q.sh).lerp(q.el, 0.74).clone();
      const c0 = b.copy(q.el).lerp(q.ha, 0.78).clone();
      const hand = c.copy(q.ha).lerp(q.tip, 0.6).clone();
      groups.push({ z: (q.sh.z + 2 * q.el.z + 2 * q.ha.z) / 5 + 0.005, parts: [
        part(q.sh, 0.07, q.el, 0.066, pal.shirt, pal.shirtSh), part(b0, 0.069, b1, 0.068, band, bandSh),
        part(q.el, 0.066, q.ha, 0.052, pal.shirt, pal.shirtSh), part(c0, 0.056, q.ha, 0.052, band, bandSh),
        part(q.ha, 0.04, hand, 0.047, pal.skin, pal.skinSh)] });
    }

    // Head: hair, a moustache and a face that looks where the dancer looks.
    const hx = X(P.head), hy = Y(P.head) - 0.012 * s, HR = this.detail ? 0.132 : 0.125, hr = HR * s, f = P.face;
    const nose = a.copy(P.head).addScaledVector(f, HR - 0.004).clone(); nose.y += 0.004;
    const head: Group = { z: P.head.z + 0.03, parts: [part(neckBase, 0.052, P.head, 0.05, pal.skin, pal.skinSh), part(nose, 0.027, nose, 0.027, pal.skin, pal.skinSh), { ax: hx, ay: hy, ra: hr, bx: hx, by: hy, rb: hr, fill: pal.skin, shade: pal.skinSh }] };
    head.after = () => {
      g.save();
      g.beginPath(); g.arc(hx, hy, hr, 0, TAU); g.clip();
      const fz = Math.max(0, f.z);
      g.fillStyle = pal.hair;
      // Hair: a cap over the crown, and the back of the head when he turns away.
      g.beginPath(); g.arc(hx - f.x * 0.075 * s, hy - (0.11 + 0.075 * fz - f.y * 0.05) * s, hr * 1.04, 0, TAU); g.fill();
      if (f.z < 0.6) { g.beginPath(); g.arc(hx - f.x * 0.135 * s, hy - 0.02 * s, hr * (f.z < 0 ? 1.04 : 1), 0, TAU); g.fill(); }
      if (f.z > -0.05) {
        const cx = hx + f.x * 0.105 * s, cy = hy - (f.y * 0.09 - 0.016) * s, sep = 0.047 * s * Math.min(1, f.z + 0.25);
        g.fillStyle = pal.cheek; g.globalAlpha = 0.55;
        for (const d of [-1, 1]) { g.beginPath(); g.arc(cx + d * (sep + 0.03 * s), cy + 0.012 * s, 0.022 * s, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        g.fillStyle = pal.ink;
        for (const d of [-1, 1]) { g.beginPath(); g.ellipse(cx + d * sep, cy - 0.018 * s, 0.013 * s, 0.019 * s, 0, 0, TAU); g.fill(); }
        if (this.detail) {
          g.strokeStyle = pal.hair; g.lineCap = 'round'; g.lineWidth = Math.max(1, 0.013 * s);
          for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx + d * (sep - 0.02 * s), cy - 0.05 * s); g.quadraticCurveTo(cx + d * sep, cy - 0.062 * s, cx + d * (sep + 0.022 * s), cy - 0.048 * s); g.stroke(); }
          g.fillStyle = '#FFFFFF';
          for (const d of [-1, 1]) { g.beginPath(); g.arc(cx + d * sep + 0.004 * s, cy - 0.024 * s, 0.0045 * s, 0, TAU); g.fill(); }
        }
        // A moustache with turned-up ends, over a small open smile.
        g.fillStyle = '#7A2E22';
        g.beginPath(); g.ellipse(cx, cy + 0.06 * s, 0.024 * s, 0.015 * s, 0, 0, TAU); g.fill();
        g.strokeStyle = pal.hair; g.lineCap = 'round'; g.lineWidth = Math.max(1.2, 0.027 * s);
        g.beginPath();
        g.moveTo(cx - (sep + 0.034 * s), cy + 0.024 * s);
        g.quadraticCurveTo(cx - sep * 0.6, cy + 0.06 * s, cx, cy + 0.034 * s);
        g.quadraticCurveTo(cx + sep * 0.6, cy + 0.06 * s, cx + (sep + 0.034 * s), cy + 0.024 * s);
        g.stroke();
      }
      g.restore();
    };
    groups.push(head);

    // Far parts first. Each group is inked as one shape, then filled, so limbs join without seams.
    groups.sort((p, q) => p.z - q.z);
    for (const grp of groups) {
      g.fillStyle = pal.ink;
      for (const p of grp.parts) capsule(g, p.ax, p.ay, p.ra + ow, p.bx, p.by, p.rb + ow);
      for (const p of grp.parts) {
        if (p.shade && this.detail) {
          // Two flat tones: the shade colour shows as a crescent on the side away from the sun.
          g.fillStyle = p.shade; capsule(g, p.ax, p.ay, p.ra, p.bx, p.by, p.rb);
          const m = Math.min(p.ra, p.rb), sx = -0.2 * m, sy = -0.24 * m;
          g.fillStyle = p.fill; capsule(g, p.ax + sx, p.ay + sy, p.ra * 0.8, p.bx + sx, p.by + sy, p.rb * 0.8);
        } else { g.fillStyle = p.fill; capsule(g, p.ax, p.ay, p.ra, p.bx, p.by, p.rb); }
      }
      grp.after?.();
    }
  }
}

// ---------- The dance ----------
// The soloist dances a medley of the app's traced moves (never one of the estimates, though a loop that lies inside
// the traced stretch of a partly estimated move counts as traced). Each step is a loop; the
// medley leaves one loop and enters the next at the two moments where the poses and their motion are most alike,
// and crossfades the two moving steps there, so no step starts or ends on a jolt.
// Each step also says how many beats of the round he dances it for (`count`; with the change of step that follows it
// this fills the tune's bars for the step, so the jumps' 6.3 make their 7 beats) and where
// its beats fall, for the title music: `beats` to a loop, the first at `at` seconds into the loop (a landing, a kick
// at full stretch, the bottom of a squat), read off the traced motion. These belong to the title's medley only; the
// move data is not touched.
interface Seg { move: Move; loop: LoopDef; count: number; yaw: number; enter: number; exit: number; span: number; beats: number; at: number }
function seg(id: string, loopId: string, count: number, yawDeg: number, beats: number, at: number): Seg | null {
  const move = MOVES.find(m => m.id === id), loop = move?.loops.find(l => l.id === loopId);
  const traced = !!move && !!loop && (!move.estimate || (!!move.traced && loop.t0 >= move.traced.t0 && loop.t1 <= move.traced.t1));
  return move && loop && traced ? { move, loop, count, yaw: yawDeg * Math.PI / 180, enter: loop.t0, exit: loop.t0, span: count * (loop.t1 - loop.t0) / beats, beats, at } : null;
}
/** One beat of the title medley, for the music: when it falls in the round, how long until the next, which step. */
export interface Beat { t: number; len: number; step: number; name: string }
/** The beats of one round of the medley. Each step gives its own beats while it is the one being danced; across a
 *  change of step the gap is shared out into whole beats, so the beat never stumbles. */
function beatsOf(m: Seg[]): Beat[] {
  const out: Beat[] = [];
  let start = 0;
  m.forEach((s, i) => {
    const len = s.loop.t1 - s.loop.t0, b = len / s.beats, end = start + s.span;
    // Round time T plays loop time enter + (T - start). The first beat at or after the start of the step:
    let tau = s.loop.t0 + s.at;
    tau += Math.ceil((s.enter - tau) / b - 1e-6) * b;
    for (let T = start + (tau - s.enter); T < end - 1e-6; T += b) out.push({ t: T, len: b, step: i, name: s.move.id });
    start = end;
  });
  const round = start, fixed: Beat[] = [];
  out.forEach((x, i) => {
    const nx = out[(i + 1) % out.length], gap = (((nx.t - x.t) % round) + round) % round || round;
    const avg = (x.len + nx.len) / 2;
    if (gap < 0.6 * Math.min(x.len, nx.len) && x.step !== nx.step) return;      // two beats crowd one change: keep the later
    const n = Math.max(1, Math.round(gap / avg));
    for (let k = 0; k < n; k++) fixed.push({ ...x, t: (x.t + gap * k / n) % round, len: gap / n });
  });
  return fixed.sort((a, b) => a.t - b.t);
}
const BLEND = 0.36;          // seconds a change of step takes
const PHASE = 0.15;          // how far apart, in beats, the two steps' beats may be at a change (for the music)
const OFF = 0.4;             // how many beats a step may run over or under its count
/** Turns the whole dancer about the upright axis, so a step filmed at an angle is danced to the audience. */
function turn(P: Pose, a: number) {
  const c = Math.cos(a), s = Math.sin(a);
  const r = (v: Vector3) => { const x = v.x * c + v.z * s; v.z = -v.x * s + v.z * c; v.x = x; };
  for (const v of [P.pel, P.sd, P.chest, P.neck, P.head, P.headDir, P.headUp, P.face, P.hipAxis, P.shAxis]) r(v);
  for (const q of P.side) for (const key of sideKeys) r(q[key]);
}
/** One moment of a step as the title shows it: the loop wraps round, the dancer faces the audience, the feet are checked. */
function sampleSeg(s: Seg, t: number, out: Pose) {
  const len = s.loop.t1 - s.loop.t0;
  samplePose(s.move, s.loop.t0 + ((((t - s.loop.t0) % len) + len) % len), out, { mirror: false, loop: s.loop, close: true });
  if (s.yaw) turn(out, s.yaw);
}
/** How long a step is danced between two moments of its loop: as many times round as brings it nearest its count of beats. */
function spanOf(s: Seg, enter: number, exit: number) {
  const len = s.loop.t1 - s.loop.t0, part = (((exit - enter) % len) + len) % len;
  return part + Math.max(0, Math.round((s.count * len / s.beats - part) / len)) * len;
}
/** How many beats that is too many or too few, for the tune is written for each step's own count. */
const offCount = (s: Seg, enter: number, exit: number) => Math.abs(spanOf(s, enter, exit) * s.beats / (s.loop.t1 - s.loop.t0) - s.count);
/** Finds, for each change of step, the moment to leave one loop and the moment to join the next: both with a
 *  foot on the ground where the steps allow, as alike in pose and in motion as they can be, and with each step
 *  danced for its count of beats. */
function matchSteps(m: Seg[]) {
  if (m.length < 2) return;
  const P = makePose(), keys = ['hip', 'kn', 'an', 'to', 'sh', 'el', 'ha'] as const;
  const clips = m.map(s => {
    const len = s.loop.t1 - s.loop.t0, n = Math.max(4, Math.round(len * 30)), pts: number[][] = [], low: number[] = [];
    for (let i = 0; i < n; i++) {
      sampleSeg(s, s.loop.t0 + len * i / n, P);
      const row: number[] = [];
      for (const v of [P.pel, P.neck, P.head]) row.push(v.x, v.y, v.z);
      for (const q of P.side) for (const key of keys) row.push(q[key].x, q[key].y, q[key].z);
      pts.push(row); low.push(lowest(P));
    }
    return { len, n, pts, low };
  });
  // What each change costs, for every moment to leave and every moment to join. A foot down in both comes first, then
  // the new step still on the ground a fifth of a second on, so the dancer is never lifted into a jump half way
  // through the change; and the beat goes on, so he leaves and joins at the same point between two beats.
  const beatAt = (s: Seg, t: number) => { const x = (t - s.at) * s.beats / (s.loop.t1 - s.loop.t0); return x - Math.floor(x); };
  const change = clips.map((A, a) => {
    const b = (a + 1) % m.length, B = clips[b], cost: number[][] = [];
    for (let i = 0; i < A.n; i++) {
      const p = A.pts[i], p0 = A.pts[(i + A.n - 2) % A.n], p1 = A.pts[(i + 2) % A.n], row: number[] = [];
      for (let j = 0; j < B.n; j++) {
        const q = B.pts[j], q0 = B.pts[(j + B.n - 2) % B.n], q1 = B.pts[(j + 2) % B.n];
        let d = 0, v = 0;
        for (let c = 0; c < p.length; c++) { d += (p[c] - q[c]) ** 2; v += (p1[c] - p0[c] - q1[c] + q0[c]) ** 2; }
        const gap = Math.abs(beatAt(m[a], A.len * i / A.n) - beatAt(m[b], B.len * j / B.n));
        const air = A.low[i] > 0.12 || B.low[j] > 0.12 || Math.min(gap, 1 - gap) > PHASE ? 100
          : Math.max(B.low[(j + 3) % B.n], B.low[(j + 6) % B.n]) > 0.12 ? 10 : 0;
        row.push((Math.sqrt(d) + 0.6 * Math.sqrt(v)) ** 2 + air * air);
      }
      cost.push(row);
    }
    return cost;
  });
  // For each moment to join a step and each moment to join the next one: the best moment to leave in between.
  const leave = m.map((s, a) => {
    const n = clips[a].n, nb = clips[(a + 1) % m.length].n, at: number[][] = [];
    for (let e = 0; e < n; e++) {
      const row = new Array<number>(nb).fill(-1);
      for (let i = 0; i < n; i++) if (offCount(s, clips[a].len * e / n, clips[a].len * i / n) <= OFF)
        for (let j = 0; j < nb; j++) if (row[j] < 0 || change[a][i][j] < change[a][row[j]][j]) row[j] = i;
      at.push(row);
    }
    return at;
  });
  // The whole round together: a cheap change must not leave the next step with only bad ones.
  let best = Infinity, joins: number[] = [];
  for (let e0 = 0; e0 < clips[0].n; e0++) {
    let sum = clips[0].pts.map((_, e) => e === e0 ? 0 : Infinity);
    const from: number[][] = [];
    m.forEach((_, a) => {
      const nb = clips[(a + 1) % m.length].n, next = new Array<number>(nb).fill(Infinity), src = new Array<number>(nb).fill(0);
      sum.forEach((x, e) => { if (x < Infinity) for (let j = 0; j < nb; j++) { const i = leave[a][e][j]; if (i >= 0 && x + change[a][i][j] < next[j]) { next[j] = x + change[a][i][j]; src[j] = e; } } });
      sum = next; from.push(src);
    });
    if (sum[e0] < best) {
      best = sum[e0]; joins = [];
      for (let a = m.length - 1, e = e0; a >= 0; a--) joins[a] = e = from[a][e];
    }
  }
  if (joins.length) m.forEach((s, a) => {
    s.enter = s.loop.t0 + clips[a].len * joins[a] / clips[a].n;
    s.exit = s.loop.t0 + clips[a].len * leave[a][joins[a]][joins[(a + 1) % m.length]] / clips[a].n;
  });
  for (const s of m) s.span = spanOf(s, s.enter, s.exit);
}

/** Seeded random numbers, so the clouds and flowers are the same on every visit. */
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

export interface ArtLayout { w: number; h: number; dpr: number; stage: { x: number; y: number; w: number; h: number } }

export class TitleArt {
  private g: G;
  private L: ArtLayout = { w: 1, h: 1, dpr: 1, stage: { x: 0, y: 0, w: 1, h: 1 } };
  private hero = new Toon(HERO, true);
  private chorus: Toon[] = [];
  private medley: Seg[];
  private line: Seg | null;
  private si = 0; private st = 0; private played = 0; private blend = 0;
  private prev: Seg | null = null; private pt = 0;
  private cur = makePose(); private from = makePose(); private shown = makePose(); private linePose = makePose();
  private lt = 0; private round = 0; private joinAt = 0; private joinPhase = 0; private joinSpan = 0;
  private time = 0;
  private wasUp = false;
  private dust: { x: number; y: number; vx: number; vy: number; age: number; r: number }[] = [];
  private clouds: { x: number; y: number; sc: number; v: number; kind: number }[] = [];
  private flowers: { x: number; y: number; kind: number; ph: number }[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    // Split jumps (turned a little so he faces the audience: in the film he lands part turned to his left), squat
    // kicks in step with the line behind him, the knee drops of the squat spin, the side-split squat, and the long solo's
    // squat kicks, which he dances three-quarter on there, so the kicking leg shows. The order keeps like next to like.
    // Beats: a split jump is two beats, the landing and the top of the jump; the squat kicks one beat to a kick; the
    // knee drops one each; the side-split squat a hop on each of its four beats; the solo's kicks one to a kick.
    this.medley = [seg('roznizhka', 'one', 6.3, -20, 2, 0.835), seg('linked-squat-kicks', 'cycle', 4, 0, 2, 0.0), seg('squat-spin', 'swings', 4, 0, 4, 0.0),
      seg('side-split-squat', 'one', 4, 0, 4, 0.08), seg('leaning-squat-kicks', 'pair', 5, 0, 2, 0.38)]
      .filter((s): s is Seg => !!s);
    matchSteps(this.medley);
    this.line = seg('linked-squat-kicks', 'cycle', 2, 0, 2, 0);
    // The line keeps time with the soloist: it dances a whole number of its loops to each round of the medley (within
    // two or three hundredths of true speed), set so that when he takes up its step he is in unison with it.
    let at = 0;
    for (const s of this.medley) { if (s.move === this.line?.move && s.loop === this.line.loop) { this.joinAt = at; this.joinPhase = s.enter - s.loop.t0; this.joinSpan = s.span; } at += s.span; }
    this.round = at;
    const r = rng(1965);
    for (let i = 0; i < 9; i++) this.clouds.push({ x: r() * 1.3, y: 0.04 + r() * 0.62, sc: 0.55 + r() * 0.75, v: 0.004 + r() * 0.006, kind: i % 3 });
    for (let i = 0; i < 26; i++) this.flowers.push({ x: r(), y: r(), kind: Math.floor(r() * 3), ph: r() * TAU });
    for (let i = 0; i < 12; i++) this.chorus.push(new Toon(CHORUS, false));
    if (this.medley.length) { this.st = this.medley[0].enter; sampleSeg(this.medley[0], this.st, this.cur); copyPose(this.shown, this.cur); }
  }

  layout(L: ArtLayout) {
    this.L = L;
    this.canvas.width = Math.round(L.w * L.dpr); this.canvas.height = Math.round(L.h * L.dpr);
  }

  /** Where the soloist is in the round of the medley, in seconds from the start of its first step. */
  clock() {
    const m = this.medley;
    let T = this.played;
    for (let i = 0; i < this.si; i++) T += m[i].span;
    return this.round > 0 ? ((T % this.round) + this.round) % this.round : 0;
  }
  /** Seconds in one round of the medley. */
  roundLength() { return this.round; }
  /** The beats of one round, for the music. */
  beats(): Beat[] { return beatsOf(this.medley); }
  /** Moves the soloist on by `dt` seconds, however long, without drawing (the music sets the pace this way). */
  step(dt: number) {
    while (dt > 1e-6) { const d = Math.min(dt, 0.05); this.time += d; this.advance(d); dt -= d; }
  }

  /** Puts the soloist at a chosen moment of the medley (for a still picture, and for checking the art). */
  pose(index: number, u: number) {
    const s = this.medley[index % this.medley.length];
    if (!s) return;
    this.si = index % this.medley.length; this.played = 0; this.blend = 0; this.prev = null;
    this.st = s.loop.t0 + (s.loop.t1 - s.loop.t0) * u;
    sampleSeg(s, this.st, this.cur);
    copyPose(this.shown, this.cur);
  }

  private advance(dt: number) {
    const m = this.medley;
    if (!m.length) return;
    let s = m[this.si];
    this.st += dt; this.played += dt;
    if (this.blend > 0) this.pt += dt;
    if (m.length > 1 && this.played >= s.span - BLEND / 2) {
      // The next step: the one being left dances on while the new one fades in around the matched moment.
      // Whatever this frame ran past the change is carried into the new step, so the round keeps true time.
      const over = this.played - (s.span - BLEND / 2);
      this.prev = s; this.pt = this.st; this.blend = 1;
      this.si = (this.si + 1) % m.length; s = m[this.si];
      this.played = -BLEND / 2 + over; this.st = s.enter - BLEND / 2 + over;
    }
    sampleSeg(s, this.st, this.cur);
    if (this.blend > 0 && this.prev) {
      this.blend = Math.max(0, this.blend - dt / BLEND);
      sampleSeg(this.prev, this.pt, this.from);
      const k = 1 - this.blend;
      blendPose(this.shown, this.from, this.cur, k * k * (3 - 2 * k));
    } else copyPose(this.shown, this.cur);
    if (this.line) {
      const L = this.line.loop, len = L.t1 - L.t0;
      if (this.round > len) {
        let clock = this.played - this.joinAt; for (let i = 0; i < this.si; i++) clock += m[i].span;
        clock = ((clock % this.round) + this.round) % this.round;
        // True speed while he dances with the line; the small correction is spread over the rest of the round.
        const whole = Math.max(1, Math.round(this.round / len)) * len, own = Math.min(this.joinSpan, this.round * 0.5);
        this.lt = this.joinPhase + (clock < own ? clock : own + (clock - own) * (whole - own) / (this.round - own));
      } else this.lt += dt;
      sampleSeg(this.line, L.t0 + this.lt, this.linePose);
    }
  }

  draw(dt: number, still = false) {
    const g = this.g, { w: W, h: H, dpr, stage } = this.L;
    if (!still) { this.time += dt; this.advance(dt); }
    else if (this.line) sampleSeg(this.line, this.line.loop.t0, this.linePose);
    const t = this.time;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Where the soloist stands, and how big: he gets the whole free window between the title and the buttons.
    const s = Math.max(40, Math.min(stage.h / 2.9, stage.w / 2.5, 330));
    const wide = stage.x > 60;          // the dancer has the right-hand side to himself
    const hx = stage.x + stage.w / 2, gy = stage.y + stage.h - (wide ? Math.max(26, stage.h * 0.085) : Math.max(16, stage.h * 0.06));
    const half = Math.max(hx, W - hx), drop = Math.max(16, Math.min(70, H * 0.06));
    const crest = (x: number) => gy + drop * ((x - hx) / half) ** 2;

    // Sky, and a slow fan of light behind the soloist.
    const sky = g.createLinearGradient(0, 0, 0, gy + drop);
    sky.addColorStop(0, '#1767C9'); sky.addColorStop(0.45, '#3D9FE6'); sky.addColorStop(1, '#C4ECFA');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const cx = hx, cy = gy - 1.05 * s, far = Math.hypot(W, H);
    g.fillStyle = 'rgba(255,255,255,0.085)';
    const rot = t * 0.035, N = 14;
    for (let i = 0; i < N; i++) {
      const a0 = rot + i * TAU / N, a1 = a0 + TAU / N / 2;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * far, cy + Math.sin(a0) * far); g.lineTo(cx + Math.cos(a1) * far, cy + Math.sin(a1) * far); g.closePath(); g.fill();
    }
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, 1.9 * s);
    glow.addColorStop(0, 'rgba(255,250,225,0.55)'); glow.addColorStop(1, 'rgba(255,250,225,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);

    // Clouds drift across, the far ones slower.
    const unit = Math.max(30, Math.min(84, Math.min(W, H * 1.2) * 0.095));
    for (const c of this.clouds) {
      const span = 1.3, x = ((((c.x - t * c.v) % span) + span) % span - 0.15) * W;
      this.cloud(g, x, c.y * (gy - 0.2 * s), unit * c.sc, c.kind);
    }

    // The country far below: hazy hills, a wheat field and a windmill with turning sails.
    const A = Math.max(12, H * 0.03), yb = gy + drop * 0.3;
    this.ridge(g, W, H, x => yb - A * (0.7 + 0.6 * Math.sin(x / W * 5.1 + 1.2) + 0.25 * Math.sin(x / W * 13 + 0.4)), '#7CC3DA');
    this.ridge(g, W, H, x => yb + A * 0.5 - A * (0.5 + 0.5 * Math.sin(x / W * 4.2 + 3.6)), '#F3CD55');
    const cs = s * 0.48, gap = 0.6 * cs, n = Math.min(this.chorus.length, stage.w > 3.1 * s ? 8 : 6);
    const mx = wide ? hx - (n / 2) * gap - 0.62 * s : Math.min(W - 0.2 * s, hx + (n / 2) * gap + 0.2 * s), my = yb - A * (0.7 + 0.6 * Math.sin(mx / W * 5.1 + 1.2) + 0.25 * Math.sin(mx / W * 13 + 0.4)) + 2;
    this.windmill(g, mx, my, Math.max(30, s * 0.34), t);

    // The hilltop.
    const hill = g.createLinearGradient(0, gy, 0, H);
    hill.addColorStop(0, '#79C24E'); hill.addColorStop(0.35, '#4E9F3B'); hill.addColorStop(1, '#2B6E33');
    g.fillStyle = hill;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, crest(x));
    g.lineTo(W, H); g.closePath(); g.fill();
    g.strokeStyle = '#B4E06A'; g.lineWidth = Math.max(3, s * 0.03); g.lineCap = 'round';
    g.beginPath();
    for (let x = 0; x <= W + 8; x += 8) { const y = crest(x) + g.lineWidth * 0.5; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    // Grass along the edge.
    g.fillStyle = '#4E9F3B';
    const step = Math.max(9, s * 0.085);
    for (let x = step * 0.3, i = 0; x < W; x += step, i++) {
      const y = crest(x) + 1, hgt = step * (0.55 + 0.45 * Math.sin(i * 12.9898) ** 2), lean = Math.sin(t * 1.3 + i * 0.7) * step * 0.14;
      g.beginPath(); g.moveTo(x - step * 0.22, y + 2); g.lineTo(x + lean, y - hgt); g.lineTo(x + step * 0.22, y + 2); g.closePath(); g.fill();
    }
    // The trodden ring where the dancing happens.
    g.fillStyle = 'rgba(244,223,150,0.5)';
    g.beginPath(); g.ellipse(hx, gy + 0.11 * s, 1.25 * s, 0.085 * s, 0, 0, TAU); g.fill();

    // Wild flowers on the slope, nodding in the wind.
    for (const f of this.flowers) {
      const x = f.x * W, top = crest(x) + 0.2 * s, y = top + f.y * Math.max(10, H - top - 6);
      if (y > H - 4) continue;
      const k = 0.6 + 0.6 * (y - gy) / Math.max(1, H - gy), r = Math.max(2.5, s * 0.026) * k, sway = Math.sin(t * 1.6 + f.ph) * r * 0.5;
      g.strokeStyle = '#2B6E33'; g.lineWidth = Math.max(1, r * 0.35);
      g.beginPath(); g.moveTo(x, y + r * 3); g.lineTo(x + sway, y); g.stroke();
      g.fillStyle = ['#E5232F', '#FFF6DC', '#3D6FE0'][f.kind];
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + f.ph; g.beginPath(); g.arc(x + sway + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.62, 0, TAU); g.fill(); }
      g.fillStyle = f.kind === 0 ? INK : '#F6BE33';
      g.beginPath(); g.arc(x + sway, y, r * 0.42, 0, TAU); g.fill();
    }

    // The ensemble: a linked line doing squat kicks in step, behind the soloist.
    for (let i = 0; i < n; i++) {
      const x = hx + (i - (n - 1) / 2) * gap;
      if (x < -cs || x > W + cs) continue;
      const fy = crest(x) - 0.03 * s;
      g.fillStyle = 'rgba(30,70,40,0.2)';
      g.beginPath(); g.ellipse(x, fy + 0.02 * cs, 0.3 * cs, 0.05 * cs, 0, 0, TAU); g.fill();
      this.chorus[i].draw(g, this.linePose, x, fy, cs, dt);
    }

    // The soloist and his shadow, which shrinks as he leaves the ground. Each landing kicks up a little dust.
    const P = this.shown, low = Math.min(P.side[0].an.y, P.side[1].an.y, P.side[0].to.y, P.side[1].to.y);
    const air = Math.max(0, Math.min(1, (low - 0.06) / 0.7));
    if (!still) {
      if (low > 0.2) this.wasUp = true;
      else if (this.wasUp && low < 0.09) {
        this.wasUp = false;
        const fx = (P.side[0].an.x + P.side[1].an.x) / 2;
        for (let i = 0; i < 6; i++) { const d = i / 5 * 2 - 1; this.dust.push({ x: fx + d * 0.3, y: 0.01, vx: d * 1.1, vy: 0.2 + 0.15 * Math.abs(Math.sin(i * 2.4)), age: 0, r: 0.03 + 0.02 * Math.abs(Math.cos(i * 1.7)) }); }
      }
      for (const d of this.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.exp(-dt * 3); d.vy *= Math.exp(-dt * 2.2); }
      this.dust = this.dust.filter(d => d.age < 0.7);
    }
    const spread = Math.max(0.34, Math.abs(P.side[0].an.x - P.side[1].an.x) * 0.5 + 0.2) * (1 - 0.35 * air);
    g.fillStyle = `rgba(22,56,30,${0.34 - 0.16 * air})`;
    g.beginPath(); g.ellipse(hx + P.pel.x * s, gy + 0.03 * s, spread * s, (0.075 - 0.02 * air) * s, 0, 0, TAU); g.fill();
    this.hero.draw(g, P, hx, gy, s, still ? 1 : dt);
    for (const d of this.dust) {
      const k = d.age / 0.7;
      g.fillStyle = `rgba(255,246,220,${0.8 * (1 - k) ** 1.5})`;
      g.beginPath(); g.arc(hx + d.x * s, gy - d.y * s, d.r * s * (0.5 + 0.9 * k), 0, TAU); g.fill();
    }

    // Sunflowers lean in from the corners.
    const sr = Math.max(15, Math.min(36, Math.min(W, H) * 0.055));
    this.sunflower(g, sr * 0.9, H - (H - crest(0)) * 0.42, sr, t, 0.3);
    this.sunflower(g, W - sr * 0.8, H - (H - crest(W)) * 0.5, sr * 1.1, t, 2.1);
    this.sunflower(g, sr * 2.9, H - (H - crest(0)) * 0.16, sr * 0.8, t, 4.0);
  }

  private cloud(g: G, x: number, y: number, u: number, kind: number) {
    const lobes = [
      [[-1.25, 0, 0.5], [-0.65, -0.35, 0.72], [0.1, -0.55, 0.9], [0.85, -0.3, 0.68], [1.4, 0, 0.46]],
      [[-0.9, 0, 0.45], [-0.3, -0.4, 0.7], [0.5, -0.25, 0.6], [1.0, 0, 0.4]],
      [[-1.6, 0, 0.42], [-1.0, -0.3, 0.62], [-0.25, -0.62, 0.85], [0.55, -0.42, 0.75], [1.25, -0.15, 0.55], [1.75, 0, 0.36]],
    ][kind];
    const shape = (dy: number) => {
      g.beginPath();
      for (const [lx, ly, r] of lobes) { g.moveTo(x + lx * u + r * u, y + ly * u + dy); g.arc(x + lx * u, y + ly * u + dy, r * u, 0, TAU); }
      const x0 = x + lobes[0][0] * u, x1 = x + lobes[lobes.length - 1][0] * u;
      g.rect(x0, y + dy - 0.3 * u, x1 - x0, 0.3 * u + lobes[0][2] * u * 0.9);
      g.fill();
    };
    g.save();
    g.beginPath(); g.rect(x - 3 * u, y - 3 * u, 6 * u, 3 * u + lobes[0][2] * u * 0.9 + 0.12 * u); g.clip();      // a flat base, like fair-weather clouds
    g.fillStyle = '#BFE3F6'; shape(0.12 * u);
    g.fillStyle = '#FFFFFF'; shape(0);
    g.restore();
  }

  private ridge(g: G, W: number, H: number, y: (x: number) => number, fill: string) {
    g.fillStyle = fill;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, y(x));
    g.lineTo(W, H); g.closePath(); g.fill();
  }

  private windmill(g: G, x: number, y: number, h: number, t: number) {
    g.fillStyle = '#8A5A3C';
    g.beginPath(); g.moveTo(x - h * 0.2, y); g.lineTo(x - h * 0.13, y - h * 0.62); g.lineTo(x + h * 0.13, y - h * 0.62); g.lineTo(x + h * 0.2, y); g.closePath(); g.fill();
    g.fillStyle = '#B5332E';
    g.beginPath(); g.moveTo(x - h * 0.17, y - h * 0.62); g.lineTo(x, y - h * 0.82); g.lineTo(x + h * 0.17, y - h * 0.62); g.closePath(); g.fill();
    const cy = y - h * 0.62;
    g.strokeStyle = '#FFF6DC'; g.lineWidth = Math.max(1.5, h * 0.045); g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = t * 0.5 + i * TAU / 4;
      g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(a) * h * 0.46, cy + Math.sin(a) * h * 0.46); g.stroke();
    }
    g.fillStyle = INK; g.beginPath(); g.arc(x, cy, Math.max(1.5, h * 0.04), 0, TAU); g.fill();
  }

  private sunflower(g: G, x: number, y: number, r: number, t: number, ph: number) {
    const sway = Math.sin(t * 0.9 + ph) * r * 0.22;
    g.strokeStyle = '#1F5A2B'; g.lineWidth = r * 0.24; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y + r * 6); g.quadraticCurveTo(x, y + r * 2.5, x + sway, y); g.stroke();
    g.fillStyle = '#2F7F38';
    g.beginPath(); g.ellipse(x + r * 0.75, y + r * 2.3, r * 0.85, r * 0.36, -0.5, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(x - r * 0.7, y + r * 3.2, r * 0.8, r * 0.34, 0.5, 0, TAU); g.fill();
    const hx = x + sway;
    for (let ring = 0; ring < 2; ring++) {
      g.fillStyle = ring ? '#FFD23F' : '#F0A81E';
      const n = 14;
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n + ring * TAU / n / 2 + ph;
        g.beginPath(); g.ellipse(hx + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, r * 0.42, r * 0.17, a, 0, TAU); g.fill();
      }
    }
    g.fillStyle = '#5A3418'; g.beginPath(); g.arc(hx, y, r * 0.56, 0, TAU); g.fill();
    g.fillStyle = '#3A210F'; g.beginPath(); g.arc(hx, y, r * 0.34, 0, TAU); g.fill();
  }
}
