// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import { LOOKS, LOOK_ORDER, MATS, FLOOR_R, floorTexture, type LookId } from './looks';
import { Figure, type Group } from './figure';
import { Trail, KeyGhosts, FigureSource } from './trail';
import { HDDancer, LAG as HD_LAG } from './hd/dancer';
import { meter, meterShare } from './hd/hdm';
import { BUILT, partTurn, armsApart, handSweeps } from './hd/rig';
import { ROLLS, rollsAt, rollsOf } from './hd/roll';
import dancerUrl from './hd/assets/dancer.hdm?url';
import dancerColor from './hd/assets/dancer-color.webp?url';
import dancerNormal from './hd/assets/dancer-normal.webp?url';
import dancerOrm from './hd/assets/dancer-orm.webp?url';
import settingSky from './hd/assets/setting-sky.webp?url';
import settingBand from './hd/assets/setting-band.webp?url';
import settingSkyline from './hd/assets/setting-skyline.webp?url';
import settingCap from './hd/assets/setting-cap.webp?url';
import settingNear from './hd/assets/setting.hdm?url';
import settingLight from './hd/assets/setting-light.webp?url';
import pavingUrl from './hd/assets/paving.webp?url';
import graniteUrl from './hd/assets/granite.webp?url';
import leavesUrl from './hd/assets/leaves.webp?url';
import lawnUrl from './hd/assets/lawn.webp?url';
import foliageUrl from './hd/assets/foliage.webp?url';
import signsUrl from './hd/assets/signs.webp?url';
import { HDSetting } from './hd/setting';
import fortressUrl from './fort/assets/fortress.pack?url';
import nightUrl from './fort/assets/night.pack?url';
import zlataUrl from './fort/assets/zlata.pack?url';
import kalynaUrl from './fort/assets/kalyna.pack?url';
import zlataStepsUrl from './fort/assets/zlata-steps.pack?url';
import kalynaStepsUrl from './fort/assets/kalyna-steps.pack?url';
import { Fort, softPatch } from './fort/fort';
import { Pack } from './fort/pack';
import { HER_COUNT, STEPS, WOMEN, herMoves, type StepsMeta, type Who } from './fort/steps';
import { MOSCOW_VIEW, FORTRESS_VIEW, NIGHT_VIEW, FACES } from './fort/thumbs';
import { Woman, type WomanMeta } from './fort/woman';
import { Ribbons, Footprints, buildTracks, type Tracks, type RibbonPart } from './paths';
import { MOVES, TOTAL_MOVES, endsApart, makePose, samplePose } from './moves';
import { blendTurning, Carry, copyPose, extendPose, mixDir, shiftPose, turnBetween } from './blend';
import type { LoopDef, Move, Pose } from './types';
import { initTitle } from './title';
import { initFilm } from './film';
import { FollowMusic, renderOffline } from './followmusic';
import * as FL from './follow';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const stage = $('stage'), canvas = $<HTMLCanvasElement>('view');
type TrailKind = 'after' | 'poses' | 'ribbons' | 'prints' | 'next';
const TRAIL_KINDS: TrailKind[] = ['after', 'poses', 'ribbons', 'prints', 'next'];
const RIBBON_PARTS: RibbonPart[] = ['hands', 'feet', 'head', 'hips'];
/** The looks that are places, with the Blender-made dancer in them. */
type PlaceLook = 'hd' | 'fort';
const isPlace = (k: LookId): k is PlaceLook => k === 'hd' || k === 'fort';

