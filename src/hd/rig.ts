// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import type { Pose } from '../types';
import RIG from './rig.json';
import { trunk } from './roll';

// The HD dancer's skeleton, driven straight from the move data.
// Every bone starts and ends on a joint the pose already places (hd/blender/rig.py builds the body on the same
// joints), so nothing is retargeted: each bone only needs its turn. The trunk takes its turn from the body axes
// (spine, hips, shoulders, head). An arm or leg bone swings the shortest way from where its parent carries it to
// where the data points it, then twists about itself until its elbow or knee bends the way the data bends it. A
// limb held nearly straight shows no bend to follow, so its twist, and each foot's, comes from the whole move read at
// once (roll.ts): an arm that flicks straight for an instant keeps its turn instead of rolling away and back. Helper
// bones sit on each joint and take half of its turn, so a bent knee keeps its volume.
// The sash's two ends hang from the knot behind the left hip: straight down, unless that would take them into the
// body, when they slide out over it as cloth would (the mannequin's own rule); the lower half of each hangs a
// little straighter. The irises turn in their eyes against the head's tip up or down (part of it, and only so far
// that the lids never hide them), so he looks out near level instead of at the floor whenever a move bows his head.
// A hand the tracing put inside the head (the salute's hand at the brow), the hips or a thigh (the HD body is fuller
// than the mannequin) is moved just clear of it, the elbow finding its new place with the arm's own lengths and bend.
// The film's hands at the face were traced for the mannequin's small mitten, and the HD hand is a man's full length:
// a hand held up before the face from below tips down until its fingers lie at the moustache and the chin, and a hand
// held across the brow rises until the eyes show beneath it.
// On the balls of the feet the data keeps the toe joint on the floor and lifts the heel, which would stand the stiff
// boot on its tip: the foot turns down a little more until the ball of the foot meets the floor (never steeper than
// ARCH: the HD foot is shorter to its ball than the traced one to its toe joint, so the ankle comes down instead), and
// the toes bend up at the ball to lie flat on it.
// Everything is worked out from the pose alone, so a frozen afterimage gets exactly the shape the dancer had.

export const BONES: string[] = RIG.bones;
const J0 = RIG.joints as Record<string, number[]>;
export const EYES = RIG.eyes as Record<string, number[]>;
const TS = RIG.tails as { knot: number[]; out: number[]; across: number[]; ends: Record<string, { top: number[]; len1: number; len: number }> };
const NB = BONES.length;
/** The upper arm's turn about its own line (its spin: the bone rolling in the shoulder) reaches the cloth only along
 *  the sleeve: none at the shoulder and all of it at the elbow (t: fractions of the upper arm's length from the
 *  shoulder joint, along its line as built), and none on the body (r: metres from that line; the sleeve is a tube
 *  about 5 cm round it). Skinned in full, the shirt under the armpit, weighted mostly to the upper arm so it follows
 *  a raised arm, swirled round the arm with its spin: in the accordion hops, arms out and back and rolled 130
 *  degrees, it hung over the thigh as a jagged white shard (round 12). The shoulder's helper takes half of the swing
 *  alone. Used by dancer.ts (in the shader and in the CPU skinning) and by hd/blender/fix.py for the shirt fixes
 *  (its SPIN: keep the two in step). */
export const SPIN = { t: [0.1, 0.9], r: [0.07, 0.1] };
/** Each upper arm's line as built (R, L): the shoulder joint, the way to the elbow, its length. */
export const ARM_LINE = (['R', 'L'] as const).map(s => {
  const p = new T.Vector3().fromArray(J0['sh' + s]), e = new T.Vector3().fromArray(J0['el' + s]);
  return { p, a: e.clone().sub(p).normalize(), len: p.distanceTo(e) };
});
const at = (k: string) => new T.Vector3().fromArray(J0[k]);
const idx = (name: string) => { const i = BONES.indexOf(name); if (i < 0) throw new Error('no bone ' + name); return i; };
const smooth = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

// Scratch values, so the rig makes no garbage while it runs.
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
const U = new T.Vector3(), L = new T.Vector3(), E = new T.Vector3(), H = new T.Vector3(), XS = new T.Vector3();
const M3 = new T.Matrix4(), QS = new T.Quaternion(), QT = new T.Quaternion();
const DOWN = new T.Vector3(0, -1, 0), G = new T.Vector3(), NM = new T.Vector3(), AC = new T.Vector3(), Q0 = new T.Quaternion();
const FW = new T.Vector3(), XA = new T.Vector3(1, 0, 0), HC = new T.Vector3(), PC = new T.Vector3(), N = new T.Vector3();
const YA = new T.Vector3(0, 1, 0), GT = new T.Vector3(), QI = new T.Quaternion(), QY = new T.Quaternion();
const D = new T.Vector3(), UP = new T.Vector3(0, 1, 0), FH = new T.Vector3(), LAT = new T.Vector3(), BC = new T.Vector3();
const NAT = new T.Vector3(), SH = new T.Vector3(), FT = new T.Vector3(), AX = new T.Vector3(), TOE = new T.Vector3();
const QE = new T.Quaternion(), QB = new T.Quaternion(), KH = new T.Vector3(), QW = new T.Quaternion();
const QF = new T.Quaternion(), HX = new T.Vector3(), HZ = new T.Vector3(), QL = new T.Quaternion(), VEL = new T.Vector3();
const TU = new T.Vector3(), UF = new T.Vector3(), CR = new T.Vector3();
/** How far the neck may bow from the spine's line (radians): the bow eases off from the first and never passes the
 *  second. */
const NECK_BOW = [36, 48].map(T.MathUtils.degToRad);
/** How far the skull may turn from the spine's line, the same way: nodding (the chin meets the stand-up collar, later
 *  the further the neck has bowed: NOD_NECK of its bow), tipping to a side, and looking up over a bent back. */
const NOD = [24, 32].map(T.MathUtils.degToRad), NOD_NECK = 0.35, TIP = [30, 42].map(T.MathUtils.degToRad), UPWARD = [50, 66].map(T.MathUtils.degToRad);
/** Sets QF to the turn that brings direction d back within a limit from the spine's line; false when it is there. */
function over(sd: T.Vector3, d: T.Vector3, a0: number, a1: number) {
  const a = Math.acos(Math.max(-1, Math.min(1, d.dot(sd))));
  if (a <= a0) return false;
  AX.crossVectors(sd, d);
  const s = AX.length();
  if (s < 1e-6) return false;
  QF.setFromAxisAngle(AX.divideScalar(s), a0 + (a1 - a0) * Math.tanh((a - a0) / (a1 - a0)) - a);
  return true;
}
/** The head's keep-out shape, an egg round the skull, the face and the jaw: its middle (up the head and forward
 *  from the head joint) and its half sizes across, up and front to back (m), with a centimetre to spare. */
// (batch 17: all the head's heights 8 mm lower, as the head is now built on its joint: hd/blender/rig.py HEAD_DROP)
const HEAD_EGG = { up: 0.0, fwd: 0.006, rx: 0.088, ry: 0.126, rz: 0.12 };
/** A second egg round the face and the jaw, the nose, the chin and under it, a couple of centimetres out: a hand the
 *  film brings across the face passes in front of it, never over an eye or into the jaw (the skull's egg leaves the
 *  chin out). Same frame as HEAD_EGG. */
const JAW_EGG = { up: -0.053, fwd: 0.035, rx: 0.085, ry: 0.095, rz: 0.11 };
/** The head is drawn this much bigger than it was built, grown from a point under the chin (up the head and forward
 *  from the head joint, m) so the neck keeps its length: the traced dancer is tall, and a head built to a man's size
 *  read as small on him (eight heads high). The eggs above are the head as built; they grow with it.
 *  (batch 30: 1.1, not 1.06: round 20 still read a small head, narrow and long, on boxy shoulders) */
export const HEAD_K = 1.14;
const HEAD_ROOT = { up: -0.07, fwd: 0.03 };
/** Where a point of the head as built (up, forward from the head joint) lies once the head has grown. */
const grown = (v: number, root: number) => root + HEAD_K * (v - root);
/** The turning part of a bone's 4x4 matrix (column-major), which the head's growth scales. */
const LINEAR = [0, 1, 2, 4, 5, 6, 8, 9, 10];
/** Balls along the HD hand from the wrist (distance, radius in m), wide enough to hold the flat palm and the fingers
 *  whichever way they face, out to the fingertips. A hand near the face is moved out until none of them is inside
 *  the head's eggs. */
const HAND_BALLS = [[0, 0.034], [0.05, 0.044], [0.1, 0.038], [0.145, 0.024], [0.176, 0.019]] as const;
/** A hand held up in front of the face from below. The film's hand at the moustache was traced for the mannequin's
 *  small mitten, wrist at the chin and fingers up to the lip; the HD hand is a man's full length, and the same pose
 *  laid its fingers over his eye. Such a hand tips down about the wrist, toward the other side of the face, until its
 *  fingertips (len from the wrist) are no higher than top (up the head from the head joint, m): the fingers lie at the
 *  moustache and the chin, the eyes stay clear. It eases in as the wrist comes in front of the face (forward
 *  near[0] to near[1], out again past near[2] to near[3]), below the nose (below) and toward the middle (across). */
const FACE_HAND = { top: -0.088, len: 0.176, near: [0.02, 0.07, 0.18, 0.24], below: [0.0, -0.04], across: [0.16, 0.1], lean: 0.3 };
/** A hand held across the face at the brow (the film's hands shading the eyes, traced for the narrow mitten): the HD
 *  hand is a palm's width deep, and at the traced height its lower edge lay over the eyes. Once the arm is posed, the
 *  hand's own points (handAt) that lie in front of the face (within face of its middle, forward of front, m from the
 *  head joint) are found, and if most of them are above the eyes (their middle rise[0] to rise[1] up from the head
 *  joint) the hand is lifted until none is below brow: it shades the eyes from the brow instead of covering them. */
const BROW_HAND = { brow: 0.03, face: 0.06, front: 0.04, rise: [0.01, 0.03] };
/** How fast (m/s, about the head) a hand at the brow may go and still be held there: whole up to the first, none past
 *  the second. */
const HELD = [0.7, 1.8];
/** 0 for a hand held where it is about the head, 1 for one that only sweeps past, by its way from pose B to P, dt
 *  seconds later: lifted off the eyes as it crossed them, it jumped 10 cm up and down again within two pictures. */
export function handSweeps(P: Pose, B: Pose, side: 0 | 1, dt: number) {
  return smooth(HELD[0], HELD[1], VEL.subVectors(P.side[side].ha, P.head).sub(B.side[side].ha).add(B.head).length() / dt);
}
/** The hips' keep-out egg for the hands (inside the sash and the full seat of the sharovary): its middle below and
 *  behind the pelvis joint, and its half sizes across, along the spine and front to back (m). */
const HIP_EGG = { down: 0.05, back: 0.022, rx: 0.165, ry: 0.11, rz: 0.125 };
/** Each thigh's keep-out radius round the line from hip to knee, from 12 cm below the hip joint (inside the wide
 *  trouser leg). */
const THIGH_R = 0.088;
/** At most how far (m) the keep-outs above move a hand, and the most of the arm's length the hand may then be from the
 *  shoulder: pushed out of a thigh in a deep squat past the arm's reach, the arm snapped straight for a frame. An arm
 *  straighter than `straight` (share of its length, shoulder to wrist) keeps its length as it is moved. */
