// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// Her steps: twelve steps of the women's part of the hopak, for the women's own list. What each is called, its parts and its
// key poses are written here; how she moves (her joints, and the bones that carry her clothes) comes in a file of its own for
// each woman (fort/tools/pack_steps.py), fetched when the list is first opened.
import type { Pack } from './pack';
import type { Body, KeyPos, LoopDef, Move, MoveData, SideTrack, V3 } from '../types';

export type Who = 'zlata' | 'kalyna';
export const WOMEN: { id: Who; name: string }[] = [{ id: 'zlata', name: 'Zlata' }, { id: 'kalyna', name: 'Kalyna' }];
/** Her steps are danced at the tempo of the duet film. */
export const HER_BPM = 122.03, BEAT = 59 / 4 / 30;

/** A caption, and the beat it falls on; two where the women do it differently (Zlata's, then Kalyna's). */
type Key = [number, string] | [number, string, string];
/** A part to practise: its name, its first beat and its last, and whether it goes straight on (it ends as it began). */
type Part = [string, string, number, number, boolean?];
interface Step { id: string; name: string; uk?: string; translit?: string; beats: number; gist: string; summary: string; parts: Part[]; keys: Key[];
  /** Kalyna dances it the other way round: left and right change places in her captions. */
  swapped?: boolean }