function start() {
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    noViewer();
    return;
  }

  // ---------- State ----------
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  // The look shown is state.look. The two places, Moscow 1965 ('hd') and the Fortress ('fort'), are shown only once their
  // files have loaded: until then `wanted` names the one on its way and Costume (or the look shown before) stands in. lookPicked: the person chose a look themselves,
  // so it is kept between visits and never swapped for them. hdSlowHere: Moscow 1965 ran too slowly on this device
  // before, so it is not chosen for the person again.
  let wanted: PlaceLook | null = null, lookPicked = false, hdSlowHere = false;
  const state = {
    look: 'folk' as LookId, playing: !reduce, speed: 1, highlight: null as Group | null, mirror: false,
    move: MOVES[0] as Move, loop: MOVES[0].loops[0] as LoopDef, t: 0, hold: 0, film: false, touched: false,
    // Follow along: every move in order, each repeated a few times, for dancing the whole thing as a workout.
    // The Fortress: at sunset or by night, and with the two women dancing behind him or not.
    night: false, company: true,
    follow: false, reps: 0, repTarget: 2, workout: 0, fs: null as FL.FollowSim | null,
    // Trails: each kind has its own switch. Ribbons are drawn for the chosen parts of the body only.
    // Afterimages start off (a first-time viewer reads the figure more easily without them); key poses start on.
    trails: { after: false, poses: true, ribbons: false, prints: true, next: false } as Record<TrailKind, boolean>,
    parts: { hands: true, feet: true, head: false, hips: false } as Record<RibbonPart, boolean>,
  };
  // The women's moves (src/fort/steps.ts): their own list. One of them stands in his place, on the terrace or in the fortress, and
  // shows it. `wanted` is what is on its way until its files have loaded; `last` the step to come back to; `his` what he goes back to.
  const hers = {
    on: false, who: 'zlata' as Who, place: 'fort' as PlaceLook, moves: [] as Move[], last: STEPS[0].id,
    wanted: null as { step: string; who: Who; place: PlaceLook } | null, his: { move: MOVES[0] as Move, look: 'folk' as LookId, wanted: null as PlaceLook | null },
  };
  /** The list being danced: the men's moves or the women's. */
  const list = () => hers.on ? hers.moves : MOVES;
  try {
    // Moscow 1965 became the default look in build 54 (Costume in build 30): everyone gets it once, then a look the
    // person picks themselves is kept. Until Moscow 1965 has loaded, Costume shows (see loadHD).
    const saved = localStorage.getItem('hopak-look') as LookId | null;
    if (localStorage.getItem('hopak-look-v') !== '3') localStorage.removeItem('hopak-look');
    else if (saved && Object.prototype.hasOwnProperty.call(LOOKS, saved)) {
      lookPicked = true;
      if (isPlace(saved)) wanted = saved; else state.look = saved;
    }
    localStorage.setItem('hopak-look-v', '3');
    hdSlowHere = localStorage.getItem('hopak-hd-slow') === '1';
    state.night = localStorage.getItem('hopak-night') === '1';
    state.company = localStorage.getItem('hopak-alone') !== '1';
    if (localStorage.getItem('hopak-her-place') === 'hd') hers.place = 'hd';
    if (localStorage.getItem('hopak-who') === 'kalyna') hers.who = 'kalyna';
    const tr = JSON.parse(localStorage.getItem('hopak-trails') || 'null');
    // Build 46 changed the defaults (afterimages off, key poses on): everyone sees them once, then their own choice is kept.
    const trNew = localStorage.getItem('hopak-trails-v') !== '2';
    localStorage.setItem('hopak-trails-v', '2');
    if (tr) {
      for (const k of TRAIL_KINDS) {
        if (trNew && (k === 'after' || k === 'poses')) continue;
        if (typeof tr.trails?.[k] === 'boolean') state.trails[k] = tr.trails[k];
      }
      for (const k of RIBBON_PARTS) if (typeof tr.parts?.[k] === 'boolean') state.parts[k] = tr.parts[k];
    }
  } catch (err) { /* storage is optional */ }

  // ---------- Scene ----------
  const scene = new T.Scene();
  scene.matrixAutoUpdate = false;       // it never moves: three then works out again only what did
  const cam = new T.PerspectiveCamera(32, 1, 0.1, 80);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // The dancer is on layer 1 alone and drawn once, in the second pass (see frame). The first pass draws the shadow map
  // for the floor, so he is let into the shadows there, and only there.
  const shadows = renderer.shadowMap as unknown as { render(lights: T.Light[], scene: T.Scene, camera: T.Camera): void };
  const drawShadows = shadows.render;
  shadows.render = (lights, sc, camera) => {
    const seen = camera.layers.mask;
    camera.layers.enable(1);
    drawShadows.call(shadows, lights, sc, camera);
    camera.layers.mask = seen;
  };

  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  const key = new T.DirectionalLight(0xffffff, 1);
  const rim = new T.DirectionalLight(0xffffff, 1);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const sc = key.shadow.camera;
  sc.left = -2.4; sc.right = 2.4; sc.top = 2.4; sc.bottom = -2.4; sc.near = 0.5; sc.far = 16;
  key.shadow.bias = -0.0006;
  for (const o of [hemi, key, rim, key.target]) { o.layers.enableAll(); scene.add(o); }

  const floorMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const floor = new T.Mesh(new T.CircleGeometry(FLOOR_R, 72), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const shadowMat = new T.ShadowMaterial({ opacity: 0.2 });
  const shadowPlane = new T.Mesh(new T.PlaneGeometry(9, 9), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.003;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);
  const floorTex: Partial<Record<LookId, T.Texture>> = {};

  const figure = new Figure();
  figure.root.matrixAutoUpdate = false;
  scene.add(figure.root);
  const cur = makePose(), ghostPose = makePose();
  const curLag = makePose(), ghostLag = makePose();      // the pose a moment before, for the swing of the sash and the loose cloth

  /** Dance time for a moment before the present, following the loop that is playing. */
  function loopTime(t: number) {
    const L = state.loop;
    if (!L.inPlace) return Math.min(L.t1, Math.max(L.t0, t));
    const d = L.t1 - L.t0;
    return L.t0 + ((((t - L.t0) % d) + d) % d);
  }
  const sampleOpts = () => ({ mirror: state.mirror, loop: state.loop, close: closes(state.loop) });
  /** A loop with too little of the dance before it to lead into it, whose two ends are not far apart, is closed as it is read. */
  const closes = (L: LoopDef) => state.move.data.round ? L.inPlace && L.t1 - L.t0 > state.move.duration - 1e-6 : L.inPlace && L.t0 < 0.3 && endsApart(state.move, L) < 1.1;
  // Loop seams. The last pose of a repeat and the first pose of the next are never quite the same, and a snap
  // between them reads as a glitch. So just before a repeat starts again the body turns toward its first pose:
  // a loop that runs straight on blends into the moments before its start (so the motion carries on), and a
  // loop that rests on its last pose turns toward the first one on the spot while it rests.
  const sixDirs = () => Array.from({ length: ROLLS }, () => new T.Vector3());
  const seamA = makePose(), seamB = makePose(), seamRolls = sixDirs();
  let seamOn = true;      // QA scripts switch it off to measure the snap it removes
  const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  // A part that rests before it starts again is cut out of a dance in full flight: most start and end with a hand or a
  // foot at 4 metres a second. So he glides to a stop and gets under way as a body does: over the last moments before
  // the rest, and the first after it, the picture runs up to a twentieth of a second off the clock (GLIDE / e), no more.
  const GLIDE = 0.12, REST = 0.9;      // seconds of dance the glide takes; seconds a part rests on its last pose
  const glideOf = (L: LoopDef) => Math.min(GLIDE, (L.t1 - L.t0) / 4);
  /** The dance time to show at dance time t of a part, `rest` seconds of dance before it sets off again (none: it is under way). */
  const setOff = (L: LoopDef, t: number, rest = 0) => { const g = glideOf(L), x = L.t0 + g - t + rest; return x > 0 ? L.t0 + g * Math.exp(-x / g) : t; };
  /** The same, `rest` seconds of dance after it came to its end. */
  const comeToRest = (L: LoopDef, t: number, rest = 0) => { const g = glideOf(L), x = t - (L.t1 - g) + rest; return x > 0 ? L.t1 - g * Math.exp(-x / g) : t; };
  /** The dance time to show now, or `back` seconds of dance ago (what the cloth trails from: at rest it settles). */
  function shownT(back = 0) {
    const L = state.loop, fs = state.follow ? state.fs : null, v = state.speed, t = state.t - back;
    if (!seamOn || !(state.playing || state.hold > 0)) return t;
    if (fs) {
      const on = FL.runsOn(state.move, L);
      if (fs.kind === 'count') return setOff(L, L.t0, fs.left * v + back);
      if (fs.kind === 'rest') return comeToRest(L, L.t1, (fs.restLen - fs.left) * v - back);
      if ((!on || fs.reps >= fs.target - 1) && state.t > L.t1 - glideOf(L)) return comeToRest(L, t);
      return on && fs.reps > 0 ? t : setOff(L, t);
    }
    if (L.inPlace) return t;
    if (state.hold > 0) return comeToRest(L, L.t1, (REST - state.hold) * v - back);
    return state.t > L.t1 - glideOf(L) ? comeToRest(L, t) : setOff(L, t);
  }
  /** kLag and tLag: the same as k and tb a moment (HD_LAG) before. */
  function seamAt(): { k: number; tb: number; kLag: number; tLag: number; inPlace: boolean } | null {
    const L = state.loop, fs = state.follow ? state.fs : null, len = L.t1 - L.t0;
    if (!(state.playing || state.hold > 0) || len <= 0) return null;
    // He turns from the last pose of the part to its first over the end of the rest, and is already on his way as it starts.
    const turn = (left: number, W: number) => left > 0 && left < W ? { k: smooth(1 - left / W), tb: setOff(L, L.t0, left * state.speed),
      kLag: smooth(1 - (left + HD_LAG) / W), tLag: setOff(L, L.t0, left * state.speed + HD_LAG), inPlace: true } : null;
    if (fs) {
      if (fs.kind === 'rest' && !fs.thenCount) return turn(fs.left, Math.min(0.4, fs.restLen));
      if (fs.kind !== 'dance' || !FL.runsOn(state.move, L) || fs.reps >= fs.target - 1) return null;
    } else if (!L.inPlace) return turn(state.hold, 0.45);
    if (closes(L)) return null;
    const w = seamWidth(L), into = state.t - (L.t1 - w);
    if (into <= 0) return null;
    const before = L.t0 - (L.t1 - state.t);
    return { k: smooth(into / w), tb: before >= 0 || state.move.data.round ? before : L.t0, kLag: smooth((into - HD_LAG) / w), tLag: (before >= 0 ? before : L.t0) - HD_LAG, inPlace: false };
  }
  /** Dance seconds a straight-on loop takes to turn its end into its start: longer when the two are far apart,
   *  so no joint moves faster across the seam than it does in the dance itself. */
  const seamWidths = new Map<string, number>();
  function seamWidth(L: LoopDef) {
    const key = state.move.id + '|' + L.id + '|' + state.mirror;
    let w = seamWidths.get(key);
    if (w === undefined) {
      samplePose(state.move, L.t1, seamA, sampleOpts()); samplePose(state.move, L.t0, seamB, sampleOpts());
      let d = 0;
      for (let s = 0; s < 2; s++) for (const k of ['ha', 'kn', 'an', 'to'] as const) d = Math.max(d, seamA.side[s][k].distanceTo(seamB.side[s][k]));
      w = Math.min(0.3 * (L.t1 - L.t0), 0.15 + 0.2 * Math.min(1, d / 0.5));
      seamWidths.set(key, w);
    }
    return w;
  }
  const back = new Carry(), backLag = new Carry();
  let turningBack = false;
  function blendSeam(P: Pose, lag?: Pose) {
    const s = seamOn ? seamAt() : null, first = !turningBack;
    turningBack = !!s && s.inPlace;
    if (!s || s.k <= 0) return;
    samplePose(state.move, s.tb, seamB, sampleOpts());
    let by: number;
    if (s.inPlace) {        // from his rest, while the first pose already gets under way
      shiftPose(seamB, P.pel.x - seamB.pel.x, P.pel.z - seamB.pel.z);
      if (first) back.start(P, seamB);
      copyPose(P, seamB); back.apply(P, 1 - s.k); by = back.by;
    } else {
      copyPose(seamA, P); by = turnBetween(seamA, seamB);
      blendTurning(P, seamA, seamB, s.k, by);
    }
    if (P.rolls) mixRolls(P.rolls, P.rolls, rollAt(s.tb, seamRolls), s.k);
    if (P.part !== undefined) P.part += (partAt(s.tb) - P.part) * s.k;
    if (P.arms !== undefined) P.arms += (armsAt(s.tb) - P.arms) * s.k;
    if (P.sweep) mixSweep(P.sweep, sweepAt(s.tb), s.k);
    if (!lag) return;
    // the same blend a moment earlier
    lagSample(s.tLag, seamB);
    if (s.inPlace) {
      shiftPose(seamB, lag.pel.x - seamB.pel.x, lag.pel.z - seamB.pel.z);
      if (first) backLag.start(lag, seamB);
      copyPose(lag, seamB); backLag.apply(lag, 1 - s.kLag);
    } else { copyPose(seamA, lag); blendTurning(lag, seamA, seamB, s.kLag); }
  }
  /** The way the limbs are rolled, from a's to b's (both in the trunk's own frame, so they turn with the body). */
  function mixRolls(out: T.Vector3[], a: T.Vector3[], b: T.Vector3[], k: number) {
    for (let i = 0; i < ROLLS; i++) mixDir(out[i], rollA.copy(a[i]).normalize(), rollB.copy(b[i]).normalize(), k);
  }
  const rollA = new T.Vector3(), rollB = new T.Vector3();
  // A new move or part picked while he dances: he passes into it from the pose he was in, on the spot where it starts,
  // instead of jumping there between two frames.
  const CARRY = 0.5;       // seconds on the clock
  const from = makePose(), fromLag = makePose(), fromRolls = sixDirs();
  const carried = new Carry(), carriedLag = new Carry();
  let carry = 0, carryLeft = 0, fromPart = 0, fromArms = 0, fromSweep: [number, number] = [0, 0];
  const mixSweep = (a: [number, number], b: [number, number], k: number) => { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; };
  function carryOn() {
    carry = 0;
    if (!state.playing || !drawnSig || title.isOpen()) return;
    copyPose(from, cur); copyPose(fromLag, curLag); her()?.keep();
    if (cur.rolls) for (let i = 0; i < ROLLS; i++) fromRolls[i].copy(cur.rolls[i]).normalize();
    fromPart = cur.part ?? 0; fromArms = cur.arms ?? 0; fromSweep = cur.sweep ?? [0, 0];
    carry = CARRY + 1;      // (more than CARRY: not begun)
  }
  function blendCarry(P: Pose, dt: number, lag?: Pose) {
    carryLeft = 0;
    if (carry <= 0) return;
    if (!seamOn) { carry = 0; return; }
    if (carry > CARRY) { carry = CARRY; carried.start(from, P); if (lag) carriedLag.start(fromLag, lag); }
    carry -= Math.min(dt, 0.05);
    if (carry <= 0) return;
    const left = carryLeft = 1 - smooth(1 - carry / CARRY);
    carried.apply(P, left);
    if (P.rolls) mixRolls(P.rolls, fromRolls, P.rolls, 1 - left);
    if (P.part !== undefined) P.part += (fromPart - P.part) * left;
    if (P.arms !== undefined) P.arms += (fromArms - P.arms) * left;
    if (P.sweep) mixSweep(P.sweep, fromSweep, left);
    if (lag) carriedLag.apply(lag, left);
  }
  const poseAt = (t: number) => { t = loopTime(t); samplePose(state.move, t, ghostPose, sampleOpts()); lagSample(t - HD_LAG, ghostLag); figure.apply(ghostPose, ghostLag); };
  const figureSource = new FigureSource(figure);
  const trail = new Trail(figureSource, poseAt), keyGhosts = new KeyGhosts(figureSource, poseAt);
  // The HD dancer (src/hd) and the two places he dances in, each loaded the first time a look needs it. Until they are
  // ready the mannequin stands in.
  let hd: HDDancer | null = null, hdTrail: Trail | null = null, hdKeys: KeyGhosts | null = null;
  let hdSet: HDSetting | null = null, fort: Fort | null = null;
  // HD also needs how each limb is turned about its own line, read from the whole move at once (roll.ts) the first time
  // the move is danced. A loop that is closed as it is read has its two ends drawn together here too.
  const rollPose = makePose(), rollSets = new Map<string, Float32Array>();
  function rollAt(t: number, out = sixDirs()) {
    const m = state.move, key = m.id + '|' + state.mirror, fps = m.data.fps, L = state.loop;
    let v = rollSets.get(key);
    if (!v) {
      const o = { mirror: state.mirror, loop: L, close: false };
      v = rollsOf(m.data.frames, i => { samplePose(m, i / fps, rollPose, o); return rollPose; }, BUILT);
      rollSets.set(key, v);
    }
    for (const d of out) d.set(0, 0, 0);
    rollsAt(v, t * fps, out);
    if (closes(L)) {
      const w = Math.min(0.22, 0.3 * (L.t1 - L.t0)), x = (t - L.t1) / w + 1, y = 1 - (t - L.t0) / w;
      const k = x > 0 && x <= 1 ? -smooth(x) / 2 : y > 0 && y <= 1 ? smooth(y) / 2 : 0;
      if (k) { rollsAt(v, L.t1 * fps, out, k); rollsAt(v, L.t0 * fps, out, -k); }
    }
    return out;
  }
  // HD only: how far the legs part so the boots' shafts never pass through each other (rig.ts partTurn), and how far
  // the forearms stack apart where they fold across the chest (rig.ts armsApart). Each is read on a fixed grid of
  // moments 1/30 s apart (the same grid whatever moment is drawn, so scrubbing, slow motion and playback agree), each
  // moment holding the largest of the 0.13 s either side (a crossing the tracing sweeps through in a frame or two
  // still parts them round it; the arms' sign kept with its size), then eased over 0.17 s either side, so the limbs
  // part and close over several frames.
  const PART_DT = 1 / 30, PART_HOLD = 4, PART_EASE = 0.167;
  function heldEase(fn: (P: Pose, before: Pose) => number, hold = PART_HOLD, ease = PART_EASE) {
    const vals = new Map<number, number>(), pose = makePose(), before = makePose();
    let key = '';
    const grid = (j: number) => {
      let v = vals.get(j);
      if (v === undefined) { samplePose(state.move, j * PART_DT, pose, sampleOpts()); if (fn.length > 1) samplePose(state.move, (j - 1) * PART_DT, before, sampleOpts()); v = fn(pose, before); vals.set(j, v); }
      return v;
    };
    return (t: number) => {
      const k = state.move.id + '|' + state.mirror;
      if (k !== key) { vals.clear(); key = k; }
      const j0 = Math.ceil((t - ease) / PART_DT), j1 = Math.floor((t + ease) / PART_DT);
      let sum = 0, wsum = 0;
      for (let j = j0; j <= j1; j++) {
        let e = 0;
        for (let i = j - hold; i <= j + hold; i++) { const v = grid(i); if (Math.abs(v) > Math.abs(e)) e = v; }
        const w = 1 + Math.cos(Math.PI * (j * PART_DT - t) / ease);
        sum += w * e; wsum += w;
      }
      return wsum > 0 ? sum / wsum : 0;
    };
  }
  // (the arms over a shorter hold and easing: folded arms open out fast, and a stack kept after they had opened held
  // a hand past its reach)
  const partAt = heldEase(partTurn), armsAt = heldEase(armsApart, 2, 0.1);
  // (a hand counts as sweeping past the head for a tenth of a second round each fast moment: at a clap it turns back)
  const sweeps = ([0, 1] as const).map(s => heldEase((P, B) => handSweeps(P, B, s, PART_DT), 3, 0.1));
  const sweepAt = (t: number): [number, number] => [sweeps[0](t), sweeps[1](t)];
  function hdSample(t: number, out: Pose) {
    out.rolls = rollAt(t, out.rolls); out.part = partAt(t); out.arms = armsAt(t); out.sweep = sweepAt(t);
    samplePose(state.move, t, out, sampleOpts());
  }
  /** The pose at t, a moment before the one shown, which only swings the sash and the loose cloth. A closed loop comes
   *  round from its end; before the dance begins he is taken to have come the way he sets off, or the cloth would hang
   *  still in his first pose and jump in the next. */
  const lagA = makePose(), lagB = makePose();
  function lagSample(t: number, out: Pose) {
    const L = state.loop, o = sampleOpts();
    out.rolls = undefined; out.part = undefined; out.arms = undefined; out.sweep = undefined;
    if (o.close && t < L.t0) t += L.t1 - L.t0;
    if (t >= 0) { samplePose(state.move, t, out, o); return; }
    samplePose(state.move, 0, lagA, o); samplePose(state.move, HD_LAG, lagB, o);
    extendPose(out, lagA, lagB, t / HD_LAG);
  }
  // Each repeat asks for the same frozen poses. Share them between HD trails and
  // key poses, bounded even for a long capture. The live dancer is always posed afresh.
  const frozenHD = new Map<number, { pos: Float32Array; nor: Float32Array }>();
  // The women: each is loaded once, for the fortress or for her steps, and her steps when that list is first opened.
  const women: Partial<Record<Who, Woman>> = {}, womenOnTheWay: Partial<Record<Who, Promise<Woman>>> = {}, stepsOnTheWay: Partial<Record<Who, Promise<void>>> = {};
  const herLists: Partial<Record<Who, { moves: Move[]; trail: Trail; keys: KeyGhosts }>> = {};
  const WOMAN_FILES: Record<Who, [string, string]> = { zlata: [zlataUrl, zlataStepsUrl], kalyna: [kalynaUrl, kalynaStepsUrl] };
  /** The woman who shows her steps now, in his place. */
  const her = () => hers.on ? women[hers.who]! : null;
  const stepId = (m = state.move) => m.id.slice(m.id.indexOf(':') + 1);
  const herPatch = softPatch(0x10131A);      // the shade under her on the terrace (the fortress lays its own)
  herPatch.visible = false; scene.add(herPatch);
  const placeReady = (k: PlaceLook) => (k === 'hd' ? hdSet : fort) !== null;
  /** The place's files are here, and the dancer's. */
  const ready = (k: PlaceLook) => (hers.on || hd !== null) && placeReady(k);
  const hdOn = () => isPlace(state.look) && ready(state.look);
  /** The place being danced in, or on its way there. */
  const placeNow = () => hers.wanted?.place ?? (hers.on ? state.look : wanted ?? state.look);
  const inFort = () => state.look === 'fort' && hdOn();
  // Moscow 1965 is chosen for the person (they picked no look) unless this device looks too weak for it: data saver
  // or a 2G connection, under 4 GB of memory (where the browser says), or a graphics chip that cannot hold the
  // 8192-pixel-wide view of the city. It also gives way if it ran too slowly here before (see checkSpeed).
  function hdSuits() {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
    if (hdSlowHere || nav.connection?.saveData || /2g$/.test(nav.connection?.effectiveType ?? '')) return false;
    if ((nav.deviceMemory ?? 8) < 4) return false;
    return renderer.capabilities.maxTextureSize >= 8192;
  }
  // While a place or a dancer loads, a card in the middle of the view says what is coming and how far it is, and the
  // buttons fill up. What was asked for dims the view, and another dancer covers it with a picture of the place, so nobody
  // takes the old scene for the new one. What loads by itself when the page opens leaves the view clear: Costume can be
  // danced with meanwhile.
  const loading = { hd: false, fort: false };
  let hdShare = 0, failed: PlaceLook | null = null, askedPlace = false, nightComing = false, early = 0, loadTimer = 0, loadTurn = 0, tryAgain: (() => void) | null = null;
  const nameOf = (who: Who) => WOMEN.find(q => q.id === who)!.name;
  const viewOf = (k: PlaceLook) => k === 'hd' ? MOSCOW_VIEW : state.night ? NIGHT_VIEW : FORTRESS_VIEW;
  const placeComing = () => { const w = hers.wanted; return w ? (placeReady(w.place) ? null : w.place) : wanted && !ready(wanted) && loading[wanted] ? wanted : null; };
  const isLoading = () => !!hers.wanted || nightComing || placeComing() !== null;
  /** A new round of files: the meter starts again, unless some are still on their way. */
  function newRound() {
    if (!loading.hd && !loading.fort && !hers.wanted && !nightComing && !early) Object.assign(meter, { got: 0, sized: 0, files: 0, known: 0, done: 0 });
    hdShare = 0;
  }
  function showCard(mode: '' | 'dim' | 'full', name: string, sub: string, pic: string, bar: number | null, retry: (() => void) | null = null) {
    const box = $('load');
    box.className = 'load ' + mode; box.hidden = false;
    if (mode === 'full') app.dataset.coming = 'dancer'; else delete app.dataset.coming;
    $('loadName').textContent = name; $('loadSub').textContent = sub;
    if (box.dataset.pic !== pic) { box.dataset.pic = pic; $('loadPic').style.backgroundImage = pic ? `url(${pic})` : ''; }
    $('loadPic').hidden = !pic;
    $('loadBar').hidden = bar === null; $('loadBar').classList.toggle('busy', bar !== null && bar < 0);
    $('loadBar').style.setProperty('--share', String(Math.max(0, bar ?? 0)));
    $('loadRetry').hidden = !retry; tryAgain = retry;
    clearTimeout(loadTimer); loadTurn++;
  }
  function hideCard() { $('load').hidden = true; delete app.dataset.coming; tryAgain = null; }
  /** The card goes once the new scene has really been drawn: its first picture takes a moment longer than the rest. */
  function loaded() {
    const n = ++loadTurn;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (n === loadTurn && !isLoading()) hideCard(); }));
  }
  /** Lets the card show before the work starts, which can hold the page up for a moment. */
  const painted = () => new Promise<void>(done => { requestAnimationFrame(() => setTimeout(done, 0)); setTimeout(done, 120); });
  function showProgress() {
    const w = hers.wanted, k = placeComing(), newcomer = !!w && (!hers.on || w.who !== hers.who), herself = !!w && !herLists[w.who];
    for (const q of ['hd', 'fort'] as const) for (const id of ['look-', 'place-']) {
      $(id + q).classList.toggle('loading', q === k); $(id + q).setAttribute('aria-busy', String(q === k));
    }
    for (const q of WOMEN) $('who-' + q.id).classList.toggle('loading', herself && w!.who === q.id);
    $('whoNow').classList.toggle('loading', herself);
    if (!isLoading()) return;
    const share = meterShare();
    if (share >= 0) hdShare = Math.max(hdShare, share);       // never runs backward as more files report their size
    const pct = Math.round(hdShare * 100), last = share >= 0 && (pct >= 100 || meter.done >= meter.files), p = (share < 0 || last ? 100 : pct) + '%';
    for (const el of [...k ? [$('look-' + k), $('place-' + k)] : [], ...WOMEN.map(q => $('who-' + q.id)), $('whoNow')]) el.style.setProperty('--p', p);
    const sub = share < 0 ? 'This can take a few seconds' : last ? 'Almost ready…' : pct + '%', bar = share < 0 || last ? -1 : hdShare;
    if (newcomer) {
      $('load').style.setProperty('--view', `url(${viewOf(w!.place)})`);
      showCard('full', `Loading ${nameOf(w!.who)}`, sub, FACES[w!.who], bar);
    } else if (k) showCard(askedPlace || w ? 'dim' : '', `Loading ${PLACE_NAMES[k]}`, sub, viewOf(k), bar);
    else showCard('dim', nightComing ? 'Loading the night' : `Loading ${nameOf(w!.who)}`, sub, nightComing ? NIGHT_VIEW : FACES[w!.who], bar);
    if (k && !w) $('lookNote').textContent = `Loading ${LOOK_NAMES[k]}: ${sub.toLowerCase()} ${LOOK_NAMES[state.look]} shows until it is ready.`;
  }
  const LOOK_NAMES: Record<LookId, string> = { hd: 'Moscow 1965', fort: 'Fortress', folk: 'Costume', studio: 'Studio', blueprint: 'Blueprint', stage: 'Stage' };
  const PLACE_NAMES: Record<PlaceLook, string> = { hd: 'the terrace', fort: 'the fortress' };
  /** Something did not load: the card says so for a while, with a button to try once more. */
  function sayFailed(what: string, retry: () => void) {
    showCard('', `${what} did not load`, 'Check your connection', '', null, retry);
    loadTimer = window.setTimeout(hideCard, 12000);
  }
  $('loadRetry').addEventListener('click', () => { const f = tryAgain; hideCard(); f?.(); });
  meter.onChange = () => showProgress();
  /** The dancer, once: both places wait for him. A failed try may be made again. */
  let dancer: Promise<void> | null = null;
  function loadDancer() {
    dancer ??= HDDancer.load(dancerUrl, { color: dancerColor, normal: dancerNormal, orm: dancerOrm }).then(d => {
      hd = d; d.root.visible = false; scene.add(d.root);
      d.lookAt(cam.position);
      const lite = d.lite(0.081);            // the afterimages: a lighter copy of the body, merged on an 8 cm grid
      const maxFrames = Math.floor(2 * 1024 * 1024 / (lite.count * 6 * Float32Array.BYTES_PER_ELEMENT));
      let time = 0;
      const at = (t: number) => { time = loopTime(t); };
      const ghosts = { ...lite, bake(pos: Float32Array, nor: Float32Array) {
        const cached = frozenHD.get(time);
        if (cached) { pos.set(cached.pos); nor.set(cached.nor); return; }
        hdSample(time, ghostPose); lagSample(time - HD_LAG, ghostLag);
        d.apply(ghostPose, ghostLag);
        lite.bake(pos, nor);
        if (frozenHD.size < maxFrames) frozenHD.set(time, { pos: pos.slice(), nor: nor.slice() });
      } };
      hdTrail = new Trail(ghosts, at); hdKeys = new KeyGhosts(ghosts, at);
    }).catch(err => { dancer = null; throw err; });
    return dancer;
  }
  function loadWoman(who: Who): Promise<Woman> {
    return womenOnTheWay[who] ??= Pack.load<WomanMeta>(WOMAN_FILES[who][0]).then(b => Woman.load(b)).then(w => { women[who] = w; w.fade = 0; scene.add(w.root); return w; })
      .catch(err => { delete womenOnTheWay[who]; throw err; });
  }
  function loadSteps(who: Who): Promise<void> {
    return stepsOnTheWay[who] ??= Promise.all([loadWoman(who), Pack.load<StepsMeta>(WOMAN_FILES[who][1])]).then(([w, pack]) => {
      w.addSteps(pack);
      // her afterimages are frozen from a lighter copy of her, dressed for the moment asked for
      const lite = w.lite(0.06), pose = makePose();
      const at = (t: number) => { t = loopTime(t); samplePose(state.move, t, pose, sampleOpts()); w.read(stepId(), t); w.wear(pose, state.mirror, w.shape.m); };
      const L = herLists[who] = { moves: herMoves(who, pack), trail: new Trail(lite, at), keys: new KeyGhosts(lite, at) };
      L.trail.behind = L.keys.behind = cur.pel;
    }).catch(err => { delete stepsOnTheWay[who]; throw err; });
  }
  const settings: Partial<Record<PlaceLook, Promise<void>>> = {};
  /** A place, once. A failed try may be made again. */
  const loadSetting = (k: PlaceLook) => settings[k] ??= fetchSetting(k).catch(err => { delete settings[k]; throw err; });
  function fetchSetting(k: PlaceLook): Promise<void> {
    if (k === 'fort') return Fort.load(renderer, fortressUrl, loadWoman('zlata'), loadWoman('kalyna')).then(f => { fort = f; f.root.visible = false; scene.add(f.root); });
    return HDSetting.load(renderer, { sky: settingSky, band: settingBand, skyline: settingSkyline, cap: settingCap, near: settingNear, light: settingLight, paving: pavingUrl,
      granite: graniteUrl, leaves: leavesUrl, lawn: lawnUrl, foliage: foliageUrl, signs: signsUrl }).then(st => { hdSet = st; st.root.visible = false; scene.add(st.root); });
  }
  function loadPlace(k: PlaceLook) {
    if (ready(k) || loading[k]) return;
    newRound();
    loading[k] = true; failed = null;
    (askedPlace ? painted() : Promise.resolve()).then(() => Promise.all([loadDancer(), loadSetting(k)])).then(() => {
      loading[k] = false;
      if (wanted === k) { state.look = k; applyLook(); if (k === 'fort' && state.night) setNight(true); }
      if (!isLoading()) loaded();
    }).catch(err => {
      console.warn(`${LOOK_NAMES[k]} could not load:`, err);
      loading[k] = false;
      if (wanted !== k) return;
      const asked = lookPicked;
      failed = k; wanted = null;
      applyLook();
      if (asked) sayFailed(k === 'hd' ? 'The terrace' : 'The fortress', () => pickLook(k)); else hideCard();
    });
    showProgress();
  }
  // ---------- The women's moves ----------
  const HER_PLACES: Record<PlaceLook, string> = { hd: 'The Lenin Hills terrace in Moscow. In the footprints red is her left, green her right',
    fort: 'Fortress: an oak dance floor above the river. In the footprints red is her left, green her right' };
  /** The person picks one of her steps, the other woman, or another place for her: shown as soon as its files are here.
   *  She dances where he was, if he was in one of the two places. */
  function pickStep(step: string, who = hers.wanted?.who ?? hers.who, place = hers.wanted?.place ?? (isPlace(state.look) ? state.look : hers.place)) {
    const w = hers.wanted;
    if (w && w.who === who && w.place === place) { w.step = step; return; }
    const next = { step, who, place };
    if (herLists[who] && placeReady(place)) { hers.wanted = next; showHers(); loaded(); return; }
    newRound();
    hers.wanted = next;
    painted().then(() => Promise.all([loadSteps(who), loadSetting(place)])).then(() => {
      if (hers.wanted !== next) return;
      showHers(); loaded();
    }).catch(err => {
      console.warn('The women\'s moves could not load:', err);
      if (hers.wanted !== next) return;
      hers.wanted = null; applyLook();
      sayFailed(hers.on && who === hers.who ? place === 'hd' ? 'The terrace' : 'The fortress' : nameOf(who), () => pickStep(next.step, who, place));
    });
    applyLook();
  }
  /** Her files, ahead of time: the person has chosen the woman on the title and is about to start. */
  function fetchHers() {
    if (herLists[hers.who] && placeReady(hers.place)) return;
    newRound(); early++;
    Promise.all([loadSteps(hers.who), loadSetting(hers.place)]).catch(() => { /* asked for again when she is to dance */ }).then(() => { early--; });
  }
  type Dancer = 'man' | Who;
  const DANCERS: Dancer[] = ['man', 'zlata', 'kalyna'];
  /** Who dances, or is on the way. */
  const dancerNow = (): Dancer => hers.wanted?.who ?? (hers.on ? hers.who : 'man');
  function pickDancer(who: Dancer) {
    if (who === dancerNow()) return;
    if (who === 'man') leaveHers(hers.on ? hers.his.move : state.move);
    else pickStep(hers.wanted?.step ?? (hers.on ? stepId() : hers.last), who);
  }
  function showHers() {
    const w = hers.wanted!, same = hers.on && hers.who === w.who, again = hers.on && stepId() === w.step, t = state.t, part = state.loop.id;
    if (!hers.on) hers.his = { move: state.move, look: state.look, wanted };
    hers.wanted = null; wanted = null;
    hers.on = true; hers.who = w.who; hers.place = w.place; hers.moves = herLists[w.who]!.moves;
    try { localStorage.setItem('hopak-who', w.who); localStorage.setItem('hopak-her-place', w.place); } catch (err) { /* optional */ }
    state.look = w.place;
    const keep = again && !state.follow ? herLists[w.who]!.moves.find(m => stepId(m) === w.step)! : null;
    if (state.film) setFilm(false);
    showList();
    if (keep && keep.id === state.move.id) { applyLook(); }           // only the place has changed: she dances on
    else {
      setMove(hers.moves.find(m => stepId(m) === w.step) ?? hers.moves[0]);
      // the other woman takes over where the first one was
      if (keep) { setLoop(keep.loops.find(L => L.id === part) ?? keep.loops[0]); state.t = t; }
      if (!same) carry = 0;          // she passes into the next step; nobody turns into somebody else
      applyLook();
    }
    if (w.place === 'fort' && state.night) setNight(true);
  }
  /** Back to his moves: in the place she was in, or in the plain look he had. */
  function leaveHers(m: Move) {
    hers.wanted = null;
    if (hers.on) {
      const h = hers.his, here = state.look as PlaceLook;
      hers.last = stepId();
      hers.on = false;
      state.look = h.look; wanted = h.wanted;
      if (isPlace(h.look) || h.wanted) { if (ready(here)) { state.look = here; wanted = null; } else { state.look = isPlace(h.look) ? 'folk' : h.look; wanted = here; } }
      showList();
      setMove(m); carry = 0;
      if (wanted) { askedPlace = true; loadPlace(wanted); }
      applyLook();
      if (state.look === 'fort' && state.night) setNight(true);
    } else { if (m !== state.move) setMove(m); applyLook(); }
    if (!isLoading()) loaded();
  }
  /** What differs on the page between the men's moves and the women's. */
  function showList() {
    if (hers.on) app.dataset.list = 'hers'; else delete app.dataset.list;
    const who = dancerNow(), b = $('whoNow');
    for (const q of DANCERS) $('who-' + q).setAttribute('aria-pressed', String(q === who));
    if (b.dataset.who === who) return;
    b.dataset.who = who; b.style.backgroundImage = `url(${FACES[who]})`;
    const name = who === 'man' ? 'Man' : nameOf(who);
    b.querySelector('span')!.textContent = name;
    b.setAttribute('aria-label', `Dancer: ${name}. Change the dancer`);
  }
  /** The three faces, in place of the one that says who dances. The places make way for them. */
  function openWho(on: boolean) {
    if (on === !$('whoPick').hidden) return;
    $('whoPick').hidden = !on; $('whoNow').hidden = on; $('places').hidden = on;
    $('whoNow').setAttribute('aria-expanded', String(on));
    (on ? $('who-' + dancerNow()) : $('whoNow')).focus({ preventScroll: true });
  }
  /** Put her in the pose that is shown, with her clothes as they are at that moment of the step. */
  function dress(w: Woman, shown: number) {
    const s = seamOn ? seamAt() : null;
    w.read(stepId(), shown, s ? s.k : 0, s ? s.tb : 0);
    if (carryLeft > 0) w.carry(carryLeft);
    w.wear(cur, state.mirror);
    if (herPatch.visible) {
      const up = Math.min(1, Math.max(0, Math.min(...cur.side.flatMap(q => [q.an.y - 0.09, q.to.y - 0.03]))) / 1.1);
      herPatch.position.x = cur.pel.x; herPatch.position.z = cur.pel.z; herPatch.scale.setScalar(1.1 + 0.6 * up); herPatch.material.opacity = 0.5 - 0.2 * up;
    }
  }
  /** The person taps a look. A place that has not loaded yet starts loading and shows once it is ready. */
  function pickLook(k: LookId) {
    if (isPlace(k) && (hers.on || hers.wanted)) { pickStep(hers.wanted?.step ?? stepId(), undefined, k); return; }
    if (hers.on) return;
    hers.wanted = null;
    lookPicked = askedPlace = true;
    try { localStorage.setItem('hopak-look', k); } catch (err) { /* optional */ }
    wanted = isPlace(k) ? k : null;
    if (wanted && !ready(wanted)) { loadPlace(wanted); applyLook(); return; }
    state.look = k; applyLook();
    if (k === 'fort' && state.night) setNight(true);
    if (!isLoading()) loaded();
  }
  /** The Fortress by night: its light is one more file, fetched the first time; the sunset stays until it is here. */
  function setNight(on: boolean) {
    state.night = on;
    try { localStorage.setItem('hopak-night', on ? '1' : '0'); } catch (err) { /* optional */ }
    if (on && fort && !fort.hasNight) {
      $('fortNight').setAttribute('aria-busy', 'true');
      if (!nightComing) {
        newRound(); nightComing = true;
        painted().then(() => fort!.addNight(nightUrl)).then(() => true, () => { state.night = false; return false; }).then(ok => {
          nightComing = false;
          $('fortNight').setAttribute('aria-busy', 'false'); applyLook();
          if (ok) { if (!isLoading()) loaded(); } else sayFailed('The night', () => setNight(true));
        });
      }
      showFort(); showProgress();
      return;
    }
    applyLook();
  }
  function setCompany(on: boolean) {
    state.company = on;
    try { localStorage.setItem('hopak-alone', on ? '0' : '1'); } catch (err) { /* optional */ }
    if (fort) fort.company = on;
    showFort();
  }
  /** The faces and the places make way for the count-in and the next move's name where the view is narrow, and for the
   *  dancer where it is very low. */
  function showPlaces() { $('corner').hidden = state.follow && stage.clientWidth < 620 || stage.clientHeight < 220; }
  /** The Fortress's own switches show while it is on (or on its way). */
  function showFort() {
    $('fortRow').hidden = placeNow() !== 'fort';
    $('fortWomen').setAttribute('aria-pressed', String(state.company));
    $('fortNight').setAttribute('aria-pressed', String(state.night));
    const b = $('place-fort'), view = state.night ? NIGHT_VIEW : FORTRESS_VIEW;
    if (b.dataset.view !== String(state.night)) { b.style.backgroundImage = `url(${view})`; b.dataset.view = String(state.night); }
    b.classList.toggle('night', state.night);
    b.title = inFort() ? `Tap again for ${state.night ? 'the sunset' : 'the night'}` : 'The fortress, with the two women';
    b.setAttribute('aria-label', inFort() ? `Fortress. Switch to ${state.night ? 'sunset' : 'night'}` : 'Dance in the fortress');
  }
  const ribbons = new Ribbons(), footprints = new Footprints();
  let tracks: Tracks | null = null, keyTimes: number[] = [];
  /** Forget everything the trails have worked out (after the move, loop, mirror or costume changes). */
  function resetTrails() {
    for (const g of [trail, keyGhosts, hdTrail, hdKeys, ...Object.values(herLists).flatMap(l => [l.trail, l.keys])]) g?.reset();
    frozenHD.clear(); tracks = null;
  }
  // The rug is laid where the loop is danced, and made bigger when the dancer travels further than it reaches, so
  // a travelling move never runs off its edge. A move danced near the middle keeps the rug where it always is.
  const RUG_REACH = 2.15;            // metres from the rug's middle that its pattern covers, at its normal size
  const rugPose = makePose();
  function fitRug() {
    const L = state.loop, m = state.move, fps = m.data.fps, o = sampleOpts();
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, far = 0;
    const pts: T.Vector3[] = [];
    for (let f = Math.floor(L.t0 * fps); f <= Math.ceil(L.t1 * fps); f++) {
      samplePose(m, loopTime(f / fps), rugPose, o);
      for (const q of [rugPose.side[0].to, rugPose.side[1].to, rugPose.side[0].an, rugPose.side[1].an]) {
        x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z);
        far = Math.max(far, Math.hypot(q.x, q.z)); pts.push(q.clone());
      }
    }
    const margin = 0.35;
    let cx = 0, cz = 0, r = far + margin;
    if (r > RUG_REACH) {
      cx = (x0 + x1) / 2; cz = (z0 + z1) / 2;
      r = Math.max(...pts.map(q => Math.hypot(q.x - cx, q.z - cz))) + margin;
    }
    const k = Math.max(1, r / RUG_REACH);
    floor.position.set(cx, 0, cz); floor.scale.set(k, k, 1);
    shadowPlane.position.set(cx, 0.003, cz); shadowPlane.scale.set(k, k, 1);
  }

  // ---------- Looks ----------
  /** The small left/right key shows whenever the figure or the trails are coloured by side. */
  function showLegend() {
    const lr = state.look === 'folk' || isPlace(state.look) ? 'red, the right is green' : state.look === 'stage' ? 'rose, the right is teal' : 'orange, the right is teal';
    for (const id of ['miniLegend', 'legendFull']) {
      const el = document.getElementById(id);
      if (el) el.setAttribute('aria-label', "The dancer's left is " + lr);
    }
    $('miniLegend').hidden = false;          // the knees and feet are coloured by side in every look
  }
  const bgColor = new T.Color();
  let hdEnv: T.Texture | null = null;
  const SIDED_ROLES = new Set(['foot', 'jointFoot', 'hand']);
  // Knees and feet carry the side colours in every look, so two legs folded together in a deep squat are told
  // apart; the hands join them when the trails are coloured by side.
  const ALWAYS_SIDED = new Set(['foot', 'jointFoot', 'jointKnee']);
  function applyMaterials() {
    const L = LOOKS[state.look], M = MATS[state.look];
    // Left and right carry the same two colours on ribbons, footprints and the figure's own hands and feet.
    const sided = state.trails.ribbons || state.trails.prints || state.trails.next;
    for (const p of figure.parts) {
      const isJoint = p.role.startsWith('joint');
      const dressed = state.look === 'folk' || isPlace(state.look);
      // Hip balls wear the body colour outside the costume: a darker dome on each side of the seat read badly from behind.
      let mat = dressed ? M[p.dress] : p.tone ? M[p.tone] : isJoint && p.role !== 'jointLeg' ? M.joint : M.body;
      let wire = M.wire;
      if (state.highlight && p.role !== 'face') {        // the eyes and brows stay, so the face still reads
        if (p.group === state.highlight) { if (!L.keepColours) mat = M.hi; wire = M.wireHi; }
        else { mat = M.dim; wire = M.wireDim; }
      }
      // The costume carries left and right all the time (boots and embroidery), so its skin stays skin.
      if (!dressed && p.side >= 0 && (ALWAYS_SIDED.has(p.role) || sided && SIDED_ROLES.has(p.role)) && !(state.highlight && p.group !== state.highlight)) {
        mat = M[p.side ? 'left' : 'right'];
        wire = M[p.side ? 'wireLeft' : 'wireRight'] ?? wire;
      }
      p.mesh.material = mat;
      p.wire.visible = L.wire && p.role !== 'face';
      if (L.wire) p.wire.material = wire;
      p.mesh.castShadow = !L.wire && p.role !== 'face';      // the face's small parts add nothing to the shadow
    }
    figure.setCostume(state.look === 'folk' || isPlace(state.look));
    if (hd) { hd.setHighlight(state.highlight); hd.root.visible = hdOn() && !hers.on; }
    const lead = her();
    for (const w of Object.values(women)) {
      w.lead = w === lead;
      if (w === lead) { w.fade = 1; w.setHighlight(state.highlight); w.setEnv(inFort() ? null : hdSet!.env, 0.55); }
      else { w.setEnv(null, 1); if (lead || !inFort()) w.fade = 0; }
    }
    if (fort) fort.lead = lead;
    herPatch.visible = !!lead && !inFort();
    if (hdSet) hdSet.root.visible = hdOn() && !inFort();
    if (fort) fort.root.visible = inFort();
    // the terrace's lawns, woods and path run on beyond the other looks' 80 m (their pixels stay as they were), and the
    // fortress looks out over the river
    cam.far = inFort() ? 400 : hdOn() ? 240 : 80; cam.updateProjectionMatrix();
    floor.visible = !hdOn();                // each place has a floor of its own instead of the rug
    figure.root.visible = figure.root.matrixWorldAutoUpdate = !hdOn();
    showLegend();
    resetTrails();
  }
  function applyLook() {
    const L = LOOKS[state.look];
    newPace();
    document.documentElement.setAttribute('data-look', state.look);
    bgColor.setHex(L.bg);
    floorTex[state.look] ??= floorTexture(state.look, renderer.capabilities.getMaxAnisotropy());
    floorMat.map = floorTex[state.look]!; floorMat.needsUpdate = true;
    hemi.color.setHex(L.hemi[0]); hemi.groundColor.setHex(L.hemi[1]); hemi.intensity = L.hemi[2];
    key.color.setHex(L.key[0]); key.intensity = L.key[1];
    rim.visible = !!L.rim;
    if (L.rim) { rim.color.setHex(L.rim[0]); rim.intensity = L.rim[1]; rim.position.fromArray(L.rim[2]); }
    rim.target.position.set(0, 0, 0); rim.target.updateMatrixWorld();     // HD moves it each frame (see frame())
    shadowPlane.visible = L.shadow > 0 && !hdOn(); shadowMat.opacity = L.shadow;     // each place's floor takes his shadow itself
    renderer.toneMapping = L.tone ? T.ACESFilmicToneMapping : T.NoToneMapping;
    renderer.toneMappingExposure = L.tone ?? 1;
    const reach = inFort() ? 5 : 2.4;         // low sun and three dancers: the shadows reach further there
    sc.left = -reach; sc.right = reach; sc.top = inFort() ? 3.6 : 2.4; sc.bottom = -sc.top; sc.updateProjectionMatrix();
    if (inFort()) {
      fort!.company = state.company;
      fort!.light(state.night ? 'night' : 'sunset', hemi, key, rim);
      renderer.toneMappingExposure = fort!.exposure;
    }
    // his costume mirrors the sky he stands under
    const env = inFort() ? fort!.place.env[fort!.hour] : hdSet?.env;
    if (hd && env && env !== hdEnv) { hd.setEnv(env, 0.85); hdEnv = env; }
    for (const g of [trail, keyGhosts, hdTrail, hdKeys, ...Object.values(herLists).flatMap(l => [l.trail, l.keys])]) g?.setBlending(L.ghost.add);
    applyMaterials();
    // A place on its way counts as the chosen look: its button shows how far it has loaded.
    const chosen = placeNow();
    for (const k of LOOK_ORDER) $('look-' + k).setAttribute('aria-pressed', String(k === chosen));
    for (const k of ['hd', 'fort'] as const) $('place-' + k).setAttribute('aria-pressed', String(k === chosen));
    showFort(); showList();
    // the look in use, named and described under the buttons (a button's title shows only to a mouse)
    $('lookNote').textContent = hers.on ? HER_PLACES[state.look as PlaceLook] : $('look-' + state.look).title
      + (failed && state.look !== failed ? `. ${LOOK_NAMES[failed]} could not load: tap it to try again.` : '');
    showProgress();
  }

  // ---------- Camera ----------
  const HOME = { az: 0.5, pol: 1.36, zoom: 1 };
  const view = { az: HOME.az, pol: HOME.pol, zoom: 1, taz: HOME.az, tpol: HOME.pol, tzoom: 1 };
  const target = new T.Vector3(0, 1.2, 0);
  let targetY = 1.2;          // height the camera looks at: lower for moves danced in a squat
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  function goTo(az: number, pol: number, zoom: number) {
    view.taz = az + 2 * Math.PI * Math.round((view.taz - az) / (2 * Math.PI));
    view.tpol = pol; view.tzoom = zoom;
  }
  // The view goes with the dancer along a path worked out beforehand: where the middle of him (hips, hands and feet) is,
  // evened out over about half a second to each side. So it neither rocks with his hips nor trails behind when he sets
  // off: it is already on its way, as a cameraman who knows the dance would be.
  const EVEN = 0.28, PATH_FPS = 30;        // seconds (the spread of the evening out), points of the path a second
  const viewPaths = new Map<string, { n: number; p: Float32Array }>();
  function viewPath() {
    const L = state.loop, key = state.move.id + '|' + L.id + '|' + state.mirror, had = viewPaths.get(key);
    if (had) return had;
    const n = Math.max(2, Math.round((L.t1 - L.t0) * PATH_FPS)), raw = new Float32Array((n + 1) * 2), p = new Float32Array((n + 1) * 2);
    for (let i = 0; i <= n; i++) {
      samplePose(state.move, L.t0 + (L.t1 - L.t0) * i / n, seamA, sampleOpts());
      let x = 2 * seamA.pel.x, z = 2 * seamA.pel.z;
      for (const q of seamA.side) { x += q.ha.x + q.to.x; z += q.ha.z + q.to.z; }
      raw[2 * i] = x / 6; raw[2 * i + 1] = z / 6;
    }
    // Past its ends a loop on the spot goes round; one that travels carries on the way it came, so it starts and ends exactly on him.
    const at = (i: number, k: number) => L.inPlace ? raw[2 * (((i % n) + n) % n) + k]
      : i < 0 ? 2 * raw[k] - raw[2 * Math.min(n, -i) + k] : i > n ? 2 * raw[2 * n + k] - raw[2 * Math.max(0, 2 * n - i) + k] : raw[2 * i + k];
    const s = EVEN * PATH_FPS, R = Math.ceil(3 * s), g = Array.from({ length: R + 1 }, (_, j) => Math.exp(-j * j / (2 * s * s)));
    const sum = 2 * g.reduce((u, v) => u + v, 0) - 1;
    for (let i = 0; i <= n; i++) for (let k = 0; k < 2; k++) {
      let v = at(i, k);
      for (let j = 1; j <= R; j++) v += g[j] * (at(i - j, k) + at(i + j, k));
      p[2 * i + k] = v / sum;
    }
    const made = { n, p };
    viewPaths.set(key, made);
    return made;
  }
  const FOLLOW = 8;                        // how fast the view closes in on the path, per second
  const goal = new T.Vector3(), seenPel = new T.Vector3();
  /** Where the view should look at dance time t: a little ahead on the path, by as much as it lags in getting there. */
  function setGoal(t: number) {
    const { n, p } = viewPath(), L = state.loop, f = Math.min(n, Math.max(0, (loopTime(t + state.speed / FOLLOW) - L.t0) / (L.t1 - L.t0) * n));
    const i = Math.min(n - 1, Math.floor(f)), a = f - i;
    goal.set(p[2 * i] + (p[2 * i + 2] - p[2 * i]) * a, targetY, p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * a);
  }
  /** Distance that keeps a dancer, with jumps, kicks and travel toward the camera, inside the free part of the view.
   *  (HD: a little closer on a narrow screen, where the width decides it: there the scenery would take two thirds of
   *  the picture and the dancer a third of its height.) */
  function fitDist() {
    const v = T.MathUtils.degToRad(32) / 2, h = Math.atan(Math.tan(v) * cam.aspect);
    return Math.max(1.6 / Math.sin(v), (hdOn() ? 1.0 : 1.15) / Math.sin(h));
  }
  // The part of the view not covered by the move name above and the caption below. The figure is framed in it.
  const free = { w: 1, h: 1, top: 0, bottom: 0 };
  function applyProjection() {
    if (state.film) { cam.clearViewOffset(); cam.aspect = free.w / free.h; }
    else {
      const fh = Math.max(1, free.h - free.top - free.bottom);
      cam.fov = 32; cam.aspect = free.w / fh;
      cam.setViewOffset(free.w, fh, 0, -free.top, free.w, free.h);
    }
    cam.updateProjectionMatrix();
  }
  function setFilm(on: boolean) {
    state.film = on;
    $('view-film').setAttribute('aria-pressed', String(on));
    if (on) markView(null);
    applyProjection();
  }
  /** Mark which preset view is showing; any drag or zoom by hand clears it. */
  function markView(name: string | null) {
    for (const n of ['angle', 'front', 'side', 'top']) $('view-' + n).setAttribute('aria-pressed', String(n === name));
  }
  const pts = new Map<number, { x: number; y: number }>();
  let pinch0 = 0, zoom0 = 1, moved = 0, lastTap = 0;
  const pinchDist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not fatal */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) moved = 0;
    if (pts.size === 2) { pinch0 = pinchDist(); zoom0 = view.tzoom; moved = 99; }
    state.touched = true;
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (state.film && moved > 8) { setFilm(false); view.az = view.taz = state.mirror ? -cur.camPan : cur.camPan; view.pol = view.tpol = 1.5; }
      if (!state.film) { view.taz -= dx * 0.008; view.tpol = clamp(view.tpol - dy * 0.006, 0.12, 1.54); if (moved > 8) markView(null); }
    } else if (pts.size === 2 && !state.film) {
      view.tzoom = clamp(zoom0 * pinch0 / pinchDist(), 0.45, 2.4);
    }
  });
  const endPointer = (e: PointerEvent) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (e.type === 'pointerup' && pts.size === 0 && moved < 8) {
      const now = performance.now();
      if (now - lastTap < 330) { setFilm(false); goTo(HOME.az, HOME.pol, HOME.zoom); markView('angle'); lastTap = 0; } else lastTap = now;
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (!state.film) view.tzoom = clamp(view.tzoom * Math.exp(e.deltaY * 0.0012), 0.45, 2.4);
  }, { passive: false });
  const welcome = $('welcome'), sheet = $('moveSheet');
  // Keys, anywhere on the page: Space plays and pauses, the arrows step pose by pose, Shift and the arrows turn the view.
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !sheet.hidden || !welcome.hidden) return;
    const el = document.activeElement as HTMLElement | null;
    let used = true;
    if (e.shiftKey && e.key === 'ArrowLeft') { view.taz -= 0.15; markView(null); }
    else if (e.shiftKey && e.key === 'ArrowRight') { view.taz += 0.15; markView(null); }
    else if (e.shiftKey && e.key === 'ArrowUp') { view.tpol = clamp(view.tpol - 0.1, 0.12, 1.54); markView(null); }
    else if (e.shiftKey && e.key === 'ArrowDown') { view.tpol = clamp(view.tpol + 0.1, 0.12, 1.54); markView(null); }
    // Space plays and pauses like a video player, even on a button that was last tapped or clicked. A button reached
    // with the keyboard (Tab) keeps Space for itself, so it can be pressed without a mouse.
    else if (e.key === ' ' && el?.tagName !== 'INPUT' && !(el?.tagName === 'BUTTON' && el.matches(':focus-visible'))) setPlaying(!state.playing);
    else if (e.key === 'ArrowLeft' && el?.tagName !== 'INPUT') stepKey(-1);
    else if (e.key === 'ArrowRight' && el?.tagName !== 'INPUT') stepKey(1);
    else used = false;
    if (used) e.preventDefault();
  });

  // ---------- Controls ----------
  const PLAY = 'M3 2l11 6-11 6z', PAUSE = 'M3 2h4v12H3zM9 2h4v12H9z';
  function setPlaying(on: boolean) {
    if (!on && state.playing && !state.follow && !state.hold) state.t = shownT();      // pause on the picture he sees
    state.playing = on;
    if (on && !state.loop.inPlace && state.t >= state.loop.t1 - 0.01 && !state.follow) state.t = state.loop.t0;
    // Follow along picks up from wherever the scrubber or the pose steps left the dancer.
    if (on && state.follow && state.fs && state.fs.kind !== 'count' && Math.abs(state.fs.t - state.t) > 1e-6) {
      Object.assign(state.fs, { kind: 'dance', t: Math.min(state.t, state.loop.t1 - 1e-3), left: 0, seg: state.fs.seg + 1 });
    }
    if (on && state.follow) music.unlock();
    $('playIcon').setAttribute('d', on ? PAUSE : PLAY);
    $('playText').textContent = on ? 'Pause' : 'Play';
  }
  $('play').addEventListener('click', () => setPlaying(!state.playing));
  for (const k of LOOK_ORDER) $('look-' + k).addEventListener('click', () => pickLook(k));
  $('place-hd').style.backgroundImage = `url(${MOSCOW_VIEW})`;
  $('place-hd').addEventListener('click', () => { if (placeNow() !== 'hd') pickLook('hd'); });
  // The Fortress's picture shows the hour it has there; tapped again while he dances in it, the other one comes.
  $('place-fort').addEventListener('click', () => { if (inFort() && placeNow() === 'fort') setNight(!state.night); else if (placeNow() !== 'fort') pickLook('fort'); });
  for (const id of DANCERS) {
    $('who-' + id).style.backgroundImage = `url(${FACES[id]})`;
    $('who-' + id).addEventListener('click', () => { openWho(false); pickDancer(id); });
  }
  $('whoNow').addEventListener('click', () => openWho(true));
  addEventListener('pointerdown', e => { if (!$('whoPick').hidden && !(e.target as Element).closest?.('#whoPick')) openWho(false); }, { capture: true });
  $('hisFace').style.backgroundImage = `url(${FACES.man})`; $('hersFace').style.backgroundImage = `url(${FACES.zlata})`;
  $('fortWomen').addEventListener('click', () => setCompany(!state.company));
  $('fortNight').addEventListener('click', () => setNight(!state.night));
  const speedBtns = [...document.querySelectorAll<HTMLElement>('[data-speed]')];
  for (const b of speedBtns) b.addEventListener('click', () => {
    state.speed = parseFloat(b.dataset.speed!);
    for (const o of speedBtns) o.setAttribute('aria-pressed', String(o === b));
  });
  // Trails: a switch for each kind, and for ribbons a choice of body parts. On a phone they sit in the Tools sheet.
  const app = document.querySelector('.app') as HTMLElement;
  function showTrails() {
    for (const k of TRAIL_KINDS) $('tr-' + k).setAttribute('aria-pressed', String(state.trails[k]));
    for (const k of RIBBON_PARTS) $('rb-' + k).setAttribute('aria-pressed', String(state.parts[k]));
    $('ribbonParts').hidden = !state.trails.ribbons;
    showLegend();
    try { localStorage.setItem('hopak-trails', JSON.stringify({ trails: state.trails, parts: state.parts })); } catch (err) { /* optional */ }
    applyMaterials();
  }
  for (const k of TRAIL_KINDS) $('tr-' + k).addEventListener('click', () => { state.trails[k] = !state.trails[k]; showTrails(); });
  for (const k of RIBBON_PARTS) $('rb-' + k).addEventListener('click', () => {
    state.parts[k] = !state.parts[k];
    if (!RIBBON_PARTS.some(p => state.parts[p])) state.parts[k] = true;        // ribbons need at least one part
    showTrails();
  });
  const openTools = (on: boolean) => {
    app.classList.toggle('toolsOpen', on); $('toolsOpen').setAttribute('aria-expanded', String(on));
    if (on) $('toolsClose').focus({ preventScroll: true }); else $('toolsOpen').focus({ preventScroll: true });
    resize();        // frame the dancer in the part of the view the sheet leaves open
  };
  $('toolsOpen').addEventListener('click', () => openTools(!app.classList.contains('toolsOpen')));
  $('toolsClose').addEventListener('click', () => openTools(false));
  // Tapping the 3D view closes the Tools sheet, so the change just made can be seen.
  // Tapping the 3D view also closes an open note under the move name.
  canvas.addEventListener('pointerdown', () => {
    for (const [b, n] of [['estBadge', 'estNote'], ['aboutBtn', 'aboutNote']]) { $(b).setAttribute('aria-expanded', 'false'); $(n).hidden = true; }
  });
  const hlBtns = [...document.querySelectorAll<HTMLElement>('[data-hl]')];
  for (const b of hlBtns) b.addEventListener('click', () => {
    state.highlight = (b.dataset.hl || null) as Group | null;
    for (const o of hlBtns) o.setAttribute('aria-pressed', String(o === b));
    $('hlTag').hidden = !state.highlight;
    $('hlTag').textContent = state.highlight === 'legs' ? 'Legs highlighted' : 'Arms highlighted';
    applyMaterials();
  });
  $('mirror').addEventListener('click', () => {
    state.mirror = !state.mirror; $('mirror').setAttribute('aria-pressed', String(state.mirror));
    $('mirrorTag').hidden = !state.mirror;
    cueText = '';
    resetTrails();
    fitRug();
  });
  const VIEWS: Record<string, [number, number]> = { angle: [HOME.az, HOME.pol], front: [0, 1.4], side: [Math.PI / 2, 1.4], top: [0, 0.14] };
  for (const b of document.querySelectorAll<HTMLElement>('[data-view]')) b.addEventListener('click', () => {
    const name = b.dataset.view!;
    if (name === 'film') { setFilm(!state.film); return; }
    setFilm(false);
    goTo(VIEWS[name][0], VIEWS[name][1], 1);
    markView(name);
  });

  // Scrubber, key positions, loop choice and move choice
  const scrub = $<HTMLInputElement>('scrub'), ticks = $('ticks'), loopsEl = $('loops'), moveList = $('moveList');
  const keysInLoop = () => state.move.keys.filter(k => k.t >= state.loop.t0 - 1e-6 && k.t <= state.loop.t1 + 1e-6);
  function setLoop(L: LoopDef) {
    carryOn();
    state.loop = L; state.t = L.t0; state.hold = 0;
    for (const b of loopsEl.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.loop === L.id));
    ticks.textContent = '';
    for (const k of keysInLoop()) {
      const i = document.createElement('i');
      i.style.left = (100 * (k.t - L.t0) / (L.t1 - L.t0)).toFixed(2) + '%';
      if (k.label.includes('top')) i.className = 'top';
      ticks.appendChild(i);
    }
    resetTrails();
    fitRug();
    snapTarget = true;
  }
  function setMove(m: Move) {
    state.move = m;
    queueMicrotask(resize);           // size the caption box for this move's captions
    const ys = m.data.pose.root.map(r => r[1]);
    targetY = clamp(ys.reduce((a, b) => a + b, 0) / ys.length + 0.25, 0.7, 1.2);
    const all = list(), at = all.indexOf(m);
    $('eyebrow').textContent = hers.on ? `Women's move ${at + 1} of ${all.length}` : `Move ${at + 1} of ${all.length}` + (m.tag ? ' · Group' : '');
    $<HTMLButtonElement>('movePrev').disabled = at <= 0;
    $<HTMLButtonElement>('moveNext').disabled = at >= all.length - 1;
    $('moveName').textContent = m.name;
    $('moveUk').textContent = m.uk;
    ($('moveUk').parentElement as HTMLElement).hidden = !m.uk;      // no Ukrainian name confirmed for this move
    $('moveTranslit').textContent = m.translit;
    // About this move: one sentence first. The full description and how it was made wait behind "More".
    for (const box of [$('aboutNote')]) {
      box.textContent = '';
      const p = document.createElement('p'); p.textContent = m.gist;
      box.append(p);
      const fold = (title: string, text: string) => {
        const det = document.createElement('details'), sum = document.createElement('summary'), q = document.createElement('p');
        sum.textContent = title; q.textContent = text; det.append(sum, q); box.append(det);
      };
      if (m.summary !== m.gist) fold('More', m.summary);
      const src = m.data.source;
      // The film time once: from the method text where it gives one, otherwise from the data (her steps are not from the film).
      fold('How it was made', hers.on || /\d:\d\d/.test(m.method) ? m.method : `${m.method} In the film from ${filmClock(src.t0)} to ${filmClock(src.t1)}.`);
    }
    $('aboutNote').hidden = true; $('aboutBtn').setAttribute('aria-expanded', 'false');
    // A move the film does not show clearly is marked, and the mark opens what was guessed.
    const est = $<HTMLButtonElement>('estBadge');
    est.hidden = !m.estimate; est.setAttribute('aria-expanded', 'false');
    $('estNote').hidden = true;
    // Honest but short: what an estimate is, then what exactly was guessed behind a tap.
    const estNote = $('estNote');
    estNote.textContent = '';
    if (m.estimate) {
      const mostly = /^Mostly guessed/.test(m.estimate);
      const p = document.createElement('p'); p.textContent = `${mostly ? 'Mostly' : 'Partly'} guessed: the film is too unclear here to trace it exactly.`;
      const det = document.createElement('details'), sum = document.createElement('summary');
      sum.textContent = 'What is guessed'; det.append(sum, m.estimate.replace(/^(Mostly guessed\. |Guessed: )(.)/, (_, _w: string, c: string) => c.toUpperCase()));
      estNote.append(p, det);
    }
    loopsEl.textContent = '';
    for (const L of m.loops) {
      const b = document.createElement('button');
      b.className = 'btn'; b.id = 'loop-' + L.id; b.dataset.loop = L.id; b.textContent = L.label;
      b.title = L.id === 'all' ? `Play the whole ${hers.on ? 'step' : 'move'}` : `Practise this part on a loop`;
      b.addEventListener('click', () => { setFollow(false); setLoop(L); });
      loopsEl.appendChild(b);
    }
    loopsEl.scrollLeft = 0;
    setLoop(m.loops[0]);
    // A move chosen by hand during Follow along: the workout carries on from it, after a count-in.
    if (state.follow && !followStepping) { state.fs = FL.startAt(all, at, state.speed, state.fs?.seg ?? 0); syncFollow(); }
  }
  // The list of moves: a sheet opened from the bar at the top, plus previous and next arrows.
  const filmClock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  const openSheet = (on: boolean) => {
    sheet.hidden = !on; $('moveOpen').setAttribute('aria-expanded', String(on));
    if (on) { fillList(hers.on ? 'hers' : 'his'); showCurrent()?.focus({ preventScroll: true }); }
    else $('moveOpen').focus();
  };
  /** Bring the current move into view inside the list only. A plain focus() would also scroll the page that holds this
   *  one, which can push the list out of sight. */
  function showCurrent() {
    const cur = moveList.querySelector('[aria-current="true"]') as HTMLElement | null;
    moveList.scrollTop = cur ? Math.max(0, cur.offsetTop - moveList.offsetTop - (moveList.clientHeight - cur.offsetHeight) / 2) : 0;
    return cur;
  }
  // Two lists behind two tabs: the men's moves and the women's.
  const TABS = { his: $('tabHis'), hers: $('tabHers') };
  $('hisCount').textContent = String(MOVES.length); $('hersCount').textContent = String(HER_COUNT);
  function fillList(which: 'his' | 'hers') {
    for (const k of ['his', 'hers'] as const) { TABS[k].setAttribute('aria-selected', String(k === which)); TABS[k].tabIndex = k === which ? 0 : -1; }
    moveList.setAttribute('aria-labelledby', TABS[which].id);
    moveList.textContent = '';
    const row = (n: number, id: string, name: string, uk: string, translit: string, now: boolean, chips: [string, string][], pick: () => void) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.className = 'moveRow'; b.dataset.move = id; b.setAttribute('aria-current', String(now));
      const num = document.createElement('span'); num.className = 'num'; num.textContent = String(n);
      const mid = document.createElement('span');
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = name;
      const sub = document.createElement('span'); sub.className = 'sub';
      for (const [kind, text] of chips) { const c = document.createElement('span'); c.className = 'chip ' + kind; c.textContent = text; sub.append(c); }
      // A long Ukrainian name is shown without its transliteration in the list, so the row stays short.
      sub.append(uk ? (uk.length > 24 ? uk : `${uk} (${translit})`) : '');
      mid.append(nm, sub);
      b.append(num, mid);
      b.addEventListener('click', () => { pick(); openSheet(false); });
      li.appendChild(b); moveList.appendChild(li);
    };
    if (which === 'his') MOVES.forEach((m, i) => row(i + 1, m.id, m.name, m.uk, m.translit, !hers.on && m === state.move,
      [...m.estimate ? [['est', 'Estimate'] as [string, string]] : [], ...m.tag ? [['grp', 'Group'] as [string, string]] : []], () => { if (hers.on || hers.wanted) leaveHers(m); else setMove(m); }));
    else STEPS.forEach((q, i) => row(i + 1, q.id, q.name, q.uk ?? '', q.translit ?? '', hers.on && stepId() === q.id, [], () => {
      if (hers.on && !hers.wanted) setMove(hers.moves[i]); else pickStep(q.id);
    }));
    $('sheetNote').textContent = which === 'hers' ? 'The women\'s part, danced by Zlata or Kalyna, from calm steps to fast ones.'
      : (MOVES.length >= TOTAL_MOVES ? 'In dance order.' : `${MOVES.length} of ${TOTAL_MOVES} moves, in dance order.`)
        + ' Estimate: partly guessed, as the film is unclear. Group: one dancer from a group step.';
  }
  for (const k of ['his', 'hers'] as const) {
    TABS[k].addEventListener('click', () => { fillList(k); showCurrent(); TABS[k].focus({ preventScroll: true }); });
    TABS[k].addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const o = k === 'his' ? 'hers' : 'his'; fillList(o); TABS[o].focus(); e.preventDefault(); } });
  }
  // The two notes under the name open one at a time.
  const notes: [string, string][] = [['estBadge', 'estNote'], ['aboutBtn', 'aboutNote']];
  for (const [bid] of notes) $(bid).addEventListener('click', () => {
    const open = $(bid).getAttribute('aria-expanded') !== 'true';
    for (const [b2, n2] of notes) { $(b2).setAttribute('aria-expanded', String(open && b2 === bid)); $(n2).hidden = !(open && b2 === bid); }
  });
  // Tab and Shift+Tab stay inside the welcome card and the move list while they are open, as on the title.
  for (const box of [welcome, sheet]) box.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const items = [...box.querySelectorAll<HTMLElement>('a[href],button,input,summary')].filter(n => n.offsetParent !== null && !(n as HTMLButtonElement).disabled);
    if (!items.length) return;
    const first = items[0], lastItem = items[items.length - 1], at = document.activeElement as HTMLElement | null;
    if (e.shiftKey && (at === first || !box.contains(at))) { e.preventDefault(); lastItem.focus(); }
    else if (!e.shiftKey && (at === lastItem || !box.contains(at))) { e.preventDefault(); first.focus(); }
  });
  $('moveOpen').addEventListener('click', () => openSheet(true));
  $('sheetClose').addEventListener('click', () => openSheet(false));
  sheet.addEventListener('click', e => { if (e.target === sheet) openSheet(false); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('whoPick').hidden) openWho(false); else if (!welcome.hidden) closeWelcome(); else if (!sheet.hidden) openSheet(false); else if (app.classList.contains('toolsOpen')) openTools(false);
  });
  const stepMove = (d: number) => { const m = list()[list().indexOf(state.move) + d]; if (m) { if (hers.wanted) hers.wanted.step = stepId(m); setMove(m); } };
  $('movePrev').addEventListener('click', () => stepMove(-1));
  $('moveNext').addEventListener('click', () => stepMove(1));
  scrub.addEventListener('input', () => {
    const L = state.loop;
    state.t = L.t0 + (L.t1 - L.t0) * (+scrub.value / 1000); state.hold = 0;
    setPlaying(false); state.touched = true;
  });
  function stepKey(dir: 1 | -1) {
    state.hold = 0;
    const ks = keysInLoop(); if (!ks.length) return;
    const eps = 0.02;
    const next = dir > 0 ? ks.find(k => k.t > state.t + eps) ?? ks[0] : [...ks].reverse().find(k => k.t < state.t - eps) ?? ks[ks.length - 1];
    state.t = next.t; state.hold = 0; setPlaying(false); state.touched = true;
  }
  $('keyPrev').addEventListener('click', () => stepKey(-1));
  $('keyNext').addEventListener('click', () => stepKey(1));

  const cue = $('cue'), clock = $('clock'), nextUp = $('nextUp');
  let cueText = '', clockText = '', nextText = '';
  // In the mirror the dancer's left is drawn on the right, so the words swap too.
  const SWAP: Record<string, string> = { left: 'right', right: 'left', Left: 'Right', Right: 'Left' };
  const mirrorWords = (s: string) => state.mirror ? s.replace(/\b(left|right|Left|Right)\b/g, w => SWAP[w]) : s;
  const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  function updateReadouts() {
    const L = state.loop;
    if (document.activeElement !== scrub || state.playing) scrub.value = String(Math.round(1000 * (state.t - L.t0) / (L.t1 - L.t0)));
    const fs = state.follow ? state.fs : null;
    // The clock is for the workout only: reps and time left. Otherwise the timeline already shows where you are.
    const ct = fs ? (fs.kind === 'count' ? 'Get ready' : `Rep ${Math.min(fs.reps + 1, fs.target)} of ${fs.target}`) + ` · ${mmss(followLeft())} left` : '';
    if (ct !== clockText) { clock.textContent = clockText = ct; clock.hidden = !ct; }
    // The caption names the pose just reached and stays a moment so it can be read while dancing. Further from
    // any pose it names the one the dancer is moving into, so the words never describe a pose already left behind.
    let k: { t: number; label: string } | undefined, nk: { t: number; label: string } | undefined;
    for (const q of state.move.keys) {
      if (q.t < L.t0 - 0.05 || q.t > L.t1 + 0.05) continue;
      if (q.t <= state.t + 0.1) k = q; else if (!nk) nk = q;        // a pose a moment away counts as reached
    }
    const near = k && (state.t - k.t <= 0.6 || !nk);
    // Dancing along at full or near-full speed, step captions would flash past faster than they can be read:
    // the caption names the move instead. At half speed or slower they come back.
    // So at that speed a caption shows only for a step long enough to read; between them, the move's name.
    const brisk = fs && state.speed > 0.5;
    const readable = near && (!nk || (nk.t - k!.t) / state.speed >= 0.45);
    const text = brisk ? (readable ? mirrorWords(k!.label) : state.move.name) : near ? mirrorWords(k!.label) : nk ? 'Next: ' + mirrorWords(nk.label) : state.film ? 'Film angle: where the 1965 camera stood.' : state.move.name;
    if (text !== cueText) {
      cueText = text; cue.textContent = text;
      cue.classList.toggle('hint', !brisk && !near);
    }
    // Follow along: say what comes next a few seconds before it starts.
    let nt = '';
    if (fs && state.playing && fs.kind !== 'count' && fs.reps >= fs.target - 1) {
      const left = fs.kind === 'rest' ? fs.left + (fs.thenCount ? 0 : (L.t1 - L.t0) / state.speed) : (L.t1 - state.t) / state.speed;
      const nxt = list()[fs.mi + 1];
      if (left < 3.2) nt = nxt ? `Next in ${Math.max(1, Math.ceil(left))} s: ${nxt.name}` : `Last rep of the last ${hers.on ? 'step' : 'move'}`;
    }
    if (finishedAt && performance.now() - finishedAt < 6000) nt = `Done: ${mmss(state.workout)} of dancing`;
    if (nt !== nextText) { nextText = nt; nextUp.textContent = nt; nextUp.hidden = !nt; }
    // The count: 5, 6, 7, 8 in big figures before each move, then 1 to 8 on every beat of the dance.
    let shown = -1, big = '';
    if (fs && fs.kind === 'count') {
      const c = FL.countIn(state.move, state.speed), j = Math.min(FL.COUNT_IN - 1, Math.max(0, Math.floor((c.len + fs.lead - fs.left - fs.lead) / c.gap + 1e-6)));
      shown = 100 + j; big = String(5 + j);
    } else if (fs && fs.kind === 'dance' && fs.reps === 0 && fs.n === 0) { shown = 103; big = '8'; }     // until the first beat, the 1
    else if (fs && fs.kind !== 'done' && fs.n > 0) shown = (fs.n - 1) % 8;
    if (shown !== countShown) {
      countShown = shown;
      const ci = $('countIn');
      ci.hidden = shown < 100;
      if (shown >= 100) {
        $('countNum').textContent = big;
        $('countMove').textContent = state.move.name;
        restartAnim($('countNum'));
      }
      const bc = $('beatCount');
      bc.hidden = shown < 0 || shown >= 100;
      if (shown >= 0 && shown < 100) { bc.textContent = String(shown + 1); bc.classList.toggle('one', shown === 0); restartAnim(bc); }
    }
  }
  /** Play an element's CSS animation again from the start. */
  function restartAnim(el: HTMLElement) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }

  // ---------- Follow along ----------
  // The workout is a timeline (src/follow.ts): a count-in before each move, then the move a few times, each repeat
  // starting on the beat. The frame loop steps it, and the music looks a little ahead on a copy of it.
  let finishedAt = 0, followStepping = false, countShown = -1;
  const music = new FollowMusic();
  /** Seconds of follow along still to come, at the chosen speed, from the present moment. */
  const followLeft = () => state.fs ? FL.timeLeft(list(), state.fs, state.speed) : 0;
  /** Put the viewer where the workout is: its move, its place in the move, the repeat it is on. */
  function syncFollow() {
    const fs = state.fs!;
    const m = list()[fs.mi];
    if (m !== state.move) { followStepping = true; setMove(m); followStepping = false; }
    if (fs.kind === 'dance' && fs.t < state.t - 1e-6) snapTarget = true;      // back to the start of a travelling move
    state.t = fs.t;
    state.hold = fs.kind === 'dance' ? 0 : fs.left;
    state.reps = fs.reps; state.repTarget = fs.target;
  }
  function setFollow(on: boolean) {
    if (on === state.follow) return;
    state.follow = on;
    $('follow').setAttribute('aria-pressed', String(on));
    $('follow').title = on ? 'Stop Follow along' : 'Play every move from here to the end, a few times each';
    if (on) followTried();
    $('beatBtn').hidden = !on || music.broken;
    showPlaces();
    if (on) {
      finishedAt = 0; state.workout = 0;
      setLoop(state.move.loops[0]);
      state.fs = FL.startAt(list(), list().indexOf(state.move), state.speed);
      syncFollow();
      setFilm(false); goTo(VIEWS.front[0], VIEWS.front[1], 1); markView('front');      // face the dancer, the easiest way to copy
      setPlaying(true);
    } else {
      state.fs = null; state.hold = 0;
      music.want(false);
      $('countIn').hidden = true; $('beatCount').hidden = true;      // a paused view may not redraw: clear them now
    }
    countShown = -2;      // never a real value, so the next readout always sets the count display
  }
  $('follow').addEventListener('click', () => { music.unlock(); setFollow(!state.follow); });
  // Until Follow along has been tried once, its button breathes a soft glow so a newcomer notices it. Remembered.
  try { if (localStorage.getItem('hopak-followed') !== '1') $('follow').classList.add('invite'); } catch (err) { /* optional */ }
  function followTried() {
    $('follow').classList.remove('invite');
    try { localStorage.setItem('hopak-followed', '1'); } catch (err) { /* optional */ }
  }
  // The music button: on or off, remembered. Turning it on is a tap, so sound may start.
  function showMusic() {
    const b = $('beatBtn'), on = music.enabled;
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Music on. Tap to mute' : 'Music off. Tap to hear the beat');
    b.title = on ? 'Mute the music' : 'Play music on the beat';
    $('beatText').textContent = on ? 'Music' : 'Muted';
    b.hidden = !state.follow || music.broken;
  }
  music.onChange = showMusic;
  $('beatBtn').addEventListener('click', () => music.setEnabled(!music.enabled));
  showMusic();
  /** The workout has reached its end. */
  function finishFollow() {
    finishedAt = performance.now();
    setFollow(false); setPlaying(false);
  }
  /** Step the workout by dt real seconds, keeping the count display up to date. */
  function stepFollow(dt: number) {
    const fs = state.fs!;
    FL.step(list(), fs, dt, state.speed);
    syncFollow();
    if (fs.kind === 'done') finishFollow();
  }
  /** Hand the music every beat due in the next moment, worked out on a copy of the workout. */
  function scheduleMusic(heardNow: number) {
    if (!state.fs) return;
    const ahead = FL.copy(state.fs), span = music.horizon() - heardNow;
    if (span <= 0) return;
    FL.step(list(), ahead, span, state.speed, e => {
      const at = heardNow + e.off;
      if (e.kind === 'count') music.click(e.key, at, e.j);
      else music.beat(e.key, at, e.k, e.len, e.nextLen, e.first, e.move);
    });
  }

  // ---------- First visit ----------
  function closeWelcome() {
    welcome.hidden = true; welcome.classList.remove('again'); $('welcomeLearn').textContent = 'Start with move 1';
    try { localStorage.setItem('hopak-welcomed', '1'); } catch (err) { /* optional */ }
    canvas.focus({ preventScroll: true });
  }
  $('welcomeLearn').addEventListener('click', () => {
    if (!welcome.classList.contains('again')) { setFollow(false); leaveHers(MOVES[0]); }
    closeWelcome();
  });
  // The welcome button says how long the whole workout is, at full speed.
  $('welcomeFollow').textContent = `Follow along (about ${Math.round(FL.timeLeft(MOVES, FL.startAt(MOVES, 0, 1), 1) / 60)} min)`;
  $('welcomeFollow').addEventListener('click', () => { music.unlock(); leaveHers(MOVES[0]); closeWelcome(); setFollow(true); });
  // Tips seen again: the card only reminds, so its first button closes it instead of starting over at move 1.
  $('showWelcome').addEventListener('click', () => {
    welcome.hidden = false; welcome.classList.add('again'); $('welcomeLearn').textContent = 'Got it';
    if (app.classList.contains('toolsOpen')) openTools(false); $('welcomeLearn').focus();
  });
  // The buttons that open tools say how many tools wait behind them: the looks, each trail, the film, and in the
  // phone sheet also the views and highlights.
  const toolCount = (root: ParentNode) => root.querySelectorAll('[data-tool], .tile').length;
  const tools = $('tools'), extras = [...tools.querySelectorAll('.extra')];
  const nMore = extras.reduce((n, g) => n + toolCount(g), 0), nAll = toolCount(tools);
  $('moreCount').textContent = `+${nMore}`;
  $('moreTools').setAttribute('aria-label', `More tools: ${nMore} more, looks, trails and the film`);
  $('toolsCount').textContent = String(nAll);
  $('toolsOpen').setAttribute('aria-label', `Tools, ${nAll}`);
  $('moreTools').addEventListener('click', () => {
    const on = !$('tools').classList.contains('showMore');
    $('tools').classList.toggle('showMore', on); $('moreTools').setAttribute('aria-expanded', String(on));
  });
  welcome.addEventListener('click', e => { if (e.target === welcome) closeWelcome(); });
  try { welcome.hidden = localStorage.getItem('hopak-welcomed') === '1'; } catch (err) { welcome.hidden = false; }

  // ---------- Title screen and credits ----------
  // The title covers the viewer when the page opens. The dancer waits behind it and starts from the top when it closes.
  // The film screen goes first, so its keys are heard before the title's. While it is open, the title's cartoon
  // and the 3D view both rest, and the dancer does not run on unseen.
  let filmOpen = false;
  const film = initFilm(app, on => { filmOpen = on; title.rest(on); if (!on) last = performance.now(); });
  let danced = false;
  const title = initTitle(app, TOTAL_MOVES, woman => {
    // The first time she dances in her own place; later on, wherever the dancing was.
    if (woman) { welcome.hidden = true; if (dancerNow() === 'man') pickStep(hers.last, hers.who, danced && isPlace(state.look) ? state.look : hers.place); }
    else pickDancer('man');
    danced = true;
    state.t = state.loop.t0; state.hold = 0; last = performance.now();
    (welcome.hidden ? canvas : $('welcomeLearn')).focus({ preventScroll: true });
  }, () => film.open(), { woman: () => dancerNow() !== 'man', face: who => FACES[who === 'man' ? 'man' : hers.who], choose: woman => { if (woman) fetchHers(); } });
  $('boot').remove();
  $('showFilm').addEventListener('click', () => { if (app.classList.contains('toolsOpen')) openTools(false); film.open(); });
  $('showCredits').addEventListener('click', () => { if (app.classList.contains('toolsOpen')) openTools(false); title.credits(true); });
  $('homeBtn').addEventListener('click', () => { if (app.classList.contains('toolsOpen')) openTools(false); if (!sheet.hidden) openSheet(false); title.open(); });


  // ---------- Resize and frame loop ----------
  // A device that cannot keep up draws a slightly less sharp picture before it drops frames: the motion comes first.
  // Paced over windows of 60 frames of dancing (see keepPace), and only as far as it helps.
  const SHARP = [1, 0.8, 0.65], SLOW = 21;       // shares of the full sharpness; milliseconds a frame, half the frames slower than this
  const pace = { step: 0, next: 0, last: 0, gaps: [] as number[], before: 0, done: !!navigator.webdriver };
  let last = performance.now(), snapTarget = true, drawnSig = '', lastHeard = -1;
  const stripEl = $('strip'), hudParts = ['.movebar', '.title', '.native'].map(q => document.querySelector(q) as HTMLElement);
  // The caption box keeps the height of this move's longest caption, so a caption that wraps to more lines
  // does not grow the box, and the dancer (framed above the box) does not jump each time the words change.
  // A hidden copy of the box, laid out by the same rules, measures every caption the move can show.
  const stripRuler = stripEl.cloneNode(true) as HTMLElement;
  stripRuler.removeAttribute('id'); stripRuler.setAttribute('aria-hidden', 'true');
  for (const e of stripRuler.querySelectorAll('[id]')) e.removeAttribute('id');
  stripRuler.style.visibility = 'hidden';
  const rulerCue = stripRuler.querySelector('.cue') as HTMLElement;
  stage.append(stripRuler);
  const metaEl = stripEl.querySelector('.meta') as HTMLElement;     // tags and clock: when they widen, captions wrap sooner
  let cueFitKey = '';
  document.fonts?.ready.then(() => { cueFitKey = ''; resize(); });   // web fonts change how captions wrap
  function fitCaption() {
    const w = stripEl.clientWidth, key = state.move.id + '|' + w + '|' + getComputedStyle(cue).font + '|' + metaEl.offsetWidth;
    if (!w || key === cueFitKey) return;
    cueFitKey = key;
    // The copy carries the same tags and clock as the real box, so the right-hand part takes the same room.
    const meta = stripRuler.querySelector('.meta') as HTMLElement;
    meta.replaceWith(meta.ownerDocument.importNode(stripEl.querySelector('.meta')!, true));
    for (const e of stripRuler.querySelectorAll('[id]')) e.removeAttribute('id');
    const flip = (t: string) => t.replace(/\b(left|right|Left|Right)\b/g, x => SWAP[x]);
    const texts = [state.move.name, 'Film angle: where the 1965 camera stood.'];
    for (const q of state.move.keys) texts.push(q.label, 'Next: ' + q.label, flip(q.label), 'Next: ' + flip(q.label));
    let most = 0;
    stripEl.style.minHeight = '';
    for (const t of texts) { rulerCue.textContent = t; most = Math.max(most, stripRuler.getBoundingClientRect().height); }
    const cs = getComputedStyle(stripEl), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    stripEl.style.minHeight = Math.ceil(most - pad) + 'px';         // min-height counts the content only
  }
  function resize() {
    fitCaption();
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * SHARP[pace.step]);
    renderer.setSize(w, h, false);
    // Frame the figure between the move name and the caption, never under them; on a very short view, let it run under.
    const sr = stage.getBoundingClientRect();
    let top = 0;
    for (const e of hudParts) { const r = e.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom - sr.top); }
    const sb = stripEl.getBoundingClientRect();
    const bottom = Math.max(0, sr.bottom - sb.top);
    const tb = $('tools').getBoundingClientRect();
    const sheetH = app.classList.contains('toolsOpen') && getComputedStyle($('tools')).position === 'fixed' && tb.left <= sr.left + 1 ? Math.max(0, sr.bottom - tb.top) : 0;
    stage.style.setProperty('--strip-h', Math.round(sb.height) + 'px');
    stage.style.setProperty('--sheet-h', Math.round(sheetH) + 'px');
    showPlaces();
    const room = h - top - bottom, need = h * 0.55;
    const k = room >= need ? 1 : Math.max(0, (room - h * 0.2) / (need - h * 0.2));
    free.w = w; free.h = h; free.top = Math.round((top + 4) * k); free.bottom = Math.round((bottom + 4) * k);
    if (sheetH > 0) free.bottom = Math.max(free.bottom, Math.min(h - free.top - 120, sheetH + 4));
    applyProjection();
    drawnSig = '';            // setting the canvas size clears it, so a paused picture must be drawn again
  }
  if (window.ResizeObserver) { const ro = new ResizeObserver(resize); ro.observe(stage); ro.observe(stripEl); ro.observe(metaEl); ro.observe($('hud')); }
  window.addEventListener('resize', resize);
  resize();

  const euler = new T.Euler(0, 0, 0, 'YXZ');
  let qaCam: { pos: number[]; look: number[]; fov: number } | null = null;
  const qaLook = new T.Vector3();
  let drawnBehindTitle = false, windT = 0;
  // A paused, settled picture is not drawn again until something changes: what is shown depends only on these.
  let awakeUntil = 0;
  const sigOf = () => [state.t, state.hold, state.fs?.kind, state.fs?.left, state.move.id, state.loop.id, state.mirror, state.look, state.highlight, state.film,
    state.speed, view.taz, view.tpol, view.tzoom, free.w, free.h, free.top, free.bottom, renderer.getPixelRatio(),
    TRAIL_KINDS.map(k => +state.trails[k]).join(''), RIBBON_PARTS.map(k => +state.parts[k]).join(''), qaCam ? qaCam.pos.join(',') : '', hd ? 1 : 0, inFort() ? fort!.sig : ''].join('|');
  // Any touch, click, key or scroll keeps drawing for a moment, whatever it changed.
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'click', 'input']) addEventListener(ev, () => { awakeUntil = performance.now() + 600; }, { capture: true, passive: true });
  function frame(now: number) {
    // Behind the title screen, the film and the credits the 3D view is drawn once and then rests, so the phone only
    // animates what is in front, and a workout in follow along does not run on unseen.
    if (title.isOpen() || filmOpen || title.creditsOpen()) {
      music.want(false); lastHeard = -1;
      if (drawnBehindTitle) { last = now; requestAnimationFrame(frame); return; }
      drawnBehindTitle = true;
    } else drawnBehindTitle = false;
    // The welcome card or the move list over a running workout holds the dance where it is.
    const held = state.follow && (!welcome.hidden || !sheet.hidden);
    music.want(state.follow && state.playing && !held);
    const settled = view.taz === view.az && view.tpol === view.pol && view.tzoom === view.zoom
      && goal.x === target.x && goal.z === target.z && targetY === target.y;
    if ((!state.playing || held) && settled && !(inFort() && fort!.restless) && !snapTarget && now > awakeUntil && !(finishedAt && now - finishedAt < 6500) && sigOf() === drawnSig) {
      last = now; requestAnimationFrame(frame); return;
    }
    // Advance by the real time since the last frame, so 1x stays real dancing speed even when a slow phone
    // draws fewer than 20 frames a second (a 0.05 s cap made 1x play at 0.7x to 0.9x there). Only a long gap,
    // such as a hidden tab, is cut short so the dancer does not leap ahead on return.
    let dt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now;
    // While the music plays, the dancer keeps the music's time: what the speakers are sounding now.
    const heardNow = music.playing ? music.heard() : -1;
    if (heardNow >= 0 && lastHeard >= 0) dt = Math.min(0.25, Math.max(0, heardNow - lastHeard));
    lastHeard = heardNow;
    if (pace.next !== pace.step) { pace.step = pace.next; resize(); }      // before this frame is drawn, so none is lost
    const L = state.loop;
    if (state.playing && !held) {
      if (state.follow && state.fs) {
        state.workout += dt;
        stepFollow(dt);
        if (heardNow >= 0 && state.follow) scheduleMusic(heardNow);
      } else if (state.hold > 0) {
        state.hold -= dt;
        if (state.hold <= 0) { state.t = L.t0 - state.hold * state.speed; state.hold = 0; snapTarget = true; }
      } else {
        state.t += dt * state.speed;
        if (state.t >= L.t1) {
          if (L.inPlace) state.t = L.t0 + ((state.t - L.t0) % (L.t1 - L.t0));
          else { state.hold = REST - (state.t - L.t1) / state.speed; state.t = L.t1; }      // rest on the last pose, then start again
        }
      }
    }
    const shown = shownT(), W = her();
    if (hdOn() && !W) hdSample(shown, cur);
    else { samplePose(state.move, shown, cur, sampleOpts()); cur.rolls = undefined; cur.part = undefined; cur.arms = undefined; cur.sweep = undefined; }
    if (!W) lagSample(shownT(HD_LAG), curLag);
    blendSeam(cur, W ? undefined : curLag);
    blendCarry(cur, dt, W ? undefined : curLag);

    // The view follows the dancer's travel across the floor, but not the jumps. When he is somewhere else at once (another
    // move or part, or a travelling one again from its start) he keeps his place in the picture, and the view settles from there.
    setGoal(state.t);
    if (snapTarget && state.playing && drawnSig) { target.x += cur.pel.x - seenPel.x; target.z += cur.pel.z - seenPel.z; }
    else if (snapTarget) target.copy(goal);
    const follow = 1 - Math.exp(-dt * FOLLOW);
    target.x += (goal.x - target.x) * follow; target.z += (goal.z - target.z) * follow;
    target.y += (goal.y - target.y) * follow / 2;
    snapTarget = false; seenPel.copy(cur.pel);
    const k = 1 - Math.exp(-dt * 14);
    view.az += (view.taz - view.az) * k; view.pol += (view.tpol - view.pol) * k; view.zoom += (view.tzoom - view.zoom) * k;
    // Within a fraction of a millimetre or degree, arrive: a settled view can then stop being drawn.
    if (Math.abs(view.taz - view.az) < 2e-4 && Math.abs(view.tpol - view.pol) < 2e-4 && Math.abs(view.tzoom - view.zoom) < 2e-4) { view.az = view.taz; view.pol = view.tpol; view.zoom = view.tzoom; }
    if (Math.abs(goal.x - target.x) < 5e-4 && Math.abs(goal.z - target.z) < 5e-4 && Math.abs(targetY - target.y) < 5e-4) target.copy(goal);
    if (state.film) {
      const F = state.move.data.film, half = Math.atan((F.height / 2) / (F.focal_px * cur.camZoom)), filmAspect = F.width / F.height;
      const fov = cam.aspect >= filmAspect ? half : Math.atan(Math.tan(half) * filmAspect / cam.aspect);
      cam.fov = T.MathUtils.radToDeg(fov * 2); cam.updateProjectionMatrix();
      cam.position.copy(cur.camPos);
      cam.quaternion.setFromEuler(euler.set(cur.camTilt, -cur.camPan, 0));
    } else if (qaCam) {
      // QA only (scripts set __hopak.qaCam): a camera placed by hand, for close-ups of the figure.
      cam.clearViewOffset(); cam.fov = qaCam.fov; cam.aspect = free.w / free.h; cam.updateProjectionMatrix();
      cam.position.fromArray(qaCam.pos); cam.lookAt(qaLook.fromArray(qaCam.look));
    } else {
      const d = fitDist() * view.zoom, sp = Math.sin(view.pol);
      cam.position.set(target.x + d * sp * Math.sin(view.az), target.y + d * Math.cos(view.pol), target.z + d * sp * Math.cos(view.az));
      cam.lookAt(target);
    }
    const look = LOOKS[state.look];
    // The flags fly on the time the picture is drawn, so they rest with a paused, unchanging view and never jump.
    if (inFort()) {
      const resting = state.hold > 0 || state.follow && state.fs !== null && state.fs.kind !== 'dance', b = FL.beatAt(state.move, state.t), way = viewPath();
      cam.updateMatrixWorld();
      fort!.update(cam, target, { path: way.p, name: `${state.move.id}|${L.id}|${state.mirror}`, x: cur.pel.x, z: cur.pel.z, lift: Math.min(...cur.side.flatMap(q => [q.an.y - 0.09, q.to.y - 0.03])), beat: resting ? null : b, len: b.len,
        dt, danced: state.playing && !held ? dt * state.speed : 0 });
    } else if (hdSet && hdOn()) { windT += dt; hdSet.update(cam, windT, target); }
    (inFort() ? key.position.copy(fort!.keyFrom) : key.position.fromArray(look.key[2])).add(new T.Vector3(target.x, 0, target.z));
    key.target.position.set(target.x, 0.7, target.z);
    if (hdOn() && !inFort() && look.rim) {
      // HD: the sky catches his outline from behind, whichever way the camera looks. It lights him only (the second pass).
      const bx = target.x - cam.position.x, bz = target.z - cam.position.z, bl = Math.hypot(bx, bz) || 1;
      rim.position.set(target.x + (4 * bx - 1.5 * bz) / bl, 3.2, target.z + (4 * bz + 1.5 * bx) / bl);
      rim.target.position.set(target.x, 1, target.z); rim.target.updateMatrixWorld();
    }

    const TR = state.trails;
    if (!tracks) { tracks = buildTracks(state.move, sampleOpts()); keyTimes = keysInLoop().map(k => k.t); }
    const HD = hdOn(), G = herLists[hers.who], tr = W ? G!.trail : HD ? hdTrail! : trail, kg = W ? G!.keys : HD ? hdKeys! : keyGhosts;
    if (TR.after) tr.update(state.t);
    if (TR.poses || TR.next) kg.update(state.t, keyTimes, TR.poses, TR.next);
    if (W) dress(W, shown);
    else if (HD) { hd!.apply(cur, curLag); hd!.glint(cam); hd!.shadeFeet(); } else figure.apply(cur, curLag);
    if (TR.ribbons) ribbons.update(tracks, state.t, state.loop, state.parts);
    footprints.bold = hdOn();
    if (TR.prints || TR.next) footprints.update(tracks, state.t, TR.prints, TR.next, look.lr);
    updateReadouts();

    renderer.setClearColor(bgColor, 1);
    renderer.clear();
    renderer.shadowMap.needsUpdate = true;
    const rimOnHim = hdOn() && !inFort() && !!look.rim;
    if (rimOnHim) rim.intensity = 0;      // the terrace keeps its own light, not one that turns with the camera
    cam.layers.set(0);
    renderer.render(scene, cam);
    // Trails never write depth and are drawn before the present pose, which then covers them: floor marks first, figures next, ribbons last.
    if (TR.prints || TR.next) footprints.draw(renderer, cam);
    if (TR.poses || TR.next) kg.draw(renderer, cam, look, state.highlight);
    if (TR.after) tr.draw(renderer, cam, look, state.highlight);
    if (TR.ribbons) ribbons.draw(renderer, cam, look.lr, look.ghost.add);
    renderer.clearDepth();           // the present pose always draws over its own trail
    if (rimOnHim) rim.intensity = look.rim![1];
    cam.layers.set(1);
    scene.matrixWorldAutoUpdate = false;      // nothing has moved since the first pass
    renderer.render(scene, cam);
    scene.matrixWorldAutoUpdate = true;
    drawnSig = sigOf();
    keepPace(now);
    checkSpeed(now);
    requestAnimationFrame(frame);
  }
  /** Watches the pace and settles how sharp the picture can be. A step down that does not make the frames at least an
   *  eighth quicker is taken back (a phone saving its battery shows 30 frames a second whatever is drawn). */
  function keepPace(now: number) {
    const p = pace;
    if (p.done || !state.playing || document.hidden || p.next !== p.step) { p.last = 0; return; }
    if (p.last && now - p.last < 250) p.gaps.push(now - p.last);
    p.last = now;
    if (p.gaps.length < 60) return;
    const g = p.gaps.slice(15).sort((a, b) => a - b), mid = g[g.length >> 1];
    p.gaps.length = 0;
    if (p.before && mid > p.before * 0.875) { p.next = p.step - 1; p.done = true; }
    else if (mid > SLOW && p.step < SHARP.length - 1 && renderer.getPixelRatio() * SHARP[p.step + 1] / SHARP[p.step] >= 1) { p.before = mid; p.next = p.step + 1; }
    else p.done = true;
  }
  /** Another look costs another amount: full sharpness again, and a fresh look at the pace. */
  function newPace() { pace.next = 0; pace.gaps.length = 0; pace.before = pace.last = 0; pace.done = !!navigator.webdriver; }
  // Moscow 1965 chosen for the person (not by them) is timed over its first 120 frames of dancing after the first 30:
  // if half of them take longer than 55 ms (under about 18 frames a second), this device is too slow for it, so
  // Costume comes back and Moscow 1965 is not chosen for them again here. Picking it by hand always keeps it.
  const speedCheck = { last: 0, gaps: [] as number[], done: false };
  function checkSpeed(now: number) {
    const c = speedCheck;
    if (c.done || hers.on || lookPicked || state.look !== 'hd' || !hdOn() || !state.playing || document.hidden || !pace.done) { c.last = 0; return; }
    if (c.last && now - c.last < 250) c.gaps.push(now - c.last);       // a longer gap is a pause, not a slow frame
    c.last = now;
    if (c.gaps.length < 150) return;
    c.done = true;
    const g = c.gaps.slice(30).sort((a, b) => a - b);
    if (g[g.length >> 1] <= 55) return;
    try { localStorage.setItem('hopak-hd-slow', '1'); } catch (err) { /* optional */ }
    hdSlowHere = true; wanted = null; state.look = 'folk';
    applyLook();
    $('lookNote').textContent += '. Moscow 1965 ran slowly here, so Costume is on; tap Moscow 1965 to use it anyway.';
    showCard('', 'Costume is on', 'Moscow 1965 ran too slowly here', '', null);
    loadTimer = window.setTimeout(hideCard, 6000);
  }

  setMove(state.move);
  setPlaying(state.playing);
  if (!lookPicked && hdSuits()) wanted = 'hd';
  applyLook();
  if (wanted) loadPlace(wanted);
  showTrails();
  // For the still-picture script: jump the camera to where it is heading, so that slow software rendering cannot leave it part way.
  const snapView = () => { view.az = view.taz; view.pol = view.tpol; view.zoom = view.tzoom; snapTarget = true; };
  const setTrails = (on: Partial<Record<TrailKind | RibbonPart, boolean>> | 'off') => {
    for (const k of TRAIL_KINDS) state.trails[k] = on === 'off' ? false : on[k] ?? state.trails[k];
    if (on !== 'off') for (const k of RIBBON_PARTS) state.parts[k] = on[k] ?? state.parts[k];
    showTrails();
  };
  // For the checking scripts: the workout from move `mi`, `sec` seconds in (the picture), and its music made offline.
  const followAt = (mi: number, sec: number) => {
    if (!state.follow) { state.follow = true; $('follow').setAttribute('aria-pressed', 'true'); showMusic(); }
    setPlaying(false);
    const fs = FL.startAt(list(), mi, state.speed);
    FL.step(list(), fs, sec, state.speed);
    state.fs = fs; followStepping = true; setMove(list()[fs.mi]); followStepping = false; syncFollow(); snapTarget = true;
  };
  const followMusic = (mi: number, sec: number) => {
    const ev: Parameters<typeof renderOffline>[0] = [];
    FL.step(MOVES, FL.startAt(MOVES, mi, state.speed), sec, state.speed, e => ev.push({ ...e, at: e.off }));
    return renderOffline(ev, sec).then(buf => ({ buf, ev }));
  };
  (window as unknown as { __hopak: unknown }).__hopak = { title, state, figure, setQaCam: (c: typeof qaCam) => { qaCam = c; if (!c) applyProjection(); }, music, followAt, followMusic, setFilm, goTo, snapView, setTrails, setMove: (id: string) => setMove(MOVES.find(m => m.id === id) ?? MOVES[0]),
    hers, women, pickStep, leaveHers: () => leaveHers(hers.his.move), pose: cur, seam: (on: boolean) => { seamOn = on; }, hd: () => hd, fort: () => fort, pickLook, setNight, setCompany, renderer, cam,
    sample: (t: number) => { samplePose(state.move, t, ghostPose, sampleOpts()); return ghostPose; },
    sampleHD: (t: number) => { hdSample(t, ghostPose); return ghostPose; } };
  requestAnimationFrame(frame);
}