const CLEAR = { max: 0.09, reach: 0.97, straight: [0.9, 0.97] };
/** The floor (the soles' contact height) and how far the toes bend up at most when the foot rises on its ball. */
const FLOOR = 0.001, TOE_MAX = 1.25;
/** The foot's roll about its own line on the ball of the foot (HDRig.footFlat): it begins as the traced toe comes down
 *  past from[0] (m over the floor), whole by from[1]; a foot that would turn further than flip[0] (radians, as good as
 *  upside down: which way it would turn is unclear there) is left as it is, wholly past flip[1]. */
// (batch 28, round 18) Start rolling before the last frame of the leap kick.
// Keep the end of the ramp and the floor rule tied to the original toe height.
const TOP = { from: [0.17, 0.04], flip: [0.87, 1.65], steep: [0.15, 0.45] };
/** The floor rule (HDRig.ground), by the data's joint heights (m): the traced toe joint stands about toeH over the
 *  sole and the ankle about anH (each with 8 mm more, so the tracing's jitter leaves a planted foot down); the rule follows the traced sole's height until it is follow[0] up (fully below follow[1]). A
 *  foot is flat while its ankle and toe joint are both low (flatAn, flatTo). A leg whose hip-to-ankle line is past
 *  `straight` of its length turns about the hip instead of bending, and one past `reach` may stretch `stretch` at the
 *  ankle to reach down; what it still sinks lifts the whole body, by `lift` at most. The sole bends at the ball (see soleAt). */
const SOLE = { toeH: 0.038, anH: 0.072, follow: [0.25, 0.1], flatAn: [0.105, 0.08], flatTo: [0.065, 0.04], straight: [0.85, 0.97],
  reach: [0.95, 0.985], stretch: 0.015, lift: 0.04 };
/** The ankle's limit: the smallest angle kept between the shin and the foot (radians; about 28 degrees past square,
 *  as far as an ankle bends in a deep squat), and the width of the soft bend into it. */
const ANKLE_MIN = 1.08, ANKLE_SOFT = 0.1;
/** On the ball of the foot in a deep squat: the steepest the line from the ankle down to the ball may stand (radians
 *  from level; the boot then on its ball with the heel a hand high, not on its tip), and the width of the soft bend
 *  into it. The limit eases off to `free` as the leg straightens (`reach`: hip to ankle over the leg's length): rising
 *  onto the toes with a straight leg (push-offs, landings) the ankle cannot come down, and the boot would float. */
const ARCH = { max: 0.9, free: 1.6, soft: 0.08, reach: [0.65, 0.85] };
/** How much the cloth round a deeply bent knee or elbow draws in about the joint (its helper bone squeezed across the
 *  limb), and over which bend (radians, 0 straight): the full sharovary kept their whole girth round a folded knee
 *  and swelled there into a ball, the thigh's cloth and the calf's pressing into each other in dark hollows. */
const SQUEEZE = { leg: 0.3, arm: 0.2, bend: [1.1, 2.6] };
const SM = new T.Matrix4(), SV = new T.Vector3();
/** The boots' shafts may not pass through each other. The tracing lets the two shins cross through each other where
 *  the legs pass close (tuck jumps, a running stride, heels together), which the mannequin's thin legs hid; the HD
 *  boots are a calf's width round. Where the shins (knee to ankle) come closer than the shafts' radii (r: at the knee
 *  and at the ankle) allow, less `soft`, the legs part sideways only (the left leg kept on the left, so a crossing
 *  never flips which way they part): a straight leg turns out about the hip, a bent one mostly (`roll`) rolls its
 *  shin out about the thigh (the foot swings out, the knee stays), by `max` radians at most (eased in), the leg with
 *  the higher foot taking more of it (`lift`: the height that counts as off the floor), so a planted foot hardly
 *  slides. A point that a turn hardly moves (`lever`, metres per radian, at least) cannot ask for a huge turn. The
 *  turn is read over the moments around the pose (src/main.ts partAt), so the legs part and close over frames. */
const SHINS = { r: [0.06, 0.04], soft: 0.006, max: 0.3, lift: 0.03, lever: 0.1, roll: 0.7 };
/** An elbow folds no tighter than a real arm can (the forearm meets the upper arm's muscle): the inside angle between
 *  the upper arm and the forearm stays over `min` radians, eased in over `soft` so the forearm never stops dead. The
 *  tracing folds a few arms flat (a hand at the shoulder in the one-leg hops and the linked line), which the HD
 *  sleeves showed as the forearm sunk in the upper arm, the cuff buried in the sleeve (round 11). */
const ELBOW = { min: 0.6, soft: 0.1 };
const EU = new T.Vector3(), EL = new T.Vector3(), EN = new T.Vector3(), EQ = new T.Quaternion();
const SA = new T.Vector3(), SB = new T.Vector3(), SC = new T.Vector3(), SQ = new T.Quaternion();
const PLAT = new T.Vector3(), PW = [0.5, 0.5], PK = [0, 0], PAX = [new T.Vector3(), new T.Vector3()], PROLL = [new T.Vector3(), new T.Vector3()];
const PHIP = [new T.Vector3(), new T.Vector3()], PKN = [new T.Vector3(), new T.Vector3()], PV = new T.Vector3(), PU = new T.Vector3(), PS2 = new T.Vector3();
const shinRad = (u: number) => SHINS.r[0] + (SHINS.r[1] - SHINS.r[0]) * smooth(0.45, 1, u);
/** SHINS, for a pose: the line between the hips (to his left, level), each leg's share of the parting turn (the leg with
 *  the higher foot more), how bent each knee is, and the axes of each leg's two turns (out about the hip, and the shin
 *  rolled out about the thigh). False when the hips give no line. */
function partSetup(P: Pose) {
  const R = P.side[0], Lt = P.side[1];
  PLAT.subVectors(Lt.hip, R.hip);
  PLAT.y = 0;
  if (PLAT.lengthSq() < 1e-8) return false;
  PLAT.normalize();
  const hL = Math.max(0, Lt.an.y - SOLE.anH) + SHINS.lift, hR = Math.max(0, R.an.y - SOLE.anH) + SHINS.lift;
  PW[0] = hR / (hL + hR); PW[1] = hL / (hL + hR);
  for (const side of [0, 1] as const) {
    const J = P.side[side], out = side ? 1 : -1;
    PU.subVectors(J.kn, J.hip).normalize(); PV.subVectors(J.an, J.kn);
    PK[side] = smooth(0.35, 1.2, Math.acos(Math.max(-1, Math.min(1, PU.dot(PV) / Math.max(PV.length(), 1e-6)))));
    PAX[side].crossVectors(PS2.subVectors(J.an, J.hip), PLAT).multiplyScalar(out).normalize();
    PROLL[side].copy(PU);
    if (PS2.crossVectors(PU, PV).dot(PLAT) * out < 0) PROLL[side].negate();      // so the foot swings out, not in
    PHIP[side].copy(J.hip); PKN[side].copy(J.kn);
  }
  return true;
}
/** How far a point p of a leg's shin moves sideways for each radian of that leg's parting turn. */
function partLever(side: 0 | 1, p: T.Vector3) {
  const k = PK[side] * SHINS.roll;
  return (1 - k) * p.distanceTo(PHIP[side]) + k * Math.abs(PS2.subVectors(p, PKN[side]).cross(PROLL[side]).dot(PLAT));
}
/** SHINS: the turn (shared by the two legs) that parts the shins far enough sideways at every pair of points along
 *  them, before the easing to `max`; 0 when they are clear. */
export function partTurn(P: Pose) {
  if (!partSetup(P)) return 0;
  const R = P.side[0], Lt = P.side[1];
  let turn = 0;
  for (let i = 0; i <= 5; i++) {
    const s = i / 5;
    SA.copy(Lt.kn).lerp(Lt.an, s);
    const gL = partLever(1, SA);
    for (let j = i ? 0 : 1; j <= 5; j++) {                     // knee to knee is no clash: knees may touch
      const t = j / 5;
      SB.copy(R.kn).lerp(R.an, t);
      const v = SC.subVectors(SA, SB), along = v.dot(PLAT), rest2 = v.lengthSq() - along * along;
      const D = shinRad(s) + shinRad(t) - SHINS.soft;
      if (rest2 >= D * D) continue;
      const need = Math.sqrt(D * D - rest2) - along;
      if (need <= 0) continue;
      turn = Math.max(turn, need / Math.max(SHINS.lever, PW[1] * gL + PW[0] * partLever(0, SB)));
    }
  }
  return turn;
}
/** Forearms folded across the chest may not pass through each other either. The tracing crosses the two forearms
 *  and hands through each other where the arms fold in front of the chest (the leaning squat kicks: the fingers of
 *  each hand through the other, round 12), which the mannequin's thin arms hid; the HD sleeves are a forearm's width
 *  round. Where a forearm (elbow to wrist, the sleeve's radius r there) or its hand (points at hand[i][0] from the
 *  wrist toward the fingertips, of radius hand[i][1]) comes closer to the other's than their radii allow, less
 *  `soft`, the forearms are stacked: the right one raised and the left one lowered along the spine by half the
 *  distance each (the left raised instead when it lies clearly higher: by `bias` m less to move), never more than
 *  `max` in all (eased in), the elbows following, and only while both wrists are below the head (fading out from
 *  neck[1] to neck[0] along the spine from the neck joint) and both elbows are bent (inside angle under bent[0], fading
 *  out by bent[1], radians). Elbow to elbow is no clash. The distance is read over the moments
 *  around the pose (src/main.ts armsAt, as the shins'), so the arms part and close over frames: worked out a frame at
 *  a time, a hand pushed out of the other arm flipped sides as the two passed through, and the elbows jumped.
 *  (batch 22: the hands as wide as a palm, not a finger: two hands meeting side by side with their fingers through
 *  each other were still clear; and folded at the collar, as in the leaning squat kicks, not only below it: there the
 *  wrists stand level with the neck joint, and the stacking had faded out by then) */
const ARMS = { r: [0.042, 0.034], hand: [[0.05, 0.034], [0.1, 0.03], [0.15, 0.024]], soft: 0.004, bias: 0.03, max: 0.09, neck: [0.06, -0.02],
  bent: [2.0, 2.5] };
const ARM_N = 4 + ARMS.hand.length;
const ARM_PT = [0, 1].map(() => Array.from({ length: ARM_N }, () => new T.Vector3()));
const ARM_R = [0, 1].map(() => new Array<number>(ARM_N).fill(0));
const AUP = new T.Vector3(), AH = new T.Vector3();
/** ARMS: how far the forearms must be stacked apart along the spine (m; + the right one over the left, - the left
 *  over the right), before the easing to `max`; 0 when they are clear. */