export const STEPS: Step[] = [
  { id: 'walk', name: 'Ribbon walk', beats: 16,
    gist: 'A slow, proud walk round a circle, one long step to a beat, the ribbon ends held in both hands.',
    summary: 'She walks once round a circle in sixteen beats, to her left. Every step lands on the heel with the toes up, rolls through the foot and leaves from the pointed toes, so she seems to float. One foot is always on the floor. Zlata lifts her arms in turn like two wings; Kalyna opens both and raises them to a crown.',
    parts: [['all', 'Whole circle', 0, 16], ['four', 'Four steps', 0, 4]],
    keys: [[0, 'Left foot lands on the heel, toes up'], [1, 'Right foot lands on the heel'], [2, 'Left foot again: one step to a beat'], [4, 'Right arm high, left arm low', 'Both arms up in a crown'],
      [6, 'The arms change over', 'The arms open out again'], [8, 'Half way round'], [10, 'Heel first, then roll onto the toes'], [12, 'Right arm high, left arm low', 'Both arms up in a crown'], [14, 'The arms change over', 'The arms open out again'], [16, 'Back where she began']] },
  { id: 'run', name: 'Light run', uk: 'Бігунець', translit: 'bihunets', beats: 16,
    gist: 'A light running step round a circle, two steps to a beat, high on the balls of the feet.',
    summary: 'She runs once round a circle in sixteen beats, to her left, two quick steps to every beat. She stays on the balls of her feet and barely touches the floor, the heels flicking up behind. Zlata tosses her arms over every two beats, one high and one long to the side; Kalyna holds both arms wide like a wing.',
    parts: [['all', 'Whole circle', 0, 16], ['four', 'Four beats', 0, 4]],
    keys: [[0, 'Left foot down, right heel flicks up behind'], [0.5, 'Right foot down on the half beat'], [2, 'Right arm high, left arm out', 'Arms wide, like a wing'], [4, 'The arms toss over', 'The wing tips the other way'], [8, 'Half way round'], [12, 'Stay high on the balls of the feet'], [16, 'Back where she began']] },
  { id: 'cross', name: 'Side cross-step', uk: 'Доріжка', translit: 'dorizhka', beats: 16,
    gist: 'Quick steps to the side: fall softly onto one foot, cross the other behind it.',
    summary: 'Eight beats to her left, then eight back to her right. On each beat she falls softly onto the foot on the side she is going to; on the half beat the other foot crosses behind it, on the ball. The body dips and rises a little with every step and the head stays level. Zlata keeps the hand behind her on the hip; Kalyna carries it high.',
    parts: [['all', 'Both ways', 0, 16], ['left', 'To her left', 0, 8], ['right', 'To her right', 8, 16], ['two', 'Two steps', 1, 3]],
    keys: [[0, 'Fall onto the left foot'], [0.5, 'Right foot crosses behind, on the ball'], [1, 'Left foot out to the side'], [1.5, 'Right foot behind again'], [4, 'Down on the beat, up on the half beat'], [7.5, 'The last crossing to the left'], [8, 'Change: fall onto the right foot'], [8.5, 'Left foot crosses behind'],
      [9, 'Right foot out to the side'], [12, 'Small, soft and quick'], [15.5, 'The last crossing to the right'], [16, 'Change back to the left']] },
  { id: 'stamps', name: 'Stamps and pose', uk: 'Притупи', translit: 'prytupy', beats: 8,
    gist: 'Three stamps, right, left, right, then a proud pose held to the end of the phrase.',
    summary: 'The right foot stamps on the first beat, the left on the half beat after it, the right again on the second, and the hands land on the hips. Then she lifts her head and holds the pose with a slow breath. Zlata raises her right arm; Kalyna keeps both hands on her hips.',
    parts: [['all', 'Whole step', 0, 8], ['stamps', 'The three stamps', 0.4, 2.6]],
    keys: [[0.5, 'Right knee up, ready'], [1, 'Stamp right'], [1.5, 'Stamp left'], [2, 'Stamp right, the hands go to the hips'], [3, 'The head turns, the chest lifts'], [4, 'Right arm up: hold it', 'Hands on the hips: hold it'], [6, 'Breathe, chin up'], [7.5, 'The weight goes to the right foot'], [8, 'Ready to stamp again']] },
  { id: 'heel_toe', name: 'Heel and toe', uk: 'Вихилясник', translit: 'vykhyliasnyk', beats: 8,
    gist: 'Hop and touch the toe with the knee turned in, hop and dig the heel with the leg swung open, then three stamps.',
    summary: 'With a hop she touches the right toe far out at the side, knee and heel turned in, and bends over it. With another hop the leg swings open, the heel digs in with the toes up, and she throws her shoulders back. Three quick stamps finish it, then all of it to the left. Zlata flings one arm high with the heel; Kalyna opens both arms in a long slant.',
    parts: [['all', 'Both sides', 0, 8], ['right', 'Right foot', 0, 4, true], ['left', 'Left foot', 4, 8, true]],
    keys: [[0, 'Hop: right toe out, knee turned in'], [1, 'Hop: right heel out, toes up, lean back'], [2, 'Stamp right'], [2.5, 'Stamp left'], [3, 'Stamp right'], [4, 'Hop: left toe out, knee turned in'], [5, 'Hop: left heel out, toes up, lean back'], [6, 'Stamp left'], [6.5, 'Stamp right'], [7, 'Stamp left'], [8, 'Right toe again']] },
  { id: 'fence', name: 'Little fence', uk: 'Тинок', translit: 'tynok', beats: 8,
    gist: 'Small, sharp crossing steps on the balls of the feet, two to a beat, as if weaving a low fence.',
    summary: 'A little leap to the left onto the left foot, then the right foot crosses in front, a step to the side, and the right foot crosses behind. The same back to the right. The steps are quick and small, the knees soft and the hips quiet; the arms sweep over each time she changes direction.',
    parts: [['all', 'Twice each way', 0, 8], ['once', 'Once each way', 0, 4, true]],
    keys: [[0, 'Small leap onto the left foot'], [0.5, 'Right foot crosses in front'], [1, 'Left foot to the side'], [1.5, 'Right foot crosses behind'], [2, 'Small leap onto the right foot'], [2.5, 'Left foot crosses in front'], [3, 'Right foot to the side'], [3.5, 'Left foot crosses behind'], [4, 'Leap left again, the arms sweep over'],
      [5.5, 'Cross behind, high on the toes'], [6, 'Leap right, the arms sweep over'], [7.5, 'Cross behind, high on the toes'], [8, 'And left again']] },
  { id: 'ribbon_turn', name: 'Ribbon turn', beats: 8,
    gist: 'A slow turn on the spot, once round in eight small steps, the ribbons held wide.',
    summary: 'She turns once round to her left, one small step to a beat, holding the ends of her ribbons. The arms begin wide and rise to their highest half way round, then sink again. The back stays tall and the turn never stops.',
    parts: [['all', 'Whole turn', 0, 8], ['half', 'First half', 0, 4]],
    keys: [[0, 'Facing front, ribbons wide'], [1, 'Small step with the right foot'], [2, 'A quarter round: step left'], [3, 'The arms rise'], [4, 'Back to the front, arms at their highest'], [6, 'Three quarters round, the arms sink'], [8, 'Facing front again']] },
  { id: 'spin', name: 'Spin on the spot', uk: 'Оберти на місці', translit: 'oberty na mistsi', beats: 16,
    gist: 'Wind up, five turns on the spot, one in two beats, then stop facing the front.',
    summary: 'She winds up to her right, then spins to her left on the spot, one turn in two beats, with small quick steps under her. The arms and the skirt open wide. On the last turn she slows, stamps and stops, facing the front. Keep the back straight and look for the front on every turn.',
    parts: [['all', 'Whole spin', 0, 16], ['in', 'Winding up', 0, 4], ['round', 'One turn', 4, 6, true], ['out', 'Stopping', 12, 16]],
    keys: [[1, 'Wind up to the right'], [2, 'Push off to the left'], [4, 'Front: the arms are wide'], [5, 'Back to the front, quick small steps'], [6, 'Front: one turn in two beats'], [8, 'Front: look for it on every turn'], [10, 'Front: the back stays straight'], [12, 'Front: the last turn begins'], [14, 'Slow down, facing front'], [15, 'Stamp and stop'], [16, 'Ready again']] },
  { id: 'turns', name: 'Travelling turns', uk: 'Оберти з просуванням', translit: 'oberty z prosuvanniam', beats: 16,
    gist: 'Turn after turn while travelling round a circle, one turn in two beats.',
    summary: 'She turns to her left eight times while she travels once round a circle, four small steps to a turn. Each turn covers about a metre of floor. The steps stay under the body, and the arms are held wide so that the skirt opens.',
    parts: [['all', 'Whole circle', 0, 16], ['one', 'One turn', 0, 2], ['two', 'Two turns', 0, 4]],
    keys: [[0, 'Step left, the turn begins'], [1, 'Half way through the turn'], [2, 'One turn: small steps under the body'], [4, 'Two turns: arms wide, so the skirt opens'], [6, 'Three turns: about a metre for each'], [8, 'Four turns, half way round the circle'], [10, 'Five turns: the back stays tall'], [12, 'Six turns: look where you are going'], [14, 'Seven turns: one more to go'], [16, 'Eight turns, back where she began']] },
  { id: 'fast', name: 'Fast spin', beats: 16,
    gist: 'The same spin half as fast again: three turns in four beats, pushing round on one foot.',
    summary: 'She winds up as for the spin on the spot, then turns three times in every four beats. She stays over the left foot and pushes round with the right, once a turn. Zlata carries the free knee up in front, Kalyna bends the leg behind. Learn the slower spin first.',
    parts: [['all', 'Whole spin', 0, 16], ['in', 'Winding up', 0, 4], ['three', 'Three turns', 4, 8, true], ['out', 'Stopping', 12, 16]],
    keys: [[1, 'Wind up to the right'], [2, 'Push off to the left'], [4, 'Front: full speed'], [5.33, 'Front: one push for every turn'], [6.67, 'Front: stay over the left foot'], [8, 'Front: three turns done'], [10.67, 'Front: the arms stay wide'], [12, 'Front: the last turn begins'], [14, 'Slow down, facing front'], [15, 'Stamp and stop'], [16, 'Ready again']] },
  { id: 'leap', name: 'Leap', beats: 16, swapped: true,
    gist: 'Run four beats, plant one foot and leap, open in the air, land softly.',
    summary: 'She runs round the circle, one hand on the hip and the other arm high. A deep step on the right foot sends her up; in the air the left leg goes forward, the right leg stretches behind and the arms fly up. She lands softly on the left foot and closes the right. Zlata leaps with the front knee high, Kalyna in a wide split.',
    parts: [['all', 'Both leaps', 0, 16], ['one', 'Run and leap', 0, 8], ['leap', 'The leap', 4, 8]],
    keys: [[0, 'Run round the circle, one arm high'], [2, 'Two steps to a beat'], [4, 'The last running steps'], [5, 'Deep step on the right foot'], [5.55, 'In the air: right leg long behind'], [6.25, 'Land softly on the left foot'], [7, 'The right foot closes, the arms open'], [8, 'Run on'], [12, 'The last running steps'], [13, 'Deep step on the right foot'], [13.55, 'In the air: right leg long behind'],
      [14.25, 'Land softly on the left foot'], [15, 'The right foot closes, the arms open'], [16, 'Run on']] },
  { id: 'bow', name: 'Bow', uk: 'Поклін', translit: 'poklin', beats: 8,
    gist: 'The bow that opens and closes the dance: one foot slides behind, the knees bend, a hand on the heart.',
    summary: 'The right foot slides behind the left, both knees bend, and she sinks with a straight back and bows her head. The right hand comes to the heart, the left arm opens low. She stays down for a moment, then rises as smoothly as she went down.',
    parts: [['all', 'Whole bow', 0, 8], ['down', 'Going down', 0, 3.5], ['up', 'Coming up', 4, 8]],
    keys: [[0, 'Stand tall'], [1, 'The right foot leaves the floor'], [2, 'It slides behind; right hand to the heart'], [3.5, 'Deepest: knees bent, head bowed'], [5, 'Begin to rise'], [6, 'Nearly up, the arms open'], [7, 'Feet together, standing tall'], [8, 'Ready again']] },
];

