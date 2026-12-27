// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';

export type LookId = 'studio' | 'blueprint' | 'folk' | 'stage' | 'hd' | 'fort';
export interface Look {
  name: string; bg: number; trail: [number, number];
  /** Key poses left behind, and the pose still to come. */
  pose: number; next: number;
  /** Right, left and middle: the same three colours on ribbons, footprints, hands and feet. Right is cool, left is warm, in every look. */
  lr: [number, number, number];
  ghost: { add: boolean; base: number; rim: number; pow: number; peak: number };
  /** How much stronger than other looks' the key poses are drawn (default 1). */
  poseAlpha?: number;
  /** The key poses' rim, where their outline is drawn (default 0.5). */
  poseRim?: number;
  wire: boolean; keepColours: boolean;
  hemi: [number, number, number]; key: [number, number, number[]]; rim: [number, number, number[]] | null; shadow: number;
  /** Filmic tone mapping at this exposure (HD only, to sit with its Blender-graded surroundings); none when left out. */
  tone?: number;
}

export const LOOKS: Record<LookId, Look> = {
  studio: {
    name: 'Studio', bg: 0xE3E8EC, trail: [0x1F4FD8, 0x5E86EC], pose: 0x5F6B7A, next: 0x7C4DFF, lr: [0x0A9396, 0xE8590C, 0x5F6B7A], ghost: { add: false, base: 0.26, rim: 0.62, pow: 1.7, peak: 0.9 },
    wire: false, keepColours: false,
    hemi: [0xffffff, 0xB4BEC8, 1.5], key: [0xFFF6E8, 2.5, [2.2, 4.5, 3]], rim: [0xCFE0FF, 0.9, [-3, 2.5, -3]], shadow: 0.2,
  },
  blueprint: {
    name: 'Blueprint', bg: 0x0B1D38, trail: [0x6FE3FF, 0x2F8FD0], pose: 0xB8D8FF, next: 0xC9A7FF, lr: [0x5CF2C8, 0xFFA552, 0xE6F2FF], ghost: { add: true, base: 0.07, rim: 0.95, pow: 2.4, peak: 0.95 },
    wire: true, keepColours: false,
    hemi: [0xffffff, 0xffffff, 1], key: [0xffffff, 1, [2, 4, 3]], rim: null, shadow: 0,
  },
  folk: {
    name: 'Costume', bg: 0xEDE4D3, trail: [0xB86A00, 0xD99A2B], pose: 0x6B5A44, next: 0x7B1FA2, lr: [0x0F7B4A, 0xC8102E, 0x5E5243], ghost: { add: false, base: 0.28, rim: 0.62, pow: 1.7, peak: 0.9 },
    wire: false, keepColours: true,
    hemi: [0xffffff, 0xCDBB98, 1.5], key: [0xFFF3E0, 2.4, [2.2, 4.5, 3]], rim: [0xFFE7C2, 0.8, [-3, 2.5, -3]], shadow: 0.22,
  },
  // HD: the Blender-made dancer on the hilltop where the 1965 film was shot, in summer sun (src/hd).
  hd: {
    // on the grey granite: amber afterimages and pale aqua key poses, violet next pose; a little more solid than the
    // other looks', so the paving's speckle does not show through them (batch 22: on the darker field laid where he
    // dances, the dark teal key poses were as dark as the stone, 1.2-1.4 to 1, round 13; pale aqua is about 1.6 to 1
    // there, and light against the balustrade and the trees behind him; batch 24: the next pose a light violet, the
    // others' deep purple being darker than the field, round 14)
    // (batch 27: amber afterimages, not blue: a step lighter than the sharovary's navy, the legs melted into them, round
    // 17; and the ghosts' rims stronger against the white shirt)
    name: 'HD', bg: 0xC4D6E8, trail: [0xE08A12, 0xFFC45A], pose: 0xB0F4F8, next: 0xD48CFF, lr: [0x0F7B4A, 0xC8102E, 0x5E5243], ghost: { add: false, base: 0.42, rim: 0.86, pow: 1.5, peak: 0.94 },
    poseAlpha: 2,       // (at the others' strength the key poses all but vanished on the granite)
    poseRim: 0.8,       // (batch 27: pale over the white shirt, they lost their edge, round 17)
    wire: false, keepColours: true,
    hemi: [0xDCE8F6, 0xA39582, 1.25], key: [0xFFF0D8, 2.9, [4.66, 5.66, 2.48]], rim: [0xC4D8FF, 0.95, [-3, 2.5, -3]], shadow: 0.34, tone: 1,
  },
  // The fortress above the river (src/fort): the same dancer at sunset or by night. The place's own light replaces the
  // three below (fort.ts), except in the moment before it is ready.
  fort: {
    name: 'Fortress', bg: 0x2A1812, trail: [0x2F9BE0, 0x9AD8FF], pose: 0xA8F0F4, next: 0xD9A0FF, lr: [0x14A060, 0xE8203C, 0xE8D8BE], ghost: { add: false, base: 0.4, rim: 0.86, pow: 1.5, peak: 0.94 },
    poseAlpha: 1.6, poseRim: 0.8,
    wire: false, keepColours: true,
    hemi: [0xFFD9B0, 0x5A3A26, 1.25], key: [0xFFC080, 2.9, [1.2, 2.6, -9]], rim: [0xFFB070, 0.95, [-6, 3, -3.5]], shadow: 0.3, tone: 1,
  },
  stage: {
    name: 'Stage', bg: 0x150F1C, trail: [0xFFB23E, 0xD43F8D], pose: 0xCDB8E8, next: 0x9EF0FF, lr: [0x3DDBD9, 0xFF4F6E, 0xF6EDE0], ghost: { add: true, base: 0.16, rim: 0.9, pow: 2.0, peak: 0.95 },
    wire: false, keepColours: false,
    hemi: [0x9A7ABF, 0x1A1020, 0.7], key: [0xFFD9A0, 3.4, [0.6, 5.5, 2.4]], rim: [0xE0409A, 1.9, [-2.5, 2.2, -3.2]], shadow: 0.55,
  },
};
export const LOOK_ORDER: LookId[] = ['hd', 'fort', 'folk', 'studio', 'blueprint', 'stage'];

