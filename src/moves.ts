// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import { Vector3 } from 'three';
import type { Move, MoveData, Pose, V3, SideTrack, LoopDef } from './types';
import roznizhkaJson from './moves/roznizhka.json';
import sideSplitSquatJson from './moves/side-split-squat.json';
import turnOutJson from './moves/turn-out.json';
import leanJumpJson from './moves/lean-jump.json';
import kickAndLeapJson from './moves/kick-and-leap.json';
import skipsAndKickJson from './moves/skips-and-kick.json';
import leapKickDropJson from './moves/leap-kick-drop.json';
import hopTurnCallsJson from './moves/hop-turn-calls.json';
import linkedLineLeanJson from './moves/linked-line-lean.json';
import saluteRunInJson from './moves/salute-run-in.json';
import squatKicksStraddleJson from './moves/squat-kicks-straddle.json';
import bowKneeHopsJson from './moves/bow-knee-hops.json';
import leaningSquatKicksJson from './moves/leaning-squat-kicks.json';
import squatJumpJson from './moves/squat-jump.json';
import barrelJumpsJson from './moves/barrel-jumps.json';
import bentOverKicksJson from './moves/bent-over-kicks.json';
import squatSpinJson from './moves/squat-spin.json';
import finalLungeJson from './moves/final-lunge.json';
import lowLungeStridesJson from './moves/low-lunge-strides.json';
import linkedSquatKicksJson from './moves/linked-squat-kicks.json';
import squatAccordionJson from './moves/squat-accordion.json';
import highKickGestureJson from './moves/high-kick-gesture.json';
import bootSlapJson from './moves/boot-slap-squat-kicks.json';
import accordionHopSpinJson from './moves/accordion-hop-spin.json';
import backToBackJson from './moves/back-to-back-squat-kicks.json';
import travellingSquatSpinJson from './moves/travelling-squat-spin.json';
import oneLegHopsJson from './moves/one-leg-hops.json';
import leapRunLookoutJson from './moves/leap-run-lookout.json';
import crossingWalkJson from './moves/crossing-walk.json';

/** Mannequin proportions in metres. Must match MAN in capture/solve.py. */
export const BODY = {
  thigh: 0.45, shin: 0.45, foot: 0.21, upper: 0.29, fore: 0.26, hand: 0.05,
  chest: 0.435, spine: 0.62, head: 0.19, hipHalf: 0.1, hipDrop: 0.02, shHalf: 0.2, shDrop: 0.035, toeH: 0.03,
};

function V() { return new Vector3(); }
export function makePose(): Pose {
  const side = () => ({ sh: V(), el: V(), ha: V(), tip: V(), hip: V(), kn: V(), an: V(), to: V() });
  return { pel: V(), sd: V(), chest: V(), neck: V(), head: V(), headDir: V(), face: V(), hipAxis: V(), shAxis: V(),
    side: [side(), side()], camPos: V(), camTilt: 0, camPan: 0, camZoom: 1 };
}