export function armsApart(P: Pose) {
  AUP.copy(P.sd);
  if (AUP.lengthSq() < 1e-10) return 0;
  AUP.normalize();
  for (const side of [0, 1] as const) {
    const J = P.side[side], pt = ARM_PT[side], rr = ARM_R[side];
    for (let i = 0; i < 4; i++) { const u = i / 3; pt[i].copy(J.el).lerp(J.ha, u); rr[i] = ARMS.r[0] + (ARMS.r[1] - ARMS.r[0]) * u; }
    AH.subVectors(J.tip, J.ha);
    const hl = AH.length();
    if (hl > 1e-5) AH.divideScalar(hl); else AH.set(0, 0, 0);
    ARMS.hand.forEach(([u, r], k) => { pt[4 + k].copy(J.ha).addScaledVector(AH, u); rr[4 + k] = r; });
  }
  let up = 0, down = 0;                           // how far the right must rise over the left, or the left over the right
  for (let i = 0; i < ARM_N; i++) for (let j = i ? 0 : 1; j < ARM_N; j++) {
    const v = SC.subVectors(ARM_PT[0][i], ARM_PT[1][j]), along = v.dot(AUP), rest2 = v.lengthSq() - along * along;
    const D = ARM_R[0][i] + ARM_R[1][j] - ARMS.soft;
    if (rest2 >= D * D) continue;
    const h = Math.sqrt(D * D - rest2);
    up = Math.max(up, h - along); down = Math.max(down, h + along);
  }
  if (up <= 0 || down <= 0) return 0;
  // (only for arms folded in front of the chest: with the hands at the head or over it, as in the bent-over kicks,
  // the stacked hand ran into the head's keep-out and the elbow jumped)
  let fold = smooth(ARMS.neck[0], ARMS.neck[1], Math.max(PS2.subVectors(P.side[0].ha, P.neck).dot(AUP), SA.subVectors(P.side[1].ha, P.neck).dot(AUP)));
  // (and both elbows bent: an arm opening out straight from the fold kept the stacked hand past its reach and the
  // elbow snapped straight, squat kicks)
  for (const J of P.side) fold *= smooth(ARMS.bent[1], ARMS.bent[0], PS2.subVectors(J.sh, J.el).angleTo(SA.subVectors(J.ha, J.el)));
  return fold * (up <= down + ARMS.bias ? up : -down);
}
/** The sash's ends: the moment back (s) the hips' speed is read over (LAG, the same in src/main.ts), how far an
 *  end leans against its knot's speed (k for the upper half, k2 more for the lower), the speed counted at most, and
 *  how far a fall lifts it (a share of its own weight, so dropping into a squat never throws it up over the hips). */
export const LAG = 0.05;
const SWING = { k: 0.28, k2: 0.12, max: 4, lift: 0.5 };
/** The left trouser leg, for the sash's ends: how far its cloth stands off the thigh's line at the hip and at the
 *  knee, metres, and how much an end inside it leans toward the knot's side on its way out. */
const THIGH_OUT = { r: [0.145, 0.105], lean: 0.6 };
/** How far the eyes turn against the head's tip (a share of it), and at most how far up and down, in radians; and
 *  toward a point in front of him (gazeAt, the camera): at most side across, and only while it lies within look[1]
 *  of straight ahead, fading out by look[0] (cosines). */
// (up only so far that the upper lid, a fifth of the way down over the iris, stays clear of the pupil)
// (batch 17: looking at the camera when it is in front of him: at three quarters close up, eyes looking straight
// ahead sat in the corners nearest his nose, a shifty side-eye)
// (batch 21: both eyes aim at the camera's direction from no nearer than `near` m from the head: at the critics'
// face close-ups, 0.6 m off, aimed at it they turned in toward the nose, which at a glance read as a cross-eyed stare)
// (batch 25: at most 0.03 rad up or down, not 0.1: the lids keep to the head, so the eyes turned up toward the usual
// camera above him looked up from under his brows, sly and dour at play distance, and turned down toward the critics'
// close-up from below his chin they showed white over the iris, a startled stare, round 15)
// (batch 29, round 19) Centre the cornea in the actual opening. Keep the small
// camera-following excursion about this resting pitch so play views keep the same expression.
const GAZE = { restUp: 0.036, share: 0.7, up: 0.03, down: 0.055, side: 0.24, look: [Math.cos(1.25), Math.cos(0.8)], near: 2.5 };
const GH = new T.Vector3(), GW = new T.Vector3();

/** Below this slope of the body (sine) an end lying on it slides off sideways too, the more the more level it is. */
const LEVEL = 0.4, HS = new T.Vector3(), HG = new T.Vector3();
/** The way a hanging end points: down, unless that runs into the body (nm, outward at the knot), when it lies along
 *  the body the way down slopes there and a little out from it, as cloth slides off a bent back instead of standing
 *  up from it; on a level back it slides off sideways (side). */
function hang(out: T.Vector3, from: T.Vector3, nm: T.Vector3, side: T.Vector3 = XA) {
  out.copy(from);
  const into = out.dot(nm);
  if (into < 0.12) {
    out.addScaledVector(nm, -into);
    const l = out.length();
    if (l < LEVEL) { HS.copy(side).addScaledVector(nm, -side.dot(nm)); out.addScaledVector(HS, LEVEL - l); }
    out.normalize().addScaledVector(nm, 0.12);
  }
  return out.normalize();
}

/** The knot's speed as the ends feel it (SWING): no more than its most, and a fall eased off. */
export function ease(v: T.Vector3) {
  const sp = v.length();
  if (sp > SWING.max) v.multiplyScalar(SWING.max / sp);
  if (v.y < 0) v.y = -SWING.lift / SWING.k * Math.tanh(-v.y * SWING.k / SWING.lift);
}
/** The way an end hangs from a knot that moves at speed v (eased), nm and side as in hang. */
export function trail(out: T.Vector3, v: T.Vector3, nm: T.Vector3, side: T.Vector3) {
  return hang(out, HG.copy(DOWN).addScaledVector(v, -SWING.k).normalize(), nm, side);
}

/** The turn of a frame whose Y axis is y and whose X axis is as near xref as it can be (Z = X × Y). */
function frame(out: T.Quaternion, y: T.Vector3, xref: T.Vector3) {
  Y.copy(y).normalize();
  X.copy(xref).addScaledVector(Y, -xref.dot(Y));
  if (X.lengthSq() < 1e-10) { X.set(Y.y, -Y.x, 0); if (X.lengthSq() < 1e-8) X.set(1, 0, 0); }
  X.normalize();
  Z.crossVectors(X, Y);
  return out.setFromRotationMatrix(M3.makeBasis(X, Y, Z));
}

const BX = new T.Vector3(), BY = new T.Vector3(), BZ = new T.Vector3();

/** How a limb hangs as built: the way its upper bone points, and its hinge (upper bone x lower bone, bent a natural way:
 *  the forearm folds forward, the shin folds back). */
function builtLimb(arm: boolean, s: string) {
  const u = new T.Vector3().subVectors(at((arm ? 'el' : 'kn') + s), at((arm ? 'sh' : 'hip') + s)).normalize();
  return { u, h: new T.Vector3().crossVectors(u, new T.Vector3(0, 0, arm ? 1 : -1)).normalize() };
}
/** The same for his right arm, left arm, right leg and left leg (roll.ts). */
export const BUILT = [builtLimb(true, 'R'), builtLimb(true, 'L'), builtLimb(false, 'R'), builtLimb(false, 'L')];

interface Chain {
  /** Bones: the upper, lower and end bone of the limb, and its three helpers. */
  up: number; lo: number; end: number; hj: [number, number, number];
  /** Joint names along the limb, the parent bone, and the joints' bind places. */
  j: [string, string, string, string]; par: number; side: 0 | 1;
  /** Directions of the three bones and the bend axis, in the bind pose. */
  u0: T.Vector3; l0: T.Vector3; e0: T.Vector3; h0: T.Vector3;
  /** How far, in radians, the twist may turn before a bend is read as a joint pushed past straight instead. */
  guard: number;
  /** An arm (kept out of the head), and the lengths of its two long bones. */
  arm: boolean; la: number; lb: number;
}

/** Pose P lifted dy (m) into out (made when null): its points moved up, its directions as they are. */
function raised(out: Pose | null, P: Pose, dy: number): Pose {
  const v = () => new T.Vector3();
  const o: Pose = out ?? { pel: v(), sd: v(), chest: v(), neck: v(), head: v(), headDir: v(), headUp: v(), face: v(), hipAxis: v(), shAxis: v(),
    side: [0, 1].map(() => ({ sh: v(), el: v(), ha: v(), tip: v(), hip: v(), kn: v(), an: v(), to: v() })) as Pose['side'],
    camPos: v(), camTilt: 0, camPan: 0, camZoom: 1 };
  for (const k of ['pel', 'chest', 'neck', 'head'] as const) { o[k].copy(P[k]); o[k].y += dy; }
  for (const k of ['sd', 'headDir', 'headUp', 'face', 'hipAxis', 'shAxis'] as const) o[k].copy(P[k]);
  for (let s = 0; s < 2; s++) for (const k of ['sh', 'el', 'ha', 'tip', 'hip', 'kn', 'an', 'to'] as const) {
    o.side[s][k].copy(P.side[s][k]); o.side[s][k].y += dy;
  }
  o.rolls = P.rolls;
  o.part = P.part;
  o.arms = P.arms;
  o.sweep = P.sweep;
  return o;
}

export class HDRig {
  /** Skinning matrices, 16 numbers per bone in the order of BONES, as three.js keeps them. */
  readonly mats = new Float32Array(NB * 16);
  /** Each bone's turn from the bind pose. */
  readonly q = Array.from({ length: NB }, () => new T.Quaternion());
  /** Each upper arm's spin now (R, L; radians about its line as built, SPIN). */
  readonly spin = [0, 0];
  /** Where each bone's pivot is now, and where it was in the bind pose. */
  private o = Array.from({ length: NB }, () => new T.Vector3());
  private o0 = Array.from({ length: NB }, () => new T.Vector3());
  private chains: Chain[] = [];
  private squeeze: number[] = [];                // per bone: the knee and elbow helpers' squeeze across the limb
  private squeezeAxis: T.Vector3[] = [];
  private core = { pelvis: idx('pelvis'), spine: idx('spine'), chest: idx('chest'), neck: idx('neck'), head: idx('head') };
  private ends = Object.entries(TS.ends).map(([k, e]) => ({ b1: idx('tail' + k + '1'), b2: idx('tail' + k + '2'), top: new T.Vector3().fromArray(e.top),
    len1: e.len1, len2: e.len - e.len1 + 0.04, at: new T.Vector3(), d1: new T.Vector3(), d2: new T.Vector3() }));
  private eyes = ['eyeR', 'eyeL'].map(k => ({ b: idx(k), c0: new T.Vector3().fromArray(EYES[k]) }));
  private eyeBones = this.eyes.map(e => e.b);
  /** The point under the chin the head grows from, in the bind pose. */
  private root0 = at('head').add(new T.Vector3(0, HEAD_ROOT.up, HEAD_ROOT.fwd));
  /** Each toe bone, its bind pivot (the ball of the foot) and the sole's contact point under the ball, by side. */
  private toes = (['R', 'L'] as const).map(s => ({ b: idx('toe' + s), ball0: at('ba' + s),
    contact0: new T.Vector3(at('ba' + s).x, at('an' + s).y - 0.065, at('ba' + s).z) }));
  private out0 = new T.Vector3().fromArray(TS.out);
  private across0 = new T.Vector3().fromArray(TS.across);
  /** The ends' directions in the bind pose, by the same rule, so the bind pose turns nothing. */
  private d10 = hang(new T.Vector3(), DOWN, this.out0);
  private d20 = hang(new T.Vector3(), new T.Vector3().copy(this.d10).addScaledVector(DOWN, 0.6), this.out0);
  private qEnd10 = frame(new T.Quaternion(), this.d10, this.across0).invert();
  private qEnd20 = frame(new T.Quaternion(), this.d20, this.across0).invert();