/** How many there are, for the list's tab. */
export const HER_COUNT = STEPS.length;

export interface StepsMeta { who: Who; body: Body; bones: number; limbs: number[]; mid: number[]; fps: number; turnStep: number; shiftStep: number; steps: Record<string, { frames: number; pictures: number }> }

const TRACKS = ['root', 'spine', 'hipAxis', 'shAxis', 'head', 'face'] as const, LIMB = ['upper', 'fore', 'hand', 'thigh', 'shin', 'foot'] as const;
/** Her joints in the form his moves have (types.ts), from the whole numbers of her file: 54 a frame, then two for the feet that stand. */
export function herData(id: string, body: Body, frames: number, n: ArrayLike<number>): MoveData {
  const W = 56, col = (c: number, k: number): V3[] => Array.from({ length: frames }, (_, f) => [n[f * W + c] * k, n[f * W + c + 1] * k, n[f * W + c + 2] * k]);
  const pose = {} as MoveData['pose'], side = (at: number) => Object.fromEntries(LIMB.map((k, i) => [k, col(at + i * 3, 1 / 16000)])) as unknown as SideTrack;
  TRACKS.forEach((k, i) => { pose[k] = col(i * 3, i ? 1 / 16000 : 1e-4); });
  pose.r = side(18); pose.l = side(36);
  const flag = (c: number) => Array.from({ length: frames }, (_, f) => n[f * W + c]), none = Array.from({ length: frames }, () => 0);
  return { id, fps: 30, frames, headBlend: 0, source: { t0: 0, t1: (frames - 1) / 30 }, pose, contact: { r: flag(54), l: flag(55) }, body, round: [0, 0],
    film: { focal_px: 1000, width: 4, height: 3, pos: none.map(() => [0, 1.2, 5]), tilt: none, pan: none } };
}