function std(color: number, roughness: number, extra: T.MeshStandardMaterialParameters = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
}
function basic(color: number, extra: T.MeshBasicMaterialParameters = {}) {
  return new T.MeshBasicMaterial({ color, ...extra });
}
const solidOffset = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };

// ---------- The costume: a white linen shirt embroidered at the collar, chest opening, shoulders and cuffs,
// deep blue sharovary, a crimson sash, and saffian boots: red on the left foot, green on the right
// (both colours of the kid-leather boots once worn in Ukraine), so the feet are told apart at a glance.
const LINEN = '#F6F1E6', RED = '#B3122E', BLACK = '#1E1A1A', GREEN = '#0F7B4A', GOLD = '#E3A92B';
function canvasTex(w: number, h: number, draw: (g: G) => void, wrap = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  draw(g);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  if (wrap) t.wrapS = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
/** A row of cross-stitch diamonds, the commonest geometric motif of Ukrainian embroidery, between two stitched lines.
 *  s is one stitch in pixels; the band is 9 stitches tall. */
function stitchRow(g: G, x0: number, y0: number, w: number, s: number, a: string, b: string) {
  const st = (cx: number, cy: number, c: string) => { g.fillStyle = c; g.fillRect(x0 + cx * s + 0.5, y0 + cy * s + 0.5, s - 1, s - 1); };
  const n = Math.round(w / s);
  for (let i = 0; i < n; i++) { st(i, 0, b); st(i, 8, b); }
  for (let i = 0; i < n; i += 8) {
    for (let dy = -3; dy <= 3; dy++) {
      const half = 3 - Math.abs(dy);
      for (let dx = -half; dx <= half; dx++) {
        const core = dx === 0 && dy === 0;
        if (core) st(i + 4 + dx, 4 + dy, b);
        else st(i + 4 + dx, 4 + dy, a);
      }
    }
    st(i, 4, b);
  }
}
/** The shirt front: an embroidered strip down the chest opening (local +z of the chest is the front, at u = 0.25). */
function chestTex() {
  const t = canvasTex(512, 256, g => {
    g.fillStyle = LINEN; g.fillRect(0, 0, 512, 256);
    const s = 5, x = 128 - 4.5 * s;
    g.save(); g.translate(x + 9 * s, 0); g.rotate(Math.PI / 2);   // the diamond row, turned to run down the chest
    stitchRow(g, 8, 0, 128, s, RED, BLACK);
    g.restore();
    g.fillStyle = 'rgba(120,100,70,0.35)'; g.fillRect(127, 136, 2, 26);   // the slit below the embroidery
  });
  t.offset.x = 0.25;          // the chest is a turned barrel, whose front is at u = 0 (the strip is drawn at u = 0.25)
  return t;
}
function sleeveTex(fore: boolean, a: string) {
  return canvasTex(256, 128, g => {
    g.fillStyle = LINEN; g.fillRect(0, 0, 256, 128);
    // v runs from the shoulder (bottom of the canvas) to the elbow or wrist (top).
    if (fore) stitchRow(g, 0, 2, 256, 4, a, BLACK);
    else { stitchRow(g, 0, 84, 256, 4.4, a, BLACK); stitchRow(g, 0, 14, 256, 4, a, BLACK); }
  });
}
function collarTex() {
  return canvasTex(256, 32, g => { g.fillStyle = LINEN; g.fillRect(0, 0, 256, 32); stitchRow(g, 0, 1, 256, 3.4, RED, BLACK); });
}
function sashTex() {
  return canvasTex(64, 128, g => {
    g.fillStyle = '#A3122A'; g.fillRect(0, 0, 64, 128);
    for (const [y, h, c] of [[10, 6, GOLD], [20, 3, BLACK], [58, 12, '#7E0E22'], [105, 3, BLACK], [112, 6, GOLD]] as [number, number, string][]) {
      g.fillStyle = c; g.fillRect(0, y, 64, h);
    }
  });
}
/** Sharovary cloth with a lampas, the stripe down the outer seam of Cossack trousers, in the side's colour: red on
 *  the left leg, green on the right, so two legs folded together in a squat are still told apart. `u` is where the
 *  outer seam falls round the leg (the parts are lathes: u = 0.25 faces the dancer's left, 0.75 the right). */
function lampasTex(u: number, color: string) {
  return canvasTex(512, 8, g => {
    g.fillStyle = '#23397F'; g.fillRect(0, 0, 512, 8);
    const c = u * 512, w = 40;
    g.fillStyle = '#152455'; g.fillRect(c - w / 2 - 4, 0, w + 8, 8);
    g.fillStyle = color; g.fillRect(c - w / 2, 0, w, 8);
  });
}
function costume(): Record<string, T.Material> {
  const shirt = std(0xF6F1E6, 0.85), tex = (map: T.Texture) => std(0xffffff, 0.85, { map });
  const sash = std(0xffffff, 0.75, { map: sashTex() });
  return {
    shirt, shirtChest: tex(chestTex()), collar: tex(collarTex()),
    sleeveUpR: tex(sleeveTex(false, GREEN)), sleeveUpL: tex(sleeveTex(false, RED)),
    sleeveForeR: tex(sleeveTex(true, GREEN)), sleeveForeL: tex(sleeveTex(true, RED)),
    trouser: std(0x23397F, 0.75), knee: std(0x152455, 0.75),
    sharL: tex(lampasTex(0.25, RED)), sharR: tex(lampasTex(0.75, GREEN)),
    // Knee patches of the boots' leather, so each knee shows its side from the front, where the stripes turn away.
    kneeL: std(0x8E1026, 0.72), kneeR: std(0x0B5E3A, 0.72), sash, heel: std(0x2A1E18, 0.6),
    skin: std(0xE8B896, 0.7), ear: std(0xDCA47E, 0.7), hair: std(0x3A2A1F, 0.8, { side: T.DoubleSide }),
    eye: std(0x2A1A12, 0.35), glint: basic(0xFFFFFF), mouth: std(0x8E3A30, 0.6),
    bootR: std(0x0F7B4A, 0.38), bootL: std(0xC8102E, 0.38),
    dim: std(0x968E81, 0.95), right: std(0x0F7B4A, 0.38), left: std(0xC8102E, 0.38),
  };
}

const FOLK = costume();
export const MATS: Record<LookId, Record<string, T.Material>> = {
  studio: {
    body: std(0xD9B98C, 0.55), joint: std(0xB89263, 0.5),
    eye: std(0x4A3220, 0.5), glint: basic(0xFFF6E8), brow: std(0x7A5A3A, 0.6), mouth: std(0x8A5A3A, 0.6),
    hi: std(0x1F4FD8, 0.4, { emissive: 0x1F4FD8, emissiveIntensity: 0.25 }), dim: std(0xCDD3D9, 0.85),
    right: std(0x0A9396, 0.5), left: std(0xE8590C, 0.5),
  },
  blueprint: {
    body: basic(0x10305A, solidOffset), joint: basic(0x143A6C, solidOffset),
    eye: basic(0x7FE3FF), glint: basic(0x10305A), brow: basic(0x6FE3FF), mouth: basic(0x6FE3FF),
    hi: basic(0x3A3413, solidOffset), dim: basic(0x0D2444, solidOffset),
    wire: basic(0x6FE3FF, { wireframe: true, transparent: true, opacity: 0.62 }),
    wireHi: basic(0xFFE27A, { wireframe: true }),
    wireDim: basic(0x6FE3FF, { wireframe: true, transparent: true, opacity: 0.16 }),
    right: basic(0x10305A, solidOffset), left: basic(0x10305A, solidOffset),
    wireRight: basic(0x5CF2C8, { wireframe: true }), wireLeft: basic(0xFFA552, { wireframe: true }),
  },
  folk: FOLK,
  // The HD dancer wears its own materials (src/hd/dancer.ts); the mannequin, shown while it loads, wears the costume.
  hd: FOLK,
  fort: FOLK,
  stage: {
    body: std(0xEDE3D4, 0.5, { metalness: 0.05 }),
    eye: std(0x2A1A12, 0.35), glint: basic(0xFFFFFF), brow: std(0x4A3628, 0.6), mouth: std(0x8E3A30, 0.6),
    joint: std(0xFFB23E, 0.3, { metalness: 0.6, emissive: 0x8A4A00, emissiveIntensity: 0.45 }),
    hi: std(0xFFB23E, 0.4, { emissive: 0xFF8A1E, emissiveIntensity: 0.9 }), dim: std(0x4A3B58, 0.9),
    right: std(0x3DDBD9, 0.4, { emissive: 0x1B8F8D, emissiveIntensity: 0.5 }), left: std(0xFF4F6E, 0.4, { emissive: 0xB0183A, emissiveIntensity: 0.5 }),      // a warm rose, never the gold of the joints
  },
};
// ---------- Floor textures ----------
export const FLOOR_R = 2.6;
function css(hex: number) { return '#' + ('000000' + hex.toString(16)).slice(-6); }
type G = CanvasRenderingContext2D;
function frontMark(g: G, C: number, M: number, r: number, color: string, withText: boolean) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(C - 0.09 * M, C + r * M); g.lineTo(C + 0.09 * M, C + r * M); g.lineTo(C, C + (r + 0.14) * M);
  g.closePath(); g.fill();
  if (withText) {
    g.font = '700 ' + Math.round(0.105 * M) + 'px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText('FRONT', C, C + (r + 0.19) * M);
  }
}
function edgeFade(g: G, C: number, bg: number, from: number) {
  const grd = g.createRadialGradient(C, C, C * from, C, C, C);
  const rgb = [(bg >> 16) & 255, (bg >> 8) & 255, bg & 255].join(',');
  grd.addColorStop(0, 'rgba(' + rgb + ',0)'); grd.addColorStop(1, 'rgba(' + rgb + ',1)');
  g.fillStyle = grd; g.fillRect(0, 0, C * 2, C * 2);
}
export function floorTexture(kind: LookId, maxAniso: number) {
  const S = 1024, C = S / 2, M = S / (2 * FLOOR_R);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!;
  const L = LOOKS[kind];
  g.fillStyle = css(L.bg); g.fillRect(0, 0, S, S);
  if (kind === 'studio') {
    const grd = g.createRadialGradient(C, C, 0, C, C, C);
    grd.addColorStop(0, '#F6F8FA'); grd.addColorStop(0.6, '#EEF2F5'); grd.addColorStop(1, css(L.bg));
    g.fillStyle = grd; g.beginPath(); g.arc(C, C, C, 0, 7); g.fill();
    g.strokeStyle = 'rgba(24,33,43,0.09)'; g.lineWidth = 2;
    for (let r = 0.5; r <= 2.01; r += 0.5) { g.beginPath(); g.arc(C, C, r * M, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(C - 2 * M, C); g.lineTo(C + 2 * M, C); g.moveTo(C, C - 2 * M); g.lineTo(C, C + 2 * M); g.stroke();
    frontMark(g, C, M, 2.05, 'rgba(24,33,43,0.42)', true);
    edgeFade(g, C, L.bg, 0.86);
  } else if (kind === 'blueprint') {
    for (let i = -10; i <= 10; i++) {
      const major = i % 4 === 0;
      g.strokeStyle = major ? 'rgba(111,227,255,0.30)' : 'rgba(111,227,255,0.10)';
      g.lineWidth = major ? 2 : 1;
      g.beginPath(); g.moveTo(C + i * 0.25 * M, 0); g.lineTo(C + i * 0.25 * M, S);
      g.moveTo(0, C + i * 0.25 * M); g.lineTo(S, C + i * 0.25 * M); g.stroke();
    }
    g.strokeStyle = 'rgba(111,227,255,0.55)'; g.lineWidth = 2;
    for (let r = 1; r <= 2; r++) { g.beginPath(); g.arc(C, C, r * M, 0, 7); g.stroke(); }
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, r0 = 2 * M, r1 = (i % 6 === 0 ? 2.14 : 2.07) * M;
      g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.stroke();
    }
    g.fillStyle = 'rgba(111,227,255,0.8)';
    g.font = '700 ' + Math.round(0.085 * M) + 'px ui-monospace, Menlo, monospace';
    g.textAlign = 'left'; g.textBaseline = 'bottom';
    g.fillText('1 m', C + 1.02 * M, C - 0.03 * M); g.fillText('2 m', C + 2.02 * M - 0.3 * M, C - 0.03 * M);
    frontMark(g, C, M, 2.18, 'rgba(111,227,255,0.85)', true);
    edgeFade(g, C, L.bg, 0.9);
  } else if (kind === 'folk') {
    g.fillStyle = '#FBF9F3'; g.beginPath(); g.arc(C, C, 2.3 * M, 0, 7); g.fill();
    g.strokeStyle = '#C8102E'; g.lineWidth = 5;
    g.beginPath(); g.arc(C, C, 2.26 * M, 0, 7); g.stroke();
    g.lineWidth = 3;
    g.beginPath(); g.arc(C, C, 1.7 * M, 0, 7); g.stroke();
    g.beginPath(); g.arc(C, C, 2.14 * M, 0, 7); g.stroke();
    const s = 7, N = 44;
    for (let i = 0; i < N; i++) {
      g.save(); g.translate(C, C); g.rotate(i * 2 * Math.PI / N); g.translate(0, -1.92 * M);
      if (i % 2 === 0) {
        for (let row = -3; row <= 3; row++) {
          const half = 3 - Math.abs(row);
          for (let col = -half; col <= half; col++) {
            g.fillStyle = (row === 0 && col === 0) || (Math.abs(row) + Math.abs(col) === 3) ? '#1A1A1A' : '#C8102E';
            g.fillRect(col * s - s / 2 + 0.5, row * s - s / 2 + 0.5, s - 1, s - 1);
          }
        }
      } else {
        g.fillStyle = '#1A1A1A';
        [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(p => g.fillRect(p[0] * s - s / 2 + 0.5, p[1] * s - s / 2 + 0.5, s - 1, s - 1));
        g.fillStyle = '#C8102E';
        [[0, -3], [0, 3]].forEach(p => g.fillRect(p[0] * s - s / 2 + 0.5, p[1] * s - s / 2 + 0.5, s - 1, s - 1));
      }
      g.restore();
    }
    frontMark(g, C, M, 1.45, '#C8102E', false);
  } else if (kind === 'hd' || kind === 'fort') {
    // Hardly ever seen, for each place brings a floor of its own: grey paving slabs.
    g.fillStyle = '#B8B3A9'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(60,55,48,0.35)'; g.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
      g.beginPath(); g.moveTo(C + (i + 0.5) * 0.6 * M, 0); g.lineTo(C + (i + 0.5) * 0.6 * M, S);
      g.moveTo(0, C + (i + 0.5) * 0.6 * M); g.lineTo(S, C + (i + 0.5) * 0.6 * M); g.stroke();
    }
    edgeFade(g, C, L.bg, 0.86);
  } else {
    g.fillStyle = '#2B1E25'; g.beginPath(); g.arc(C, C, 2.5 * M, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(C, C, 2.5 * M, 0, 7); g.clip();
    for (let i = -18; i <= 18; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,220,180,0.035)' : 'rgba(0,0,0,0.10)';
      g.fillRect(C + i * 0.14 * M, 0, 0.14 * M, S);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(C + i * 0.14 * M, 0, 1.5, S);
    }
    g.restore();
    const pool = g.createRadialGradient(C, C, 0, C, C, 2.2 * M);
    pool.addColorStop(0, 'rgba(255,196,120,0.5)'); pool.addColorStop(0.6, 'rgba(255,170,90,0.2)'); pool.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = pool; g.fillRect(0, 0, S, S);
    frontMark(g, C, M, 2.1, 'rgba(255,178,62,0.75)', false);
    edgeFade(g, C, L.bg, 0.8);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}