  constructor() {
    const c = this.core;
    this.o0[c.pelvis].copy(at('pel')); this.o0[c.spine].copy(at('pel')); this.o0[c.chest].copy(at('chest'));
    this.o0[c.neck].copy(at('neck')); this.o0[c.head].copy(at('head'));
    for (const e of this.ends) { this.o0[e.b1].copy(e.top); this.o0[e.b2].copy(e.top).addScaledVector(this.d10, e.len1); }
    for (const e of this.eyes) this.o0[e.b].copy(e.c0);
    for (const t of this.toes) this.o0[t.b].copy(t.ball0);
    for (const [s, side] of [['R', 0], ['L', 1]] as const) {
      for (const arm of [true, false]) {
        const j: [string, string, string, string] = arm ? ['sh', 'el', 'ha', 'tip'] : ['hip', 'kn', 'an', 'to'];
        const p = j.map(k => at(k + s));
        const { u: u0, h: h0 } = builtLimb(arm, s);
        const l0 = new T.Vector3().subVectors(p[2], p[1]).normalize();
        const e0 = new T.Vector3().subVectors(p[3], p[2]).normalize();
        const names = arm ? ['upperarm', 'forearm', 'hand', 'shoulderX', 'elbowX', 'wristX'] : ['thigh', 'shin', 'foot', 'hipX', 'kneeX', 'ankleX'];
        const b = names.map(n => idx(n + s));
        const ch: Chain = { up: b[0], lo: b[1], end: b[2], hj: [b[3], b[4], b[5]], j, par: arm ? c.chest : c.pelvis, side,
          u0, l0, e0, h0, guard: arm ? 2.6 : 2.2, arm, la: p[0].distanceTo(p[1]), lb: p[1].distanceTo(p[2]) };
        for (let i = 0; i < 3; i++) { this.o0[b[i]].copy(p[i]); this.o0[b[3 + i]].copy(p[i]); }
        this.chains.push(ch);
      }
    }
  }

  /** lag: the pose a moment earlier (LAG seconds of dance), from which the sash's ends feel the hips move. */
  update(P: Pose, lag?: Pose) {
    this.dy = 0;
    this.solve(P, lag);
    // A straight leg traced with its ankle low, that the floor rule could not lift: the whole body rises instead, and
    // the other foot, if it is down, bends to stay there.
    const dy = Math.min(SOLE.lift, Math.max(this.deficit[0], this.deficit[1]));
    if (dy > 5e-4) {
      this.PS = raised(this.PS, P, dy);
      if (lag) this.LS = raised(this.LS, lag, dy);
      this.dy = dy;
      this.solve(this.PS, lag ? this.LS! : undefined);
    }
    this.write();
  }

  /** How far the body is lifted now (update), and each sole's sink the floor rule could not take out (ground). */
  private dy = 0;
  private deficit = [0, 0];
  /** The shin's length as the limb came in, before the floor rule stretched it (moveAnkle). */
  private shin0 = 0;
  private PS: Pose | null = null;
  private LS: Pose | null = null;

  private solve(P: Pose, lag?: Pose) {
    const c = this.core, q = this.q, o = this.o;
    frame(q[c.pelvis], P.sd, P.hipAxis); o[c.pelvis].copy(P.pel);
    frame(q[c.spine], P.sd, A.addVectors(P.hipAxis, P.shAxis)); o[c.spine].copy(P.pel);
    frame(q[c.chest], P.sd, P.shAxis); o[c.chest].copy(P.chest);
    this.headPose(P);
    B.crossVectors(this.hUp, this.hFace).normalize();              // the line through the ears, toward the left
    frame(q[c.neck], this.hDir, A.copy(P.shAxis).add(B)); o[c.neck].copy(P.neck);
    frame(q[c.head], this.hUp, B); o[c.head].copy(this.hPos);
    this.gaze();
    this.legsApart(P);
    for (const ch of this.chains) this.limb(ch, P);
    this.hangEnds(P, lag);
  }

  /** SHINS: each leg's share of the parting turn (radians), how much of it the bent knee takes (the shin rolling about
   *  the thigh, as the hip turns it: the foot swings out, the knee stays), and the axes of the two turns. */
  private apart = [0, 0];
  private apartBend = [0, 0];
  private apartAx = [new T.Vector3(), new T.Vector3()];
  private apartRoll = [new T.Vector3(), new T.Vector3()];
  private legsApart(P: Pose) {
    this.apart[0] = this.apart[1] = 0;
    let turn = P.part ?? partTurn(P);
    if (turn <= 1e-5 || !partSetup(P)) return;
    turn = SHINS.max * Math.tanh(turn / SHINS.max);
    for (const side of [0, 1] as const) {
      this.apart[side] = turn * PW[side];
      this.apartBend[side] = PK[side];
      this.apartAx[side].copy(PAX[side]);
      this.apartRoll[side].copy(PROLL[side]);
    }
  }

  /** Part a leg by its SHINS share: the whole leg turned out about the hip, and the shin rolled out about the thigh. */
  private spread(ch: Chain) {
    const a = this.apart[ch.side];
    if (a < 1e-5) return;
    const [p0, p1, p2, p3] = this.jp, k = this.apartBend[ch.side] * SHINS.roll;
    if (k < 1) {
      SQ.setFromAxisAngle(this.apartAx[ch.side], a * (1 - k));
      for (const p of [p1, p2, p3]) p.sub(p0).applyQuaternion(SQ).add(p0);
    }
    if (k > 0) {
      SA.subVectors(p1, p0).normalize();                     // the thigh's line as it now lies
      if (SA.dot(this.apartRoll[ch.side]) < 0) SA.negate();
      SQ.setFromAxisAngle(SA, a * k);
      for (const p of [p2, p3]) p.sub(p1).applyQuaternion(SQ).add(p1);
    }
  }