const SWAP: Record<string, string> = { left: 'right', right: 'left', Left: 'Right', Right: 'Left' };
const swap = (s: string) => s.replace(/\b(left|right|Left|Right)\b/g, w => SWAP[w]);

/** A woman's twelve steps as moves of the viewer. */
export function herMoves(who: Who, pack: Pack<StepsMeta>): Move[] {
  const m = pack.meta, second = who === 'kalyna' ? 1 : 0;
  return STEPS.map((s, i) => {
    const d = m.steps[s.id], data = herData(s.id, m.body, d.frames, pack.numbers('joints_' + s.id)), duration = (d.frames - 1) / 30, words = (t: string) => s.swapped && second ? swap(t) : t;
    const loops: LoopDef[] = s.parts.map(([id, label, a, b, on]) => ({ id, label: words(label), t0: a * BEAT, t1: b === s.beats ? duration : b * BEAT, inPlace: a === 0 && b === s.beats || !!on }));
    const keys: KeyPos[] = s.keys.map(k => ({ t: Math.min(duration, k[0] * BEAT), label: words(k[1 + second] as string ?? k[1]) }));
    return { id: who + ':' + s.id, number: i + 1, name: s.name, uk: s.uk ?? '', translit: s.translit ?? '', gist: words(s.gist), summary: words(s.summary), method: HOW,
      data, duration, loops, keys, beats: { beats: Array.from({ length: s.beats }, (_, b) => b * BEAT), bpm: HER_BPM, even: true } };
  });
}
const HOW = 'Not traced from the 1965 film, where only men dance. Made for this app, after the way folk ensembles dance the step.';
