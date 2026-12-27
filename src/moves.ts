// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import { Vector3 } from 'three';
import type { Body, Move, MoveData, Pose, V3, LoopDef } from './types';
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
/** The lengths of the body a pose is of: his, unless the pose brings its own (the women). */
export const bodyOf = (P: Pose): Body => P.body ?? BODY;

function V() { return new Vector3(); }
export function makePose(): Pose {
  const side = () => ({ sh: V(), el: V(), ha: V(), tip: V(), hip: V(), kn: V(), an: V(), to: V() });
  return { pel: V(), sd: V(), chest: V(), neck: V(), head: V(), headDir: V(), headUp: V(), face: V(), hipAxis: V(), shAxis: V(),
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
    summary: 'Two kicks to warm up, then eight jumps in a row. He hops twice on the right foot with the left leg kicked forward and out, gathers himself, and springs: each jump opens the legs wide to the sides while the body folds forward and the hands reach for the toes. After the eighth he sinks, takes one small hop and finishes with the arms out.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. Automatic tracing folded him face down at the top of each jump with his legs only 50 to 90 degrees apart, where the film shows them straight and wide to the sides, so the tops were placed by eye. The two kicks before the jumps were also read by eye: they go forward and out to his left. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Depth, toward and away from the camera, is worked out and not measured.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One jump', t0: 184.33 - t0, t1: 185.22 - t0, inPlace: true },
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
    { t: 239.81, label: 'Deep squat, clap beside the head on your right' },
    { t: 239.94, label: 'Push off, both hands sweep down past the knees' },
    { t: 240.06, label: 'In the air: both legs kick out together, low' },
    { t: 240.32, label: 'Land in the squat and clap' },
    { t: 240.59, label: 'Again: both feet out at once' },
    { t: 240.89, label: 'Squat and clap: one jump every half second' },
  ];
  return {
    id: 'boot-slap-squat-kicks', number: 18, name: 'Two-foot kick squat jumps', uk: '', translit: '',
    gist: 'From a squat with a clap beside the head, spring up and kick both legs out in front together. Two jumps a second.',
    summary: 'A solo, 3:53.6 to 4:05 in the film: a bareheaded dancer comes toward the camera in a run of squat jumps. From a deep squat, with a clap up beside his head on the right, he springs up and throws both legs out low in front of him at the same moment, side by side and angled a little to his right. His hands sweep down past his knees as he takes off. Then he lands back in the squat and claps again, about two jumps a second. Shown here are two seconds, four jumps.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 3:59.8 to 4:02.0. He is large and clear, but he moves fast and his legs merge with the men behind him, so both legs and both hands were read by eye on 53 frames and a body with real bone lengths, weight and jumps was fitted to them.',
    estimate: 'Estimated: how far toward the camera the boots go, how high each jump goes, and the right arm in the kick, which is partly hidden. Seen from the film: the squat with the clap beside the head, both legs kicked out together in every jump (never one at a time), the hands sweeping down past the knees, and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
      { id: 'pair', label: 'Two jumps', t0: 240.07 - t0, t1: 241.17 - t0, inPlace: true },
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
    { t: 250.15, label: 'Hop: change legs, arms swing down' },
    { t: 250.42, label: 'Beat 2: change. Sit on the left, right leg out' },
    { t: 250.95, label: 'Beat 3: deep squat, shins crossed, knees swung left' },
    { t: 251.22, label: 'Hop: knees wide, arms swing down' },
    { t: 251.48, label: 'Beat 4: deep squat, knees swung right' },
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
    summary: 'Danced low the whole way, with a small hop on every beat. A four-beat phrase: sit on one leg with the other straight out to the side on its heel, change legs, then two very deep squats on the toes with the shins crossed and the knees swung to one side and then the other, the hips turning under a quiet chest. The phrase comes twice, then the knees keep swinging from side to side on the spot, without a hop.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The legs were read by eye on 118 frames, because the tracer loses the crossed legs in front of the ensemble. The rest comes from the tracer, and a body with real bone lengths and weight was fitted to it all. The small sway of the camera was measured from the background and taken out. Least certain: the foot hidden behind the other leg in the crossed squats, and all distances toward the camera.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One phrase', t0: 250.28 - t0, t1: 252.35 - t0, inPlace: true },
      { id: 'swings', label: 'Knee swings', t0: 254.02 - t0, t1: 255.02 - t0, inPlace: true },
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
    { t: 16.75, label: 'Left foot crosses in front. Stand tall, arms in the T' },
  ];
  return {
    id: 'turn-out', number: 1, name: 'Opening hops with a half turn', uk: '', translit: '',
    gist: 'Hop, open into a wide T, small crossing jump; then a half turn and the same again, facing front. Travels sideways.',
    summary: 'The first phrase of the dance, three and a half seconds long. It starts with the back to the audience: a hop with one knee lifted, a landing that opens into a wide stance with the arms in a T, a small crossing jump, then a hop that turns half way round and the same hop and opening again, facing front. The film has two men dancing it side by side. This is the one on the right. The whole phrase travels sideways, about four and a half metres along the floor in one direction: each wide step out is followed by the other foot closing in. The film camera swings to follow the men, so on film they seem to stay in the middle of the picture.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. The travel along the floor is measured from how the background slides past as the camera follows the men. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Three things are estimates: the arms in the first hop, which the film hides behind his back, are close to those of the second hop. The right arm in the last T, hidden behind his partner, follows the left. All depth, toward and away from the camera, is worked out and not measured.',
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
    { t: 17.88, label: 'Turn back to the front, both feet down, knees bent' },
    { t: 18.25, label: 'Jump to your left, leaning right, left arm flung up' },
    { t: 18.50, label: 'Land with the feet crossed, still leaning' },
    { t: 18.90, label: 'Left foot steps out of the cross. Stand up, arms down' },
    { t: 19.10, label: 'Small crossing step, the right foot closing in' },
    { t: 19.36, label: 'Both arms sweep right and up by the head' },
    { t: 19.58, label: 'Left knee swings up, right hand reaches down' },
    { t: 19.77, label: 'Left boot across the right hip, right hand slaps it' },
    { t: 20.00, label: 'Small hop, the left leg unfolds forward and out' },
    { t: 20.32, label: 'Step down on the left foot' },
    { t: 20.46, label: 'Walk on, turned left, right arm forward' },
    { t: 20.62, label: 'Right fist comes to the belt' },
    { t: 20.92, label: 'Face front, left arm sweeps up, right fist on hip' },
  ];
  return {
    id: 'lean-jump', number: 2, name: 'Leaning jump and forward hop', uk: '', translit: '',
    gist: 'A wide lean, a leaning jump with one arm flung up, then a boot slap at the hip and a hop toward the audience.',
    summary: 'The second phrase of the dance, four seconds long, straight on from the opening hops. From the T he tips into a wide lean, sinks for a moment on one leg turned to the side, and jumps with the body leaning and one arm flung up. Then both arms sweep beside the head, the left knee swings up high, the boot crosses to the right hip and the right hand slaps it; the leg unfolds forward and out in a small hop toward the audience, and he steps on and finishes with the left arm sweeping up. The film has two men dancing it side by side. This is the one on the right.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. Most of it comes from automatic tracing; the boot slap, which is over in a tenth of a second and hides the shin, was placed by eye. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Travel to the side is measured from how the background slides past as the camera follows the men. Four things are estimates. How far he hops forward: the film shows him growing by a fifth, which is about 1.8 metres toward the camera in all. That depends on the lens, which is measured only to about a fifth. The left arm during the walk at the end, which his body hides: it is placed with the fist on the hip. The right arm in the first quarter second, hidden behind his partner. And all depth, toward and away from the camera, is worked out and not measured.',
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
    { t: 28.60, label: 'Small hop, left foot closes in' },
    { t: 28.80, label: 'Feet together, knees bent, arms in. Get ready' },
    { t: 28.98, label: 'Spring up, right arm overhead' },
    { t: 29.12, label: 'Land on the left, right leg swings up straight' },
    { t: 29.25, label: 'Top of the kick: right foot at shoulder height' },
    { t: 29.35, label: 'Right hand slaps the leg as it drops' },
    { t: 29.58, label: 'Right foot down, knees bent, hands by the face' },
    { t: 29.80, label: 'Small hop straight up' },
    { t: 29.98, label: 'Land on the right, left shin kicked up behind' },
    { t: 30.32, label: 'Hop round to face front, left leg swings out wide' },
    { t: 30.60, label: 'Wide stance, arms in a T, holding your partner\'s hand' },
    { t: 30.93, label: 'Right foot crosses in front of the left' },
    { t: 31.13, label: 'Left foot steps out to the side' },
    { t: 31.33, label: 'Right foot crosses in front again' },
    { t: 31.53, label: 'Left foot steps out wide, right hand up by the head' },
    { t: 31.78, label: 'Turn left, right leg swings across in front' },
    { t: 31.98, label: 'Leap to your left off the left foot, left leg up behind' },
    { t: 32.15, label: 'Land on the right foot, more than a metre on' },
    { t: 32.38, label: 'Left leg swings through and out wide. Face front' },
  ];
  return {
    id: 'kick-and-leap', number: 3, name: 'High kick and crossing steps', uk: '', translit: '',
    gist: 'A stride into a high straight kick with a slap on the leg, then quick crossing steps to the side and a travelling leap.',
    summary: 'The third phrase of the dance, four and a half seconds long. He turns side on, strides forward, and springs into a high kick: the right leg goes up straight to shoulder height and the right hand comes down on the leg, from the shin to the knee, as it drops. A small hop with the other shin kicked up behind follows, then a hopping turn to the front into quick, springy crossing steps that run more than two metres to his left, the right foot crossing over the left twice, arms in a T, hand in hand with his partner. It ends with a leap to the side off the left foot, the left shin flying up behind. The film has two men dancing it side by side. This is the one on the right.',
    method: 'Traced frame by frame from the 1965 film of the Alexandrov Ensemble. In the high kick the leg and the slapping hand move too fast for automatic tracing, so on 24 frames they were placed by eye. The film camera swings to follow the men and its lens zooms out by about a fifth during this phrase. Both are measured from the background and taken out, so the travel across the floor is the dancer\'s own. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Two things are estimates. In the slap the mannequin\'s hand meets the leg at the knee, where the dancer leans in and first reaches the shin. And all depth, toward and away from the camera, is worked out and not measured.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'kick', label: 'High kick', t0: 0, t1: 29.65 - t0, inPlace: false },
      { id: 'cross', label: 'Crossing steps', t0: 30.45 - t0, t1: 31.6 - t0, inPlace: false },
      { id: 'hop', label: 'Travelling leap', t0: 31.5 - t0, t1: duration, inPlace: false },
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
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. For most of this phrase the dancer is side on to the camera and automatic tracing mixes up his legs, so which leg is which was settled by following which boot stays planted once the camera swing is taken out, and the spin, the kicks and the salute were placed by eye. The camera swing and tilt are measured from the background and removed, so travel across the floor is the dancer\'s own. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Estimates: all depth toward and away from the camera, the far arm where the body hides it, and the knee lift in the hop at 0:37.5, where the hips are taken to turn toward the camera as the knee comes forward (the second dancer, seen from further round, supports that reading).',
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
    { t: 44.27, label: 'Right foot taps, crossed in front of the left' },
    { t: 44.4, label: 'Hands meet overhead, spring up off the left foot' },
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
    summary: 'The fifth phrase, just under five seconds, danced facing the audience. A hop on the left foot with the right shin swung across in front, a leap onto the right foot and a straight left leg kicked out to the side. That pattern comes twice, joined by a small jump that changes feet and a tap that crosses the right foot in front. The second time ends in a deep side lunge to the right and a drop to touch the floor with both hands.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The dancer is the first of the three men who come on at 0:42, seen from the front against the sky. Automatic tracing follows him on most frames; joints were placed by eye where it lost him: the three hops, where the lifted knee points straight at the camera and the shin hides behind it, the crossed steps, and the lunge and drop, where the arms are a blur. The camera zooms out by an eighth and swings during the phrase; both were measured from the background and removed. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Depth is inferred, since there is one camera: how far the lifted knee comes forward in the hops, and how far the chest has turned in the drop, are the least certain parts.',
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
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The dancer is the middle one of the three men, seen from the front against the sky. Automatic tracing follows him on most frames; joints were placed by eye mostly in the turn, where his back is to the camera and one leg hides the other, and for the hands at the face. Which way he faces through the turn was read from the film by hand. The camera zooms out by a tenth during the phrase; that was measured from the background and removed. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Depth is inferred, since there is one camera. The least certain parts: the right arm in the lookout, which is dark against the body and was placed to reach the brow; how deep the knees bend at the very end; and how far he turns toward the others in the calls.',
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
    { t: 54.55, label: 'Facing front, hands meet low in front' },
    { t: 54.69, label: 'Hands together, up to the left cheek' },
    { t: 54.79, label: 'Low step to the right, left arm flung up' },
    { t: 54.95, label: 'Low straight kick to the left, arm along the leg' },
    { t: 55.12, label: 'Left foot down, keep turning left' },
    { t: 55.26, label: 'Low hop back on the right, left knee high' },
    { t: 55.36, label: 'In the air: knee high, hands over the head' },
    { t: 55.59, label: 'Hands cast forward and down' },
    { t: 55.72, label: 'Long, deep step forward onto the left' },
    { t: 55.92, label: 'Both arms point forward, right foot closes up' },
    { t: 56.12, label: 'Turn to face front, left arm still pointing left' },
    { t: 56.26, label: 'Wide stance, right hand in your neighbour\'s' },
    { t: 56.42, label: 'Small hop, right foot comes in' },
    { t: 56.52, label: 'The lean: on the right foot, left leg out, tilt right' },
    { t: 56.59, label: 'Deepest lean, hanging from the linked hands' },
    { t: 56.79, label: 'Left foot down, right steps under you, stand upright' },
    { t: 56.92, label: 'Feet apart, hands meet in front of the belly' },
    { t: 57.12, label: 'Hands to the left cheek: the phrase starts over' },
  ];
  return {
    id: 'linked-line-lean', number: 25, tag: 'G2', name: 'Clap, side kick and linked lean', uk: '', translit: '',
    gist: 'Hands together up to the cheek, a low side kick, a backward hop, then the line links hands and leans over on one leg.',
    summary: 'A group step of about two and a half seconds that the line of men dances three times over; this is the man at the front of the line. Hands together in front, lifted to the left cheek, a low step to the right and a low kick out to the left, then on round to the left for a low hop backward with the left knee lifted, the shin folded back, and the hands thrown over the head. One long, deep step forward with both arms pointing at the other group, back to face the audience, and the whole line links hands and leans over sideways on one leg.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The line dances this phrase three times between 0:52 and 1:00; this is the second time, the one where the front man is clearest (the first time starts from the lookout without the hands and the kick, and his hop is hidden behind his neighbour). He is small in the picture, about 95 pixels tall, so automatic tracing follows him only loosely and loses the lifted knee in the hop; his joints were placed by eye on 65 of the 81 frames, which is every frame that is not a repeat, from enlarged pictures. The camera pans and tilts a little; that was measured on the horizon and taken out. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. The hands meet low in front and rise together to the cheek; whether they clap cannot be heard or seen. Depth is inferred, since there is one camera, and the camera is so low here that the floor gives no help with it. The least certain parts: in the hop his left shin is folded back behind the standing leg, and his two arms were taken to move together. While the hands are linked his right arm merges with his neighbour\'s. The lifted leg in the lean shows at about two thirds of its length; it was read as a straight leg pointing partly toward the audience, and could instead be a bent knee with the shin behind. Coming out of the lean the right foot moves half a metre just above the ground; it was read as a small switch step.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'phrase', label: 'Phrase', t0: 54.72 - t0, t1: 57.12 - t0, inPlace: false },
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
  // Left and right are the dancer's own.
  const keys = [
    { t: 88.76, label: 'A low hop to change legs' },
    { t: 88.99, label: 'Right foot down, both hands take the left leg' },
    { t: 89.09, label: 'Deep dip on the ball of the right foot' },
    { t: 89.42, label: 'Spring up, still holding the leg' },
    { t: 90.06, label: 'A small hop forward at the top of the bounce' },
    { t: 91.19, label: 'Let go, the left leg comes down' },
    { t: 91.31, label: 'Hop: change legs' },
    { t: 91.42, label: 'Land on the left foot, right leg straight out, low' },
    { t: 91.66, label: 'Both hands take the right leg and lift it' },
    { t: 91.96, label: 'Bounce on the left foot, holding the right leg' },
    { t: 93.63, label: 'Let go for the next change' },
  ];
  return {
    id: 'squat-accordion', number: 6, name: 'Squat bounce holding the leg', uk: '', translit: '',
    gist: 'Bounce in a deep squat on one foot, holding the other leg out in front with both hands, then switch legs.',
    summary: 'A solo, 1:26 to 1:36 in the film. One dancer drops into a deep squat in front of the line of standing men, side on to the audience. He bounces on the ball of one foot while the other leg is stretched out in front of him, held with both hands by the shin. After four bounces he lets go, hops to change legs and holds the other leg the same way. Now and then the bounce carries him a small hop along. Shown here is one full round, 4.9 seconds: a hop onto the right foot, the left leg held, the switch, the right leg held, and the start of the switch back.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 1:28.8 to 1:33.7. He is right in front of the standing men in the same dark uniform, so automatic tracing lost him, and every joint was placed by eye on 51 frames from enlargements with the shadows opened up. The movement of the camera was measured from the skyline and the pavement and removed; after that his standing toe stays on one spot between hops. His whole motion was then solved in one go so that he moves smoothly, his standing foot stays put and his weight is over it.',
    estimate: 'Guessed: the exact line of the held shin and foot, which are dark against the dark trousers of the men behind, and exactly where each hand grips. Seen from the film: which leg he stands on, the deep squat on the ball of one foot, both hands on the stretched leg, four bounces on each leg, the small hops, the change of legs and the timing.',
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
  // Left and right are the dancer's own.
  const keys = [
    { t: 64.93, label: 'Right foot steps through, left knee swings up' },
    { t: 65.03, label: 'Take off from the right foot, arms opening' },
    { t: 65.23, label: 'In the air: front leg straight, back shin folded' },
    { t: 65.47, label: 'Land on the left foot, arms coming down' },
    { t: 65.63, label: 'Right knee comes through' },
    { t: 65.80, label: 'Long step onto the right heel' },
    { t: 65.97, label: 'Right hand rises to the brow' },
    { t: 66.13, label: 'Hand shades the eyes, looking ahead' },
    { t: 66.27, label: 'Walk on, arm coming down' },
  ];
  return {
    id: 'leap-run-lookout', number: 26, tag: 'G3', name: 'Leap, run and lookout', uk: '', translit: '',
    gist: 'A low running hop with both arms thrown up, then long steps with a hand shading the eyes, looking into the distance.',
    summary: 'A group step from the long travelling passage, 1:06 to 1:25 in the film. The men cross the picture in a loose line, side on to the camera. Some hop with their arms flung up, then go on with a hand raised to the brow as if looking into the distance. This is one man for 1.4 seconds: a low hop off the right foot with the front leg hanging straight, the back shin folded up behind and both arms up in a V, the landing on the left, one long step, and the hand shading the eyes. Later in the passage the camera is high and the men are too small to read.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 1:04.9 to 1:06.3, the only stretch of the passage where the men are large enough to see (about 90 pixels tall). Automatic tracing jumped between the men, so every joint was placed by eye on all 33 frames that are not repeats, from enlarged pictures. Which foot is which was settled by following the boots along the pavement. The camera swing was measured from the skyline and taken out. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does.',
    estimate: 'Estimated: the arm on the far side when his body hides it, how far each foot is from the camera, and how high the hop goes (about 10 cm). Seen from the film: the hop with both arms up, which foot takes off and lands, the long step, the hand raised to the brow, the direction and the speed (about 3 metres in 1.4 seconds).',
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
  // Left and right are the dancer's own.
  const keys = [
    { t: 121.99, label: 'Striding across, the left leg swings through' },
    { t: 122.12, label: 'Step onto the left foot' },
    { t: 122.26, label: 'Right shin folds back, right arm swings up' },
    { t: 122.32, label: 'Low gliding hop on the left foot' },
    { t: 122.42, label: 'Right knee comes through' },
    { t: 122.55, label: 'Long step onto the right heel, left arm in front' },
    { t: 122.69, label: 'Over the right foot, the left leg passes' },
    { t: 122.86, label: 'Step onto the left foot, both arms start to rise' },
    { t: 122.99, label: 'Hands forward to the shoulders of the man in front' },
  ];
  return {
    id: 'crossing-walk', number: 27, tag: 'G4', name: 'Crossing lines', uk: '', translit: '',
    gist: 'A brisk step with a gliding hop, arms swinging, to catch up with the man in front.',
    summary: 'A group step, 2:01.5 to 2:11.6 in the film, filmed from high up. Two groups, one in red shirts and one in the darker uniforms, cross the clearing and form up again. This is one second of it: the last of three red-shirted men who stride to the left one behind the other. It is a step-hop: step on the left, a low gliding hop on it with the right shin folded back, then a long step onto the right. The arms swing opposite to the legs, and at the end both hands go forward to the shoulders of the man in front.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 2:02.0 to 2:03.1. Automatic tracing jumped from man to man, so one man was followed by eye and every joint was placed on 27 of the 33 frames from enlargements. He is about 110 pixels tall and stands out well against the light pavement. The camera does not move here. The whole motion was then solved in one go so that he moves smoothly and each foot stays put while it carries him.',
    estimate: 'Guessed: how far the gliding hop leaves the floor, the far hand while the body hides it, and where exactly the hands rest at the end. Seen from the film: the step-hop, which foot does what, the swing of the arms, the speed and the direction.',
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
  // Left and right are the dancer's own. He turns to his right: from facing the camera his front goes round to picture-left.
  const keys = [
    { t: 166.97, label: 'Facing away, low on the left leg, arms straight out' },
    { t: 167.20, label: 'Turn right, step onto the bent right leg' },
    { t: 167.47, label: 'Step onto the left, right leg stretched out: one turn' },
    { t: 169.07, label: 'Keep spinning, about two steps to a turn' },
    { t: 171.74, label: 'One full turn about every half second' },
    { t: 174.54, label: 'Stop side-on, right knee low' },
    { t: 174.64, label: 'Left foot forward, hands swing low' },
    { t: 174.87, label: 'Rise facing front, hands to the chest' },
  ];
  const one0 = 5025 / 29.97, one1 = 5040.5 / 29.97;
  return {
    id: 'travelling-squat-spin', number: 13, name: 'Travelling squat spin', uk: '', translit: '',
    gist: 'Spin fast to your right in a low squat, arms out wide, about two steps to a turn, travelling in a loop.',
    summary: 'A solo, 2:46.9 to 2:55 in the film, filmed from high above. A dancer in front of the ensemble spins to his right in a low squat with his arms held straight out to the sides, almost two turns a second, fourteen and a half turns in all, while he travels in a loop across the floor and back. He steps from foot to foot as he turns: onto the bent right leg, whose knee drops low as he turns over it, while the left leg swings round; then onto the left, while the right leg sweeps round stretched out and comes up knee first. He stops side-on with his right knee low, puts the left foot forward and rises facing front with his hands at his chest. Earlier versions of this app showed side hops here, and later a spin to the left: he turns to the right.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 2:46.9 to 2:55.0. The camera is high and far away, so he is 50 to 90 pixels tall and blurred, and the tracer lost him. The turns were counted frame by frame, and their direction read from his face, his open collar and the medals on his chest as they come round, and from his plain back in between. Hips, knees, feet and hands were read by eye on enlarged frames, and the camera movement was measured from the skyline and taken out. He repeats the same round of steps thirteen times; the average of the rounds helped to tell a knee that points toward the camera from one that points away. A whole-move solver then fitted one smooth motion with the planted feet held still.',
    estimate: 'Estimated: the far leg and arm when he is side-on, how far each limb points toward or away from the camera, and the free leg in the instant it whips under him. Seen from the film: the low squat, the arms out wide, the number, direction and speed of the turns, the change of feet, and the path across the floor.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One turn', t0: one0 - t0, t1: one1 - t0, inPlace: true },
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
    { t: 176.48, label: 'Slight crouch, arms low at the sides' },
    { t: 176.61, label: 'Hands cross low and sweep up past the face' },
    { t: 176.84, label: 'Hop on the left, right knee up, right hand overhead' },
    { t: 177.04, label: 'Left arm opens to the side' },
    { t: 177.28, label: 'Step back onto the right, left leg kicks out' },
    { t: 177.68, label: 'Hop on the right, left leg held up' },
    { t: 178.21, label: 'Small jump onto the left, right leg bent behind' },
    { t: 178.65, label: 'Jump forward onto the right, hand at the belt' },
    { t: 178.88, label: 'Left leg kicks forward and out again, arms open' },
    { t: 179.08, label: 'High hop on the right leg, arms wide' },
  ];
  return {
    id: 'one-leg-hops', number: 14, name: 'One-leg hops, then the other leg', uk: '', translit: '',
    gist: 'Hop on the left leg with a hand over the head, change to the right leg and hop with the left leg kicked out, then do the change again.',
    summary: 'A solo, 2:55 to 2:59 in the film. A dancer alone in the middle of the terrace sweeps both hands up past his face, one over the head and one out to the side, and hops on his left leg with the right knee up. He jumps back onto the right leg, kicks the left leg forward and out and hops with it held up. Then a small jump onto the left leg with the right bent behind him, and a jump forward onto the right leg with the left leg kicked out again, into a higher hop. He faces the camera the whole time.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 2:56.4 to 2:59.2. The camera is far away, so he is about 85 pixels tall. The camera hardly moves, so the background could be taken away: his hands and face were measured as bright spots in every frame, and his feet were placed from the feet and their shadows on the ground together. He dances the same steps again in a close-up straight after (3:01 to 3:03), which was used for the shape of his arms and legs. A whole-move solver fitted one smooth motion through all of it.',
    estimate: 'Estimated: the hands while they cross in front of the chest, the elbows, and the free leg where it is hidden against the bushes (taken from the close-up). Seen from the film: which leg he hops on and when he changes, the kicks, the hands, the height of the hops, his path on the floor and his face toward the camera.',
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
    { t: 271.00, label: 'Spring up: right leg out low to the side' },
    { t: 271.09, label: 'Still in the air: left leg out' },
    { t: 271.30, label: 'Back in the deep squat' },
    { t: 271.57, label: 'Right leg kicks out straight, standing on the left' },
    { t: 271.67, label: 'Hop: the right comes down, the left knee lifts' },
    { t: 271.80, label: 'Down in the squat, knees to your right' },
  ];
  return {
    id: 'back-to-back-squat-kicks', number: 21, name: 'Back-to-back squat kicks', uk: '', translit: '',
    gist: 'Back to back with a partner, elbows hooked: squat, then jump and kick right and left, squat, and again. The partner is not drawn.',
    summary: 'A duet, 4:22.3 to 4:34.6 in the film. Two dancers squat back to back with their elbows hooked together and brace against each other. From the squat they spring up and kick one leg and then the other low out to the side, and drop back into the squat, slowly turning as a pair. Shown here is the front man for 1.3 seconds: two rounds, each with a right and then a left. His partner, behind him, is not drawn.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 4:30.7 to 4:31.9. The two men overlap and the tracer mixes up their legs, so the front man (lit blue trousers) was read by eye on 31 frames: knees, boots, fists and hips. A body with real bone lengths, weight and jumps was fitted to these points.',
    estimate: 'Estimated: how far forward the kicking legs point, the hooked elbows, which are hidden behind him, and the hips in the deep squats, which are hidden behind his knees. His partner is left out. Seen from the film: the deep squats, the legs kicking right then left, the straight right leg in the second round, the fists, the slow turn to his right, and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function accordionHopSpin(): Move {
  const data = accordionHopSpinJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  // Left and right are the dancer's own.
  const keys = [
    { t: 284.48, label: 'Fold flat, on the left foot, right leg up behind' },
    { t: 284.62, label: 'Take off from the left foot' },
    { t: 284.75, label: 'Both legs in the air behind you, turning left' },
    { t: 284.88, label: 'Land on the right, the left leg swings over' },
    { t: 285.12, label: 'Left foot down wide, throw the accordion open' },
    { t: 285.32, label: 'Lunge over the left foot, arms forward' },
    { t: 285.52, label: 'Right leg swings up behind' },
    { t: 285.59, label: 'Take off again from the left' },
    { t: 285.89, label: 'Land on the right' },
  ];
  return {
    id: 'accordion-hop-spin', number: 22, name: 'Accordion hop-spin', uk: '', translit: '',
    gist: 'Bent flat over the accordion, turn to the left in barrel jumps: off the left foot, both legs over behind you, down on the right.',
    summary: 'The accordion solo, 4:35.6 to 4:55.6 in the film. After skipping round the clearing, the accordion player folds forward until his back is flat, the accordion stretched between his hands under him, and goes round in barrel jumps: he takes off from the left foot, the legs swing over behind him one after the other, he lands on the right, and the left foot comes down wide. With both feet down he throws the accordion open and is already turning into the next one. Shown here are 1.4 seconds: two jumps, about one and a half turns.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 4:44.5 to 4:45.9. He spins fast and blurs, and automatic tracing loses him, so his joints were read by eye on every one of the 35 different pictures, with the shadows opened up. A body with real bone lengths, weight and jumps was fitted to them. The camera swings to follow him; that was measured from the background and taken out.',
    estimate: 'Estimated: everything toward or away from the camera, the feet at the top of the swing, where they blur, and his head while it is hidden under him. The accordion is not drawn; the hands are where they hold it. Seen from the film: the flat back, which leg goes when, both legs in the air, the wide landing, the accordion thrown open, the turn to the left, and the timing.',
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
    { t: 96.36, label: 'Low squat on the toes, hands at the chest' },
    { t: 96.66, label: 'Rise, both arms reaching forward' },
    { t: 96.86, label: 'Weight on the right foot, left knee comes up' },
    { t: 97.00, label: 'Small hop back, the right arm flies out behind' },
    { t: 97.13, label: 'First kick: left leg straight out, below the hip' },
    { t: 97.33, label: 'Shin folds back, knee up, right arm swings forward' },
    { t: 97.46, label: 'Right arm out in front at shoulder height' },
    { t: 97.73, label: 'Right foot flat, left knee still up' },
    { t: 97.96, label: 'Right elbow up, hand at the chest' },
    { t: 98.06, label: 'Second kick: left shin snaps out, small hop back' },
    { t: 98.20, label: 'Left leg at hip height, right arm opens' },
  ];
  return {
    id: 'high-kick-gesture', number: 7, name: 'Standing high kick and gesture', uk: '', translit: '',
    gist: 'Rise from the squat onto one leg, kick twice with the other and open an arm to call the others in.',
    summary: 'A solo, 1:36 to 1:41 in the film: the dancer from the squat bounce comes up out of the squat onto his right leg, side on to the audience. The left leg kicks out in front of him while the right arm flies out behind, the shin folds back with the knee held high, and then the left leg kicks again, straight out at hip height, while the right arm opens toward the other men, as if calling them in. The left foot never touches the floor between the kicks, and each kick pushes him back a small hop. Shown here are the 1.9 seconds from the squat to the gesture.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 1:36.4 to 1:38.2. He stands in front of the line of men in the same dark uniform, and automatic tracing jumped to one of them, so every joint was placed by eye on 33 frames from enlargements with the shadows opened up. The raised leg was followed by its boot against the pavement, the sky and the coats behind it. The camera swing was measured from the background and removed. The whole motion was then solved in one go so that he moves smoothly and his standing foot stays put between the hops.',
    estimate: 'Guessed: the left arm while his body hides it, and how far the second kick points away from the camera. Seen from the film: the rise out of the squat, both kicks by the same leg, the right arm flung back, forward and open toward the others, the small hops back and the timing.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'kick', label: 'Rise and first kick', t0: 96.5 - t0, t1: 97.3 - t0, inPlace: false },
      { id: 'kick2', label: 'Second kick', t0: 97.4 - t0, t1: duration, inPlace: false },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function saluteRunIn(): Move {
  const data = saluteRunInJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 102.28, label: 'Start: left foot in front, right behind on the toes' },
    { t: 102.42, label: 'Weight onto the left, right foot lifts behind' },
    { t: 102.60, label: 'Right hand comes up toward the chin' },
    { t: 102.78, label: 'Right foot steps ahead, right hand under the chin' },
    { t: 102.97, label: 'Sink on the right, left knee up, stroke the moustache' },
    { t: 103.07, label: 'Left arm lifts out to the side, forearm up' },
    { t: 103.17, label: 'Long step onto the left, left hand salutes at the cap' },
    { t: 103.35, label: 'Hold the salute, left elbow high' },
    { t: 103.52, label: 'Right hand drops, right foot lifts' },
    { t: 103.70, label: 'Right foot passes the left, left hand waves out' },
    { t: 103.90, label: 'Long step across with the right, start turning left' },
    { t: 104.07, label: 'Left hand casts down, left leg swings through' },
    { t: 104.34, label: 'Running step onto the left, right fist by the face' },
    { t: 104.50, label: 'Right leg swings through from behind' },
    { t: 104.67, label: 'Rise on the left toe, right leg swings forward' },
    { t: 104.80, label: 'Right knee up at hip height, shin hanging' },
    { t: 104.92, label: 'Low hop forward off the left toe' },
    { t: 105.07, label: 'Land on both feet, knees starting to fold' },
    { t: 105.20, label: 'Deep squat on the toes, side on' },
  ];
  return {
    id: 'salute-run-in', number: 8, name: 'Swagger, salute and run-in', uk: '', translit: '',
    gist: 'Swagger forward, stroke the moustache, salute, then run in and drop into a deep squat.',
    summary: 'A solo, three seconds. A dancer swaggers out of the line toward the audience: he steps out, strokes his moustache with the right hand, takes a long high-kneed step and salutes with the left hand at the cap. Then he turns to his left and runs: one long step with the right fist up in front of the face and the left hand behind the back, a swing of the right leg forward and up, a low hop off the left toe, and down into a deep squat with his back half turned to the audience. The next move starts from that squat.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The body and the arms come from automatic tracing. For the first half the men behind him wear the same uniform and the tracing lost his legs, so the feet and knees were placed by eye on 44 of the 91 frames, from enlargements fixed to the ground, where a planted boot stays on one spot. The camera swings to follow him; that was measured from the background and removed. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and the low hop at the end falls as a real hop does. He comes about 2.5 metres toward the camera and 3.9 metres across, in steps of about 0.6, 0.8, 1.1 and 1.5 metres and a hop of 1 metre. Depth is inferred, since there is one camera. Least certain: the right leg in the first half second, which is hidden and is drawn as a plain step coming through from behind, and how far from the camera each foot lands at the end, good to about 10 cm.',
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
    { t: 113.60, label: 'Deep squat on the toes, knees to your right' },
    { t: 113.85, label: 'Jump out of the squat, legs parting front and back' },
    { t: 114.08, label: 'Long lunge: right heel in front, left leg far behind' },
    { t: 114.25, label: 'Hold the lunge, chest to the audience' },
    { t: 114.42, label: 'Jump back in to the side-on squat' },
    { t: 114.68, label: 'Kick 1, low: right leg out in front, toes up' },
    { t: 114.91, label: 'Hop to the right foot' },
    { t: 115.08, label: 'Kick 2, left leg, above hip height' },
    { t: 115.42, label: 'Hop back to the left foot' },
    { t: 115.62, label: 'Kick 3, low, right leg again' },
    { t: 115.88, label: 'Jump out, legs parting' },
    { t: 116.15, label: 'Long lunge, right heel in front' },
    { t: 116.40, label: 'Jump back in to the side-on squat' },
    { t: 116.68, label: 'Kick 4, low, right leg' },
    { t: 117.08, label: 'Kick 5, left leg, above hip height' },
    { t: 117.58, label: 'Kick 6, low; the left hand reaches down behind' },
    { t: 117.85, label: 'Jump out, legs parting' },
    { t: 118.12, label: 'Long lunge, right heel in front' },
    { t: 118.38, label: 'Jump back in to the side-on squat' },
    { t: 118.62, label: 'Kick 7, low, right leg' },
    { t: 119.02, label: 'Kick 8, left leg, the highest' },
    { t: 119.49, label: 'Kick 9, right leg, straight and above hip height' },
    { t: 119.69, label: 'Spring up out of the squat, arms flung wide' },
    { t: 119.84, label: 'A small jump, turning to face the audience' },
    { t: 119.99, label: 'Land in a squat facing the audience, knees apart' },
    { t: 120.25, label: 'Rising to stand, hands clasped at the chest' },
  ];
  return {
    id: 'squat-kicks-straddle', number: 9, name: 'Squat kicks with lunge', uk: 'Присядка', translit: 'prysiadka',
    gist: 'The classic squat kick: from a deep squat, jump out to a long lunge, then three kicks in front, right, left, right. Three times.',
    summary: 'A solo, seven seconds: the classic squat-kick step. The dancer drops into a deep squat and dances side-on with his chest turned to the audience. He throws one leg out in front with the toes up, three kicks in a row, changing feet with a small hop: right leg low, left leg above hip height, right leg low. Before each set of three he jumps out into a long lunge, right heel in front with the toes up, left leg stretched far behind on the ball of the foot, and back in. Three sets, the last one with the highest left kick and a high right kick to finish; then he springs up with his arms flung wide, lands in a squat facing the audience and rises with his hands clasped at his chest (the trace ends as he straightens). One beat is half a second: lunge, kick, kick, kick.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The soloist dances right in front of the standing men, who wear the same uniform, and automatic tracing cannot tell him from them; he was placed by eye on 165 of the 206 frames (the other 41 are repeated pictures in this copy), from enlargements of three to five times, and blended between the readings in pictures fixed to the ground. The camera stands low, follows him about 10 degrees and closes in by a quarter; both were measured from the background and removed. This is the last seven seconds of a longer solo: for the eight seconds before it he does the same kicks travelling away with his back turned, too hidden to trace, and after he stands up he hops round and walks off, which is left out. Depth is inferred, since there is one camera, and on this move more than usual is estimated. His hips are hidden under the tunic: they are placed one trunk length below the chest and sitting back over the supporting heel, where the edge of his seat shows. In the squat the right leg is behind the left and both are black against the black trousers of the men behind; the kicking foot was read on every kick (heel, toe, and for the high kicks the places where the leg covers the road between the men\'s legs), the knees were placed to fit the outline. The legs take turns, right, left, right in each set, changing feet with a small hop: in the side-on view his black boots merge, so the middle kick of each set was moved to the left leg, with the arms swapped to match, after a close watch of the film showed the legs alternating. The high kicks are drawn straight, the low right kicks with the knee a little bent as the shin shows; all go straight ahead of the hips; the film cannot say whether it angles a little toward the audience. What looks like a straddle is a long lunge seen from the side: the front foot stands on its heel, the back foot on its ball. Of the arms, the left hand is seen on most kicks (reaching down behind him on the low kicks, swinging forward on the high ones) and the right fist on the low ones; the rest, and both elbows through most of the move, follow the clearest repetition. He changes feet between kicks with one foot always on the floor or nearly; only the jumps into and out of the lunges and the last small jump leave it. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out so the mannequin does not stutter.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'phrase', label: 'One set', t0: 115.18 - t0, t1: 117.15 - t0, inPlace: false },
      { id: 'straddle', label: 'Lunge', t0: 113.75 - t0, t1: 114.6 - t0, inPlace: false },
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
    { t: 131.65, label: 'Start: coming down from a jump, hands at the belt' },
    { t: 131.85, label: 'Deep squat on the toes, left knee out' },
    { t: 132.03, label: 'Rise, right hand toward the cap, left fist to hip' },
    { t: 132.15, label: 'Right hand at the cap, left fist on the hip' },
    { t: 132.33, label: 'Bow from the waist, right hand sweeps down' },
    { t: 132.50, label: 'Deepest point of the bow' },
    { t: 132.70, label: 'Straighten up, the right hand coming back up' },
    { t: 132.93, label: 'Both hands at the chest' },
    { t: 133.07, label: 'A small jump; the arms start to open' },
    { t: 133.50, label: 'Arms out in a T' },
    { t: 133.63, label: 'A bigger jump forward, arms in the T' },
    { t: 133.87, label: 'Land on the right foot, left leg crossed behind' },
    { t: 134.13, label: 'Small hop on the right, left foot flicks out' },
    { t: 134.40, label: 'Left foot flicked out, low' },
    { t: 134.87, label: 'Wide stance, arms come in' },
    { t: 135.10, label: 'Arms folded across the chest' },
    { t: 135.20, label: 'A jump with the arms folded' },
    { t: 135.40, label: 'Land on the right, left heel flicks up behind' },
    { t: 135.67, label: 'Left foot down, arms still folded' },
    { t: 135.97, label: 'Folded arms rise to the chin and swing left' },
    { t: 136.27, label: 'Arms open, right leg stretches out low to the side' },
    { t: 136.80, label: 'Arms out in a T, standing tall on both feet' },
    { t: 137.40, label: 'Hold the T, both feet still' },
    { t: 137.80, label: 'Right leg swings up from the side, straight' },
    { t: 137.94, label: 'Right leg straight out in front at hip height' },
    { t: 138.04, label: 'Knee stays up, the shin comes down' },
    { t: 138.15, label: 'Right foot coming down, ready for the squat' },
  ];
  return {
    id: 'bow-knee-hops', number: 10, name: 'Bow and T-arm knee hops', uk: '', translit: '',
    gist: 'Land in a squat, bow with a hand from the cap, then knee hops with the arms in a T.',
    summary: 'A solo, six and a half seconds, by the middle one of three men who dance side by side and come toward the audience. He lands from a jump into a deep squat, rises with the right hand to the cap and bows from the waist, the hand sweeping down past the knee, the left fist on the hip. Then he straightens, opens the arms into a T and hops: a small jump, a bigger one forward that lands on the right foot with the left leg crossed behind, and a small hop on the right with the left foot flicked out. The arms fold across the chest for a jump that lands on the right foot with the left heel flicked up behind, rise to the chin and open again while the right leg stretches out to the side. He stands tall in the T, swings the right leg up from the side and round to the front at hip height, and lets it down, and the next move drops into the squat from there.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. The body and the arms come from automatic tracing, which holds well here because he stands against the sky. The feet were placed by eye on about 115 frames, and his shadow shows when they leave the floor: six times, from a tiny hop to one long jump forward. The last kick was placed by eye too. All through the move the camera zooms out while the three men come about 3 metres toward it; zoom, swing and tilt were measured from the skyline and removed. The whole motion was then solved in one go, so that he moves smoothly, his feet stay put while they carry him, and the jumps fall as real jumps do. Depth is inferred, since there is one camera. Least certain: the face in the bow, which is hidden; how far back the left foot goes in the hop on the right foot; and his distance from the camera, which rests on an assumed lens and is good to a fifth.',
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
  // Every kick at full stretch, in film frames after the start. The legs take turns, right first.
  const F = 29.97;
  const KICKS = [25, 37, 49, 61, 74, 86, 99, 112, 124, 137, 150, 163, 176, 189, 202, 215, 228, 241, 254, 267, 279, 292, 305, 317, 330, 342, 355, 367, 380, 393, 406, 419, 432, 445, 458, 470, 482, 495, 508, 520, 533, 546, 559, 572, 585, 597, 610, 623, 635, 648, 661, 673, 686, 698, 711, 723, 736, 748, 761];
  const keys: { t: number; label: string }[] = [{ t: t0, label: 'Start: drop into a deep squat, arms flung wide' }];
  KICKS.forEach((f, i) => {
    const kick = i % 2 ? 'left kick' : 'right kick';
    const label = i === 0 ? 'First kick, right leg, arms still wide'
      : f > 755 ? 'Last kick, right leg, arms fling open'
      : f > 230 && f < 275 ? `Turning side-on, ${kick}`
      : f > 310 && f < 335 ? `Side-on, hand to the cap brim, ${kick}`
      : f >= 275 && f < 390 ? `Side-on, ${kick}`
      : f >= 390 && f < 480 ? `Turning back to the front, ${kick}`
      : i % 2 ? 'Squat on the right, left kick' : 'Squat on the left, right kick';
    keys.push({ t: t0 + f / F, label });
    if (i < KICKS.length - 1) keys.push({ t: t0 + (f + 6) / F, label: i === 0 ? 'Hop to the right foot, arms folding' : `Hop to the ${i % 2 ? 'left' : 'right'} foot` });
  });
  return {
    id: 'leaning-squat-kicks', number: 11, name: 'Leaning-back squat kicks', uk: 'Присядка', translit: 'prysiadka',
    gist: 'A 25-second solo of squat kicks: very low, a kick on every beat, the legs taking turns, arms folded.',
    summary: 'The whole solo, 2:18 to 2:43 in the film. He drops into a deep squat with his arms flung wide, folds them on his chest and kicks on every beat, about 2.4 times a second: down on the ball of one foot while the other leg shoots out a little above hip height, then a small hop to change feet. The legs take turns all the way, right, left, right, left, 59 kicks in all. Midway he turns side-on and dances there for about four seconds, the right hand held to the brim of his cap for a second like a lookout, then the arm stretching forward and swinging down, and turns back toward the audience; at the end the arms fling open for the squat jump.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, all 25 seconds. Automatic tracing followed his head, trunk and most of the standing leg; the kicking legs were read by eye, start, full stretch and return of the 59 kicks, because it often lost the stretched leg or took a man behind him for the dancer. The camera turns, tilts and closes in by a third; that was measured from the background and taken out. The standing foot is held on its spot, on the ball with the heel up.',
    estimate: 'Guessed: the left arm in the side-on part, hidden behind his body and drawn folded; the kicking foot on four kicks around 2:31 to 2:32, black boot against black trousers; how far he turns side-on, give or take 15 degrees; how straight the kicking knee is; and how far he travels toward the camera.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole solo', t0: 0, t1: duration, inPlace: false },
      { id: 'pair', label: 'Right and left kick', t0: 662 / F, t1: 687 / F, inPlace: true },
      { id: 'side', label: 'Side-on kicks', t0: 268 / F, t1: 293 / F, inPlace: true },
    ],
    traced: { t0: 0, t1: duration },
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function squatJump(): Move {
  const data = squatJumpJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 163.42, label: 'Last kick: low on the left foot, right leg out' },
    { t: 163.50, label: 'Rise, swing the right leg in, right arm up' },
    { t: 163.63, label: 'Small hop off the left foot, right arm high' },
    { t: 163.80, label: 'Arm sweeps down in front, land on both feet' },
    { t: 163.96, label: 'Deep squat, knees wide, hands together at the chest' },
    { t: 164.13, label: 'Drive up out of the squat, hands rising' },
    { t: 164.23, label: 'Elbows high, hands together in front of the chin; take off' },
    { t: 164.45, label: 'In the air: elbows high, hands hanging in front of the chest' },
    { t: 164.60, label: 'Landing with the feet apart, hands at the hips' },
  ];
  return {
    id: 'squat-jump', number: 12, name: 'Jump out of the squat', uk: '', translit: '',
    gist: 'Spring up from the last kick, drop into a squat, then jump straight up, elbows high and hands hanging loose.',
    summary: 'This ends the long squat-kick solo, one and a quarter seconds at 2:43.4 to 2:44.6 in the film. From the last kick he springs up with the right arm thrown overhead and the left out to the side, comes down into a deep squat with the knees wide and the hands at the chest, then drives straight up into a jump with the elbows high and both hands hanging loose in front of the chin and chest. He lands with the feet apart, coming toward the audience, as the camera cuts away.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. He dances in front of men in the same uniform, close to the camera, and moves fast, so automatic tracing only half holds him: the hips, knees and boots at the start and the arms as they swing were placed by eye. During the jump his head goes out of the top of the picture and is placed between the raised elbows. The whole motion was then solved in one go, so that he moves smoothly, each boot stays put while it carries him, and every jump falls as a real jump does. Depth is inferred, since there is one camera; the least certain parts are the arms while they swing (blurred in the film), how far forward the elbows are in the jump, and the legs in the first squat, hidden by the tunic skirt.',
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
    { t: 194.33, label: 'Back to the audience, knees bent, arms out wide' },
    { t: 194.43, label: 'Push off both feet, still turning right' },
    { t: 194.53, label: 'In the air facing front, right knee up first' },
    { t: 194.69, label: 'Back to the audience, knees tucked, feet folded back' },
    { t: 194.89, label: 'Still in the air, facing front, arms in a T' },
    { t: 195.00, label: 'Right leg reaches down for the floor' },
    { t: 195.13, label: 'Land with your back to the audience, keep turning' },
    { t: 195.23, label: 'Push off for the second jump' },
    { t: 195.33, label: 'Facing the audience, right knee coming up' },
    { t: 195.49, label: 'Back to the audience, legs tucked' },
    { t: 195.69, label: 'Facing the audience, starting to come down' },
    { t: 195.93, label: 'Land with your back to the audience' },
    { t: 196.10, label: 'In the air again, facing the audience, next jump' },
  ];
  return {
    id: 'barrel-jumps', number: 16, name: 'Barrel jumps in a circle', uk: '', translit: '',
    gist: 'Jump with the knees tucked and the arms wide, and keep turning to your right the whole time: one turn in the air, one on the floor. Loop one jump to practise.',
    summary: 'This solo is about fifteen tucked jumps in a row, one every 0.8 seconds, travelling round in a circle (3:11.6 to 3:24 in the film); two of them are traced here, 3:14.3 to 3:16.1, where he is clear against the sky. He never stops turning to his right: two full turns for each jump, one while he lands and pushes off and one in the air. He lands on both feet with his back to the audience, pushes off at once, faces the audience as he leaves the floor, has his back to it with the knees pulled up in front and the feet folded back, and faces it again on the way down. The arms stay out wide. Loop one jump to practise it.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, where he is mostly against the sky. The camera swings and tilts with him; that was measured from the clouds and the bushes and taken out, and its height was held still. Which way he faces was read by hand from the belt, the face, the back of the head and the boot soles; the tracer took his back for his front at the top of each jump. Knees, feet, elbows and hands were read by eye in most of the frames. A whole-move solver then fitted one smooth motion through all of it, with the feet still on the floor and the body falling with gravity in the air.',
    estimate: 'Estimated: how far the knees come forward at the very top of the jump, where he has his back to the camera (taken from the frames just before and after, seen from the side), and the arm that is hidden behind the body. Seen from the film: the two turns for each jump, the short landings, the height of the jumps, which leg leads, and the arms where they are in view.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'one', label: 'One jump, two turns', t0: 194.60 - t0, t1: 195.40 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function bentOverKicks(): Move {
  const data = bentOverKicksJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 225.63, label: 'Deep squat, folded over, hands on the boots' },
    { t: 225.83, label: 'Left leg kicks low to the side, hand on the boot' },
    { t: 226.00, label: 'Back to both feet under you' },
    { t: 226.13, label: 'Right leg kicks low out to the side' },
    { t: 226.39, label: 'Left kick again' },
    { t: 226.66, label: 'Right kick again' },
    { t: 226.86, label: 'Let go of the boots, lift the chest' },
    { t: 227.10, label: 'Small jump, arms flung out wide' },
    { t: 227.36, label: 'Sink into a deep squat, arms swinging down and in' },
    { t: 227.63, label: 'Drive up, turning to your right' },
    { t: 227.90, label: 'Stand tall, right arm out, chest up' },
  ];
  return {
    id: 'bent-over-kicks', number: 17, name: 'Bent-over kicks', uk: '', translit: '',
    gist: 'In a deep squat with the hands on the boots, kick one leg then the other out to the side, then spring up with the arms wide.',
    summary: 'This solo is danced by two men side by side for about nine seconds (3:38.6 to 3:47.6 in the film): in a deep squat, folded forward with the head down and each hand holding its own boot, they kick one leg and then the other low out to the side, the hand going with the boot, then spring up and stand with the arms thrown wide. The last 2.3 seconds of the right-hand man are traced here, 3:45.6 to 3:47.9: four kicks, a small jump into a squat, then up to standing. Loop one pair of kicks to practise the squat part.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. While he is folded over, automatic tracing cannot find him; those 38 frames were placed by eye on 29 of them, from enlarged frames with the shadows opened up, where the knees, boots, hands, elbows and red shoulder boards all show. As he comes up the tracer holds him. How far the kicked foot is toward or away from the camera was checked with his shadow on the ground. The camera tilts up and draws back a little as he rises; that was measured from the background and taken out. The film shows 24 pictures a second and this copy repeats every fourth one; the repeats were left out and the true times used. Least certain: the exact height of the hips and the roundness of the back, which the shoulders hide.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'kicks', label: 'Two kicks', t0: 225.79 - t0, t1: 226.33 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

function squatSpin(): Move {
  const data = squatSpinJson as unknown as MoveData;
  const t0 = data.source.t0;
  const duration = (data.frames - 1) / data.fps;
  const keys = [
    { t: 255.19, label: 'Deep squat, left knee dropped, right arm out' },
    { t: 255.62, label: 'Little hop, drop the right knee, turning left' },
    { t: 256.17, label: 'Left knee down, back to the audience' },
    { t: 256.69, label: 'Right knee down, right arm straight up' },
    { t: 257.24, label: 'Left knee down, side on' },
    { t: 257.76, label: 'Right knee down' },
    { t: 258.26, label: 'Left knee down, facing front: one full turn done' },
    { t: 258.79, label: 'Right knee down, left arm out' },
    { t: 259.36, label: 'Left knee down, right arm out' },
    { t: 259.86, label: 'Right knee down' },
    { t: 260.39, label: 'Left knee down' },
    { t: 260.90, label: 'Right knee down one last time, right hand at the cap' },
    { t: 261.40, label: 'Squat on the toes, knees open, arms sweep up' },
    { t: 261.86, label: 'Standing tall, arms opening out to the sides' },
    { t: 262.03, label: 'Small jump straight up, arms wide' },
    { t: 262.23, label: 'Land on the left foot, the right follows' },
  ];
  return {
    id: 'squat-spin', number: 20, name: 'Squat spin', uk: '', translit: '',
    gist: 'Drop one knee after the other in a deep squat while turning once round, then rise and jump.',
    summary: 'A solo, 4:15.2 to 4:22.5 in the film. In a deep squat he drops one knee after the other almost to the floor, left and right in turn, about twice a second, with a tiny hop between. During the first six he turns once round to his left (about 2.9 seconds); the last six he does facing front. The arms change with the knees: one flung out to the side, the other hand to the opposite shoulder. He ends by rising out of the squat and making a small jump with the arms wide.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble. He dances right in front of the ensemble in the same clothes, and the tracer loses his legs whenever one knee drops, so knees, feet, elbows and hands were read by eye on enlarged frames, the way he faces was read frame by frame, and the moments his feet leave the floor were read from their shadows. A whole-move solver then fitted one smooth motion through all of it, with planted feet held still. The camera was measured from the background and taken out. The film shows 24 pictures a second and this copy repeats every fourth one; the timing was evened out. How far an arm or a knee points toward or away from the camera is an estimate, most of all while he has his back to it.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'turn', label: 'The full turn', t0: 255.19 - t0, t1: 258.29 - t0, inPlace: true },
      { id: 'swings', label: 'Knee drops', t0: 258.29 - t0, t1: 260.39 - t0, inPlace: true },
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
    { t: 303.10, label: 'In the line: a small hop on the right foot' },
    { t: 303.43, label: 'Land on the right, left leg swings behind' },
    { t: 303.65, label: 'Down on the left knee, hands low' },
    { t: 303.77, label: 'Cross the forearms in front of the chest' },
    { t: 303.90, label: 'Sweep the crossed arms up over the head' },
    { t: 304.00, label: 'Shoot the right leg out low' },
    { t: 304.17, label: 'Right heel down, leg straight, toes up' },
    { t: 304.30, label: 'Final pose: right arm down, left arm up. Hold' },
  ];
  return {
    id: 'final-lunge', number: 23, name: 'Final lunge pose', uk: '', translit: '',
    gist: 'A small hop, drop onto the left knee, sweep the arms overhead, then shoot the right leg out onto its heel and hold.',
    summary: 'The last pose of the dance (5:03.1 to 5:05.6 in the film). The line of men lets go; the front row takes a small hop and drops onto the left knee, the left leg crossing behind, sweeps both arms up over the head, then shoots the right leg straight out to the side and a little forward, onto the heel, and holds, right arm down toward the leg and left arm up and out, while the back row stands behind with one arm raised. This is the middle man of the front row, held until the picture fades.',
    method: 'From the 1965 film of the Alexandrov Ensemble. The tracer follows his head, chest and most of his arms; the back row stands close behind him, so his legs, and his hands where the film blurs them, were placed by eye on every frame that is not a repeat, from enlarged pictures. The height of the hop and of the leg as it shoots out was read from his shadow on the ground. The camera pans a little; that was measured on the clouds and taken out. The film shows 24 pictures a second and this copy repeats every fourth one; the repeats were left out and the true times used. Least certain: how far the two arms point toward the camera in the final pose.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'drop', label: 'Drop to the pose', t0: 303.37 - t0, t1: 304.30 - t0, inPlace: false },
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
    { t: 210.51, label: 'Long lunge on the left, left arm forward' },
    { t: 210.71, label: 'Change arms: the right arm shoots forward' },
    { t: 210.91, label: 'Rise, drawing the right foot in, left arm opens' },
    { t: 211.04, label: 'Feet together, facing front, arms wide' },
    { t: 211.21, label: 'Right foot down, slide the left foot back' },
    { t: 211.41, label: 'Long lunge on the right, both hands reach down' },
  ];
  return {
    id: 'low-lunge-strides', number: 28, tag: 'G5', name: 'Low lunging strides', uk: '', translit: '',
    gist: 'A deep, long lunge one way, a turn through facing front with the feet together, and a long lunge the other way.',
    summary: 'While the group stands in a ring, dancers cross in front with long, very low lunges. This is one of them, side on against the sky: a deep lunge one way with the opposite arm reaching forward, a rise that turns him through facing the audience, and a deep lunge the other way. About one second.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 3:30.5 to 3:31.5. The camera is very low, looking up at the dancers against the sky, and pans to follow him; the pan was measured from the background and taken out. The tracer picked him up as he came clear of the group and followed his body well; the feet and hands, and both legs in the second lunge, were placed by eye on 25 frames from enlarged pictures. The move stops as he starts to rise from the second lunge: after it he springs into the next stride, and the tracer loses his lifted leg. Which way the hips face was read from the belt buckle. With the camera this low the floor says little about how near the camera each foot is, so the feet were set a normal stride width apart. The dancers before and after him do the same stride.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: false },
      { id: 'turn', label: 'Lunge, turn, lunge', t0: 210.6 - t0, t1: duration, inPlace: false },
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
    { t: 300.40, label: 'The left foot comes down in front' },
    { t: 300.53, label: 'Draw it back under you, rising a little' },
    { t: 300.70, label: 'Sink on the left: right leg kicks straight forward' },
    { t: 300.90, label: 'The right foot comes down in front' },
    { t: 301.06, label: 'Draw it back, rising; the left knee swings up' },
    { t: 301.27, label: 'Sink on the right: left leg kicks again' },
  ];
  return {
    id: 'linked-squat-kicks', number: 29, tag: 'G6', name: 'Linked-line squat kicks', uk: '', translit: '',
    gist: 'Arms linked in a line, squat on the toes and kick one leg forward, then the other, with a small rise between.',
    summary: 'Near the end of the dance the whole company links arms in a long line and dances low: a squat on the ball of one foot while the other leg kicks forward at hip height, the kicked foot comes down in front and is drawn back under as he rises a little, and the other leg kicks as he sinks again, about twice a second. This is one man near the middle of the front line: left, right and left again.',
    method: 'Traced from the 1965 film of the Alexandrov Ensemble, 5:00.2 to 5:01.4. He is about 130 pixels tall, his arms are linked with the men beside him and a second row dances right behind, so automatic tracing followed his head, shoulders and arms but not his legs. Hips, knees, ankles and boots were placed by eye on 28 of the 35 frames, from enlarged frames with the shadows opened up; the other seven are repeated pictures in this copy and were left out. The pale boot sole shows when each kick is full. The camera follows the line a little; that was measured from the background and taken out. Least certain: how far he leans forward, since the film sees him straight from the front, and the forearms, which are joined to the neighbours\' hands.',
    data, duration,
    loops: [
      { id: 'all', label: 'Whole move', t0: 0, t1: duration, inPlace: true },
      { id: 'cycle', label: 'Left and right kick', t0: 300.27 - t0, t1: 301.33 - t0, inPlace: true },
    ],
    keys: keys.map(k => ({ t: Math.min(duration, Math.max(0, k.t - t0)), label: k.label })),
  };
}

export const MOVES: Move[] = [turnOut(), leanJump(), kickAndLeap(), skipsAndKick(), leapKickDrop(), hopTurnCalls(), linkedLineLean(), leapRunLookout(), squatAccordion(), highKickGesture(), saluteRunIn(), squatKicksStraddle(), crossingWalk(), bowKneeHops(), leaningSquatKicks(), squatJump(), travellingSquatSpin(), oneLegHops(), roznizhka(), barrelJumps(), lowLungeStrides(), bentOverKicks(), bootSlapSquatKicks(), sideSplitSquat(), squatSpin(), backToBackSquatKicks(), accordionHopSpin(), linkedSquatKicks(), finalLunge()];
export const SOLO_MOVES = 23, GROUP_STEPS = 6;      // solo and duet moves, and steps danced by a group, in the film
export const TOTAL_MOVES = SOLO_MOVES + GROUP_STEPS;

// ---------- Sampling ----------
// Between two captured frames each track follows a smooth curve through the frames (a natural cubic spline), so a
// joint's speed and push change gradually, as a body's do, at any playback speed: straight lines between frames
// would change speed with a small jerk thirty times a second. The curves are worked out once per move and kept as
// flat numbers, which also makes a pose cheaper to read than walking the lists of the move's file.
const TRACKS = ['root', 'spine', 'hipAxis', 'shAxis', 'head', 'face'] as const;
const SIDE_TRACKS = ['upper', 'fore', 'hand', 'thigh', 'shin', 'foot'] as const;
const SIDE_AT = TRACKS.length * 3, SIDE_N = SIDE_TRACKS.length * 3;
const CAM_AT = SIDE_AT + 2 * SIDE_N, WIDE = CAM_AT + 6;           // camera: place, tilt, pan, zoom
interface Curves { n: number; v: Float32Array; m: Float32Array }   // values, and second derivatives over 6 (per frame squared)
const curves = new WeakMap<MoveData, Curves>();
function curvesOf(d: MoveData): Curves {
  let c = curves.get(d);
  if (c) return c;
  const n = d.frames, v = new Float32Array(n * WIDE), m = new Float32Array(n * WIDE), p = d.pose, f = d.film;
  const put = (at: number, arr: V3[]) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) v[i * WIDE + at + k] = arr[i][k]; };
  TRACKS.forEach((k, j) => put(j * 3, p[k]));
  SIDE_TRACKS.forEach((k, j) => { put(SIDE_AT + j * 3, p.r[k]); put(SIDE_AT + SIDE_N + j * 3, p.l[k]); });
  put(CAM_AT, f.pos);
  for (let i = 0; i < n; i++) {
    v[i * WIDE + CAM_AT + 3] = f.tilt[i]; v[i * WIDE + CAM_AT + 4] = f.pan[i];
    v[i * WIDE + CAM_AT + 5] = f.zoom ? f.zoom[i] : 1;         // a lens that zooms during the shot (1 = the move's focal length)
  }
  // Tridiagonal solve per channel: M[i-1] + 4 M[i] + M[i+1] = v[i-1] - 2 v[i] + v[i+1] (M: second derivative over 6),
  // with none at the two ends.
  const g = new Float64Array(n), r = new Float64Array(n);
  for (let k = 0; k < WIDE; k++) {
    g[0] = 0; r[0] = 0;
    for (let i = 1; i < n - 1; i++) {
      const w = 1 / (4 - g[i - 1]), at = i * WIDE + k;
      g[i] = w; r[i] = (v[at - WIDE] - 2 * v[at] + v[at + WIDE] - r[i - 1]) * w;
    }
    for (let i = n - 2, next = 0; i > 0; i--) { next = r[i] - g[i] * next; m[i * WIDE + k] = next; }
  }
  c = { n, v, m };
  curves.set(d, c);
  return c;
}

const a3 = V(), b3 = V();
/** Every track at frame f (whole and part), into the flat list `now`. */
const now = new Float64Array(WIDE);
function readCurves(d: MoveData, t: number) {
  const { n, v, m } = curvesOf(d), f = Math.min(n - 1, Math.max(0, t * d.fps));
  const i0 = Math.min(n - 2, Math.floor(f)), a = f - i0, b = 1 - a;
  const ca = a * (a * a - 1), cb = b * (b * b - 1), p = i0 * WIDE, q = p + WIDE;
  for (let k = 0; k < WIDE; k++) now[k] = b * v[p + k] + a * v[q + k] + cb * m[p + k] + ca * m[q + k];
}
const from = (out: Vector3, at: number) => out.set(now[at], now[at + 1], now[at + 2]);

export interface SampleOpts {
  mirror: boolean; loop: LoopDef;
  /** For a loop that runs straight on: bend its two ends to meet, so it can be played round and round as it is. */
  close?: boolean;
}

/** Where the dancer's travel is anchored. A loop that plays on the spot has the net travel of the
 *  loop taken out evenly, so that its end joins its start. */
function travelOffset(m: Move, loop: LoopDef, t: number, out: Vector3) {
  const d = m.data, root = d.pose.root, n = d.frames - 1;
  if (d.round) return out.set(d.round[0], 0, d.round[1]);       // she comes back to where she began by herself
  if (!loop.inPlace) {
    out.set((root[0][0] + root[n][0]) / 2, 0, (root[0][2] + root[n][2]) / 2);
    return out;
  }
  const ia = Math.round(loop.t0 * d.fps), ib = Math.min(n, Math.round(loop.t1 * d.fps));
  const u = (t - loop.t0) / (loop.t1 - loop.t0);
  out.set(root[ia][0] + (root[ib][0] - root[ia][0]) * u, 0, root[ia][2] + (root[ib][2] - root[ia][2]) * u);
  return out;
}

// Where a loop that runs straight on starts again, its last moment and its first are never quite the same, in pose or in
// speed. Half of each difference is taken up on either side, so both ends come to the middle and he passes through.
interface Meet { w: number; gap: Float64Array; rush: Float64Array; turn: number }
const meets = new WeakMap<LoopDef, Meet>();
function meetOf(m: Move, L: LoopDef): Meet {
  let s = meets.get(L);
  if (s) return s;
  const h = 1 / 120, read = (t: number) => {
    readCurves(m.data, t); travelOffset(m, L, t, off);
    const v = now.slice(0, CAM_AT); v[0] -= off.x; v[2] -= off.z;
    return v;
  };
  const a = read(L.t1), a0 = read(L.t1 - h), b = read(L.t0), b1 = read(L.t0 + h);
  let turn = 0;
  for (let k = 3; k < CAM_AT; k += 3) turn = Math.max(turn, Math.acos(Math.max(-1, Math.min(1,
    (a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2]) / (Math.hypot(a[k], a[k + 1], a[k + 2]) * Math.hypot(b[k], b[k + 1], b[k + 2]) || 1)))));
  s = { w: Math.min(0.22, 0.3 * (L.t1 - L.t0)), gap: a.map((x, k) => (x - b[k]) / 2), rush: a.map((x, k) => (x - a0[k] - b1[k] + b[k]) / h / 2), turn };
  meets.set(L, s);
  return s;
}
/** How far apart the two ends of a loop are: the largest turn of any bone between them, in radians. */
export const endsApart = (m: Move, L: LoopDef) => meetOf(m, L).turn;
function closeEnds(m: Move, L: LoopDef, t: number) {
  const { w, gap, rush } = meetOf(m, L), x = (t - L.t1) / w + 1, y = 1 - (t - L.t0) / w;
  if (x > 0 && x <= 1) { const a = x * x * (3 - 2 * x), b = w * x * x * (x - 1); for (let k = 0; k < CAM_AT; k++) now[k] -= gap[k] * a + rush[k] * b; }
  else if (y > 0 && y <= 1) { const a = y * y * (3 - 2 * y), b = w * y * y * (1 - y); for (let k = 0; k < CAM_AT; k++) now[k] += gap[k] * a + rush[k] * b; }
}

