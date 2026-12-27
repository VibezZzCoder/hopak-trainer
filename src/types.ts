// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import type { Vector3 } from 'three';

export type V3 = number[];

export interface SideTrack { upper: V3[]; fore: V3[]; hand: V3[]; thigh: V3[]; shin: V3[]; foot: V3[] }

/** The lengths of a body, in metres: limbs, how far up the spine chest and neck are, half the width of hips and shoulders. */
export interface Body { thigh: number; shin: number; foot: number; upper: number; fore: number; hand: number; chest: number; spine: number; head: number;
  hipHalf: number; hipDrop: number; shHalf: number; shDrop: number; toeH: number }

/** One captured move, as written by capture/solve.py. Directions are unit vectors in a fixed room:
 *  x to the viewer's right, y up, z toward the film camera. Lengths are in mannequin metres. */
export interface MoveData {
  /** Who made the data. */
  credit?: string;
  id: string;
  fps: number;
  frames: number;
  /** How far the head direction is pulled toward the spine, 0 to 1. Half when absent (steadies a tracked head). */
  headBlend?: number;
  source: { t0: number; t1: number };
  pose: { root: V3[]; hipAxis: V3[]; spine: V3[]; shAxis: V3[]; head: V3[]; face: V3[]; r: SideTrack; l: SideTrack };
  contact: { l: number[]; r: number[] };
  /** For a dancer with other lengths than his (the women). */
  body?: Body;
  /** For a dance whose end is its start: it goes round and round, about this place on the floor (x, z). */
  round?: [number, number];
  film: { focal_px: number; width: number; height: number; pos: V3[]; tilt: number[]; pan: number[]; zoom?: number[] };
}

export interface LoopDef { id: string; label: string; t0: number; t1: number; inPlace: boolean }
export interface KeyPos { t: number; label: string }

export interface Move {
  id: string;
  number: number;
  /** A group step, danced by several men at once, is shown by its tag (G1 to G6), not its number. */
  tag?: string;
  name: string;
  uk: string;
  translit: string;
  /** What the move is, in one short sentence: shown first under "About this move". */
  gist: string;
  summary: string;
  /** How the move was captured from the film, in a sentence or two. Shown to the user. */
  method: string;
  /** Set for a move the film does not show clearly enough to trace: what is guessed, in a sentence or two.
   *  The viewer then marks the move "Estimate" and shows this text when the mark is tapped. */
  estimate?: string;
  /** For a move that is partly estimated: the stretch, in move time, that was traced from the film. The title's
   *  medley may dance a loop that lies inside it. */
  traced?: { t0: number; t1: number };
  data: MoveData;
  duration: number;
  loops: LoopDef[];
  keys: KeyPos[];
  /** Where the beats fall, in seconds from its start, for a move that is not in beats.json (the women's steps). */
  beats?: { beats: number[]; bpm: number; even?: boolean };
}

export interface SideJoints { sh: Vector3; el: Vector3; ha: Vector3; tip: Vector3; hip: Vector3; kn: Vector3; an: Vector3; to: Vector3 }

/** Joint positions and body axes for one instant, ready to be put on the mannequin. */
export interface Pose {
  pel: Vector3; sd: Vector3; chest: Vector3; neck: Vector3; head: Vector3; headDir: Vector3; face: Vector3;
  /** Up through the skull, square to the face; headDir is the neck's own way, which reaches forward under it. */
  headUp: Vector3;
  hipAxis: Vector3; shAxis: Vector3;
  side: [SideJoints, SideJoints];          // [dancer's right, dancer's left]
  /** The dancer's own lengths, where they are not his. */
  body?: Body;
  camPos: Vector3; camTilt: number; camPan: number; camZoom: number;
  /** HD look only: how the arms, legs and feet are turned about their own lines, read from the whole move (src/hd/roll.ts, src/main.ts rollAt). */
  rolls?: Vector3[];
  /** HD look only: how far the legs part so the boots never pass through each other (src/hd/rig.ts partTurn, read over a moment in src/main.ts partAt). */
  part?: number;
  /** HD look only: how far the forearms are stacked apart so they never pass through each other (src/hd/rig.ts armsApart, read over a moment in src/main.ts armsAt). */
  arms?: number;
  /** HD look only: how far each hand (his right first) is only sweeping past, 0 where it is held still (src/hd/rig.ts handSweeps, read over a moment in src/main.ts sweepAt). */
  sweep?: [number, number];
}