/** No 3D in this browser: the title, the credits and the film still work, and the page says what happened. */
function noViewer() {
  const app = document.querySelector('.app') as HTMLElement, fail = $('fail');
  app.classList.add('no3d');
  fail.hidden = false;
  fail.innerHTML = `<span class="failCard"><b>The 3D dancer could not start in this browser.</b>
    <span>Its 3D graphics (WebGL) are switched off or not available. Try again, or open the page in Safari or Chrome.</span>
    <span class="failBtns"><button type="button" class="btn primary" id="failRetry">Try again</button>
    <button type="button" class="btn" id="failFilm">Watch the 1965 film</button>
    <button type="button" class="btn" id="failCredits">Credits</button>
    <button type="button" class="btn" id="failTitle">Title screen</button></span></span>`;
  const film = initFilm(app, on => title.rest(on));
  $('boot').remove();
  const title = initTitle(app, TOTAL_MOVES, () => $('failRetry').focus({ preventScroll: true }), () => film.open());
  $('failRetry').addEventListener('click', () => location.reload());
  $('failFilm').addEventListener('click', () => film.open());
  $('failCredits').addEventListener('click', () => title.credits(true));
  $('failTitle').addEventListener('click', () => title.open());
  (window as unknown as { __hopak: unknown }).__hopak = { title, film, noViewer: true };
}

start();
