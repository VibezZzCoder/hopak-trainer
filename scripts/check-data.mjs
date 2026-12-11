// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// Checks on the shipped move data, as the app samples it (npm run check:data):
//  - every footprint stays under the foot it marks: no print more than 25 cm from the boot while it stands there
//    (the review of 8 December 2026 found prints 1.6 m off where landings had been merged);
//  - no toe ever goes under the floor, and every foot keeps its length.
import { build } from 'esbuild';

const entry = `
import { MOVES, makePose, samplePose, BODY } from './src/moves';
import { buildTracks } from './src/paths';
const P = makePose(), bad = [];
for (const m of MOVES) for (const mirror of [false, true]) for (const loop of m.loops) {
  const o = { mirror, loop }, d = m.data, tr = buildTracks(m, o);
  for (const p of tr.prints) {
    const c = (p.side === 0) !== mirror ? d.contact.r : d.contact.l;
    for (let f = Math.round(p.t * d.fps); f <= Math.round(p.tEnd * d.fps); f++) {
      if (!(c[f] > 0)) continue;
      samplePose(m, f / d.fps, P, o);
      const q = P.side[p.side], dist = Math.hypot((q.an.x + q.to.x) / 2 - p.x, (q.an.z + q.to.z) / 2 - p.z);
      if (dist > 0.25) { bad.push(m.name + ' / ' + loop.label + (mirror ? ' (mirrored)' : '') + ': print ' + dist.toFixed(2) + ' m from the foot at frame ' + f); break; }
    }
  }
  if (loop !== m.loops[0]) continue;
  for (let f = 0; f < d.frames; f++) {
    samplePose(m, f / d.fps, P, o);
    for (const q of P.side) {
      if (q.to.y < -1e-6) bad.push(m.name + ': toe ' + (q.to.y * 100).toFixed(1) + ' cm under the floor at frame ' + f);
      if (Math.abs(q.to.distanceTo(q.an) - BODY.foot) > 1e-4) bad.push(m.name + ': foot length off at frame ' + f);
    }
  }
}
if (bad.length) { console.error(bad.length + ' problem(s):\\n' + bad.slice(0, 30).join('\\n')); process.exit(1); }
console.log('move data: footprints and toes OK on all ' + MOVES.length + ' moves');
`;
const out = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'warning' });
await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