// ---------- The catalogue ----------
// Times below are seconds on the film's own clock, so they can be checked against the video.
function roznizhka(): Move {
  const data = roznizhkaJson as unknown as MoveData;
  const t0 = data.source.t0;
  const flights: [number, number][] = [[183.55, 184.18], [184.48, 185.12], [185.39, 185.99], [186.22, 186.82],
    [187.09, 187.69], [187.95, 188.56], [188.82, 189.42], [189.72, 190.36]];
  const keys = [{ t: 181.05, label: 'Start: standing tall' }];
  flights.forEach(([a, b], i) => {
    const n = i + 1;
    keys.push({ t: a - 0.03, label: `Jump ${n}: push off, hands meet overhead` });
    keys.push({ t: (a + b) / 2 - 0.01, label: `Jump ${n}, top: legs wide, reach for the toes` });
    if (i < flights.length - 1) keys.push({ t: b + 0.05, label: `Jump ${n}: land with feet together, arms down` });
  });
  keys.push({ t: 190.52, label: 'Last landing: sink into a deep squat' });
  keys.push({ t: 191.5, label: 'Finish: rise with arms out to the sides' });
  const duration = (data.frames - 1) / data.fps;
  return {
    id: 'roznizhka', number: 15, name: 'Split jumps', uk: 'Розніжка', translit: 'roznizhka',
    gist: 'Eight jumps: the legs open wide to the sides, the body folds forward and the hands reach for the toes.',
    summary: 'Eight jumps in a row. Each one opens the legs wide to the sides while the body folds forward and the hands reach for the toes.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble, then the top of each jump was reshaped by hand. The trace folded him face down with his legs only 50 to 90 degrees apart, where the film shows them straight and wide to the sides, so at the eight tops the legs were set straight and wide (about 130 degrees apart; the film shows them wider still, close to a full split), the body folded about 40 degrees over them and the hands reaching toward the toes, and the rise and fall of each jump was redrawn as a gravity arc (the trace rose higher than the time in the air allows). The take-offs and landings are the trace, except three touch-ups checked against the film: before each take-off the arms swing up through the sides and the hands meet above the head (the trace left them about 30 cm apart and brought the arms up across the face), after take-off they open out to the sides, and coming down the left knee no longer folds on its own.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One jump', t0: 184.33 - t0, t1: 185.255 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function bootSlapSquatKicks(): Move {
  const data = bootSlapJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own.
  const keys = [
    { t: 239.81, label: 'Deep squat, knees wide, hands clapping above the head' },
    { t: 240.07, label: 'Spring up, kick both legs out together' },
    { t: 240.31, label: 'Land in the squat and clap overhead' },
    { t: 240.61, label: 'Again: both feet out at once' },
    { t: 240.88, label: 'Squat and clap: one jump every half second' },
  ];
  return {
    id: 'boot-slap-squat-kicks', number: 18, name: 'Two-foot kick squat jumps', uk: '', translit: '',
    gist: 'From a squat with an overhead clap, spring up and kick both legs out in front together. Two jumps a second.',
    summary: 'A solo, 3:53.6 to 4:05 in the film: a bareheaded dancer comes toward the camera in a run of squat jumps. From a deep squat with the hands clapping above his head he springs up and, in the air, throws both legs out in front of him at the same moment, side by side and angled a little to his right, his left arm out to the side and his right hand down at his right knee; then he lands back in the squat and claps again, about two jumps a second. Shown here are two seconds, four jumps, filmed from very low as he comes toward the camera.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 3:59.8 to 4:02.0. He is large and clear in the picture, but he moves fast and blurs, and his legs merge with the men behind him. The squat-and-clap, the take-off, the two-foot kick and the landing were built by hand in 3D and placed where the film shows his hips, boots and size on twenty-two frames, with the frames between blended. In every jump both boots show together out to the left of the picture, soles toward the camera, and a body tracker run on the same frames puts both knees and both ankles there together too.',
    estimate: 'Guessed: how high each jump goes (about 25 cm), how much the knees bend in the kick (about 40 degrees here) and exactly how far to his right the legs point, where the right hand meets the leg (knee or boot top), and the arms between the clap and the kick. Seen from the film: the squat with the overhead clap, both legs kicked out together in every jump (never one at a time), the left arm out to the side, and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
      { id: 'pair', label: 'Two jumps', t0: 239.81 - t0, t1: 240.874 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function sideSplitSquat(): Move {
  const data = sideSplitSquatJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. Every position is reached with a small hop, one per beat (about 0.52 s).
  const keys = [
    { t: 249.88, label: 'Beat 1: sit on the right, left leg out on its heel' },
    { t: 250.15, label: 'Hop: knees wide, arms swing down' },
    { t: 250.42, label: 'Beat 2: change. Sit on the left, right leg out' },
    { t: 250.95, label: 'Beat 3: deep squat, knees swung left' },
    { t: 251.22, label: 'Hop: knees wide, arms swing down' },
    { t: 251.48, label: 'Beat 4: knees swung right' },
    { t: 251.95, label: 'Beat 5: side split again, left leg out' },
    { t: 252.48, label: 'Beat 6: side split, right leg out' },
    { t: 253.05, label: 'Beat 7: knees to the left' },
    { t: 253.55, label: 'Beat 8: knees to the right' },
    { t: 253.99, label: 'Knee swings: knees left, both arms flung wide' },
    { t: 254.59, label: 'Knee swings: knees right' },
    { t: 254.96, label: 'Knee swings: knees left, left hand over the head' },
  ];
  return {
    id: 'side-split-squat', number: 19, name: 'Side-split squat',
    uk: 'Присядка з винесенням ноги на каблук', translit: 'prysiadka z vynesenniam nohy na kabluk',
    gist: 'Low the whole way, a hop on every beat: one leg out to the side on its heel, change legs, then knee swings.',
    summary: 'Danced low the whole way, with a small hop on every beat. A four-beat phrase: sit on one leg with the other straight out to the side on its heel, change legs, then two deep squats on the toes with the knees swung to one side and the other. The phrase comes twice, then the knee swings carry on with the arms flung wide.',
    method: 'Placed by hand on 47 frames of the 1965 film of the Alexandrov Ensemble and blended between them, because the dancer is in front of the ensemble and automatic tracking loses him. The legs are firm. Some arm positions and all depth are estimates.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One phrase', t0: 249.78 - t0, t1: 251.88 - t0, inPlace: true },
      { id: 'swings', label: 'Knee swings', t0: 253.92 - t0, t1: 254.96 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function turnOut(): Move {
  const data = turnOutJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. This is the right-hand dancer of the pair.
  const keys = [
    { t: 13.65, label: 'Back to the audience: hop on the right, left knee out, arms folded' },
    { t: 14.02, label: 'Land on the right, knees soft' },
    { t: 14.28, label: 'Left leg out wide to your left, arms out in a T' },
    { t: 14.58, label: 'Right foot slides in to the left' },
    { t: 14.80, label: 'Small jump to your left, feet cross' },
    { t: 15.02, label: 'Land with the left leg out to the side again' },
    { t: 15.30, label: 'Hop off the right, turning left, arms closing' },
    { t: 15.48, label: 'Land on the left foot, halfway round' },
    { t: 15.85, label: 'Facing front: hop on the left, right knee out, arms folded' },
    { t: 16.25, label: 'Right leg out wide, arms in a T' },
    { t: 16.68, label: 'Left foot slides in. Stand tall, arms in the T' },
  ];
  return {
    id: 'turn-out', number: 1, name: 'Opening hops with a half turn', uk: '', translit: '',
    gist: 'Hop, open into a wide T, small crossing jump; then a half turn and the same again, facing front. Travels sideways.',
    summary: 'The first phrase of the dance, three and a half seconds long. It starts with the back to the audience: a hop with one knee lifted, a landing that opens into a wide stance with the arms in a T, a small crossing jump, then a hop that turns half way round and the same hop and opening again, facing front. The film has two men dancing it side by side. This is the one on the right. The whole phrase travels sideways, about four and a half metres along the floor in one direction: each wide step out is followed by the other foot closing in. The film camera swings to follow the men, so on film they seem to stay in the middle of the picture.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. The legs follow the film to within a few centimetres. The travel along the floor is measured from how the background slides past as the camera follows the men: with that swing taken out, each planted foot holds still on the floor to about two centimetres. Three things are estimates: the arms in the first hop, which the film hides behind his back, are copied from the second hop. The right arm in the last T, hidden behind his partner, is copied from the left. All depth, toward and away from the camera, is worked out and not measured.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'open', label: 'Hop and open', t0: 0, t1: 14.45 - t0, inPlace: false },
      { id: 'turn', label: 'Half turn', t0: 15.0 - t0, t1: 16.6 - t0, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function leanJump(): Move {
  const data = leanJumpJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. This is the right-hand dancer of the pair.
  const keys = [
    { t: 16.90, label: 'Small hop, feet cross, arms in the T' },
    { t: 17.25, label: 'Right leg out wide, body tips left, arms down' },
    { t: 17.62, label: 'Turn right and sink on the right leg, left knee out' },
    { t: 17.98, label: 'Turn back to the front, both feet down, knees bent' },
    { t: 18.25, label: 'Jump to your left, leaning right, left arm flung up' },
    { t: 18.50, label: 'Land with the feet crossed, still leaning' },
    { t: 18.90, label: 'Left foot steps out of the cross. Stand up, arms down' },
    { t: 19.10, label: 'Small crossing step, the right foot closing in' },
    { t: 19.40, label: 'Both arms sweep right and up by the head' },
    { t: 19.60, label: 'Arms open' },
    { t: 19.82, label: 'Left knee high, hop forward on the right leg' },
    { t: 20.05, label: 'In the air, the left leg kicks out left' },
    { t: 20.20, label: 'Step down on the left foot' },
    { t: 20.40, label: 'Walk on, turned left, right arm forward' },
    { t: 20.62, label: 'Right fist comes to the belt' },
    { t: 20.92, label: 'Face front, left arm sweeps up, right fist on hip' },
  ];
  return {
    id: 'lean-jump', number: 2, name: 'Leaning jump and forward hop', uk: '', translit: '',
    gist: 'A wide lean, a leaning jump with one arm flung up, then a high-knee hop toward the audience.',
    summary: 'The second phrase of the dance, four seconds long, straight on from the opening hops. From the T he tips into a wide lean, sinks for a moment on one leg turned to the side, and jumps with the body leaning and one arm flung up. Then both arms sweep beside the head, the left knee comes up high and he hops toward the audience, steps out and finishes with the left arm sweeping up. The film has two men dancing it side by side. This is the one on the right.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. On about forty frames, where he turns side on or a limb blurs, the joints were placed by eye. Seen from the film camera the mannequin sits on the dancer throughout. Travel to the side is measured from how the background slides past as the camera follows the men. Four things are estimates. How far he hops forward: the film shows him growing by a fifth, which is about 1.2 metres toward the camera in all, a metre of it in the hop. That depends on the lens, which is measured only to about a fifth. The left arm during the walk at the end, which his body hides: it is placed with the fist on the hip. The right arm in the first quarter second, hidden behind his partner, is copied from the left. All depth, toward and away from the camera, is worked out and not measured.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'lean', label: 'Lean and jump', t0: 0, t1: 18.95 - t0, inPlace: false },
      { id: 'hop', label: 'Knee lift and hop', t0: 19.15 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function kickAndLeap(): Move {
  const data = kickAndLeapJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. This is the right-hand dancer of the pair.
  const keys = [
    { t: 28.12, label: 'Turn right, long stride forward on the right leg' },
    { t: 28.50, label: 'Small hop, left foot closes in' },
    { t: 28.80, label: 'Feet together, knees bent, arms in. Get ready' },
    { t: 28.98, label: 'Spring up, right arm overhead' },
    { t: 29.12, label: 'Land on the left, right leg swings up straight' },
    { t: 29.25, label: 'Top of the kick: right foot at shoulder height' },
    { t: 29.36, label: 'Right hand slaps the shin as the leg drops' },
    { t: 29.58, label: 'Right foot down, knees bent, hands by the face' },
    { t: 29.80, label: 'Small hop straight up' },
    { t: 29.98, label: 'Land on the right, left shin kicked up behind' },
    { t: 30.32, label: 'Hop round to face front, left leg swings out wide' },
    { t: 30.60, label: 'Wide stance, arms in a T, holding your partner\'s hand' },
    { t: 30.93, label: 'Jump on the spot: feet cross' },
    { t: 31.13, label: 'Jump: feet apart' },
    { t: 31.33, label: 'Jump: feet cross again' },
    { t: 31.53, label: 'Jump: feet wide, right hand up by the head' },
    { t: 31.78, label: 'Turn left, right foot steps across in front' },
    { t: 31.98, label: 'Hop to your left off the right, left leg bent behind' },
    { t: 32.15, label: 'Land on the right foot, more than a metre on' },
    { t: 32.38, label: 'Left leg swings through and out wide. Face front' },
  ];
  return {
    id: 'kick-and-leap', number: 3, name: 'High kick and crossing jumps', uk: '', translit: '',
    gist: 'A stride into a high straight kick with a slap on the shin, then four quick crossing jumps and a travelling hop.',
    summary: 'The third phrase of the dance, four and a half seconds long. He turns side on, strides forward, and springs into a high kick: the right leg goes up straight to shoulder height and the right hand slaps the shin on the way down. A small hop with the other shin kicked up behind follows, then a hopping turn to the front into four quick crossing jumps on the spot with the arms in a T, hand in hand with his partner. It ends with a travelling hop to the side, one leg bent up behind. The film has two men dancing it side by side. This is the one on the right.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. In the high kick and in the last hop the legs move too fast for automatic tracing, so on twelve frames they were placed by eye. The film camera swings to follow the men and its lens zooms out by about a fifth during this phrase. Both are measured from the background and taken out, so the travel across the floor is the dancer\'s own: with the swing removed, the crossing jumps stay on one spot and planted feet hold still. Seen from the film camera the mannequin sits on the dancer throughout. Two things are estimates. In the slap the mannequin\'s hand reaches just past the knee, where the dancer leans in and reaches the boot. And all depth, toward and away from the camera, is worked out and not measured.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'kick', label: 'High kick', t0: 0, t1: 29.65 - t0, inPlace: false },
      { id: 'cross', label: 'Crossing jumps', t0: 30.45 - t0, t1: 31.6 - t0, inPlace: false },
      { id: 'hop', label: 'Travelling hop', t0: 31.5 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function skipsAndKick(): Move {
  const data = skipsAndKickJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 32.42, label: 'Start: wide stance facing the audience, arms out' },
    { t: 32.9, label: 'Feet together, a small bounce' },
    { t: 33.13, label: 'Hop on the right, left knee up, turning right' },
    { t: 33.35, label: 'Left foot down behind, facing the way you travel' },
    { t: 33.55, label: 'Right knee lifts high in front, right arm reaches forward' },
    { t: 33.75, label: 'Spring off the left, shin flicks up, hand to cap' },
    { t: 33.9, label: 'Land on the right foot' },
    { t: 34.2, label: 'Long stride onto the left, right fist punches forward' },
    { t: 34.55, label: 'Skip 1: hop on the left, right shin flicked up' },
    { t: 35.03, label: 'Long stride onto the right, right arm up' },
    { t: 35.2, label: 'Left hand to the back of the cap' },
    { t: 35.42, label: 'Skip 2: hop on the right, left shin flicked up' },
    { t: 35.6, label: 'Left toe touches in front, arms swing down' },
    { t: 35.8, label: 'Low left kick to the side, turning your back' },
    { t: 36.08, label: 'Left foot down, left hand raised' },
    { t: 36.35, label: 'Turning left: right kick to hip height, slap under the thigh' },
    { t: 36.57, label: 'Right knee stays high, right arm swings up overhead' },
    { t: 36.75, label: 'Hop on the left, turning to face front' },
    { t: 36.95, label: 'Stand: feet together, left hand on the hip' },
    { t: 37.12, label: 'Left foot out, arms open wide, turn right' },
    { t: 37.4, label: 'Hop on the left, right knee up, fist forward' },
    { t: 37.66, label: 'Step onto the right, left arm swings up' },
    { t: 37.97, label: 'Small jump, feet together: salute at the cap' },
    { t: 38.1, label: 'Land turning your back to the audience, arms opening' },
  ];
  return {
    id: 'skips-and-kick', number: 4, name: 'Skips with back flick, turn and kick', uk: '', translit: '',
    gist: 'A spring and two skips with the shin flicked up behind, a spin with two kicks, then a hop and a salute.',
    summary: 'The fourth phrase of the dance, just under six seconds. From a wide stance he turns side on and travels with a spring and two skips, each with the free shin flicked up behind and big arm swings. Then he spins on the spot: a low kick to the side with his back to the audience, a kick to hip height with a slap under the thigh, and a hop round to the front. It ends with a short hop forward and a small jump with a salute. The film has two men dancing it facing each other. This is the one on the right.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. For most of this phrase the dancer is side on to the camera and automatic tracing mixes up his legs, so from 0:33.0 on the joints were placed by eye on every film frame (112 frames), with the automatic trace as a starting point. Which leg is which was settled by following which boot stays planted once the camera swing is taken out. The camera swing and tilt are measured from the background and removed, so travel across the floor is the dancer\'s own. Seen from the film camera the mannequin sits on the dancer throughout. Estimates: all depth toward and away from the camera, the far arm where the body hides it, the height of the small hops in the two skips, which the mannequin does with the foot barely leaving the floor, and the knee lift in the hop at 0:37.5, where the hips are taken to turn toward the camera as the knee comes forward (the second dancer, seen from further round, supports that reading).',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'spring', label: 'Turn and spring', t0: 32.85 - t0, t1: 34.05 - t0, inPlace: false },
      { id: 'skips', label: 'Two skips', t0: 33.95 - t0, t1: 35.65 - t0, inPlace: false },
      { id: 'spin', label: 'Spin and kicks', t0: 35.55 - t0, t1: 37.0 - t0, inPlace: false },
      { id: 'salute', label: 'Hop and salute', t0: 36.95 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function leapKickDrop(): Move {
  const data = leapKickDropJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 42.33, label: 'Start: the last stride in, arms out' },
    { t: 42.44, label: 'Feet together' },
    { t: 42.58, label: 'Hop on the left, right shin across in front, clap' },
    { t: 42.7, label: 'Both hands to the cap, elbows wide' },
    { t: 42.88, label: 'Leap from the left foot to the right, arms opening' },
    { t: 43.06, label: 'Land on the right, left knee high to the side' },
    { t: 43.2, label: 'Kick 1: left leg straight out to the side' },
    { t: 43.47, label: 'Left foot down into a wide stance, arms out' },
    { t: 43.62, label: 'Rise on the right, left knee bent, arms in a V' },
    { t: 43.78, label: 'Small jump, changing feet' },
    { t: 43.95, label: 'Land on the left, right shin across, hands up' },
    { t: 44.18, label: 'Right leg swings forward and across' },
    { t: 44.27, label: 'Right foot down, crossed in front of the left' },
    { t: 44.4, label: 'Hands meet overhead, spring up off the crossed feet' },
    { t: 44.55, label: 'In the air: legs uncross, arms open' },
    { t: 44.7, label: 'Land on the right, left knee to the side' },
    { t: 44.82, label: 'Kick 2: left leg straight out to the side' },
    { t: 45.07, label: 'Left foot down into a wide stance, arms out' },
    { t: 45.2, label: 'Rise on the right, left knee bent, arms in a V' },
    { t: 45.33, label: 'Small jump, changing feet' },
    { t: 45.5, label: 'Land on the left, right shin across, hands up' },
    { t: 45.72, label: 'Right foot crosses in front, body bends right' },
    { t: 45.88, label: 'Small hop, feet uncross' },
    { t: 46.02, label: 'Deep side lunge to the right, arms overhead' },
    { t: 46.22, label: 'Arms swing down, chest turns to the floor' },
    { t: 46.42, label: 'Both hands touch the floor beside the right foot' },
    { t: 46.62, label: 'Push off the hands and come up' },
    { t: 46.85, label: 'Stand in a wide stance facing the audience' },
    { t: 47.05, label: 'Left arm points out to the side' },
  ];
  return {
    id: 'leap-kick-drop', number: 5, name: 'Leap, side kick and drop to the hands', uk: '', translit: '',
    gist: 'Hop, leap and a straight side kick, twice; then a deep side lunge and a drop to touch the floor.',
    summary: 'The fifth phrase, just under five seconds, danced facing the audience. A hop on the left foot with the right shin swung across in front, a leap onto the right foot and a straight left leg kicked out to the side. That pattern comes twice, joined by a small jump that changes feet and a step that crosses the right foot in front. The second time ends in a deep side lunge to the right and a drop to touch the floor with both hands.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The dancer is the first of the three men who come on at 0:42, seen from the front against the sky. Automatic tracing follows him on most frames; it swapped his left and right on 22 frames, which were put back, and joints were placed by eye on 64 frames: the three hops, where the lifted knee points straight at the camera, the crossed steps, and the lunge and drop, where the arms are a blur. The camera zooms out by an eighth and swings during the phrase; both were measured from the background and removed. Depth is inferred, since there is one camera: how far the lifted knee comes forward in the hops, and how far the chest has turned in the drop, are the least certain parts.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'hop', label: 'Leap and kick 1', t0: 42.4 - t0, t1: 43.55 - t0, inPlace: false },
      { id: 'cross', label: 'Crossed step', t0: 43.5 - t0, t1: 44.45 - t0, inPlace: false },
      { id: 'kick2', label: 'Jump and kick 2', t0: 44.35 - t0, t1: 45.15 - t0, inPlace: false },
      { id: 'drop', label: 'Lunge and drop', t0: 45.35 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function hopTurnCalls(): Move {
  const data = hopTurnCallsJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 47.02, label: 'Start: wide stance facing the audience, arms low and out' },
    { t: 47.25, label: 'Step onto the left and turn a full circle left' },
    { t: 47.45, label: 'Back to the audience, hands on hips, right shin up' },
    { t: 47.62, label: 'Small hop on the left to finish the turn' },
    { t: 47.78, label: 'Land facing front, right foot by the left knee' },
    { t: 47.95, label: 'Right foot down: stand with the feet together' },
    { t: 48.15, label: 'Rise on the right, left knee out to the side' },
    { t: 48.38, label: 'Leap onto the left, right shin flicked up behind' },
    { t: 48.7, label: 'Right foot steps forward' },
    { t: 48.9, label: 'Call 1: hop on the right, hand to the mouth' },
    { t: 49.02, label: 'Land on the right, left shin folded up' },
    { t: 49.15, label: 'Both arms thrown forward, left leg stretching out behind' },
    { t: 49.3, label: 'Left foot down behind, turning back toward the audience' },
    { t: 49.5, label: 'Small jump: the feet change places in the air' },
    { t: 49.62, label: 'Land on the right foot, left knee lifted' },
    { t: 49.85, label: 'Step onto the left, left arm points the way' },
    { t: 50.18, label: 'Call 2: on the left, hand to the mouth' },
    { t: 50.3, label: 'Both arms thrown forward' },
    { t: 50.5, label: 'Right foot down behind into a wide stance' },
    { t: 50.7, label: 'Left foot closes in with a small hop, changing feet' },
    { t: 50.88, label: 'On the left, right shin up, left arm points ahead' },
    { t: 51.05, label: 'Right foot lands a long step behind; both hands rise' },
    { t: 51.25, label: 'Lookout: hands shade the eyes, looking left' },
    { t: 51.52, label: 'Front foot lifts, knee up' },
    { t: 51.82, label: 'Left toe down behind the right, still looking out' },
  ];
  return {
    id: 'hop-turn-calls', number: 24, tag: 'G1', name: 'Hop turn, calls and lookout', uk: '', translit: '',
    gist: 'A hop turn with hands on hips, three travelling hops calling to the others, and a lookout with both hands shading the eyes.',
    summary: 'A group step, just under five seconds: the three men who have come on dance it side by side, and this is the middle one. A full turn to the left with a hop, hands on the hips. Then three travelling hops, each with the back shin flicked up: on the first two a hand goes to the mouth and both arms are thrown forward, as if calling to the others across the stage; on the third an arm points at them. It ends in a lookout, both hands shading the eyes.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The dancer is the middle one of the three men, seen from the front against the sky. Automatic tracing follows him on most frames; it swapped his left and right on 31 frames, which were put back, and joints were placed by eye on 57 frames, mostly the turn, where his back is to the camera and one leg hides the other, and the hands at the face. Which way he faces through the turn was read from the film by hand, and his hips follow that reading there. The camera zooms out by a tenth during the phrase; that was measured from the background and removed. Depth is inferred, since there is one camera. The least certain parts: the right arm in the lookout, which is dark against the body and was placed to reach the brow; how deep the knees bend at the very end (he stands about 7 cm lower there, and the knees point at the camera); and how far he turns toward the others in the calls.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'turn', label: 'Hop turn', t0: 0, t1: 48.0 - t0, inPlace: false },
      { id: 'call1', label: 'Leap and call 1', t0: 47.95 - t0, t1: 49.35 - t0, inPlace: false },
      { id: 'call2', label: 'Jump and call 2', t0: 49.3 - t0, t1: 50.55 - t0, inPlace: false },
      { id: 'lookout', label: 'Point and lookout', t0: 50.5 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function linkedLineLean(): Move {
  const data = linkedLineLeanJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 54.53, label: 'Start facing front, hands together low in front' },
    { t: 54.69, label: 'Clap beside the left ear' },
    { t: 54.79, label: 'Low step to the right, left arm flung up' },
    { t: 54.95, label: 'Low straight kick to the left, arm along the leg' },
    { t: 55.12, label: 'Left foot down, keep turning left' },
    { t: 55.26, label: 'Turned to the left: hop back on the right, left knee high' },
    { t: 55.39, label: 'In the air: knee high, hands over the head' },
    { t: 55.52, label: 'Land on the right foot; hands cast forward and down' },
    { t: 55.72, label: 'Long step forward onto the left, hands at the waist' },
    { t: 55.89, label: 'Both arms point forward, right foot closes up' },
    { t: 56.06, label: 'Turn to face front, left arm still pointing left' },
    { t: 56.22, label: 'Wide stance, right hand reaches for your neighbour\'s' },
    { t: 56.39, label: 'Small hop, right foot comes in' },
    { t: 56.52, label: 'The lean: on the right foot, left leg out, tilt right' },
    { t: 56.66, label: 'Deepest lean, hanging from the linked hands, left leg straight' },
    { t: 56.79, label: 'Left foot down, right foot slides in, stand upright' },
    { t: 56.89, label: 'Feet apart, hands meet in front of the belly' },
    { t: 57.12, label: 'Hands to the left cheek: the phrase starts over' },
  ];
  return {
    id: 'linked-line-lean', number: 25, tag: 'G2', name: 'Clap, side kick and linked lean', uk: '', translit: '',
    gist: 'A clap by the ear, a low side kick, a backward hop, then the line links hands and leans over on one leg.',
    summary: 'A group step of about two and a half seconds that the line of men dances three times over; this is the man at the front of the line. Hands together by the ear, a low step to the right and a low kick out to the left, then on round to the left for a hop backward with the knee lifted and the hands thrown over the head. One long step forward with both arms pointing at the other group, back to face the audience, and the whole line links hands and leans over sideways on one leg.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The line dances this phrase three times between 0:52 and 1:00; this is the second time, the one where the front man is clearest (the first time starts from the lookout without the clap and kick, and his hop is hidden behind his neighbour). He is small in the picture, about 95 pixels tall, so automatic tracing follows him loosely: it swapped his left and right legs on 5 frames, which were put back, it lost him altogether on 16 of the 81 frames, and joints were placed by eye on 45 frames in all, mostly the hands and the kicked and lifted legs. Which way he faces was read from the film by hand. The hands meeting beside the cheek read as a clap; the picture is too small to be sure. Depth is inferred, since there is one camera, and the camera is so low here that the floor gives no help with it. The least certain parts: the elbows in the clap are hidden, and the hands were placed a hand\'s length in front of the left cheek. In the hop his left foot is hidden behind the standing leg and was placed a shin\'s length below the lifted knee, and his two arms were taken to move together. While the hands are linked his right arm merges with his neighbour\'s. The lifted leg in the lean shows at about two thirds of its length; it was read as a straight leg pointing partly toward the audience, and could instead be a bent knee with the shin behind. Coming out of the lean the right foot skims half a metre along the floor; whether it slides or hops cannot be seen.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'phrase', label: 'Phrase', t0: 54.79 - t0, t1: 57.12 - t0, inPlace: false },
      { id: 'kick', label: 'Clap, kick', t0: 0, t1: 55.15 - t0, inPlace: false },
      { id: 'hop', label: 'Hop', t0: 55.1 - t0, t1: 55.75 - t0, inPlace: false },
      { id: 'point', label: 'Step, point', t0: 55.5 - t0, t1: 56.3 - t0, inPlace: false },
      { id: 'lean', label: 'Lean', t0: 56.2 - t0, t1: 56.95 - t0, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function squatAccordion(): Move {
  const data = squatAccordionJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. Which leg is held first is a guess.
  const keys = [
    { t: 88.76, label: 'Squat on the left foot, right leg out' },
    { t: 88.86, label: 'Both hands grip the right leg below the knee' },
    { t: 89.0, label: 'Bounce on the left foot, holding the right leg' },
    { t: 91.02, label: 'Hands let go' },
    { t: 91.16, label: 'Hop: right leg in, left leg kicks out' },
    { t: 91.29, label: 'Squat on the right foot, grip the left leg' },
    { t: 91.45, label: 'Bounce on the right foot, holding the left leg' },
    { t: 93.39, label: 'Let go and hop: change legs again' },
  ];
  return {
    id: 'squat-accordion', number: 6, name: 'Squat bounce holding the leg', uk: '', translit: '',
    gist: 'Bounce in a deep squat on one foot, holding the other leg out in front with both hands, then switch legs.',
    summary: 'A solo, 1:26 to 1:36 in the film. One dancer drops into a deep squat in front of the line of standing men. He bounces on one foot while the other leg is stretched straight out in front of him, held with both hands just below the knee, and lifts it a little higher on each bounce. After six bounces he lets go, hops to change legs and holds the other leg the same way. Shown here is one full round, 4.9 seconds: the right leg held, the switch, the left leg held, and the switch back.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 1:28.8 to 1:33.7. The dancer is about 80 pixels tall and right in front of the standing men in the same dark uniform, so the automatic tracer kept jumping to them and his held leg is often lost against their trousers. The squat, the held leg and the switch hop were built by hand as 3D poses, turned the way he faces and placed where the film shows him, with the frames between blended. The leg changes were timed from the film (about every 2.5 seconds, six bounces each). An earlier version showed only a bounce with the hands working at the chest; it was rebuilt after a close look at the film showed the hands hold the stretched leg.',
    estimate: 'Guessed: which leg he holds first, how high the held leg is on each bounce, exactly where the hands grip it, how high each bounce and the switch hop go, and how far he leans forward. Seen from the film: the deep squat on one foot, the other leg held out in front with both hands, the change of legs about every 2.5 seconds, the way he faces and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function leapRunLookout(): Move {
  const data = leapRunLookoutJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own; which leg leads is a guess.
  const keys = [
    { t: 64.93, label: 'Running across, arms low' },
    { t: 65.2, label: 'Leap: legs split, arms flung up' },
    { t: 65.47, label: 'Land running, one arm thrust forward' },
    { t: 65.77, label: 'Run on, right hand at the brow, looking ahead' },
    { t: 66.3, label: 'About four running steps a second' },
  ];
  return {
    id: 'leap-run-lookout', number: 26, tag: 'G3', name: 'Leap, run and lookout', uk: '', translit: '',
    gist: 'A leap with the arms flung up, then a run with one hand at the brow, looking into the distance.',
    summary: 'A group step from the long travelling passage, 1:06 to 1:25 in the film. The men run across the picture in a loose line, side on to the camera. Some leap with their arms flung up, then run on with a hand raised to the brow as if looking into the distance. This is one man for 1.4 seconds: a leap, the landing with an arm thrust forward, and the run with the hand at the brow. Later in the passage the camera is high and the men are too small to read.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 1:04.9 to 1:06.3, the only stretch of the passage where the men are large enough to see (about 90 pixels tall). A body tracker held this man for twelve frames (1:05.5 to 1:05.9) and gave his hips, feet and hands. The rest was read by eye. The leap, the run and the lookout arm were built by hand as 3D poses and placed where the film shows his hips on eleven frames.',
    estimate: 'Guessed: which leg leads, the exact running steps (one about every eight film frames), the height of the leap (about 30 cm), and the arm when it is hidden. He is drawn a little turned toward the camera, because the tools cannot draw a body exactly side on. Seen from the film: the run across the picture, the leap with the arms flung up, the arm thrust forward on landing, the hand raised to the brow, and the speed (about 3 metres in 1.4 seconds).',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function crossingWalk(): Move {
  const data = crossingWalkJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own; which foot leads is a guess.
  const keys = [
    { t: 121.99, label: 'Walking across with the hands on the hips, chest up' },
    { t: 122.53, label: 'Easy steps as the two groups pass through each other' },
  ];
  return {
    id: 'crossing-walk', number: 27, tag: 'G4', name: 'Crossing lines', uk: '', translit: '',
    gist: 'Two groups walk through each other with their hands on their hips. A plain walk.',
    summary: 'A group step, 2:01.5 to 2:11.6 in the film, filmed from high up. Two groups, one in red shirts and one in the darker uniforms, walk through each other across the clearing with their hands on their hips, then re-form. This is one man of the red-shirted group walking to the left for a second. The figures are small, and the footwork is not readable beyond a plain walk.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 2:02.0 to 2:03.1, where the men are largest (about 95 pixels from nose to ankle). A body tracker caught a man in seven frames only, enough to show the hands at the waist and the walking stride. The walk was built by hand as 3D poses and placed on nine frames along the path the men take.',
    estimate: 'Mostly guessed. The men are small and keep passing in front of one another, so this is a plain walk with the hands on the hips: the step length, the rhythm and which foot leads are all guesses. Seen from the film: the walk across, the hands at the waist, the direction and the speed.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function travellingSquatSpin(): Move {
  const data = travellingSquatSpinJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. He turns to his left: from facing the camera his front goes round to picture-right.
  const keys = [
    { t: 166.94, label: 'Low squat, arms straight out to the sides' },
    { t: 167.2, label: 'Spin to your left, pivoting on the right foot' },
    { t: 167.45, label: 'Back to us: left knee comes up and round' },
    { t: 167.7, label: 'Left foot lands wide, facing front again' },
    { t: 169.6, label: 'Keep spinning as you travel in a loop' },
    { t: 172.26, label: 'About one full turn every beat' },
    { t: 174.85, label: 'Stop facing front, arms come in' },
  ];
  const one0 = 5146 / 29.97, one1 = 5177.5 / 29.97;
  return {
    id: 'travelling-squat-spin', number: 13, name: 'Travelling squat spin', uk: '', translit: '',
    gist: 'Spin fast to your left in a low squat, arms out wide, about one turn a beat, travelling as you go.',
    summary: 'A solo, 2:46.9 to 2:55 in the film, filmed from high above. A dancer in front of the ensemble spins in a low squat with his arms held straight out to the sides, about two turns a second (one turn on each beat), fifteen turns in all, while he travels in a loop across the floor and back. Earlier versions of this app showed side hops here: those were the side-on moments of the spin.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 2:46.9 to 2:55.0. The camera is high and far away, so he is 50 to 90 pixels tall and blurred. The turns were counted frame by frame: his arms show wide each time he faces the camera or turns his back, and the belt buckle shows on every other one, so the direction (to his left) and the speed come from the film. His path across the floor comes from a pose tracker where it could hold him and from hand readings where he is far away. The squat and footwork were built by hand as 3D poses.',
    estimate: 'Guessed: the footwork (drawn as a pivot on the right foot under the body while the left foot steps round, knee lifted when his back is to the camera), how deep the squat is (the camera looks down on him), and the exact number of turns in the far part (2:49 to 2:51, six turns assumed). Seen from the film: the low squat, the arms out wide, the direction and speed of the turns, and the path across the floor.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'two', label: 'Two turns', t0: one0 - t0, t1: one1 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function oneLegHops(): Move {
  const data = oneLegHopsJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own. He faces the camera, so his right is picture-left.
  const keys = [
    { t: 176.44, label: 'Stand tall, arms by the sides' },
    { t: 176.77, label: 'Right knee up, left hand at the head' },
    { t: 176.97, label: 'Left arm opens, right leg swings back' },
    { t: 177.17, label: 'Arms wide: hop on the left, right leg behind' },
    { t: 178.31, label: 'Jump and change legs, hands to the waist' },
    { t: 178.48, label: 'Hop on the right, left leg behind' },
    { t: 179.24, label: 'Feet together, arms open wide' },
  ];
  return {
    id: 'one-leg-hops', number: 14, name: 'One-leg hops, then the other leg', uk: '', translit: '',
    gist: 'Knee up with a hand at the head, hop on the left leg with the arms open, then jump and hop on the right.',
    summary: 'A solo, 2:55 to 2:59 in the film. A dancer alone in the middle of the terrace lifts his right knee with one hand at his head, then opens both arms wide and hops on his left leg with the right leg bent behind him. Then he jumps, changes legs and hops on his right leg with the left leg bent behind and his hands at the waist, and finishes with the feet together and the arms open again. An earlier written description called this stretch spot turns. In the frames that can be read he faces the camera the whole time, so no turn is shown here.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 2:56.4 to 2:59.2. The camera is far away, so he is about 80 pixels tall and blurred. He was read every second frame and built by hand as 3D poses, placed where the film shows his hips and feet on 22 frames, with the frames between blended. An earlier version showed running steps after the open-arm hops; a close look at the film showed he changes legs and hops on the other leg, and it was rebuilt.',
    estimate: 'Guessed: which leg he stands on first (the blur hides it on most frames), how high and how often he hops, how far the free leg bends behind, and where his right hand is while the left is at his head. Seen from the film: the raised knee with a hand at the head, both arms opening wide, hopping on one leg, the jump onto the other leg, the hands at the waist for the second set of hops, and his face toward the camera throughout.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function backToBackSquatKicks(): Move {
  const data = backToBackJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own.
  const keys = [
    { t: 270.67, label: 'Deep squat, back to back, elbows hooked' },
    { t: 271.0, label: 'Straddle jump, legs out wide' },
    { t: 271.24, label: 'Land back in the deep squat' },
    { t: 271.54, label: 'Squat kick: right leg out on its heel' },
    { t: 271.64, label: 'Hop: left leg kicks as the right comes in' },
    { t: 271.74, label: 'Back down into the squat' },
  ];
  return {
    id: 'back-to-back-squat-kicks', number: 21, name: 'Back-to-back squat kicks', uk: '', translit: '',
    gist: 'Back to back with a partner, elbows hooked: squat, straddle jump, squat kicks. The partner is not drawn.',
    summary: 'A duet, 4:22.3 to 4:34.6 in the film. Two dancers stand back to back with their elbows hooked together, drop into a deep squat and brace against each other. From the squat they spring into straddle jumps with both legs out wide, and between the jumps they do squat kicks. Shown here is the front man for 1.3 seconds: a squat, a straddle jump, the squat again and a pair of kicks. His partner, behind him, is not drawn.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 4:30.7 to 4:31.9. The two men overlap, blur and merge with the line behind them, so the tracer cannot hold either. The front man faces the camera, so his squat, straddle and kicks were built by hand as 3D poses and placed where the film shows his head, hips and boots on fourteen frames, with the frames between blended.',
    estimate: 'Guessed: how high the straddle goes (about 10 cm of air), the exact angle of the kicking legs, which kick comes first, and the hooked arms, which are hidden behind him. His partner is left out. Seen from the film: the deep squat, the straddle jump with the legs out wide, the side kicks, the elbows bent out at his sides, and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function accordionHopSpin(): Move {
  const data = accordionHopSpinJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own; which leg is raised is a guess.
  const keys = [
    { t: 284.48, label: 'Folded over the accordion, one leg raised behind' },
    { t: 284.65, label: 'A hop on the standing foot carries the turn on' },
    { t: 285.08, label: 'The raised leg comes down behind you' },
    { t: 285.21, label: 'Both feet down wide, facing front' },
    { t: 285.35, label: 'Half a turn on: change legs' },
    { t: 285.61, label: 'The other leg swings up behind; hop round again' },
  ];
  return {
    id: 'accordion-hop-spin', number: 22, name: 'Accordion hop-spin', uk: '', translit: '',
    gist: 'Bent over the accordion he plays, spin on one leg with the other raised behind, changing legs about once a turn.',
    summary: 'The accordion solo, 4:35.6 to 4:55.6 in the film. After skipping round the clearing, the accordion player folds forward until his chest is about level with his hips, playing the accordion under his chest. He spins on the spot and travels round the circle, hopping on one leg with the other raised high behind him. About once a turn both feet come down wide and the legs change over. Shown here are 1.4 seconds, about one and a half turns.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 4:44.5 to 4:45.9. He spins fast and blurs, and the camera swings to follow him. The folded hop and the wide change of legs were built by hand as 3D poses. They were turned the way he faces and placed where the film shows his hips and feet on twelve frames, with the frames between blended. The camera swing was measured from the background and taken out. That leaves him travelling about 3 metres across the clearing as he turns. The travel round the circle is cut to 60 % of that and carried by the hops, because hops that size could not take him so far.',
    estimate: 'Guessed: which leg is raised first (the film does not show his left from his right as he spins), how high the hops go, the exact angle of the raised leg, and the accordion, which is not drawn. The hands are only placed where it would be. Seen from the film: the fold over the accordion, the raised leg behind, the hops, the wide change of legs about once a turn, the way he faces through the spin, and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function highKickGesture(): Move {
  const data = highKickGestureJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own.
  const keys = [
    { t: 96.36, label: 'Start low in the squat' },
    { t: 96.76, label: 'Rise, knees still soft, both arms reaching forward' },
    { t: 96.96, label: 'High kick: left leg up, left hand reaches for it' },
    { t: 97.2, label: 'Foot down; the right arm flung out to the side' },
    { t: 97.48, label: 'Turn side on, right arm reaches forward' },
    { t: 97.86, label: 'Second kick: right leg forward at hip height' },
    { t: 98.09, label: 'Foot down, left arm opens up: calling the others in' },
  ];
  return {
    id: 'high-kick-gesture', number: 7, name: 'Standing high kick and gesture', uk: '', translit: '',
    gist: 'Rise from the squat into a high kick, then a kick at hip height and an arm opened to call the others in.',
    summary: 'A solo, 1:36 to 1:41 in the film: the dancer from the accordion bounce comes up out of the squat, throws a high kick with the left leg while his left hand reaches for it and the right arm flings out, then turns side on, reaches forward, kicks the right leg straight out at hip height and opens his left arm toward the other men, as if calling them in. Shown here are the 1.9 seconds from the squat to the gesture.',
    method: 'Estimated from the 1965 film of the Alexandrov Ensemble, 1:36.4 to 1:38.2. He is about 160 pixels tall in front of the standing line, which hides his legs and confuses the automatic tracer, and the kick is a blur. The poses were built by hand in 3D and placed where the film shows his head, hips and feet on fourteen frames, with the frames between blended.',
    estimate: 'Guessed: which leg kicks each time (the left first, from where the standing foot is; the second kick is seen side on and could be either leg), exactly how high the kicks go and which arm reaches for the first. Seen from the film: the rise out of the squat, both kicks, the arm flung out, the turn side on and the arm opening toward the others, and their timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
      { id: 'kick', label: 'Rise and first kick', t0: 96.5 - t0, t1: 97.3 - t0, inPlace: true },
      { id: 'kick2', label: 'Second kick', t0: 97.4 - t0, t1: duration, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function saluteRunIn(): Move {
  const data = saluteRunInJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 102.28, label: 'Start: stand tall, left foot crossed in front' },
    { t: 102.42, label: 'Weight onto the left, right foot lifts behind' },
    { t: 102.6, label: 'Right hand comes up toward the chin' },
    { t: 102.78, label: 'Right foot steps ahead, right hand to the moustache' },
    { t: 102.97, label: 'Sink on the right, left knee up, stroke the moustache' },
    { t: 103.07, label: 'Left arm lifts out to the side, forearm up' },
    { t: 103.17, label: 'Long step onto the left, left hand salutes at the cap' },
    { t: 103.35, label: 'Hold the salute, left elbow high' },
    { t: 103.52, label: 'Right hand drops, right foot lifts' },
    { t: 103.7, label: 'Right foot passes the left, left hand waves out' },
    { t: 103.9, label: 'Long step across with the right, start turning left' },
    { t: 104.07, label: 'Left hand casts down, left leg swings through' },
    { t: 104.34, label: 'Running step onto the left, right fist by the face' },
    { t: 104.5, label: 'Right leg swings through from behind' },
    { t: 104.67, label: 'Rise on the left toe, right leg swings forward' },
    { t: 104.8, label: 'Right knee up at hip height, shin hanging' },
    { t: 104.92, label: 'Low hop forward off the left toe' },
    { t: 105.07, label: 'Land on both feet, turning away left' },
    { t: 105.2, label: 'Deep squat on the toes, back half turned' },
  ];
  return {
    id: 'salute-run-in', number: 8, name: 'Swagger, salute and run-in', uk: '', translit: '',
    gist: 'Swagger forward, stroke the moustache, salute, then run in and drop into a deep squat.',
    summary: 'A solo, three seconds. A dancer swaggers out of the line toward the audience: from crossed feet he steps out, strokes his moustache with the right hand, takes a long high-kneed step and salutes with the left hand at the cap. Then he turns to his left and runs: one long step with the right fist up in front of the face and the left hand behind the back, a swing of the right leg forward and up, a low hop off the left toe, and down into a deep squat with his back half turned to the audience. The next move starts from that squat.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The dancer walks out of the line of men, and for the first half the men standing behind him wear the same uniform; automatic tracing lost him there and drew him loosely in the run, so on this move every joint was placed by eye, on all 91 frames, from enlargements. His feet were followed in pictures fixed to the ground, where a planted boot stays on one spot. The camera swings about 9 degrees to follow him; that was measured from the background and removed. His size was taken from his own height as he approaches. His footprints were read from the film\'s floor: a boot planted further down the picture is nearer the camera, and each foot is held on the spot found that way. That shows the walk for what it is: because he comes straight at the lens the steps look small, but they are long, about 0.4, 1.1, 1.2 and 1.6 metres, and after the long step onto the left foot the right foot trails on its toe. In all he comes about 3 metres toward the camera and 3.7 metres across. Each footprint is good to 10 or 15 cm, not better. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out so the mannequin does not stutter. Depth is inferred, since there is one camera. The least certain parts: during the swagger his legs are dark against the dark trousers of the men behind, so which leg is in front in the crossed stance and how the right foot is held behind the left leg are estimates: it is drawn tucked behind the standing calf and brought round the outside of the standing foot. Between the salute and the step across, the right foot is drawn dragging along the floor, because boot and shadow merge there. The right hand at the moustache and the left hand at the side of the cap\'s peak are placed on the mannequin\'s own face, because a few pixels cannot say how far in front of the face a hand is. As he turns side-on the left arm is hidden by his body for three frames; it is drawn swinging past his far side. The left hand behind the back in the run shows only as a pale spot past the edge of the back for three frames. The hop is about 5 cm off the ground, read from the gap between the toe and its shadow. In the squat he has turned his back to the camera, so the knees and the left arm are hidden and were placed to fit the outline. After that, the steps were tidied by hand: the right boot slid 2.7 metres across the floor while it was meant to be planted, so each boot now stays put while it is down and lifts to step where the body moves on, and the floor contacts follow the boots.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'strut', label: 'Swagger', t0: 0, t1: 103.2 - t0, inPlace: false },
      { id: 'salute', label: 'Salute', t0: 103.0 - t0, t1: 103.95 - t0, inPlace: false },
      { id: 'run', label: 'Run, hop', t0: 103.85 - t0, t1: 105.0 - t0, inPlace: false },
      { id: 'squat', label: 'Squat', t0: 104.75 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function squatKicksStraddle(): Move {
  const data = squatKicksStraddleJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 113.42, label: 'Start: left side to the audience, drop into a squat' },
    { t: 113.6, label: 'Deep squat on the toes, knees to your right' },
    { t: 113.85, label: 'Jump out of the squat, legs opening wide' },
    { t: 114.08, label: 'Straddle: land on both heels, legs wide, toes up' },
    { t: 114.25, label: 'Hold the straddle; the right fist lifts beside the head' },
    { t: 114.42, label: 'Jump back in, feet together, turning side-on again' },
    { t: 114.68, label: 'Kick 1, low: right leg out in front, toes up' },
    { t: 114.91, label: 'Foot back under you, a small bounce on both toes' },
    { t: 115.08, label: 'Kick 2, change feet: left leg at hip height' },
    { t: 115.42, label: 'Foot back under you, bounce' },
    { t: 115.62, label: 'Kick 3, low, right leg again' },
    { t: 115.88, label: 'Jump out, legs opening' },
    { t: 116.15, label: 'Straddle on the heels, facing the audience' },
    { t: 116.4, label: 'Jump back in to the side-on squat' },
    { t: 116.68, label: 'Kick 4, low, right leg' },
    { t: 117.08, label: 'Kick 5, left leg, a little above hip height' },
    { t: 117.58, label: 'Kick 6, low; the left hand reaches down behind' },
    { t: 117.85, label: 'Jump out, legs opening' },
    { t: 118.12, label: 'Straddle on the heels, facing the audience' },
    { t: 118.38, label: 'Jump back in to the side-on squat' },
    { t: 118.62, label: 'Kick 7, low, right leg' },
    { t: 119.02, label: 'Kick 8, left leg at hip height; right hand swings forward' },
    { t: 119.49, label: 'Kick 9, right leg, the highest: above hip height' },
    { t: 119.69, label: 'Spring up out of the squat, arms flung wide' },
    { t: 119.84, label: 'A small jump, turning to face the audience' },
    { t: 119.99, label: 'Land in a squat facing the audience, knees apart' },
    { t: 120.25, label: 'Rising to stand, hands clasped at the chest' },
  ];
  return {
    id: 'squat-kicks-straddle', number: 9, name: 'Squat kicks with straddle', uk: 'Присядка', translit: 'prysiadka',
    gist: 'The classic squat kick: in a deep squat, jump out to a wide straddle, then three kicks in front, right, left, right. Three times.',
    summary: 'A solo, seven seconds: the classic squat-kick step. The dancer drops into a deep squat and stays down for the whole phrase. Turned side-on with his chest to the audience, he throws one leg straight out in front with the toes up, three kicks in a row, changing feet with a small hop between them: right leg low, left leg at hip height, right leg low. Before each set of three he jumps out into a wide straddle on both heels facing the audience, and back in. Three sets, the last one climbing to the highest kick; then he springs up with his arms flung wide, lands in a squat facing the audience and rises with his hands clasped at his chest (the trace ends as he straightens). One beat is half a second: straddle, kick, kick, kick.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The soloist dances right in front of the standing men, who wear the same uniform, and automatic tracing cannot tell him from them; every joint was placed by eye on all 206 frames, from enlargements of three to five times, and blended between the readings in pictures fixed to the ground. The camera follows him about 5 degrees and closes in by a fifth; both were measured from the background and removed. This is the last seven seconds of a longer solo: for the eight seconds before it he does the same kicks travelling away with his back turned, too hidden to trace, and after he stands up he hops round and walks off, which is left out. Depth is inferred, since there is one camera, and on this move more than usual is estimated. His hips are hidden under the tunic: they are placed one trunk length below the chest and sitting back over the supporting heel, where the edge of his seat shows. In the squat the right leg is behind the left and both are black against the black trousers of the men behind; the kicking foot was read on every kick (heel, toe, and for the high kicks the places where the leg covers the road between the men\'s legs), the knees were placed to fit the outline. The legs take turns, right, left, right in each set, changing feet with a small hop: in the side-on view his black boots merge, so the middle kick of each set was moved to the left leg, with the arms swapped to match, after a close watch of the film showed the legs alternating. The kicking leg is drawn straight and straight ahead of the hips; the film cannot say whether it angles a little toward the audience. In the straddles the film shows his left foot a little further from the camera than his right; the mannequin lands square, both heels on the floor. Of the arms, the left hand is seen on most kicks (reaching down behind him on the low kicks, swinging forward on the high ones) and the right fist on the low ones; the rest, and both elbows through most of the move, follow the clearest repetition. The small bounces between kicks are drawn with the toes on the floor; only the jumps into and out of the straddles and the last small jump leave it. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out so the mannequin does not stutter.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'phrase', label: 'One set', t0: 113.78 - t0, t1: 115.85 - t0, inPlace: false },
      { id: 'straddle', label: 'Straddle', t0: 113.75 - t0, t1: 114.6 - t0, inPlace: false },
      { id: 'kicks', label: 'Three kicks', t0: 114.5 - t0, t1: 115.85 - t0, inPlace: false },
      { id: 'end', label: 'Last kick, stand', t0: 119.25 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function bowKneeHops(): Move {
  const data = bowKneeHopsJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 131.65, label: 'Start: land from a small jump, hands at the belt' },
    { t: 131.85, label: 'Deep squat, knees wide, toes turned out' },
    { t: 132.03, label: 'Rise, right hand toward the cap, left fist to hip' },
    { t: 132.15, label: 'Right hand at the cap, left fist on the hip' },
    { t: 132.33, label: 'Bow from the waist, right hand sweeps down' },
    { t: 132.5, label: 'Deepest point of the bow' },
    { t: 132.7, label: 'Straighten up, the right hand coming back up' },
    { t: 132.93, label: 'Both hands at the chest' },
    { t: 133.07, label: 'A small jump; the arms start to open' },
    { t: 133.5, label: 'Arms out in a T' },
    { t: 133.63, label: 'Another small jump, arms in the T' },
    { t: 133.87, label: 'Land with the feet crossed' },
    { t: 134.13, label: 'Knee hops on the right, left shin flicks out' },
    { t: 134.4, label: 'Left foot flicked out, low' },
    { t: 134.87, label: 'Wide stance, arms come in' },
    { t: 135.1, label: 'Arms folded across the chest' },
    { t: 135.2, label: 'A jump with the arms folded' },
    { t: 135.4, label: 'Land on the right, left heel flicks up behind' },
    { t: 135.67, label: 'Left foot down, arms still folded' },
    { t: 135.97, label: 'Folded arms rise to the chin and swing left' },
    { t: 136.27, label: 'Arms open, right leg stretches out low to the side' },
    { t: 136.8, label: 'Arms out in a T, standing tall on both feet' },
    { t: 137.4, label: 'Hold the T, small bounces' },
    { t: 137.8, label: 'Right leg swings out to the side, straight' },
    { t: 137.94, label: 'Right foot at hip height, out to the side' },
    { t: 138.04, label: 'The right leg comes forward, knee first' },
    { t: 138.15, label: 'Right foot down, ready to drop into the squat' },
  ];
  return {
    id: 'bow-knee-hops', number: 10, name: 'Bow and T-arm knee hops', uk: '', translit: '',
    gist: 'Land in a squat, bow with a hand from the cap, then knee hops with the arms in a T.',
    summary: 'A solo, six and a half seconds, by the middle one of three men who dance side by side and come toward the audience. He lands from a jump into a deep squat, rises with the right hand to the cap and bows from the waist, the hand sweeping down past the knee, the left fist on the hip. Then he straightens, opens the arms into a T and hops: small jumps, a crossed landing, and knee hops on the right foot with the left shin flicked out to the side. The arms fold across the chest for a jump that lands on the right foot with the left heel flicked up behind, rise to the chin and open again while the right leg stretches out to the side. He stands tall in the T, swings the right leg out to the side at hip height, brings it forward and down, and the next move drops into the squat from there.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. He dances in front of the standing men, but his body is mostly against the sky and the road, so automatic tracing holds while he is upright; the squat, the bow, the folded arms and the last kick were placed by eye from enlargements, where the tracing lost him or drew him wrong, and it jumped to the man behind him for a moment. All through the move the camera zooms out (to 0.84) while the three men come toward it, about 3 metres in six seconds; the zoom was measured from the clouds and removed, and his distance comes from his own height as he approaches. The four small jumps were read from the gap between his boots and their shadows; the knee hops in between keep the standing foot on the floor. Depth is inferred, since there is one camera, and on this move the least certain parts are: the bow, where his head is hidden behind his shoulders (it is drawn hanging forward along the spine, the trunk tipped toward the audience and the legs straight under the hips); which forearm lies on top when the arms are folded (the left hand shows, so the left forearm is drawn in front); the hop with folded arms, where the left shin is hidden behind his own thigh and the boots of the men behind him (it is drawn folded back behind him, the only way the short outline allows; an earlier build drew that foot out to the side, on a boot of the man behind); and the last kick, which shows as a leg swinging out to the side and then coming forward toward the camera, so how far forward it comes is an estimate. The lens is not known; the distances come from an assumed focal length and are good to a fifth. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out so the mannequin does not stutter.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'bow', label: 'Squat, bow', t0: 0, t1: 133.0 - t0, inPlace: false },
      { id: 'thops', label: 'T-arm hops', t0: 132.95 - t0, t1: 134.8 - t0, inPlace: false },
      { id: 'fold', label: 'Folded arms', t0: 134.75 - t0, t1: 136.4 - t0, inPlace: false },
      { id: 'kick', label: 'T, side kick', t0: 136.6 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function leaningSquatKicks(): Move {
  const data = leaningSquatKicksJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // The traced four seconds (face on, 2:34.8 to 2:38.6) keep their own key times.
  const U = [154.76, 155.16, 155.62, 156.02, 156.49, 156.89, 157.32, 157.76, 158.19, 158.59];
  const K: [number, string][] = [[154.95, 'low'], [155.36, 'high'], [155.79, 'low'], [156.19, 'high'], [156.69, 'low'], [157.09, 'high'], [157.52, 'low'], [157.92, 'high'], [158.39, 'low']];
  const keys: { t: number; label: string }[] = [
    ...U.map((t, i) => ({ t, label: i === 0 ? 'Face on: half squat, arms folded, chin up' : 'Up on both feet, knees forward' })),
    ...K.map(([t, h]) => ({ t, label: h === 'high' ? 'Squat on the right, high left kick, sole showing' : 'Squat on the left, small right kick' })),
  ];
  // The rest of the solo keeps the same beat: a high kick every 25.6 film frames, a small one between.
  const F = 29.97, HIGH = 4681 / F, P = 25.6 / F;
  const part = (t: number) => t < 139.2 ? 'wide' : t < 144.8 ? 'front' : t < 146.1 ? 'turn' : t < 152.0 ? 'side' : t < 154.3 ? 'back' : t > 162.9 ? 'end' : 'front';
  for (let k = -20; k <= 8; k++) {
    for (const [dt, high] of [[0, true], [P / 2, false]] as [number, boolean][]) {
      const t = HIGH + k * P + dt;
      if (t < t0 + 0.1 || t > t0 + duration - 0.05 || (t > 154.7 && t < 158.7)) continue;
      const w = part(t);
      const kick = high ? 'Squat on the right, high left kick' : 'Squat on the left, small right kick';
      keys.push({ t, label: w === 'wide' ? 'Drop into the squat, arms flung wide'
        : w === 'turn' ? 'Kicking while turning side-on'
        : w === 'side' ? (high ? 'Side-on, lean far back, high kick forward' : 'Side-on, lean far back, small kick')
        : w === 'back' ? 'Kicking while turning back to face front'
        : w === 'end' ? 'Arms fling open for the jump'
        : kick });
      const up = t + P / 4;
      if (up < t0 + duration - 0.05 && !(up > 154.7 && up < 158.7) && w !== 'wide' && w !== 'end')
        keys.push({ t: up, label: w === 'side' ? 'Up on both feet, still leaning back' : 'Up on both feet, knees forward' });
    }
  }
  keys.sort((a, b) => a.t - b.t);
  const pairAt = (high: number) => [high - 5.1 / F - t0, high - 5.1 / F + P - t0];
  const [s0, s1] = pairAt(HIGH - 8 * P);
  return {
    id: 'leaning-squat-kicks', number: 11, name: 'Leaning-back squat kicks', uk: 'Присядка', translit: 'prysiadka',
    gist: 'A 25-second solo of squat kicks: bob on every beat, the legs taking turns, left kick high, right kick low, arms folded.',
    summary: 'The whole solo, 2:18 to 2:43 in the film. He drops into a deep squat with his arms flung wide, folds them high on his chest and bobs on the beat, about 2.3 times a second: up on both feet in a half squat, then down on one foot while the other leg kicks out. The legs take turns: the left kicks high with the sole to the audience, then the right kicks low. Midway he turns side-on and leans far back, kicking forward, then turns back to face the audience; at the end the arms fling open for the squat jump.',
    method: 'Four seconds, 2:34.8 to 2:38.6, were traced from the 1965 film of the Alexandrov Ensemble with every joint placed by hand: automatic tracing cannot hold him in front of men in the same uniform. The head was followed by the colour of his face, the legs placed at the top and bottom of every bob and the kicking foot read from the boot sole on every kick, then the body was reshaped so his weight sits over the standing foot. The rest of the solo repeats that traced kick cycle on the film\'s beat (the high kicks fall every 25.6 film frames, checked at a dozen kicks before and after the traced stretch), turned and leaned to match the film by eye. The legs take turns: the high kicks plainly come from the left leg, and the small kicks, where the old film is too dark to tell the boots apart, are drawn with the right, with a small hop to change feet. The kick snaps out in about a tenth of a second; it was eased over three frames, and the ankle held at a natural angle, heel first and toes up.',
    estimate: 'Guessed: everything outside the traced four seconds (2:34.8 to 2:38.6) is the traced kick cycle repeated, so the exact lean in the side-on part, how far he turns and the path across the floor are estimates. Also guessed: which boot makes the small kicks (the right, since the legs take turns). Seen from the film: the beat of every kick, the arms flung wide then folded, the turn side-on with the strong lean back, the turn back to the front and the arms opening at the end.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole solo', t0: 0, t1: duration, inPlace: false },
      { id: 'pair', label: 'High and low kick', t0: 156.02 - t0, t1: 156.89 - t0, inPlace: true },
      { id: 'side', label: 'Side-on lean back', t0: s0, t1: s1, inPlace: true },
    ],
    traced: { t0: 154.755 - t0, t1: 158.592 - t0 },
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function squatJump(): Move {
  const data = squatJumpJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 163.43, label: 'Start: deep squat on the right, arms wide' },
    { t: 163.5, label: 'Spring up, right arm overhead' },
    { t: 163.63, label: 'Up on the feet, knees soft, right arm high' },
    { t: 163.8, label: 'Arms come down in front; the knees open' },
    { t: 163.96, label: 'Deep squat, knees wide, hands together at the chest' },
    { t: 164.13, label: 'Drive up out of the squat, hands rising' },
    { t: 164.23, label: 'Forearms crossed in front of the face; take off' },
    { t: 164.4, label: 'In the air: forearms crossed above the head' },
    { t: 164.56, label: 'Land with the feet apart, arms coming down' },
    { t: 164.63, label: 'End of the move: feet apart, hands at the hips' },
  ];
  return {
    id: 'squat-jump', number: 12, name: 'Jump out of the squat', uk: '', translit: '',
    gist: 'Spring up from the last kick, drop into a squat, then jump straight up with the forearms crossed overhead.',
    summary: 'This ends the long squat-kick solo, one and a quarter seconds at 2:43.4 to 2:44.6 in the film. From the last kick he springs up with the right arm thrown overhead and the left out to the side, comes down into a deep squat with the knees wide and the hands at the chest, then drives straight up into a jump with the forearms crossed in front of the face and over the head. He lands with the feet apart, coming toward the audience, as the camera cuts away.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. He dances in front of men in the same uniform, close to the camera, and moves fast, so automatic tracing only half holds him: every joint was placed by eye on 21 frames (the tracing was used as a guide where it held, in the squat) and the frames between are blended. The jump was read from the gap between his boots and their shadows; during it his head goes out of the top of the picture and is placed under the crossed arms. Depth is inferred, since there is one camera; the least certain parts are the arms while they swing (blurred in the film), which forearm is in front when they cross, and the legs in the first squat, hidden by the tunic skirt. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'jump', label: 'Squat and jump', t0: 163.9 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function barrelJumps(): Move {
  const data = barrelJumpsJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 194.26, label: 'Land, already turning to your right' },
    { t: 194.33, label: 'Back to the audience, arms out wide, both feet down' },
    { t: 194.43, label: 'Still turning to your right, now facing the audience again' },
    { t: 194.53, label: 'Push off both feet, arms out' },
    { t: 194.73, label: 'Top of the jump: knees tucked up, arms out' },
    { t: 194.93, label: 'Coming down facing the audience, legs reaching for the floor' },
    { t: 195.06, label: 'Land and keep turning right' },
    { t: 195.26, label: 'Round to the front again, arms in a T' },
    { t: 195.53, label: 'Second jump: knees tucked up in front' },
    { t: 195.83, label: 'Land and turn to your right again' },
    { t: 195.93, label: 'Back to the audience' },
    { t: 196.06, label: 'Facing front, arms wide, ready for the next jump' },
  ];
  return {
    id: 'barrel-jumps', number: 16, name: 'Barrel jumps in a circle', uk: '', translit: '',
    gist: 'Jump straight up with the knees tucked and the arms wide, then land and spin a full turn. Loop one jump to practise.',
    summary: 'This solo is about fifteen tucked jumps in a row, one every 0.8 seconds, travelling round in a circle (3:11.6 to 3:24 in the film); two of them are traced here, 3:14.3 to 3:16.1, where he is clear against the sky. Each one is a jump straight up from both feet with the knees pulled up in front and the feet tucked under, arms held out wide; he lands on both feet and spins a full turn to his right on the spot (back to the audience halfway round) before the next jump. Loop one jump to practise it.',
    method: 'Traced automatically from the 1965 film of the Alexandrov Ensemble: he is mostly against the sky, and the tracer was kept on him with a box that follows his hips (at the top of each jump it otherwise jumps to the men standing behind). The camera follows him, swinging and tilting up with every jump; that was measured from the clouds and the bushes and taken out. Which way he faces in the spins was read by hand from the film; the tracer takes his back for his front for a frame or two there, and his front for his back at the top of each tuck, where the belt buckle and his face settle it. The knees were set in front of the body at the top of each jump, and the arms kept where the tracer saw them as they whip round. His hips rise about half a metre, and the fall of the body in the air matches gravity (10.1 m/s²), which checks the scale. Depth is inferred, since there is one camera; the least certain parts are how far the knees come toward the audience in the tuck (the shins touch there), and the arms in the air, which blur. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out. After tracing, the turn was reshaped by hand: the trace swung his hips back about 140 degrees at the top of each jump and snapped them forward again, so the turn to his right now goes one way only and is held through each jump, and at each top the knees were set pulled up in front with the feet tucked under and the arms out wide.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One jump and turn', t0: 194.53 - t0, t1: 195.33 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function bentOverKicks(): Move {
  const data = bentOverKicksJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 225.63, label: 'Folded right over, head down, hands by the boots' },
    { t: 225.83, label: 'Left leg kicks out to the side, stay folded' },
    { t: 226.00, label: 'Back to both feet under you' },
    { t: 226.13, label: 'Kick the right leg out to your right side' },
    { t: 226.39, label: 'Left kick again' },
    { t: 226.66, label: 'Right kick again' },
    { t: 226.83, label: 'Lift the chest, come up into a squat' },
    { t: 227.10, label: 'Small spring with the arms flung out wide' },
    { t: 227.40, label: 'Sink into a deep squat, arms swinging in' },
    { t: 227.63, label: 'Drive up out of the squat' },
    { t: 227.90, label: 'Stand tall, arms out, chest up' },
  ];
  return {
    id: 'bent-over-kicks', number: 17, name: 'Bent-over kicks', uk: '', translit: '',
    gist: 'Folded right over, kick one leg then the other out to the side, then spring up with the arms wide.',
    summary: 'This solo is danced by two men side by side for about nine seconds (3:38.6 to 3:47.6 in the film): folded right over, heads down, they kick one leg and then the other out to the side, then spring up and stand with the arms thrown wide. The last 2.3 seconds of the right-hand man are traced here, 3:45.6 to 3:47.9: four kicks, then up through a squat to standing. Loop one pair of kicks to practise the folded part.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. While he is folded over, all the camera sees is the top of his cap, his shoulder boards, his hands and his boots, so automatic tracing cannot find him; those 39 frames were placed by eye on 17 of them and blended between, from the cap, the red shoulder boards, the pale hands and the boots, and the kicking foot was read on each kick. As he comes up the tracer holds him and was used as it stands. The camera tilts up and draws back a little as he rises; that was measured from the background and taken out, and his size comes from his cap and from his legs as he comes up. Depth is inferred, since there is one camera, and on the folded part much of it is estimated: the hips and knees are hidden under his body, so how high the hips are (drawn about half a metre up, knees bent under the body) and how far the head tucks under are guesses that fit the outline; the kicks are drawn straight out to the side. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'kicks', label: 'Two kicks', t0: 225.70 - t0, t1: 226.23 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function squatSpin(): Move {
  const data = squatSpinJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 255.19, label: 'Deep squat on the toes, facing the audience, arms out' },
    { t: 255.49, label: 'Quarter turn left, still low' },
    { t: 255.89, label: 'Hold a moment, then keep turning left' },
    { t: 256.39, label: 'Back to the audience, still in the squat' },
    { t: 256.79, label: 'Keep turning: side on the other way' },
    { t: 257.39, label: 'Facing front again: one full turn done' },
    { t: 257.76, label: 'Stay low, swing both knees right, almost to the floor' },
    { t: 258.26, label: 'Swing the knees across to the left' },
    { t: 258.76, label: 'Knees to your right again, arms with them' },
    { t: 259.26, label: 'Knees to your left' },
    { t: 259.86, label: 'Knees to your right' },
    { t: 260.39, label: 'Knees to your left' },
    { t: 260.93, label: 'Knees right one last time' },
    { t: 261.60, label: 'Rise straight up out of the squat' },
    { t: 261.86, label: 'Standing tall, arms opening out to the sides' },
    { t: 262.03, label: 'Jump straight up, legs together, arms wide' },
    { t: 262.33, label: 'Land on both feet, arms still out' },
  ];
  return {
    id: 'squat-spin', number: 20, name: 'Squat spin', uk: '', translit: '',
    gist: 'Turn once round in a deep squat, swing both knees from side to side, then rise and jump.',
    summary: 'A solo, 4:15.2 to 4:22.5 in the film. From a deep squat on the toes he turns once round to his left, still low (about 2.2 seconds). Then, staying low, he swings both knees together from side to side, almost to the floor, about once a second, the arms swinging with them: one arm thrown out, the other hand to the chest. He ends by rising straight up and jumping with the legs together and the arms wide.',
    method: 'Placed by hand and traced from the 1965 film of the Alexandrov Ensemble. He dances right in front of the ensemble, whose blue breeches and brown tunics are the same as his, and the tracer loses him as soon as he turns. For the turn the way he faces was read from the film frame by frame (face, cap peak, belt buckle, back seam, which way the knees point), and his head and hips were read on a pixel grid every tenth of a second; a deep squat on the toes was turned to that facing and placed there. The knee swings, the rise and the jump were traced, with the way he faces read by hand on every swing; where the tracer lost him (about a dozen short moments, and the top of the jump, where it jumped to a man behind him) the frames were placed by hand or blended across. The arms are the roughest part: in the turn the mannequin holds them out where the film swings them, and in the knee swings the film blurs them, so their exact path is an estimate. Where both knees swing to one side the film shows the two knees one over the other, and the mannequin\'s thighs brush through each other for a few frames there; in the film the swings also reach a little further to the side. The camera follows him and tilts up for the jump; that was measured from the background and taken out. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out. After that, the squat was reshaped by hand to stay deep and on the toes through the turn, with planted feet held still, and the knee swings set to go together from side to side about once a second, almost to the floor, the arms swinging with them.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'turn', label: 'The full turn', t0: 255.19 - t0, t1: 257.39 - t0, inPlace: true },
      { id: 'swings', label: 'Knee swings', t0: 257.74 - t0, t1: 260.93 - t0, inPlace: true },
      { id: 'jump', label: 'Rise and jump', t0: 261.45 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function finalLunge(): Move {
  const data = finalLungeJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 303.10, label: 'Stand in the line, arms linked' },
    { t: 303.50, label: 'Let go and drop' },
    { t: 303.70, label: 'Down on the left knee, hands low' },
    { t: 303.90, label: 'Sweep both arms up over the head' },
    { t: 304.04, label: 'Shoot the right leg straight out to the side' },
    { t: 304.17, label: 'Final pose: right leg out, left arm up. Hold' },
  ];
  return {
    id: 'final-lunge', number: 23, name: 'Final lunge pose', uk: '', translit: '',
    gist: 'Drop onto the left knee, sweep the arms overhead, then shoot the right leg out to the side and hold.',
    summary: 'The last pose of the dance (5:03.1 to 5:05.6 in the film). The line of men lets go; the front row drops onto the left knee, sweeps both arms up over the head, then shoots the right leg straight out to the side and holds, right arm down toward the leg and left arm up and out, while the back row stands behind with one arm raised. This is the middle man of the front row, held until the picture fades.',
    method: 'From the 1965 film of the Alexandrov Ensemble. The tracer follows him while he stands in the line; from the drop to the end he is in front of the back row, whose arms cross his, so those frames were placed by hand from enlarged frames with a pixel grid. He comes about a metre toward the camera as he drops, which was measured from the size of his cap. How far the arms are turned toward the camera, and the hidden left foot behind the kneeling knee, are estimates. The camera pans and tilts a little; that was measured from the background and taken out. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out. After that, the drop was reshaped by hand: the first version glided 90 cm at kneeling height with no foot down and knelt 1.4 seconds late, so he now drops straight down onto the left knee by 0.6 s, sweeps the arms up over the head, shoots the right leg out to the side at 0.94 s and holds with the back upright.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'drop', label: 'Drop to the pose', t0: 303.47 - t0, t1: 304.30 - t0, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function lowLungeStrides(): Move {
  const data = lowLungeStridesJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own.
  const keys = [
    { t: 210.48, label: 'Facing left, the left foot reaches far forward' },
    { t: 210.75, label: 'Deep lunge on the left, right arm reaches forward' },
    { t: 211.05, label: 'Rise, turning to face front, arms wide' },
    { t: 211.25, label: 'Keep turning right until you face the other way' },
    { t: 211.48, label: 'Lower lunge on the right, left arm reaches down' },
  ];
  return {
    id: 'low-lunge-strides', number: 28, tag: 'G5', name: 'Low lunging strides', uk: '', translit: '',
    gist: 'A very deep lunge one way, a turn through facing front, and a deep lunge the other way.',
    summary: 'While the group stands in a ring, dancers cross in front with long, very low lunges. This is one of them, side on against the sky: a deep lunge one way with the opposite arm reaching forward, a rise that turns him through facing the audience, and a deep lunge the other way. About one second.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 3:30.5 to 3:31.5. The camera is very low, looking up at the dancers against the sky, and pans to follow him; the pan was measured from the background and taken out. The tracer picked him up as he came clear of the group and followed him well; it slipped on two single frames, which were blended across. The move stops at the bottom of the second lunge: after it he leans far over and springs into the next stride, and the tracer loses his lifted leg. Which way he faces was read from the film by hand: side on one way, through the front, side on the other way. Depth is inferred, since there is one camera, and with the camera this low the floor gives little help with it. The dancers before and after him do the same stride; their lunges are hidden behind the ring of men.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'turn', label: 'Lunge, turn, lunge', t0: 210.6 - t0, t1: duration, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function linkedSquatKicks(): Move {
  const data = linkedSquatKicksJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own.
  const keys = [
    { t: 300.23, label: 'Low on the right, arms linked: left leg kicks' },
    { t: 300.36, label: 'The left foot comes down wide' },
    { t: 300.49, label: 'Deep squat on both feet, knees wide, heels up' },
    { t: 300.73, label: 'Right leg kicks forward at hip height' },
    { t: 300.96, label: 'Both feet down again in the squat' },
    { t: 301.20, label: 'Left leg kicks again' },
  ];
  return {
    id: 'linked-squat-kicks', number: 29, tag: 'G6', name: 'Linked-line squat kicks', uk: '', translit: '',
    gist: 'Arms linked in a line, squat on the toes and kick one leg forward, then the other.',
    summary: 'Near the end of the dance the whole company links arms in a long line and dances low: a squat on the toes with knees wide, kicking one leg forward, then the other, about twice a second. This is one man near the middle of the front line, for one full round of left and right kicks.',
    method: 'Placed by hand over a traced figure, from the 1965 film of the Alexandrov Ensemble, 5:00.2 to 5:01.4. The plan called this a squat bounce; frame by frame it turns out to be squat kicks. He is about 130 pixels tall, his arms are linked with the men beside him and a second row dances right behind, so the tracer followed his head and shoulders but not his legs, pulled his hands in toward his elbows, and lost him altogether on several frames, which were blended across. His arms are kept out to the sides as the film shows them, and his hips and legs were placed by eye on twelve frames, every tenth of a second or so, and blended between: the straight right kick shows as the pale boot sole held at hip height, the left kicks go out at an angle with the knee softer. The camera looks along the line and follows it a little. The least certain parts: how high the left kicks go and how far they reach toward the audience, the depth of the squat between the kicks (the knees are hidden by the men behind; he comes up a little between kicks), and the forearms, which are joined to the neighbours\' hands. After that, the squat and the kicks were reshaped by hand: he sits low on his toes with the knees wide and the heels up, the feet are held still on the floor, and each kick is set as a straight leg forward at hip height, sole to the audience (left, right, left), which replaced the softer, angled left kicks of the first version.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
      { id: 'cycle', label: 'Left and right kick', t0: 300.26 - t0, t1: 301.2 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

export const MOVES: Move[] = [turnOut(), leanJump(), kickAndLeap(), skipsAndKick(), leapKickDrop(), hopTurnCalls(), linkedLineLean(), leapRunLookout(), squatAccordion(), highKickGesture(), saluteRunIn(), squatKicksStraddle(), crossingWalk(), bowKneeHops(), leaningSquatKicks(), squatJump(), travellingSquatSpin(), oneLegHops(), roznizhka(), barrelJumps(), lowLungeStrides(), bentOverKicks(), bootSlapSquatKicks(), sideSplitSquat(), squatSpin(), backToBackSquatKicks(), accordionHopSpin(), linkedSquatKicks(), finalLunge()];
export const SOLO_MOVES = 23, GROUP_STEPS = 6;      // solo and duet moves, and steps danced by a group, in the film
export const TOTAL_MOVES = SOLO_MOVES + GROUP_STEPS;

// ---------- Sampling ----------
const a3 = V(), b3 = V();
function lerpInto(out: Vector3, arr: V3[], i0: number, i1: number, a: number, unit: boolean) {
  const p = arr[i0], q = arr[i1];
  out.set(p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a, p[2] + (q[2] - p[2]) * a);
  if (unit) out.normalize();
  return out;
}

export interface SampleOpts { mirror: boolean; loop: LoopDef }

/** Where the dancer's travel is anchored. A loop that plays on the spot has the net travel of the
 *  loop taken out evenly, so that its end joins its start. */
function travelOffset(m: Move, loop: LoopDef, t: number, out: Vector3) {
  const d = m.data, root = d.pose.root, n = d.frames - 1;
  if (!loop.inPlace) {
    out.set((root[0][0] + root[n][0]) / 2, 0, (root[0][2] + root[n][2]) / 2);
    return out;
  }
  const ia = Math.round(loop.t0 * d.fps), ib = Math.min(n, Math.round(loop.t1 * d.fps));
  const u = (t - loop.t0) / (loop.t1 - loop.t0);
  out.set(root[ia][0] + (root[ib][0] - root[ia][0]) * u, 0, root[ia][2] + (root[ib][2] - root[ia][2]) * u);
  return out;
}

const off = V(), dir = V();
export function samplePose(m: Move, t: number, P: Pose, o: SampleOpts) {
  const d = m.data, p = d.pose;
  const f = Math.min(d.frames - 1, Math.max(0, t * d.fps));
  const i0 = Math.floor(f), i1 = Math.min(d.frames - 1, i0 + 1), a = f - i0;
  const mx = o.mirror ? -1 : 1;
  travelOffset(m, o.loop, t, off);

  lerpInto(P.pel, p.root, i0, i1, a, false).sub(off);
  lerpInto(P.sd, p.spine, i0, i1, a, true);
  lerpInto(P.hipAxis, p.hipAxis, i0, i1, a, true);
  lerpInto(P.shAxis, p.shAxis, i0, i1, a, true);
  lerpInto(P.headDir, p.head, i0, i1, a, true).lerp(P.sd, d.headBlend ?? 0.5).normalize();
  lerpInto(P.face, p.face, i0, i1, a, true);
  lerpInto(P.camPos, d.film.pos, i0, i1, a, false).sub(off);
  P.camTilt = d.film.tilt[i0] + (d.film.tilt[i1] - d.film.tilt[i0]) * a;
  P.camPan = (d.film.pan[i0] + (d.film.pan[i1] - d.film.pan[i0]) * a) * mx;
  const zm = d.film.zoom;                       // a lens that zooms during the shot (1 = the move's focal length)
  P.camZoom = zm ? zm[i0] + (zm[i1] - zm[i0]) * a : 1;
  if (o.mirror) {
    for (const v of [P.pel, P.sd, P.headDir, P.face, P.camPos]) v.x = -v.x;
    P.hipAxis.set(P.hipAxis.x, -P.hipAxis.y, -P.hipAxis.z);     // right-to-left axis, seen in a mirror
    P.shAxis.set(P.shAxis.x, -P.shAxis.y, -P.shAxis.z);
  }
  P.chest.copy(P.pel).addScaledVector(P.sd, BODY.chest);
  P.neck.copy(P.pel).addScaledVector(P.sd, BODY.spine);
  P.head.copy(P.neck).addScaledVector(P.headDir, BODY.head);

  for (let s = 0; s < 2; s++) {
    const sx = s === 0 ? -1 : 1, q = P.side[s];
    const src: SideTrack = (s === 0) !== o.mirror ? p.r : p.l;
    const get = (arr: V3[]) => { lerpInto(dir, arr, i0, i1, a, true); dir.x *= mx; return dir; };
    q.hip.copy(P.pel).addScaledVector(P.hipAxis, sx * BODY.hipHalf); q.hip.y -= BODY.hipDrop;
    q.kn.copy(q.hip).addScaledVector(get(src.thigh), BODY.thigh);
    q.an.copy(q.kn).addScaledVector(get(src.shin), BODY.shin);
    q.to.copy(q.an).addScaledVector(get(src.foot), BODY.foot);
    if (q.to.y < BODY.toeH) {            // toes never sink into the floor
      // Tip the foot up about the ankle, keeping its length and the way it points across the floor, until the
      // toe is at toe height. An ankle below toe height tips the toes up.
      const dy = Math.max(-1, Math.min(1, (BODY.toeH - q.an.y) / BODY.foot));
      a3.subVectors(q.to, q.an); a3.y = 0;
      const h = a3.length(), flat = Math.sqrt(1 - dy * dy);
      if (h > 1e-6) a3.multiplyScalar(flat / h); else a3.set(0, 0, flat);
      a3.y = dy;
      q.to.copy(q.an).addScaledVector(a3, BODY.foot);
    }
    q.sh.copy(P.neck).addScaledVector(P.sd, -BODY.shDrop).addScaledVector(P.shAxis, sx * BODY.shHalf);
    q.el.copy(q.sh).addScaledVector(get(src.upper), BODY.upper);
    q.ha.copy(q.el).addScaledVector(get(src.fore), BODY.fore);
    q.tip.copy(q.ha).addScaledVector(b3.copy(get(src.hand)).lerp(a3.subVectors(q.ha, q.el).normalize(), 0.5).normalize(), BODY.hand);
  }
}