/** How far up the neck the skull turns on it (m below the middle of the head), and how far (sine) the neck may reach
 *  forward or back under a face that looks where it did. */
const NOD = 0.06, REACH = 0.87;
/** Sets the head on the neck: the neck goes its own way (headDir) and the skull sits upright on it to the face, so he
 *  can crane his neck forward in a squat and still look ahead. */
export function seatHead(P: Pose) {
  const k = Math.max(-REACH, Math.min(REACH, P.headDir.dot(P.face)));
  P.headUp.copy(P.headDir).addScaledVector(P.face, -k).normalize();
  P.head.copy(P.neck).addScaledVector(P.headDir, bodyOf(P).head - NOD).addScaledVector(P.headUp, NOD);
}

const off = V(), dir = V();
export function samplePose(m: Move, t: number, P: Pose, o: SampleOpts) {
  const d = m.data, mx = o.mirror ? -1 : 1, B = d.body ?? BODY;
  P.body = d.body;
  if (o.close && o.loop.inPlace) meetOf(m, o.loop);
  if (d.round) { const T = (d.frames - 1) / d.fps; if (t < 0 || t > T) readCurves(d, ((t % T) + T) % T); else readCurves(d, t); }
  else readCurves(d, t);
  if (o.close && o.loop.inPlace) closeEnds(m, o.loop, t);
  travelOffset(m, o.loop, t, off);

  from(P.pel, 0).sub(off);
  from(P.sd, 3).normalize();
  from(P.hipAxis, 6).normalize();
  from(P.shAxis, 9).normalize();
  from(P.headDir, 12).normalize().lerp(P.sd, d.headBlend ?? 0.5).normalize();
  from(P.face, 15).normalize();
  from(P.camPos, CAM_AT).sub(off);
  P.camTilt = now[CAM_AT + 3]; P.camPan = now[CAM_AT + 4] * mx; P.camZoom = now[CAM_AT + 5];
  if (o.mirror) {
    for (const v of [P.pel, P.sd, P.headDir, P.face, P.camPos]) v.x = -v.x;
    P.hipAxis.set(P.hipAxis.x, -P.hipAxis.y, -P.hipAxis.z);     // right-to-left axis, seen in a mirror
    P.shAxis.set(P.shAxis.x, -P.shAxis.y, -P.shAxis.z);
  }
  P.chest.copy(P.pel).addScaledVector(P.sd, B.chest);
  P.neck.copy(P.pel).addScaledVector(P.sd, B.spine);
  seatHead(P);

  for (let s = 0; s < 2; s++) {
    const sx = s === 0 ? -1 : 1, q = P.side[s];
    const src = SIDE_AT + ((s === 0) !== o.mirror ? 0 : SIDE_N);
    const get = (k: number) => { from(dir, src + k * 3).normalize(); dir.x *= mx; return dir; };
    q.hip.copy(P.pel).addScaledVector(P.hipAxis, sx * B.hipHalf); q.hip.y -= B.hipDrop;
    q.kn.copy(q.hip).addScaledVector(get(3), B.thigh);
    q.an.copy(q.kn).addScaledVector(get(4), B.shin);
    q.to.copy(q.an).addScaledVector(get(5), B.foot);
    if (q.to.y < B.toeH) {            // toes never sink into the floor
      // Tip the foot up about the ankle, keeping its length and the way it points across the floor, until the
      // toe is at toe height. An ankle below toe height tips the toes up.
      const dy = Math.max(-1, Math.min(1, (B.toeH - q.an.y) / B.foot));
      a3.subVectors(q.to, q.an); a3.y = 0;
      const h = a3.length(), flat = Math.sqrt(1 - dy * dy);
      if (h > 1e-6) a3.multiplyScalar(flat / h); else a3.set(0, 0, flat);
      a3.y = dy;
      q.to.copy(q.an).addScaledVector(a3, B.foot);
    }
    q.sh.copy(P.neck).addScaledVector(P.sd, -B.shDrop).addScaledVector(P.shAxis, sx * B.shHalf);
    q.el.copy(q.sh).addScaledVector(get(0), B.upper);
    q.ha.copy(q.el).addScaledVector(get(1), B.fore);
    q.tip.copy(q.ha).addScaledVector(b3.copy(get(2)).lerp(a3.subVectors(q.ha, q.el).normalize(), 0.5).normalize(), B.hand);
  }
}