  private jp = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()];
  private hDir = new T.Vector3(); private hUp = new T.Vector3(); private hFace = new T.Vector3(); private hPos = new T.Vector3();

  /** The head as the pose has it, as far as a neck in a stand-up collar goes (NECK_BOW, NOD, TIP, UPWARD). Neck and
   *  skull are apart, as in a man: a neck that reaches forward carries a level skull with it, and one that is held
   *  back leaves the face looking where it did. */
  private headPose(P: Pose) {
    this.hDir.copy(P.headDir); this.hUp.copy(P.headUp); this.hFace.copy(P.face); this.hPos.copy(P.head);
    if (over(P.sd, this.hDir, NECK_BOW[0], NECK_BOW[1])) { this.hDir.applyQuaternion(QF); this.hPos.sub(P.neck).applyQuaternion(QF).add(P.neck); }
    const bow = NOD_NECK * Math.acos(Math.max(-1, Math.min(1, this.hDir.dot(P.sd))));
    const f = this.hUp.dot(AX.crossVectors(P.shAxis, P.sd).normalize()), w = f / Math.max(0.02, Math.sqrt(1 - Math.min(1, this.hUp.dot(P.sd) ** 2)));
    const lim = (k: number) => w > 0 ? TIP[k] + (NOD[k] + bow - TIP[k]) * w : TIP[k] + (TIP[k] - UPWARD[k]) * w;
    if (over(P.sd, this.hUp, lim(0), lim(1))) { this.hUp.applyQuaternion(QF); this.hFace.applyQuaternion(QF); }
  }

  /** How deep a ball (middle c, radius r) is inside an egg (middle m, axes ax, ay, az with half sizes), and the way
   *  out of it (into D); 0 when it is clear. */
  private eggDepth(c: T.Vector3, r: number, m: T.Vector3, ax: T.Vector3, ay: T.Vector3, az: T.Vector3, rx: number, ry: number, rz: number) {
    N.subVectors(c, m);
    const a = N.dot(ax) / (rx + r), b = N.dot(ay) / (ry + r), cc = N.dot(az) / (rz + r);
    const k = Math.sqrt(a * a + b * b + cc * cc);
    if (k >= 1) return 0;
    if (k < 1e-4) { D.copy(az); return rz + r; }
    D.copy(N).normalize();
    return N.length() * (1 / k - 1);
  }

  /** ARMS: the forearms stacked apart along the spine, the right one up and the left down (or the other way round,
   *  by the sign), half the distance each; the elbow found again at the arm's own lengths. */
  private stack(ch: Chain, P: Pose) {
    let s = P.arms ?? armsApart(P);
    if (Math.abs(s) <= 1e-5) return 0;
    const [p0, p1, p2, p3] = this.jp;
    // (faded again by this elbow's own bend as it is now: the distance read over the moments around the pose stays
    // after the arms have opened, and pushed a straightening arm's hand past its reach)
    const bend = PS2.subVectors(p0, p1).angleTo(SA.subVectors(p2, p1));
    s = ARMS.max * Math.tanh(s / ARMS.max) * smooth(ARMS.bent[1], ARMS.bent[0], bend);
    if (Math.abs(s) <= 1e-5) return 0;
    AUP.copy(P.sd).normalize().multiplyScalar((ch.side === 0 ? 0.5 : -0.5) * s);
    // (batch 28, round 18) At the collar the green fingertips hid the red knuckles.
    // Use the existing held overlap and elbow fade so the right hand eases forward
    // without driving the left into the shirt. reach() keeps the elbow on its arc.
    let tilt = 0;
    if (ch.side === 0) {
      const close = smooth(0.4, 0.29, P.side[0].ha.distanceTo(P.side[1].ha));
      // Only on a tight fold. Carrying it into the opening arms of the bow
      // hops and squat jump added up to 3.4 degrees to a single elbow step.
      const stagger = close * smooth(1.22, 0.9, bend) * smooth(0, 0.045, Math.abs(s));
      // (batch 29, round 19) The curled tips clear in depth but still cover the
      // red knuckles from the front. Let the upper wrist tip up by at most 12°
      // through the same held fold, after solving the elbow and body clearance.
      if (s > 0) tilt = 0.2 * stagger;
      const depth = 0.032 * stagger;
      // A depth gap alone still projects onto the red fingers in the front view.
      AUP.addScaledVector(P.sd, 0.022 * stagger);
      AUP.addScaledVector(P.shAxis, -0.016 * stagger);
      AUP.addScaledVector(FW.crossVectors(P.shAxis, P.sd).normalize(), depth);
    }
    p2.add(AUP); p3.add(AUP);
    this.reach(ch);
    return tilt;
  }

  /** Move a hand that reaches into the head, the hips or a thigh out of it (the dancer's hand on his brow stops at the
   *  skin, a hand on his hip rests on the cloth), and bend the elbow to reach it there. */
  private clearBody(ch: Chain, P: Pose) {
    const [, , p2, p3] = this.jp;
    // the head's frame: across (to his left), up the head, and forward where the face looks
    FW.copy(this.hFace).addScaledVector(this.hUp, -this.hFace.dot(this.hUp)).normalize();
    XS.crossVectors(this.hUp, FW);
    HC.copy(this.hPos).addScaledVector(this.hUp, grown(HEAD_EGG.up, HEAD_ROOT.up)).addScaledVector(FW, grown(HEAD_EGG.fwd, HEAD_ROOT.fwd));
    const jawC = this.jawC.copy(this.hPos).addScaledVector(this.hUp, grown(JAW_EGG.up, HEAD_ROOT.up))
      .addScaledVector(FW, grown(JAW_EGG.fwd, HEAD_ROOT.fwd));
    const K = HEAD_K;
    // the hips' frame: across, up the spine, forward
    HX.copy(P.hipAxis).addScaledVector(P.sd, -P.hipAxis.dot(P.sd)).normalize();
    HZ.crossVectors(HX, P.sd);
    PC.copy(P.pel).addScaledVector(P.sd, -HIP_EGG.down).addScaledVector(HZ, -HIP_EGG.back);
    const hipC = this.hipC.copy(PC);
    E.subVectors(p3, p2).normalize();
    this.handWas.copy(p2);
    let moved = false;
    // Each step moves the hand by the deepest overlap, along all the overlaps' pushes added up by depth: taking the
    // single deepest one's way alone, the way flipped from one keep-out to another between frames and the elbow
    // jumped 40 to 70 degrees in a frame.
    for (let it = 0; it < 8; it++) {
      let worst = 1e-4;
      this.push.set(0, 0, 0);
      const add = (need: number, dir: T.Vector3) => {
        if (need <= 1e-4) return;
        this.push.addScaledVector(dir, need);
        if (need > worst) worst = need;
      };
      for (const [u, r] of HAND_BALLS) {
        const c = this.ballC.copy(p2).addScaledVector(E, u);
        add(this.eggDepth(c, r, HC, XS, this.hUp, FW, K * HEAD_EGG.rx, K * HEAD_EGG.ry, K * HEAD_EGG.rz), D);
        add(this.eggDepth(c, r, jawC, XS, this.hUp, FW, K * JAW_EGG.rx, K * JAW_EGG.ry, K * JAW_EGG.rz), D);
        add(this.eggDepth(c, r, hipC, HX, P.sd, HZ, HIP_EGG.rx, HIP_EGG.ry, HIP_EGG.rz), D);
        for (const side of P.side) {                                    // the thighs, as round bars from hip to knee
          const J = side as unknown as Record<string, T.Vector3>;
          L.subVectors(J.kn, J.hip);
          const len = L.length();
          if (len < 1e-4) continue;
          L.divideScalar(len);
          const along = Math.max(0.12, Math.min(len, N.subVectors(c, J.hip).dot(L)));   // below the hips' egg
          N.subVectors(c, J.hip).addScaledVector(L, -along);
          const dist = N.length();
          if (dist > 1e-4) add(THIGH_R + r - dist, N.divideScalar(dist));
        }
      }
      const pl = this.push.length();
      if (worst <= 1e-4 || pl < 1e-9) break;
      this.push.multiplyScalar(worst / pl);
      p2.add(this.push); p3.add(this.push); moved = true;
    }
    if (!moved) return;
    // never far, and never out of the arm's reach (a light brush with the cloth is better than a straight arm)
    N.subVectors(p2, this.handWas);
    const far = N.length();
    if (far > CLEAR.max) p2.copy(this.handWas).addScaledVector(N, CLEAR.max / far);
    const p0 = this.jp[0];
    const was = N.subVectors(this.handWas, p0).length(), full = ch.la + ch.lb;
    const lim = Math.min(full, Math.max(CLEAR.reach * full, was));
    N.subVectors(p2, p0);
    const dl = N.length();
    // a straight arm keeps its length and swings clear from the shoulder (pushed up and in toward the shoulder by
    // the hip, it bent at the elbow for a few frames as it swung past)
    const keep = smooth(CLEAR.straight[0], CLEAR.straight[1], was / full);
    const want = Math.min(lim, dl + (was - dl) * keep);
    if (dl > 1e-6) p2.copy(p0).addScaledVector(N, want / dl);
    p3.copy(p2).add(this.tipOff);
    this.reach(ch, smooth(0, 0.03, this.handWas.distanceTo(p2)));
  }

  /** The elbow for a hand that was moved: in the plane of the shoulder, the hand and where the elbow was, at the arm's
   *  own lengths. `far` (0 to 1): how far the hand was moved; a hand hardly moved leaves the elbow on its own side. */
  private reach(ch: Chain, far = 1) {
    const [p0, p1, p2, p3] = this.jp;
    const a = ch.la, b = ch.lb;
    N.subVectors(p2, p0);
    const reach = Math.min(N.length(), a + b - 1e-4);
    if (reach < 1e-4) return;
    N.normalize();
    const along = A.subVectors(p1, p0).dot(N);
    A.addScaledVector(N, -along);
    // Off a nearly straight arm the traced elbow gives no steady way to bend, so the elbow goes where it naturally
    // does: behind the arm (below it for an arm held straight forward). The traced way counts once it is clear.
    const off = A.length();
    NAT.set(0, 0, -1).applyQuaternion(this.q[ch.par]);
    NAT.addScaledVector(N, -NAT.dot(N));
    if (NAT.lengthSq() < 0.04) NAT.set(0, -1, 0).addScaledVector(N, N.y);
    NAT.normalize();
    const k = 1 - (1 - smooth(0.012, 0.05, off)) * far;
    if (off > 1e-9) A.divideScalar(off); else A.copy(NAT);
    A.multiplyScalar(k).addScaledVector(NAT, 1 - k);
    if (A.lengthSq() < 1e-10) return;
    A.normalize();
    const ca = Math.max(-1, Math.min(1, (a * a + reach * reach - b * b) / (2 * a * reach)));
    p1.copy(p0).addScaledVector(N, a * ca).addScaledVector(A, a * Math.sqrt(1 - ca * ca));
    p2.copy(p0).addScaledVector(N, reach);
    p3.copy(p2).add(this.tipOff);                 // the hand keeps its own direction
  }

  /** FACE_HAND: tip a hand held up before the face down about the wrist, so its fingers stay below the nose. */
  /** ELBOW: open a fold tighter than an arm can make, the forearm (and the hand with it) turning about the elbow in
   *  the plane of the bend. */
  private elbowLimit() {
    const [p0, p1, p2, p3] = this.jp;
    EU.subVectors(p0, p1); EL.subVectors(p2, p1);
    const lu = EU.length(), ll = EL.length();
    if (lu < 1e-6 || ll < 1e-6) return;
    const a = Math.acos(Math.max(-1, Math.min(1, EU.dot(EL) / (lu * ll)))), { min, soft } = ELBOW;
    if (a > min + 6 * soft) return;
    const want = min + soft * Math.log1p(Math.exp((a - min) / soft));
    EN.crossVectors(EU, EL);
    const n = EN.length();
    if (n < 1e-8) return;
    EQ.setFromAxisAngle(EN.divideScalar(n), want - a);
    p2.sub(p1).applyQuaternion(EQ).add(p1);
    p3.sub(p1).applyQuaternion(EQ).add(p1);
  }

  private handOffFace(ch: Chain) {
    const [, , p2, p3] = this.jp, F = FACE_HAND, up = this.hUp;
    FH.copy(this.hFace).addScaledVector(up, -this.hFace.dot(up)).normalize();
    LAT.crossVectors(up, FH);                                      // across the face, toward his left
    VEL.subVectors(p2, this.hPos);
    const wy = VEL.dot(up), wz = VEL.dot(FH);
    const w = smooth(F.near[0], F.near[1], wz) * (1 - smooth(F.near[2], F.near[3], wz)) * smooth(F.below[0], F.below[1], wy)
      * smooth(F.across[0], F.across[1], Math.abs(VEL.dot(LAT)));
    if (w <= 0) return;
    TOE.subVectors(p3, p2);
    const len = TOE.length();
    if (len < 1e-6) return;
    TOE.divideScalar(len);
    const lim = Math.max(-0.3, Math.min(0.6, (F.top - wy) / F.len)), e = TOE.dot(up);
    if (e <= lim) return;
    // the hand's level way, leaning toward the other side of the face; then raised to the limit
    NAT.copy(TOE).addScaledVector(up, -e).addScaledVector(LAT, ch.side === 0 ? F.lean : -F.lean);
    if (NAT.lengthSq() < 1e-8) NAT.copy(LAT).multiplyScalar(ch.side === 0 ? 1 : -1);
    NAT.normalize().multiplyScalar(Math.sqrt(1 - lim * lim)).addScaledVector(up, lim);
    TOE.lerp(NAT, w).normalize();
    p3.copy(p2).addScaledVector(TOE, len);
  }

  /** The HD hands' own points, from the wrist as built (dancer.ts gives them once the mesh is in): BROW_HAND reads
   *  where the posed hand really reaches, whichever way its palm faces. */
  private handPts: (Float32Array | null)[] = [null, null];
  handAt(side: 0 | 1, pts: Float32Array) {
    const ch = this.chains.find(c => c.arm && c.side === side);
    if (!ch) return;
    const w = this.o0[ch.end], out = new Float32Array(pts.length);
    for (let i = 0; i < pts.length; i += 3) { out[i] = pts[i] - w.x; out[i + 1] = pts[i + 1] - w.y; out[i + 2] = pts[i + 2] - w.z; }
    this.handPts[side] = out;
  }

  /** BROW_HAND: how far to lift the posed hand (m, 0 when its points clear the eyes or it is not at the brow). */
  private browLift(ch: Chain) {
    const pts = this.handPts[ch.side];
    if (!pts) return 0;
    const B = BROW_HAND, up = this.hUp, q = this.q[ch.end], o = this.o[ch.end];
    FH.copy(this.hFace).addScaledVector(up, -this.hFace.dot(up)).normalize();
    LAT.crossVectors(up, FH);
    let lift = 0, sw = 0, sy = 0;
    for (let i = 0; i < pts.length; i += 3) {
      VEL.set(pts[i], pts[i + 1], pts[i + 2]).applyQuaternion(q).add(o).sub(this.hPos);
      const k = smooth(B.face + 0.015, B.face - 0.005, Math.abs(VEL.dot(LAT))) * smooth(B.front - 0.02, B.front + 0.01, VEL.dot(FH));
      if (k <= 0) continue;
      const y = VEL.dot(up);
      sw += k; sy += k * y;
      lift = Math.max(lift, (B.brow - y) * k);
    }
    if (sw < 1e-6) return 0;
    return lift * smooth(B.rise[0], B.rise[1], sy / sw);
  }

  private tipOff = new T.Vector3();
  /** The data's toe joint height for the leg being solved, as traced (before any lift of the body). */
  private toeY = 0;
  private hipC = new T.Vector3();
  private jawC = new T.Vector3();
  private ballC = new T.Vector3();
  private push = new T.Vector3();
  private handWas = new T.Vector3();

  /** Whether the pose brings its limbs' rolls along (roll.ts), the feet's too. */
  private rolled = false;

  private limb(ch: Chain, P: Pose) {
    this.rolled = !!P.rolls;
    const J = P.side[ch.side] as unknown as Record<string, T.Vector3>;
    const [p0, p1, p2, p3] = this.jp;
    p0.copy(J[ch.j[0]]); p1.copy(J[ch.j[1]]); p2.copy(J[ch.j[2]]); p3.copy(J[ch.j[3]]);
    // (the hand's own direction is read before the forearms are stacked: stack() finds the elbow again with reach(),
    // which sets the tip from tipOff, and read after it, the tip came from the arm solved before, the other hand's
    // direction a frame earlier: round 13's hand inside the chest, a different hand after every jump in time)
    if (ch.arm) {
      this.elbowLimit(); this.handOffFace(ch); this.tipOff.subVectors(p3, p2);
      const tilt = this.stack(ch, P);
      this.clearBody(ch, P);
      if (tilt) p3.addScaledVector(P.sd, tilt * this.tipOff.length());
    } else { this.spread(ch); this.ankleLimit(ch); }
    this.turn(ch, P);
    if (!ch.arm) {
      this.toeY = J.to.y - this.dy;
      this.level(ch, P); this.footFlat(ch); this.ground(ch, P);
      this.q[ch.hj[2]].slerpQuaternions(this.q[ch.lo], this.q[ch.end], 0.5);
      return;
    }
    const lift = this.browLift(ch) * (1 - (P.sweep?.[ch.side] ?? 0));
    if (lift <= 1e-4) return;
    p2.addScaledVector(this.hUp, lift); p3.addScaledVector(this.hUp, lift);
    this.reach(ch);
    this.turn(ch, P);
  }

  /** Each bone's turn for the limb's joints as they now are (jp). */
  private turn(ch: Chain, P: Pose) {
    const q = this.q, o = this.o;
    const [p0, p1, p2, p3] = this.jp;
    U.subVectors(p1, p0).normalize(); L.subVectors(p2, p1).normalize(); E.subVectors(p3, p2).normalize();
    const qp = q[ch.par], qu = q[ch.up], ql = q[ch.lo], qe = q[ch.end];
    // Swing: the shortest turn from where the parent carries the bone to where the data points it.
    A.copy(ch.u0).applyQuaternion(qp);
    QS.setFromUnitVectors(A, U);
    qu.multiplyQuaternions(QS, qp);
    QW.copy(qu);
    if (ch.arm) this.spin[ch.side] = 0;
    // Twist: turn about the bone until its hinge lies the way the whole move has it at this moment (roll.ts), or, for a
    // pose on its own, along the bend it shows.
    const R = P.rolls;
    if (R) {
      const v = R[(ch.arm ? 0 : 2) + ch.side];
      trunk(P, ch.arm, BX, BY, BZ);
      H.set(0, 0, 0).addScaledVector(BX, v.x).addScaledVector(BY, v.y).addScaledVector(BZ, v.z);
    } else H.crossVectors(U, L);
    H.addScaledVector(U, -H.dot(U));
    const s = H.length();
    if (s > 1e-5) {
      H.divideScalar(s);
      XS.copy(ch.h0).applyQuaternion(qu);
      let phi = Math.atan2(A.crossVectors(XS, H).dot(U), XS.dot(H));
      if (R) phi *= smooth(0.05, 0.25, s);
      else {
        if (Math.abs(phi) > ch.guard) {
          // A bend facing far from the joint's own way. A slight one is a joint pushed past straight (the tracing's
          // noise on a straight limb): it keeps its turn and bends back a little. A clear one is a real fold (a hand
          // behind the waist turns the whole arm in): the limb turns all the way.
          const back = phi - Math.sign(phi) * Math.PI;
          phi = back + (phi - back) * smooth(0.12, 0.3, s);
        }
        phi *= smooth(0.17, 0.5, s);
      }
      QT.setFromAxisAngle(U, phi);
      qu.premultiply(QT);
      if (ch.arm) this.spin[ch.side] = phi;
    }
    A.copy(ch.l0).applyQuaternion(qu); QS.setFromUnitVectors(A, L); ql.multiplyQuaternions(QS, qu);
    A.copy(ch.e0).applyQuaternion(ql); QS.setFromUnitVectors(A, E); qe.multiplyQuaternions(QS, ql);
    if (R && !ch.arm) {
      // (a foot: its top the way the whole move has it)
      const v = R[4 + ch.side];
      H.set(0, 0, 0).addScaledVector(BX, v.x).addScaledVector(BY, v.y).addScaledVector(BZ, v.z);
      H.addScaledVector(E, -H.dot(E));
      XS.copy(UP).applyQuaternion(qe);
      XS.addScaledVector(E, -XS.dot(E));
      const w = smooth(0.05, 0.25, H.length());
      if (w > 0) { QT.setFromAxisAngle(E, w * Math.atan2(A.crossVectors(XS, H).dot(E), XS.dot(H))); qe.premultiply(QT); }
    }
    o[ch.up].copy(p0); o[ch.lo].copy(p1); o[ch.end].copy(p2);
    // Helpers: half of each joint's turn, about the joint (at the shoulder half of the swing: SPIN).
    q[ch.hj[0]].slerpQuaternions(qp, ch.arm ? QW : qu, 0.5); o[ch.hj[0]].copy(p0);
    q[ch.hj[1]].slerpQuaternions(qu, ql, 0.5); o[ch.hj[1]].copy(p1);
    q[ch.hj[2]].slerpQuaternions(ql, qe, 0.5); o[ch.hj[2]].copy(p2);
  }

  /** The ankle bends only so far: the traced toe, a speck in the film, often lies too far forward, which would fold
   *  the boot under the shin. The angle between the shin and the foot eases into ANKLE_MIN (never a jump), the foot
   *  turning away from the shin in the plane they share. A foot with its toes on the floor keeps them there and lifts
   *  the heel instead, and the knee bends to suit, at the leg's own lengths. */
  private ankleLimit(ch: Chain) {
    const [p0, p1, p2, p3] = this.jp;
    SH.subVectors(p1, p2); FT.subVectors(p3, p2);
    const lf = FT.length(), ls = SH.length();
    if (lf < 1e-4 || ls < 1e-4) return;
    const a = Math.acos(Math.max(-1, Math.min(1, SH.dot(FT) / (lf * ls))));
    if (a > ANKLE_MIN + 4 * ANKLE_SOFT) return;
    const want = ANKLE_MIN + ANKLE_SOFT * Math.log1p(Math.exp((a - ANKLE_MIN) / ANKLE_SOFT));
    // the plane of the shin and the foot (that of the leg's bend when the foot lies along the shin)
    AX.crossVectors(SH, FT);
    if (AX.lengthSq() < 1e-10) AX.crossVectors(A.subVectors(p1, p0), SH);
    if (AX.lengthSq() < 1e-10) return;
    AX.normalize();
    const planted = smooth(0.09, 0.045, p3.y), a1 = ch.la, b1 = ch.lb;
    TOE.copy(p3);
    for (let it = 0; it < 4; it++) {
      SH.subVectors(p1, p2).normalize();
      // the foot at the wanted angle from the shin, on the side where it lies
      FT.copy(SH).applyAxisAngle(AX, want).multiplyScalar(lf);
      p3.copy(p2).add(FT);
      if (planted <= 0) break;
      // toes back where they were: the ankle moves (part of the way, by how firmly the toes are on the floor)
      p2.addScaledVector(A.subVectors(TOE, p3), planted);
      p3.copy(p2).add(FT);
      // the knee, in the plane of the hip, the ankle and where it was, at the leg's lengths
      N.subVectors(p2, p0);
      const reach = Math.min(N.length(), a1 + b1 - 1e-4);
      if (reach < 1e-4) break;
      N.normalize();
      A.subVectors(p1, p0);
      A.addScaledVector(N, -A.dot(N));
      if (A.lengthSq() < 1e-10) break;
      A.normalize();
      const ca = Math.max(-1, Math.min(1, (a1 * a1 + reach * reach - b1 * b1) / (2 * a1 * reach)));
      p1.copy(p0).addScaledVector(N, a1 * ca).addScaledVector(A, a1 * Math.sqrt(1 - ca * ca));
      p2.copy(p0).addScaledVector(N, reach);
      p3.copy(p2).add(FT);
    }
  }

  /** 1 for a foot with its sole towards the floor, 0 for one trailing behind on its instep, sole up: that one is left so
   *  (laid flat, it swung right over in one picture). A is the foot's way ahead. */
  private soleDown(ch: Chain) {
    UF.copy(UP).addScaledVector(ch.e0, -ch.e0.y).normalize().applyQuaternion(this.q[ch.end]);
    TU.copy(UP).addScaledVector(A, -UP.dot(A));
    if (TU.lengthSq() < 1e-8) return 1;
    return smooth(TOP.flip[1], TOP.flip[0], Math.acos(Math.max(-1, Math.min(1, UF.dot(TU.normalize())))));
  }

  /** On the balls of the feet: the data lifts the heel and keeps the toe joint on the floor, which would stand the
   *  stiff boot on its tip. Here the foot turns a little further down about the ankle until the ball of the foot meets
   *  the floor, and the toes bend up at the ball to lie flat on it. In the air, or with the heel down, nothing changes. */
  private footFlat(ch: Chain) {
    const q = this.q, o = this.o, t = this.toes[ch.side], qe = q[ch.end], p2 = this.jp[2];
    const toeFrom = () => o[t.b].copy(t.ball0).sub(this.o0[ch.end]).applyQuaternion(qe).add(p2);
    q[t.b].copy(qe);
    toeFrom();
    A.copy(ch.e0).applyQuaternion(qe);                                  // the foot's way ahead
    // toes on the floor, heel well up (fading out as the toes rise over a few centimetres: over one and a half, the
    // ankle came up 5 cm in one frame as the foot left the floor)
    let w = smooth(0.14, 0.04, this.toeY) * smooth(-0.24, -0.4, A.y);
    if (this.rolled && w > 0) w *= this.soleDown(ch);
    // (the foot's roll below begins higher, as it comes down to land: the traced foot falls up to 9 cm in a frame)
    const wr = smooth(TOP.from[0], TOP.from[1], this.toeY) * smooth(-0.24, -0.4, A.y);
    if (wr <= 0) return;
    // the way the foot points along the floor; a foot pointing almost straight down (high on the toes in a squat)
    // goes by the way the knee points instead, the one easing into the other as the foot steepens (no jump)
    FH.set(A.x, 0, A.z);
    const fl = FH.length(), s = smooth(0.08, 0.2, fl);
    if (fl > 1e-6) FH.divideScalar(fl);
    KH.subVectors(this.jp[1], this.jp[0]).setY(0);
    const kl = KH.length();
    if (kl > 1e-6) KH.divideScalar(kl);
    FH.multiplyScalar(s).addScaledVector(KH, 1 - s);
    if (FH.lengthSq() < 1e-6) return;
    FH.normalize();
    // the foot turned about its own line until its top faces up and the way it goes (that way's share growing as the
    // foot steepens): turn() swings it the shortest way from the shin, so a shin leaning out over it in a squat rolled it
    // 30 to 40 degrees onto its inner edge (the edge just behind the ball, which the floor rule leaves out, 7 mm under
    // the floor) and a foot pointing down along the shin had its top facing any way at all (the barrel jump landed with
    // it facing aside, the toes levelled the way the knee points 25 degrees off its line, round 16; close up, boots lay
    // on their sides with the soles showing in the lunges). The ankle rolls the foot so (inversion, eversion). (Batch 26:
    // bending the toes only about their hinge across the foot instead stood a rolled foot on the toes' edge, and the
    // landings sank.)
    UF.copy(UP).addScaledVector(ch.e0, -ch.e0.y).normalize().applyQuaternion(qe);
    TU.copy(UP).add(FH).addScaledVector(A, -(UP.dot(A) + FH.dot(A)));
    if (!this.rolled && TU.lengthSq() > 1e-8) {
      TU.normalize();
      const roll = Math.atan2(CR.crossVectors(UF, TU).dot(A), UF.dot(TU)), k = wr * smooth(TOP.flip[1], TOP.flip[0], Math.abs(roll)) * smooth(TOP.steep[0], TOP.steep[1], fl);
      if (k > 0) { QT.setFromAxisAngle(A, roll * k); qe.premultiply(QT); }
    }
    if (w <= 0) { q[t.b].copy(qe); toeFrom(); return; }
    LAT.crossVectors(FH, UP).normalize();                               // a turn about LAT lifts the toes
    // the ball (the toes' pivot), and the turn that sets it where the toes lie flat on the floor: as high over the
    // floor as it stands over the sole in the bind pose (the stiff sole under it would dig in, as a real one bends),
    // or as near as a turn of 0.6 rad gets it; less of it as the foot steepens
    BC.copy(t.ball0).sub(this.o0[ch.end]).applyQuaternion(qe);
    const rise = t.ball0.y - t.contact0.y, vh = BC.dot(FH), vy = BC.y, lp = Math.hypot(vh, vy), want = FLOOR + rise - p2.y;
    if (p2.y + vy > FLOOR + rise) {
      let turn = Math.max(-0.6, Math.asin(Math.max(-1, want / lp)) - Math.atan2(vy, vh));
      // but no steeper than ARCH.max along the line from the ankle to the ball: the HD foot is shorter from the ankle
      // to the ball than the traced one is to its toe joint, and turned until its ball met the floor it stood
      // straight up on the boot's tip in the deep squats; the floor rule (ground) sets the ball down by lowering the
      // ankle instead, the knee bending to suit (a straight leg cannot, so the limit eases off as the leg straightens)
      const jp = this.jp, reach = jp[0].distanceTo(jp[2]) / (jp[0].distanceTo(jp[1]) + jp[1].distanceTo(jp[2]));
      const top = ARCH.max + (ARCH.free - ARCH.max) * smooth(ARCH.reach[0], ARCH.reach[1], reach);
      const pitch = Math.atan2(-vy, vh), after = pitch - turn;
      const capped = top - ARCH.soft * Math.log1p(Math.exp((top - after) / ARCH.soft));
      turn = Math.min(0, Math.max(turn, pitch - capped));
      if (turn < 0) { QT.setFromAxisAngle(LAT, turn * w * s); qe.premultiply(QT); }
    }
    toeFrom();
    // the toes: level along the floor, turned the way the foot points (as far as toes bend)
    QF.setFromAxisAngle(UP, Math.atan2(FH.x, FH.z));
    const bend = qe.angleTo(QF);
    q[t.b].copy(qe).slerp(QF, w * Math.min(1, TOE_MAX / Math.max(bend, 1e-6)));
  }


  /** The bottom of each HD sole in the bind pose, with the toe bone's share of each point.
   *  (batch 28, round 18) We used to omit the 3 cm behind the ball because a rigid sole
   *  dug in there. In low lunge the actual fold sank 5.8 mm while the rig reported contact.
   *  Use the mesh's own skin weights for both the ground rule and the shade. */
  private solePts: (Float32Array | null)[] = [null, null];
  soleAt(side: 0 | 1, pos: Float32Array, skin: Uint8Array, wt: Float32Array, start: number, end: number) {
    const toe = this.toes[side].b, out: number[] = [];
    let lo = Infinity;
    for (let i = start; i < end; i++) lo = Math.min(lo, pos[3 * i + 1]);
    for (let i = start; i < end; i++) if (pos[3 * i + 1] < lo + 0.008) {
      let w = 0;
      for (let j = 4 * i; j < 4 * i + 4; j++) if (skin[j] === toe) w += wt[j];
      out.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2], w);
    }
    this.solePts[side] = new Float32Array(out);
  }

  /** The lowest point of the posed sole (m above the floor's zero). */
  private lowest(ch: Chain) {
    const pts = this.solePts[ch.side]!, t = this.toes[ch.side], qe = this.q[ch.end], qt = this.q[t.b];
    const oe = this.o[ch.end], oe0 = this.o0[ch.end], ot = this.o[t.b], w = this.soleW;
    let lo = Infinity;
    for (let i = 0, j = 0; i < pts.length; i += 4, j += 3) {
      D.set(pts[i], pts[i + 1], pts[i + 2]);
      const share = pts[i + 3];
      if (share >= 1) D.sub(t.ball0).applyQuaternion(qt).add(ot);
      else {
        if (share > 0) BC.copy(D).sub(t.ball0).applyQuaternion(qt).add(ot);
        D.sub(oe0).applyQuaternion(qe).add(oe);
        if (share > 0) D.lerp(BC, share);
      }
      if (D.y < lo) lo = D.y;
      if (j + 2 < w.length) { w[j] = D.x; w[j + 1] = D.y; w[j + 2] = D.z; }
    }
    return lo;
  }
  /** The posed sole points of the last lowest() (x, y, z). */
  private soleW = new Float32Array(0);

  /** Where foot `side` meets the floor now, for the shade under it (dancer.ts): the middle of the sole points nearest
   *  the floor (x, z), the way the foot points along the floor (dx, dz), how long that patch is along it, and how high
   *  the sole's lowest point is over the floor (h). */
  contact(side: 0 | 1, out: { x: number; z: number; dx: number; dz: number; len: number; h: number }) {
    const ch = this.chains.find(c => !c.arm && c.side === side), pts = this.solePts[side];
    out.h = Infinity;
    if (!ch || !pts) return out;
    const n = pts.length / 4;
    if (this.soleW.length < n * 3) this.soleW = new Float32Array(Math.max(this.soleW.length, n * 3));
    const lo = this.lowest(ch), w = this.soleW;
    A.copy(ch.e0).applyQuaternion(this.q[ch.end]); A.y = 0;
    if (A.lengthSq() < 1e-8) A.set(0, 0, 1); else A.normalize();
    // (batch 29, round 19) A high toe tip used to pull the darkest part
    // away from the bearing surface. Weight the first few mm most heavily.
    let sw = 0, sx = 0, sz = 0;
    for (let j = 0; j < n * 3; j += 3) { const k = Math.exp(-(w[j + 1] - lo) / 0.005); sw += k; sx += k * w[j]; sz += k * w[j + 2]; }
    const cx = sx / sw, cz = sz / sw;
    let v = 0;
    for (let j = 0; j < n * 3; j += 3) { const k = Math.exp(-(w[j + 1] - lo) / 0.005), u = (w[j] - cx) * A.x + (w[j + 2] - cz) * A.z; v += k * u * u; }
    out.x = cx; out.z = cz; out.dx = A.x; out.dz = A.z; out.len = Math.sqrt(v / sw) * 3.4; out.h = lo - FLOOR;
    return out;
  }

  /** A foot the data has flat on the floor (the ankle and the toe joint both at standing height) stands level: its
   *  sole flat, turned only the way it points. The traced foot, a few pixels in the film, tips a few degrees either
   *  way, enough to sink the toe cap or lift the heel of the longer boot. */
  private level(ch: Chain, P: Pose) {
    const J = P.side[ch.side];
    let w = smooth(SOLE.flatAn[0], SOLE.flatAn[1], J.an.y - this.dy) * smooth(SOLE.flatTo[0], SOLE.flatTo[1], this.toeY);
    if (w <= 0) return;
    const qe = this.q[ch.end];
    A.copy(ch.e0).applyQuaternion(qe);
    if (A.x * A.x + A.z * A.z < 1e-6) return;
    if (this.rolled && (w *= this.soleDown(ch)) <= 0) return;
    QF.setFromAxisAngle(UP, Math.atan2(A.x, A.z));
    // no further than the ankle bends (ANKLE_MIN between the shin and the foot): a shin leaning far over a flat foot
    // keeps the heel up as ankleLimit left it
    SH.subVectors(this.jp[1], this.jp[2]).normalize();
    const c = Math.cos(ANKLE_MIN), ok = (k: number) => FT.copy(ch.e0).applyQuaternion(QE.copy(qe).slerp(QF, k)).dot(SH) <= c;
    let k = w;
    if (!ok(k)) {
      let lo = 0;
      for (let i = 0; i < 7; i++) { const m = (lo + k) / 2; if (ok(m)) lo = m; else k = m; }
      k = lo;
    }
    qe.slerp(QF, k);
  }

  /** Lift (d > 0) or lower the ankle by about d, the foot with it. A bent leg bends more or less at the knee, in the
   *  plane of its bend; a leg near straight keeps its length and turns about the hip instead (a knee near straight
   *  swings far for a little change of length). A straight leg that still has to reach down stretches at the ankle,
   *  the knee staying put, to `shin0` + SOLE.stretch at most (the boot's shaft takes it). The lengths are the limb's own
   *  as it stands, so a move of nothing changes nothing. */
  private moveAnkle(ch: Chain, d: number) {
    const [p0, p1, p2, p3] = this.jp;
    const a = p0.distanceTo(p1), b = p1.distanceTo(p2);
    N.subVectors(p2, p0);
    const r0 = N.length();
    if (r0 < 1e-4 || a < 1e-4 || b < 1e-4) return;
    const goal = p2.y + d;
    N.y += d;
    const rT = N.length(), str = r0 / (a + b), keep = smooth(SOLE.straight[0], SOLE.straight[1], str);
    const reach = Math.min(a + b - 1e-6, rT < r0 ? rT + (r0 - rT) * keep : r0 + (Math.min(rT, a + b) - r0) * (1 - keep));
    N.normalize();
    A.subVectors(p1, p0);
    A.addScaledVector(N, -A.dot(N));
    FT.subVectors(p3, p2);
    if (A.lengthSq() < 1e-12) { p1.copy(p0).addScaledVector(N, a); p2.copy(p0).addScaledVector(N, reach); }
    else {
      A.normalize();
      const ca = Math.max(-1, Math.min(1, (a * a + reach * reach - b * b) / (2 * a * reach)));
      p1.copy(p0).addScaledVector(N, a * ca).addScaledVector(A, a * Math.sqrt(1 - ca * ca));
      p2.copy(p0).addScaledVector(N, reach);
    }
    // still too high, on a leg near straight: stretch down the shin
    const short = p2.y - goal;
    if (short > 0 && str > SOLE.reach[0]) {
      SH.subVectors(p2, p1);
      const len = SH.length();
      SH.divideScalar(len);
      if (SH.y < -0.5) {
        const k = Math.min(short / -SH.y, Math.max(0, this.shin0 + SOLE.stretch - len)) * smooth(SOLE.reach[0], SOLE.reach[1], str);
        p2.addScaledVector(SH, k);
      }
    }
    p3.copy(p2).add(FT);
  }

  /** The floor: the HD boot is longer and has a heel, so on the data's joints its sole would sink (a heel planted in
   *  a kick went 6 cm under) or float (a squat on the balls of the feet stood 4 cm up). No part of a sole goes below
   *  the floor, and near it the sole keeps the traced sole's height over the floor (from the toe joint and the ankle,
   *  SOLE.toeH and anH over it when down): on the floor when the data has it down, rising as the data lifts it (so a
   *  push-off lets go as fast as the traced foot rises, no faster), and left alone higher up (SOLE.follow). */
  private ground(ch: Chain, P: Pose) {
    this.deficit[ch.side] = 0;
    if (!this.solePts[ch.side]) return;
    const J = P.side[ch.side], q = this.q, t = this.toes[ch.side];
    const low = Math.max(0, Math.min(this.toeY - SOLE.toeH, J.an.y - this.dy - SOLE.anH));
    this.shin0 = this.jp[1].distanceTo(this.jp[2]);
    const w = smooth(SOLE.follow[0], SOLE.follow[1], low);
    for (let it = 0; it < 3; it++) {
      const lo = this.lowest(ch), d = Math.max(FLOOR - lo, w * (FLOOR + low - lo));
      if (Math.abs(d) < 2e-4) break;
      // the foot and toes move up or down as they are, turned as they were
      QE.copy(q[ch.end]); QB.copy(q[t.b]);
      this.moveAnkle(ch, d);
      this.turn(ch, P);
      q[ch.end].copy(QE); q[t.b].copy(QB);
      this.o[t.b].copy(t.ball0).sub(this.o0[ch.end]).applyQuaternion(QE).add(this.jp[2]);
    }
    this.deficit[ch.side] = Math.max(0, FLOOR - this.lowest(ch));
  }

  /** Where eye i (0 his right, 1 his left) is now, and the way it looks. */
  eye(i: number, centre: T.Vector3, gaze: T.Vector3) {
    const e = this.eyes[i];
    centre.copy(this.o[e.b]);
    gaze.set(0, 0, 1).applyQuaternion(this.q[e.b]);
  }

  /** The head's turn from the bind pose, for pose P put on last (update). */
  headTurn(out: T.Quaternion) { return out.copy(this.q[this.core.head]); }

  /** A point the eyes turn toward while it is in front of him (the camera), or null. */
  gazeAt: T.Vector3 | null = null;

  private gaze() {
    const q = this.q, o = this.o, h = this.core.head, qh = q[h];
    const pitch = Math.asin(Math.max(-1, Math.min(1, FW.set(0, 0, 1).applyQuaternion(qh).y)));     // + when the head tips up
    const turn = Math.max(-GAZE.up, Math.min(GAZE.down, pitch * GAZE.share));                    // + turns the eyes down
    QI.copy(qh).invert();
    let aim: T.Vector3 | null = null;
    if (this.gazeAt) {
      GH.copy(o[h]);                                                  // the camera's way from the head, GAZE.near off at least
      GW.subVectors(this.gazeAt, GH);
      const dist = GW.length();
      aim = GW.multiplyScalar(dist > 1e-6 ? Math.max(1, GAZE.near / dist) : 1).add(GH);
    }
    for (const e of this.eyes) {
      o[e.b].copy(e.c0).sub(this.root0).multiplyScalar(HEAD_K).add(this.root0).sub(this.o0[h]).applyQuaternion(qh).add(o[h]);
      let yaw = 0, tilt = turn;
      if (aim) {
        GT.subVectors(aim, o[e.b]).applyQuaternion(QI);                     // the way to it, in the head's frame
        const n = GT.length();
        if (n > 1e-6) {
          const u = Math.min(1, Math.max(0, (GT.z / n - GAZE.look[0]) / (GAZE.look[1] - GAZE.look[0]))), k = u * u * (3 - 2 * u);
          yaw = k * Math.max(-GAZE.side, Math.min(GAZE.side, Math.atan2(GT.x, GT.z)));
          const down = Math.max(-GAZE.up, Math.min(GAZE.down, Math.atan2(-GT.y, Math.hypot(GT.x, GT.z))));
          tilt = turn + k * (down - turn);
        }
      }
      QT.setFromAxisAngle(XA, tilt - GAZE.restUp);
      QY.setFromAxisAngle(YA, yaw);
      q[e.b].multiplyQuaternions(qh, QY).multiply(QT);
    }
  }

  /** How far the left trouser leg's loose cloth hangs back now (dancer.ts FLOW), set before update. */
  readonly thighHang = new T.Vector3();

  /** Moves point p out of the left trouser leg, away from the thigh's line and toward the knot's side. */
  private offThigh(p: T.Vector3, P: Pose) {
    const L = P.side[1];
    A.subVectors(L.kn, L.hip);
    const len = A.length();
    B.subVectors(p, L.hip);
    const u = B.dot(A) / (len * len);
    if (u > 1.15) return false;
    B.addScaledVector(A, -Math.max(0, u));
    const d = B.length();
    A.divideScalar(len);
    C.copy(NM).addScaledVector(A, -NM.dot(A)).multiplyScalar(THIGH_OUT.lean).addScaledVector(B, 1 / Math.max(d, 0.02)).normalize();
    const r = THIGH_OUT.r[0] + (THIGH_OUT.r[1] - THIGH_OUT.r[0]) * Math.min(1, Math.max(0, u)) + Math.max(0, C.dot(this.thighHang));
    const by = (r - d) * (1 - smooth(1, 1.15, u));
    if (by <= 0) return false;
    p.addScaledVector(C, by);
    return true;
  }

  private hangEnds(P: Pose, lag?: Pose) {
    const q = this.q, o = this.o, qp = q[this.core.pelvis], p0 = this.o0[this.core.pelvis];
    NM.copy(this.out0).applyQuaternion(qp);
    AC.copy(this.across0).applyQuaternion(qp);
    if (lag) frame(QL, lag.sd, lag.hipAxis);
    for (const e of this.ends) {
      e.at.copy(e.top).sub(p0).applyQuaternion(qp).add(P.pel);          // the knot is tied to the hips
      // Moving through the air, an end trails behind its knot, the more the faster (about 40 degrees at 3 m/s):
      // the knot's speed comes from where the hips were a moment ago.
      VEL.set(0, 0, 0);
      if (lag) {
        VEL.copy(e.top).sub(p0).applyQuaternion(QL).add(lag.pel);
        VEL.subVectors(e.at, VEL).divideScalar(LAG);
        ease(VEL);
      }
      trail(e.d1, VEL, NM, AC);
      hang(e.d2, G.copy(e.d1).addScaledVector(DOWN, 0.6).addScaledVector(VEL, -SWING.k2), NM, AC);
      // An end that would hang inside the left thigh, raised or stretched out under it, lies on the cloth instead.
      G.copy(e.at).addScaledVector(e.d1, e.len1);
      if (this.offThigh(G, P)) e.d1.subVectors(G, e.at).normalize();
      G.copy(e.at).addScaledVector(e.d1, e.len1);
      VEL.copy(G).addScaledVector(e.d2, e.len2);
      if (this.offThigh(VEL, P)) e.d2.subVectors(VEL, G).normalize();
      q[e.b1].multiplyQuaternions(frame(Q0, e.d1, AC), this.qEnd10); o[e.b1].copy(e.at);
      q[e.b2].multiplyQuaternions(frame(Q0, e.d2, AC), this.qEnd20); o[e.b2].copy(e.at).addScaledVector(e.d1, e.len1);
    }
  }

  /** The upper arm's direction (side 0 his right, 1 his left) in the chest's bind frame, as the shape fixes list
   *  them (hd/blender/fix.py, posefix.ts). */
  /** How far the upper arm is turned about its own line, in the chest's frame (radians, about its bind direction):
   *  its turn past the shortest swing from the bind direction to where it points now. For the shirt fixes. */
  armTwist(side: number) {
    const ch = this.chains.find(c => c.arm && c.side === side)!;
    QS.copy(this.q[this.core.chest]).invert().multiply(this.q[ch.up]);
    A.copy(ch.u0).applyQuaternion(QS);
    QT.setFromUnitVectors(ch.u0, A).invert().multiply(QS);
    return 2 * Math.atan2(QT.x * ch.u0.x + QT.y * ch.u0.y + QT.z * ch.u0.z, QT.w);
  }

  armDir(side: number, out: T.Vector3) {
    const ch = this.chains.find(c => c.arm && c.side === side)!;
    out.subVectors(this.o[ch.lo], this.o[ch.up]).normalize();
    return out.applyQuaternion(QS.copy(this.q[this.core.chest]).invert());
  }

  /** As armTwist and armDir, for the thighs in the pelvis's frame (the trousers' shape fixes round the hips). */
  legTwist(side: number) {
    const ch = this.chains.find(c => !c.arm && c.side === side)!;
    QS.copy(this.q[this.core.pelvis]).invert().multiply(this.q[ch.up]);
    A.copy(ch.u0).applyQuaternion(QS);
    QT.setFromUnitVectors(ch.u0, A).invert().multiply(QS);
    return 2 * Math.atan2(QT.x * ch.u0.x + QT.y * ch.u0.y + QT.z * ch.u0.z, QT.w);
  }

  legDir(side: number, out: T.Vector3) {
    const ch = this.chains.find(c => !c.arm && c.side === side)!;
    out.subVectors(this.o[ch.lo], this.o[ch.up]).normalize();
    return out.applyQuaternion(QS.copy(this.q[this.core.pelvis]).invert());
  }

  /** Skinning matrix of each bone: turn about its bind pivot, then carry the pivot to where it is now. */
  private write() {
    const m = this.mats, h = this.core.head, eb = this.eyeBones;
    // each knee's and elbow's helper squeezed across the limb's line as it folds (SQUEEZE)
    for (const ch of this.chains) {
      A.copy(ch.u0).applyQuaternion(this.q[ch.up]); B.copy(ch.l0).applyQuaternion(this.q[ch.lo]);
      this.squeeze[ch.hj[1]] = 1 - (ch.arm ? SQUEEZE.arm : SQUEEZE.leg) * smooth(SQUEEZE.bend[0], SQUEEZE.bend[1], A.angleTo(B));
      this.squeezeAxis[ch.hj[1]] = ch.l0;
    }
    for (let b = 0; b < NB; b++) {
      M3.makeRotationFromQuaternion(this.q[b]);
      const sq = this.squeeze[b];
      if (sq !== undefined && sq < 0.9999) {
        // the scale across the bind pose's limb line: I - (1 - sq) (I - a a^T)
        SV.copy(this.squeezeAxis[b]);
        const k = 1 - sq, ax = SV.x, ay = SV.y, az = SV.z;
        SM.set(1 - k * (1 - ax * ax), k * ax * ay, k * ax * az, 0,
          k * ay * ax, 1 - k * (1 - ay * ay), k * ay * az, 0,
          k * az * ax, k * az * ay, 1 - k * (1 - az * az), 0, 0, 0, 0, 1);
        M3.multiply(SM);
      }
      const e = M3.elements;
      A.copy(this.o0[b]);
      if (b === h || b === eb[0] || b === eb[1]) {
        // the head and the eyes, HEAD_K bigger about the point under the chin (root0) as the head is drawn
        for (const k of LINEAR) e[k] *= HEAD_K;
        if (b === h) A.addScaledVector(this.root0, HEAD_K - 1); else A.multiplyScalar(HEAD_K);
      }
      if (sq !== undefined && sq < 0.9999) A.applyMatrix4(M3); else A.applyQuaternion(this.q[b]);
      e[12] = this.o[b].x - A.x; e[13] = this.o[b].y - A.y; e[14] = this.o[b].z - A.z;
      for (let k = 0; k < 16; k++) m[b * 16 + k] = e[k];
    }
  }
}
