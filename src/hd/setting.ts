// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import { loadBitmap, loadBytes, readHdm, unpackHdm, type Hdm } from './hdm';

// The HD look's setting: the terrace on the Lenin Hills above Moscow where the 1965 film was danced.
// The far view (sky, clouds, the river's bend, the stadium, the city and its towers, the university behind) is one
// 360-degree picture rendered in Blender (hd/blender/setting.py, sky.py), drawn on a sphere that travels with the
// camera so it always looks infinitely far. A small copy of it lights the dancer's costume from its surroundings.
// Near the dancer the setting is real 3D (hd/blender/near.py): the paving, with the sun's shadows and the
// occlusion baked into a light map, fading far off into the far view's own ground; the granite balustrade along
// the terrace's edge, its cast-iron lamp posts dressed with little red flags, two flagpoles whose flags wave, hedges
// where the balustrade ends, the wooded hill falling away below it, and along the back lime trees, benches, an
// ice-cream kiosk and two fizzy-water machines.

/** Elevations, in degrees, that the sharp strip of the far view covers (hd/blender/sky.py, BAND). */
const BAND = [-35, 20];
/** The skyline strip, twice as sharp again (hd/blender/setting.py, SKYLINE and skyline_px): bearings and elevations
 *  in degrees, rendered in whole pixels of a picture SKY_W wide; as u from, u to, v from, v to in the far view. */
const SKYLINE = [-68, 40, -2, 4.5], SKY_W = 16384;
const SK = [Math.round((0.25 + SKYLINE[0] / 360) * SKY_W) / SKY_W, Math.round((0.25 + SKYLINE[1] / 360) * SKY_W) / SKY_W,
  Math.round((0.5 + SKYLINE[2] / 180) * SKY_W / 2) / (SKY_W / 2), Math.round((0.5 + SKYLINE[3] / 180) * SKY_W / 2) / (SKY_W / 2)];

/** The sky overhead has a picture of its own (hd/blender/sky.py, cap), looking up from below: its edge at CAP degrees
 *  of elevation, and it takes over from the strip and the small copy between CAP_IN (degrees) and CAP_IN[1]. */
const CAP = 17, CAP_IN = [17.5, 19.5];
/** The haze low over the horizon is toned by HAZE (sRGB factors) from HAZE_E[0] to HAZE_E[1] degrees of elevation,
 *  fully up to HAZE_E[2] and fading out by HAZE_E[3]. */
const HAZE = [0.85, 0.89, 0.95], HAZE_E = [-0.8, 0.6, 4.5, 10];

/** The far view's own eye (hd/blender/setting.py EYE, over the terrace's middle), and the terrace's edge over the
 *  hill (EDGE, toward -z): on the hilltop's side of it the ground is level at y = 0 as far as the far view goes. */
const PANO_EYE = 2.6, HILL_EDGE = 12;

const EQUIRECT = /* glsl */`
  vec2 equirect(vec3 d) {
    return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  }
  // The far view is right only from its own eye. Seen from anywhere else, a spot on the hilltop's level ground is
  // looked up where the far view's eye sees that same spot (batch 25: looked up the camera's own way, from a camera
  // high up the ground far off took the far view's colour of ground much nearer its eye, the pale avenue and the
  // terrace's lawns, and the park's far edge faded into a white fog, round 15). Over the hill's edge the ground falls
  // away and the far view is drawn for the camera's own way down (far_shift).
  const vec3 PANO_EYE = vec3(0.0, ${PANO_EYE.toFixed(2)}, 0.0);
  vec3 groundWay(vec3 p) { return normalize(vec3(p.x, 0.0, p.z) - PANO_EYE); }
  vec3 panoWay(vec3 d, vec3 cam) {
    if (d.y > -1e-4) return d;
    vec3 p = cam - d * (max(cam.y, 0.05) / d.y);
    return normalize(mix(d, groundWay(p), smoothstep(-${(HILL_EDGE + 2).toFixed(1)}, -${(HILL_EDGE - 8).toFixed(1)}, p.z)));
  }`;

/** The far view's colour toward d (a unit vector), as the sky draws it: the small copy of the whole view, with the
 *  sharp strip round the horizon (vb: its rows) over it. Its values are the pictures' sRGB, as graded in Blender. */
const PANO = /* glsl */`
  uniform sampler2D full, band, skyline, cap;
  uniform vec2 vb;
  uniform vec4 sk;
  ${EQUIRECT}
  const float CAP_SPAN = ${((90 - CAP) * Math.PI / 180).toFixed(6)};
  const vec2 CAP_IN = vec2(${Math.sin(CAP_IN[0] * Math.PI / 180).toFixed(6)}, ${Math.sin(CAP_IN[1] * Math.PI / 180).toFixed(6)});
  const vec3 HAZE = vec3(${HAZE.join(', ')});
  const vec4 HAZE_E = vec4(${HAZE_E.map(e => Math.sin(e * Math.PI / 180).toFixed(6)).join(', ')});
  vec4 panoAt(vec3 d) {
    vec2 uv = equirect(d);
    // where the picture's left and right edges meet (due west), take the mipmap level from a coordinate that has no
    // seam there
    float g = atan(d.z, -d.x) * 0.15915494;
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    if (abs(dx.x) > 0.25) dx.x = dFdx(g);
    if (abs(dy.x) > 0.25) dy.x = dFdy(g);
    vec4 c = textureGrad(full, uv, dx, dy);
    float t = (uv.y - vb.x) / (vb.y - vb.x);
    if (t > 0.0 && t < 1.0) {
      float k = 1.0 / (vb.y - vb.x);
      vec4 s = textureGrad(band, vec2(uv.x, t), vec2(dx.x, dx.y * k), vec2(dy.x, dy.y * k));
      c = mix(c, s, smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.95, t));
    }
    vec2 q = (uv - sk.xz) / (sk.yw - sk.xz);
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
      vec2 kq = 1.0 / (sk.yw - sk.xz);
      vec4 s = textureGrad(skyline, q, dx * kq, dy * kq);
      c = mix(c, s, smoothstep(0.0, 0.03, q.x) * smoothstep(1.0, 0.97, q.x) * smoothstep(0.0, 0.1, q.y) * smoothstep(1.0, 0.9, q.y));
    }
    // the haze over the horizon a little darker and bluer than drawn: as pale as it was, the white shirt seen
    // against it in the film's low view lost its outline
    c.rgb *= mix(vec3(1.0), HAZE, smoothstep(HAZE_E.x, HAZE_E.y, d.y) * smoothstep(HAZE_E.w, HAZE_E.z, d.y));
    // overhead, the sky's own picture: no seam and no pole in it, so its mipmaps need no help
    if (d.y > CAP_IN.x) {
      float rho = (1.5707963 - asin(clamp(d.y, -1.0, 1.0))) / CAP_SPAN;
      vec2 cuv = 0.5 + 0.5 * d.xz * (rho / max(length(d.xz), 1e-6));
      c = mix(c, texture2D(cap, cuv), smoothstep(CAP_IN.x, CAP_IN.y, d.y));
    }
    return c;
  }
  vec3 panoLinear(vec3 d) {
    vec3 c = panoAt(d).rgb;
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  }`;

/** The balustrade's granite, its speckle a third calmer and the stone a little darker than the paving's: behind the
 *  dancer's head and hands, the pale, busy stone pulled the eye and swallowed his fingers. The speckle is laid from
 *  the three sides at once, blended by the way the surface faces (batch 24: laid from the one side each triangle
 *  faced most, as the pieces' own uv are, it stretched into streaks over the vases' bowls and the balusters' bellies,
 *  round 14), STONE_TILE metres to a repeat as the uv were. */
const STONE_TILE = 0.55;
// (batch 35) The clipped hedges take their leaves from the world, blended across the three axes by the way each
// surface faces: their texture coordinates, projected one axis per corner, stretched into streaks across the rounded
// edges, and the box hedge by the flag read as a stretched-texture primitive, round 25. A second, larger and turned
// sample shades the clipped faces a little, and two samples at unrelated scales and turns are averaged, so the tile's
// repeat does not read as stripes or a diamond pattern.
const HEDGE_TILE = [0.6, 2.3, 0.35], LEAF_MEAN = 0.137, HEDGE_FLAT = 0.7;     // the leaves texture's mean lightness (linear)
function triplanar(m: T.MeshStandardMaterial, tile: number[]) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTriP;\nvarying vec3 vTriN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 tp = vec4( transformed, 1.0 ); vec3 tn = objectNormal;
#ifdef USE_INSTANCING
  tp = instanceMatrix * tp; tn = mat3( instanceMatrix ) * tn;
#endif
  vTriP = ( modelMatrix * tp ).xyz; vTriN = normalize( mat3( modelMatrix ) * tn ); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTriP;
varying vec3 vTriN;
vec4 triSample( sampler2D t, vec3 p, vec3 w, float k ) {
  return texture2D( t, p.zy / k ) * w.x + texture2D( t, p.xz / k ) * w.y + texture2D( t, p.xy / k ) * w.z;
}`).replace('#include <map_fragment>', `{ vec3 w = pow( abs( normalize( vTriN ) ), vec3( 4.0 ) ); w /= w.x + w.y + w.z;
  vec3 q = vec3( vTriP.x * 0.8 + vTriP.z * 0.6, vTriP.y * 0.9 + 0.31, vTriP.z * 0.8 - vTriP.x * 0.6 );
  vec4 c = 0.5 * ( triSample( map, vTriP, w, ${tile[0].toFixed(3)} ) + triSample( map, q.zyx, w, ${(tile[0] * 1.63).toFixed(3)} ) );
  float big = dot( triSample( map, q, w, ${tile[1].toFixed(3)} ).rgb, vec3( 0.3, 0.55, 0.15 ) );
  diffuseColor *= c;
  diffuseColor.rgb *= clamp( 1.0 + ${tile[2].toFixed(3)} * ( big / ${LEAF_MEAN.toFixed(3)} - 1.0 ), 0.7, 1.3 ); }`)
      // the clipped faces lit as near-flat planes, the leaves' texture giving the grain: the box's coarse lumps, lit
      // one by one, banded its top in regular stripes like a stretched texture (round 25)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 n = normalize( vTriN ); vec3 w = pow( abs( n ), vec3( 6.0 ) ); vec3 fa = normalize( sign( n ) * w );
  normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( fa, 0.0 ) ).xyz ), ${HEDGE_FLAT.toFixed(2)} ) ); }`);
  };
  return m;
}
function calmStone(m: T.MeshStandardMaterial) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNor;')
      .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
        vec4 triP = vec4( transformed, 1.0 );
        vec3 triN = objectNormal;
        #ifdef USE_INSTANCING
          triP = instanceMatrix * triP;
          triN = mat3( instanceMatrix ) * triN;
        #endif
        vTriPos = ( modelMatrix * triP ).xyz;
        vTriNor = mat3( modelMatrix ) * triN;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNor;')
      .replace('#include <map_fragment>', /* glsl */`
      #ifdef USE_MAP
        vec3 tw = pow( abs( normalize( vTriNor ) ), vec3( 4.0 ) );
        tw /= tw.x + tw.y + tw.z;
        vec3 tp = vTriPos / ${STONE_TILE.toFixed(3)};
        vec4 sampledDiffuseColor = texture2D( map, tp.zy ) * tw.x + texture2D( map, tp.xz ) * tw.y + texture2D( map, tp.xy ) * tw.z;
        sampledDiffuseColor.rgb = mix( vec3( 0.53 ), sampledDiffuseColor.rgb, 0.65 );
        diffuseColor *= sampledDiffuseColor;
      #endif`);
  };
  m.customProgramCacheKey = () => 'calm-stone';
  return m;
}

function picture(b: ImageBitmap, srgb: boolean) {
  const t = new T.Texture(b);
  t.flipY = false;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.wrapS = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Far balusters: the turned shape's main lines (radius, height in m, as hd/blender/near.py BALUSTER), on six sides
 *  (72 triangles instead of 176) and, further off, on four (24); each corner takes the baked occlusion of the full
 *  baluster at its height. */
const BALUSTER_FAR = [[0.058, 0.0], [0.05, 0.05], [0.082, 0.19], [0.074, 0.27], [0.04, 0.4], [0.062, 0.49], [0.05, 0.53]];
const BALUSTER_FAR2 = [[0.058, 0.0], [0.08, 0.2], [0.04, 0.4], [0.06, 0.5]];
/** Beyond these distances (m) from the camera a block of balusters is drawn with the far balusters. */
const FAR_BALUSTER = [9, 18];
/** A hill tree further than this (m) from the camera is drawn with its light copy (hd/blender/near.py, canopy_lite):
 *  the trunk alone and about a third as many leaf clumps, larger, over the same crown. */
const HILL_NEAR = 18;

function farBaluster(full: T.BufferGeometry, prof: number[][], sides: number) {
  const g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), sides);
  const pos = g.attributes.position, fp = full.attributes.position, fc = full.attributes.color;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let sum = 0, n = 0;
    for (let j = 0; j < fp.count; j++) if (Math.abs(fp.getY(j) - pos.getY(i)) < 0.035) { sum += fc ? fc.getX(j) : 1; n++; }
    col.fill(n ? sum / n : 1, i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  return g;
}

export class HDSetting {
  readonly root = new T.Group();
  /** Prefiltered surroundings, for the costume's reflections and soft light. */
  env: T.Texture | null = null;
  private sky: T.Mesh;
  private pano: Record<string, T.IUniform>;

  private constructor(full: T.Texture, band: T.Texture, skyline: T.Texture, cap: T.Texture) {
    // The far view: the pictures' sRGB values go straight to the screen, as rendered and graded in Blender. The
    // strip round the horizon (BAND, in degrees) is sharp; the sky above and the ground below come from the small copy.
    const v0 = 0.5 + BAND[0] / 180, v1 = 0.5 + BAND[1] / 180;
    this.pano = { full: { value: full }, band: { value: band }, vb: { value: new T.Vector2(v0, v1) }, skyline: { value: skyline },
      sk: { value: new T.Vector4(SK[0], SK[1], SK[2], SK[3]) }, cap: { value: cap } };
    const m = new T.ShaderMaterial({
      uniforms: this.pano,
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww;      // behind everything
        }`,
      fragmentShader: /* glsl */`
        ${PANO}
        varying vec3 vDir;
        void main() { gl_FragColor = panoAt(panoWay(normalize(vDir), cameraPosition)); }`,
      depthWrite: false, side: T.BackSide,
    });
    this.sky = new T.Mesh(new T.SphereGeometry(60, 16, 8), m);
    this.sky.renderOrder = 10;       // after the solid things, so it is worked out only where it shows
    this.sky.frustumCulled = false;
    this.root.add(this.sky);
  }

  static async load(renderer: T.WebGLRenderer, urls: { sky: string; band: string; skyline: string; cap: string; near: string; light: string;
    paving: string; granite: string; leaves: string; lawn: string; foliage: string; signs: string }) {
    const [skyB, bandB, lineB, capB, nearB, lightB, pavB, graB, leafB, lawnB, folB, signB] = await Promise.all([loadBitmap(urls.sky),
      loadBitmap(urls.band), loadBitmap(urls.skyline), loadBitmap(urls.cap), loadBytes(urls.near), loadBitmap(urls.light),
      loadBitmap(urls.paving), loadBitmap(urls.granite), loadBitmap(urls.leaves), loadBitmap(urls.lawn), loadBitmap(urls.foliage),
      loadBitmap(urls.signs)]);
    const capT = picture(capB, false);
    capT.wrapS = T.ClampToEdgeWrapping;
    const s = new HDSetting(picture(skyB, false), picture(bandB, false), picture(lineB, false), capT);
    const far = picture(skyB, true);
    // The light the costume picks up from its surroundings: the far view, except that from below it comes off the
    // terrace's light grey granite (the far view has lawn and the falling hill round its eye: see setting.py,
    // far_shift). The picture's rows run up from straight down, so elevation e is at row (0.5 + e / 180) * height.
    const lit = document.createElement('canvas');
    lit.width = skyB.width; lit.height = skyB.height;
    const g = lit.getContext('2d')!;
    g.drawImage(skyB, 0, 0);
    const y0 = (0.5 - 12 / 180) * lit.height, y1 = (0.5 - 6 / 180) * lit.height;
    const fade = g.createLinearGradient(0, y0, 0, y1);
    fade.addColorStop(0, 'rgba(191, 189, 185, 1)'); fade.addColorStop(1, 'rgba(191, 189, 185, 0)');
    g.fillStyle = 'rgb(191, 189, 185)'; g.fillRect(0, 0, lit.width, y0);
    g.fillStyle = fade; g.fillRect(0, y0, lit.width, y1 - y0);
    const env = new T.CanvasTexture(lit);
    env.flipY = false; env.colorSpace = T.SRGBColorSpace; env.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(renderer);
    s.env = pm.fromEquirectangular(env).texture;
    pm.dispose(); env.dispose();
    const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    const tile = (b: ImageBitmap, srgb: boolean) => { const t = picture(b, srgb); t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; return t; };
    const light = picture(lightB, false);
    light.wrapS = T.ClampToEdgeWrapping;
    light.anisotropy = aniso;
    s.near(readHdm(await unpackHdm(nearB)), {
      light, far, paving: tile(pavB, true), granite: tile(graB, true), leaves: tile(leafB, true), lawn: tile(lawnB, true), foliage: picture(folB, true),
      signs: picture(signB, true),
    });
    return s;
  }

  private flagTime = { value: 0 };

  private near(h: Hdm, tx: { light: T.Texture; far: T.Texture; paving: T.Texture; granite: T.Texture; leaves: T.Texture; lawn: T.Texture;
    foliage: T.Texture; signs: T.Texture }) {
    const env = this.env;
    const std = (o: T.MeshStandardMaterialParameters) => {
      const m = new T.MeshStandardMaterial(o);
      m.envMap = env; m.envMapIntensity = 0.8;
      return m;
    };
    // The ground (paving and lawns): the sun's baked shadow (red) on the direct light and the baked occlusion (green)
    // on the soft light; far off it gives way to the far view's own ground, the same spot as the far view's eye sees it
    // (groundWay), after the tone mapping, as the far view is already graded. The dancer's own shadow keeps an eighth of the sun
    // (at full depth, on a phone, it read as a second, dark figure beside him; keeping a fifth, it read as pale, round 12)
    // (batch 22: its edge softened, the filter's step read as 2.5 of the map's texels, a 2-3 cm penumbra: with the map's
    // own 5 mm step its outline was razor sharp, and the learner still read a second figure on the ground, round 13)
    const shadowFloor = T.ShaderChunk.lights_fragment_begin.replace('? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize',
      '? 0.12 + 0.88 * getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize * 0.4');
    if (shadowFloor === T.ShaderChunk.lights_fragment_begin) console.warn('HD: shadow chunk not patched');
    const groundShader = (sh: T.WebGLProgramParametersWithUniforms, pattern: string) => {
      sh.uniforms.lmap = { value: tx.light }; sh.uniforms.pano = { value: tx.far };
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', shadowFloor);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLight;\nvarying vec2 vLight;\nvarying vec3 vWorld;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLight = aLight;\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lmap, pano;\nvarying vec2 vLight;\nvarying vec3 vWorld;\n' + EQUIRECT + PAVING)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nvec4 lm = texture2D(lmap, vLight);\n'
          + 'reflectedLight.directDiffuse *= lm.r; reflectedLight.directSpecular *= lm.r;\n'
          + 'reflectedLight.indirectDiffuse *= mix(0.4, 1.0, lm.g); reflectedLight.indirectSpecular *= lm.g;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n'
          // broad weathering that never repeats with the texture
          + 'float wear = texture2D(map, vWorld.xz / 41.0 + 0.37).g / max(1e-3, texture2D(map, vWorld.zx / 23.0).g);\n'
          + 'diffuseColor.rgb *= mix(1.0, clamp(wear, 0.8, 1.2), 0.5);\n' + pattern)
        .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n'
          + 'vec3 farC = texture2D(pano, equirect(groundWay(vWorld))).rgb;\n'
          + 'gl_FragColor.rgb = mix(gl_FragColor.rgb, farC, smoothstep(55.0, 85.0, length(vWorld.xz)));');
    };
    const paving = std({ map: tx.paving, roughness: 0.86, metalness: 0 });
    paving.envMapIntensity = 0.5;
    // the granite's speckle softened toward its average (it hid the afterimages); twelve summers of feet: the slabs
    // each a shade and a cast of their own, worn paler down the middle and darker toward the edges, the joints
    // filled with grime rather than cut dark, and dark-stained spots here and there; the bands a dark grey granite
    // (batch 20: a cooler grey than the brown-grey before, which read as reddish next to his red left side)
    // (batch 21: where he dances, between the two bands either side of him and from the balustrade's border to four
    // slabs in front of him, the slabs are a darker granite, a field laid for him: on the pale granite his hands, the
    // white shirt and the afterimages had too little to stand out against, round 12; ended four slabs behind him too,
    // its edge ran right behind him in the usual view)
    // (batch 25: each slab's own shade varies half as much again: alike to within a few per cent, round 15 read a modern
    // plaza of identical tiles)
    // (batch 26: but not in the field he dances on: there the slabs are nearly one tone, with a fifth of the shade's
    // spread, a third of the cast, faint joints and fewer stains (round 16 read a patchwork behind his legs, busy
    // against the afterimages); the variety stays everywhere else)
    // (batch 27: the joints back nearly as strong as elsewhere and a little more of the slabs' own shade and cast, and the
    // field reaching on to the path's border: with faint joints it read as asphalt, and ending four slabs in front of him
    // as a dark patch pasted into the terrace, round 17)
    paving.onBeforeCompile = sh => groundShader(sh, 'diffuseColor.rgb = mix(diffuse * texture2D(map, vMapUv, 7.0).rgb, diffuseColor.rgb, 0.6);\n'
      + 'vec3 slab = slabAt(vWorld.xz);\n'
      + 'float field = (1.0 - slab.z) * step(abs(vWorld.x), FIELD.x) * step(FIELD.y, vWorld.z) * step(vWorld.z, FIELD.z);\n'
      + 'float fw = max(fwidth(slab.y), 1e-4);\n'
      + 'float joint = (1.0 - smoothstep(0.003, 0.004 + 2.0 * fw, slab.y)) * mix(1.0, FIELD_JOINT, field);\n'
      + 'float shade = fract(sin(slab.x) * 43758.5453), hue = (fract(sin(slab.x * 1.73 + 4.1) * 24634.6345) - 0.5) * mix(1.0, FIELD_CALM.y, field);\n'
      + 'vec3 tint = mix(vec3(1.0 + 0.035 * hue, 1.0, 1.0 - 0.035 * hue), vec3(0.93, 0.915, 0.905) * 0.84, slab.z);\n'
      + 'tint *= mix(vec3(1.0), FIELD_TINT, field);\n'
      + 'float worn = smoothstep(36.0, 8.0, abs(vWorld.x)) * smoothstep(-12.0, -6.0, vWorld.z);\n'
      + 'float spots = smoothstep(0.55, 0.8, texture2D(map, vWorld.xz / 6.3 + 0.21, 5.0).g / max(1e-3, texture2D(map, vWorld.zx / 2.9 + 0.6, 4.0).g) - 0.45)'
      + ' * mix(1.0, FIELD_CALM.z, field);\n'
      + 'float spread = mix(1.0, FIELD_CALM.x, field);\n'
      + 'diffuseColor.rgb *= tint * (0.985 - 0.095 * spread + 0.19 * spread * shade) * (1.0 + 0.04 * worn) * (1.0 - 0.07 * spots) * (1.0 - 0.12 * joint)'
      + ' * (1.0 - 0.07 * mix(1.0, FIELD_JOINT, field) * (1.0 - smoothstep(0.0, 0.08, slab.y)));');
    const lawn = std({ map: tx.lawn, roughness: 0.95, metalness: 0 });
    lawn.envMapIntensity = 0.45;
    // mown in stripes 2.4 m wide, and a second, larger scale of the grass so the tile never repeats; under the woods
    // out at the sides and round the back corners (hd/blender/near.py, wood_trees) a shaded floor of old leaves and
    // moss instead, so the lawn's bright green does not show between their crowns
    lawn.onBeforeCompile = sh => groundShader(sh, 'float stripe = smoothstep(-0.25, 0.25, sin(vWorld.x * 1.309));\n'
      + 'float patchy = texture2D(map, vWorld.xz / 9.7).g / max(1e-3, texture2D(map, vWorld.zx / 3.1).g);\n'
      + 'float ax = abs(vWorld.x), woods = max(smoothstep(49.0, 52.0, ax), max(smoothstep(77.5, 80.5, vWorld.z) * smoothstep(21.5, 24.5, ax),'
      + ' smoothstep(37.5, 40.5, vWorld.z) * smoothstep(41.5, 44.5, ax)));\n'
      + 'stripe = mix(stripe, 0.5, woods);\n'
      + 'diffuseColor.rgb *= (0.88 + 0.12 * stripe) * mix(1.0, clamp(patchy, 0.6, 1.5), 0.55) * vec3(0.95, 0.92, 0.9)'
      + ' * mix(vec3(1.0), vec3(0.62, 0.55, 0.42), woods);');
    // (batch 25: a matt bunting, roughness 0.92 not 0.7: with a sheen on its waves the cloth read as satin, round 15)
    const flag = std({ color: 0x9E0B16, roughness: 0.92, metalness: 0, side: T.DoubleSide });
    flag.onBeforeCompile = sh => {
      sh.uniforms.uTime = this.flagTime;
      // the cloth ripples away from the pole, more the further out, and sags a little at its free end; the folds'
      // hollows take less of the sky's light
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vFold;\n'
        + 'float wave(vec2 q) { return (sin(uTime * 4.1 - q.x * 11.0 + q.y * 1.7) * 0.2 + sin(uTime * 6.3 - q.x * 19.0 + q.y * 3.1) * 0.06'
        + ' + sin(uTime * 1.7 - q.x * 4.0 - q.y * 0.9) * 0.2) * q.x * (0.6 + 0.6 * q.x); }')
        .replace('#include <beginnormal_vertex>', 'float dwu = (wave(uv + vec2(0.01, 0.0)) - wave(uv - vec2(0.01, 0.0))) / 0.02;\n'
          + 'float dwv = (wave(uv + vec2(0.0, 0.01)) - wave(uv - vec2(0.0, 0.01))) / 0.02;\n'
          + 'vFold = (wave(uv + vec2(0.03, 0.0)) + wave(uv - vec2(0.03, 0.0)) - 2.0 * wave(uv)) / 0.0009;\n'
          + 'vec3 objectNormal = normalize(vec3(-dwu / 3.0, -dwv / 2.0 + 0.1 * uv.x, 1.0));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += wave(uv);\ntransformed.y -= 0.12 * uv.x * uv.x;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFold;')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n'
          + 'float open = clamp(0.5 - 0.06 * (gl_FrontFacing ? vFold : -vFold), 0.0, 1.0);\n'
          + 'reflectedLight.indirectDiffuse *= mix(0.55, 1.0, open);');
    };
    // Each of the hill's and the woods' trees (a few shapes drawn in many places) turned its own way about its trunk
    // and a little smaller or larger, from where it stands, so no two neighbours repeat
    const treeTurn = (sh: T.WebGLProgramParametersWithUniforms) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#ifdef USE_INSTANCING\n'
        + 'float treeHash(float k) { return fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233)) + k) * 43758.5453); }\n'
        + 'mat2 treeRot() { float a = treeHash(0.0) * 6.2832; return mat2(cos(a), sin(a), -sin(a), cos(a)); }\n#endif')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\nobjectNormal.xz = treeRot() * objectNormal.xz;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n'
          + 'transformed.xz = treeRot() * transformed.xz;\ntransformed *= 0.86 + 0.14 * treeHash(1.7);\n#endif');
    };
    // The trees' leaf cards (sprays of small leaves): cut out by the atlas's alpha (smoothed by the multisampling),
    // shaded as one round crown on both sides of every card, the crowns swaying a little in the wind that flies the
    // flags. A card seen along its edge thins away rather than showing as a pale streak. The lime trees come turned
    // as the file says (their shadows were baked so), the hill's and the woods' each its own way (treeTurn).
    const leafMat = (turn: boolean) => {
      // (a little darker than the atlas, olive rather than lime, duller, and taking less of the sky: brighter,
      // yellower and glinting, the 3D crowns read as another kind of tree than the painted woods beyond them)
      const m = std({ map: tx.foliage, vertexColors: true, roughness: 0.9, metalness: 0, side: T.DoubleSide, alphaTest: 0.42,
        color: new T.Color(0.98, 0.82, 0.84) });
      m.alphaToCoverage = true;
      m.envMapIntensity = 0.5;
      m.customProgramCacheKey = () => (turn ? 'leaf-turn' : 'leaf-still');
      m.onBeforeCompile = sh => {
        sh.uniforms.uTime = this.flagTime;
        if (turn) treeTurn(sh);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n'
            + 'float sway = smoothstep(2.5, 13.0, transformed.y);\n'
            + 'float ph = dot(transformed.xz, vec2(0.11, 0.07));\n'
            + '#ifdef USE_INSTANCING\nph += dot(instanceMatrix[3].xz, vec2(0.11, 0.07));\n#endif\n'
            + 'transformed.x += sway * (0.06 * sin(uTime * 1.1 + ph) + 0.02 * sin(uTime * 2.7 + 3.0 * ph));\n'
            + 'transformed.z += sway * 0.035 * sin(uTime * 0.83 + 1.7 * ph);\n'
            + 'transformed += normal * 0.02 * sway * sin(uTime * 4.7 + dot(transformed, vec3(3.1, 2.3, 1.7)));');
        sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
          .replace('#include <map_fragment>', '#include <map_fragment>\n'
            // far off, the atlas's smaller copies average each leaf's edge into a thinner alpha, which the cut-off then
            // eats: the crowns turned lacy and the sky showed through them as white speckle. Their alpha is raised
            // with the copy's size, which keeps the crowns as full as they are close up.
            + 'vec2 texel = vMapUv * vec2(textureSize(map, 0));\n'
            + 'float lod = max(0.0, 0.5 * log2(max(dot(dFdx(texel), dFdx(texel)), dot(dFdy(texel), dFdy(texel)))));\n'
            + 'diffuseColor.a *= 1.0 + 0.25 * lod;\n'
            // (batch 17: a quarter less saturated and a little darker: lime crowns on the slope, as green as his right
            // side's code, read as a third kind of tree beside the panorama's and the park's)
            // (batch 25: a little lighter again, 0.97 not 0.9: with the speckle gone the crowns read as dark olive beside the
            // far view's sunlit woods, round 15)
            + 'diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.76) * 0.97;\n'
            // (batch 21: the hill's and the woods' crowns cooler and darker again, toward the far view's woods: seen
            // from the terrace in full sun below the balustrade they still read as lime, round 12)
            + (turn ? 'diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.88) * vec3(0.85, 0.9, 0.94);\n' : '')
            // (batch 25: thinning away from a steeper slant: from 0.32 to 0.1, the cards seen nearly along their edge
            // still showed as pale smears drawn out across the crown's outline, round 15)
            + 'vec3 cardN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));\n'
            + 'diffuseColor.a *= smoothstep(0.16, 0.42, abs(dot(cardN, normalize(vViewPosition))));')
          // (batch 31) Sunlit crowns glow: leaves let the sun through and take the whole sky's light, so a crown's
          // shaded side is a mid green, not near black. Seen from the terrace the near crowns were darker than the
          // painted woods kilometres off (round 21), which turned the haze of distance upside down. The light through
          // the leaves comes most where the sun stands behind them; the sky's light is raised over the whole crown.
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n'
            + 'reflectedLight.indirectDiffuse *= 1.9;\n'
            + '#if NUM_DIR_LIGHTS > 0\n'
            + 'float back = 0.55 + 0.45 * clamp(dot(normalize(vViewPosition), -directionalLights[0].direction), 0.0, 1.0);\n'
            + 'reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color * 0.18 * back * vec3(0.92, 1.0, 0.8);\n'
            + '#endif\n')
          // (batch 31) the hill's crowns' sunlit tops, seen from above, read as a saturated yellow-green: a little
          // cooler and greyer, toward the panorama's woods
          .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n'
            + (turn ? 'gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11))), gl_FragColor.rgb, 0.8) * vec3(0.97, 0.99, 1.02);\n' : ''));
      };
      return m;
    };
    const leaf = leafMat(true), leafStill = leafMat(false);
    // The wooded hill below the balustrade: rough meadow grass, darker than the mown lawns, the hill trees' shadows
    // baked into its vertex shade (it lies outside the light map); far off it gives way to the far view's own hill.
    // (darker again: lit like the terrace's lawns, it read as a flat lawn at the terrace's level, not a wooded drop)
    const slope = std({ map: tx.lawn, vertexColors: true, roughness: 0.97, metalness: 0, color: 0x939C78 });
    slope.envMapIntensity = 0.4;
    slope.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.pano);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;\n' + PANO)
        .replace('#include <map_fragment>', '#include <map_fragment>\n'
          + 'float patchy = texture2D(map, vWorld.xz / 11.3).g / max(1e-3, texture2D(map, vWorld.zx / 3.7).g);\n'
          + 'diffuseColor.rgb *= mix(1.0, clamp(patchy, 0.55, 1.6), 0.65);')
        .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n'
          + 'vec3 farC = panoLinear(normalize(vWorld - cameraPosition));\n'
          + 'gl_FragColor.rgb = mix(gl_FragColor.rgb, farC, smoothstep(55.0, 85.0, length(vWorld.xz)));');
    };
    // The lamps' globes: milk glass, the daylight glowing through it, brighter round its rim, where the light crosses
    // more glass, than at its middle (an even white read as painted metal)
    const milkGlass = std({ color: 0xEDEBE6, emissive: 0xFFF4E0, emissiveIntensity: 0.16, roughness: 0.16 });
    milkGlass.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n'
        + 'float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));\n'
        + 'totalEmissiveRadiance *= 0.55 + 2.2 * rim * rim;\n'
        + 'diffuseColor.rgb *= 0.9 + 0.12 * rim;');
    };
    const bark = std({ color: 0x5E5348, vertexColors: true, roughness: 0.93 });
    bark.onBeforeCompile = treeTurn;
    const barkStill = std({ color: 0x5E5348, vertexColors: true, roughness: 0.93 });
    const mats: Record<string, T.Material> = {
      paving, lawn, flag, leaf, slope,
      stone: calmStone(std({ map: tx.granite, vertexColors: true, roughness: 0.62, color: 0x9B978F })),     // a darker grey, barely warm: behind his head the shirt stands off it (a pink-grey matched his skin)
      iron: std({ color: 0x1F2B25, vertexColors: true, roughness: 0.5, metalness: 0.4 }),       // cast iron painted dark green
      kiosk: std({ color: 0xEDE5D0, vertexColors: true, roughness: 0.55, metalness: 0 }),        // the ice-cream cart's cream paint
      canopy: std({ color: 0x4F79A8, vertexColors: true, roughness: 0.75, metalness: 0 }),       // its parasol's blue panels (both faces built)
      soda: std({ color: 0xB9CBC8, vertexColors: true, roughness: 0.55, metalness: 0 }),         // the fizzy-water machines' pale grey-green paint (batch 24: lighter; darker, they read as ticket machines from afar)
      sign: std({ map: tx.signs, roughness: 0.55, metalness: 0 }),
      glass: milkGlass,
      pole: std({ color: 0x8A9096, vertexColors: true, roughness: 0.38, metalness: 0.55 }),     // painted steel (white read as a modern pole)
      gold: std({ color: 0xD6A845, roughness: 0.26, metalness: 0.9 }),
      hedge: triplanar(std({ map: tx.leaves, vertexColors: true, roughness: 0.92 }), HEDGE_TILE),
      bark,
      flower: std({ color: 0xEFE9DA, vertexColors: true, roughness: 0.7, side: T.DoubleSide }),     // the vases' pale petunias (red ones read as the left side's code)
      wood: std({ color: 0x8C5A33, vertexColors: true, roughness: 0.55 }),
    };
    // The dancer is drawn last over everything (src/main.ts, layer 1), so a solid prop that can stand between him and
    // the camera (the balustrade's, seen from out beyond it; the lamps, flags and benches along the back) is drawn
    // again there, into the depth only, whenever it does (update).
    const depthOnly = new T.MeshBasicMaterial({ colorWrite: false });
    const place = new T.Matrix4();
    const hill = new Map<string, { mesh: T.InstancedMesh; at: number[] }>();
    for (const p of h.pieces) {
      const inst = p.instances, count = inst ? inst.length / 3 : 0, turns = p.turns;
      const still = p.name.startsWith('linden-');
      if (p.mat === 'flag' || p.mat === 'leaf') {
        // the wind moves these in the shader (a flag's free end by up to about 0.7 m): a looser bound keeps them in view
        p.geometry.computeBoundingSphere();
        p.geometry.boundingSphere!.radius += 1.5;
      }
      // A repeated piece is drawn in blocks, so the blocks out of view are skipped: the balusters in blocks of about
      // 8 m; the hill's trees (a few shapes, each standing in many places) each shape all at once; the woods out at
      // the sides come in blocks already (one piece per shape and block, hd/blender/near.py, WOOD_CELL).
      // (batch 28, D3/D4) The hill LOD swap below rewrites meshes[0] with *all* placements.
      // Even a kilometre-wide grid splits at x = 0. Overrunning the first block's instance
      // count then drew stray trunks across the dancer on both Chromium test builds.
      const isHill = p.name.startsWith('hill-');
      const cell = p.name.startsWith('wood-') ? 1e6 : still ? 24 : 8;
      const blocks = new Map<string, number[]>();
      if (inst) for (let i = 0; i < count; i++) {
        const k = isHill ? 'hill' : Math.floor(inst[3 * i] / cell) + ',' + Math.floor(inst[3 * i + 2] / cell);
        if (!blocks.has(k)) blocks.set(k, []);
        blocks.get(k)!.push(i);
      }
      const meshes: T.Mesh[] = [];
      const far = p.name === 'baluster' ? [farBaluster(p.geometry, BALUSTER_FAR, 6), farBaluster(p.geometry, BALUSTER_FAR2, 4)] : null;
      if (inst) for (const ids of blocks.values()) {
        const mat = still ? (p.mat === 'leaf' ? leafStill : barkStill) : mats[p.mat] ?? mats.stone;
        const m = new T.InstancedMesh(p.geometry, mat, ids.length);
        ids.forEach((i, j) => m.setMatrixAt(j, (turns ? place.makeRotationY(turns[i]) : place.identity()).setPosition(inst[3 * i], inst[3 * i + 1], inst[3 * i + 2])));
        m.computeBoundingSphere();
        meshes.push(m);
        if (still || p.name.startsWith('wood-')) {
          const bounds = p.geometry.boundingSphere!;
          this.groves.push({ mesh: m, source: m.instanceMatrix.array.slice() as Float32Array, bounds });
        }
        if (far) {
          // the same block in the far balusters, drawn instead whenever the block is far from the camera (update)
          const lod = { near: m, far: [] as T.Mesh[], at: m.boundingSphere!.center.clone() };
          for (const g of far) {
            const f = new T.InstancedMesh(g, m.material, ids.length);
            f.instanceMatrix.copy(m.instanceMatrix);
            f.computeBoundingSphere();
            f.visible = false;
            meshes.push(f);
            lod.far.push(f);
          }
          this.lods.push(lod);
        }
      } else meshes.push(new T.Mesh(p.geometry, mats[p.mat] ?? mats.stone));
      if (inst && isHill) hill.set(p.name, { mesh: meshes[0] as T.InstancedMesh, at: inst });
      for (const mesh of meshes) {
        mesh.name = p.name;
        mesh.renderOrder = p.mat === 'paving' || p.mat === 'lawn' ? -5 : p.mat === 'leaf' ? 1 : 0;
        mesh.receiveShadow = p.mat === 'paving';
        this.root.add(mesh);
      }
      if (['stone', 'iron', 'glass', 'pole', 'gold', 'wood', 'hedge', 'kiosk', 'canopy', 'soda', 'sign'].includes(p.mat)) {
        p.geometry.computeBoundingBox();
        const box = p.geometry.boundingBox!.clone();
        let o: T.Mesh;
        if (inst) {
          const one = box.clone();
          box.makeEmpty();
          o = new T.InstancedMesh(p.geometry, depthOnly, count);
          for (let i = 0; i < count; i++) {
            (o as T.InstancedMesh).setMatrixAt(i, place.makeTranslation(inst[3 * i], inst[3 * i + 1], inst[3 * i + 2]));
            box.union(one.clone().translate(new T.Vector3(inst[3 * i], inst[3 * i + 1], inst[3 * i + 2])));
          }
        } else o = new T.Mesh(p.geometry, depthOnly);
        o.layers.set(1);
        o.renderOrder = -1;           // before the dancer
        o.visible = false;
        this.occluders.push({ mesh: o, box: box.expandByScalar(0.3) });
        this.root.add(o);
      }
    }
    // Each hill tree shape and its light copy stand in the same places (no turn: the shader turns them, by place):
    // update hands every place to one or the other by its distance from the camera. Both keep the bounds of all
    // their places, worked out above with every place in.
    for (const [name, full] of hill) {
      const lite = hill.get(name.replace(/^hill-(bark|leaf)-/, 'hill-$1F-'));
      if (lite && lite !== full) this.trees.push({ near: full.mesh, far: lite.mesh, at: Float32Array.from(full.at) });
    }
    // Nothing here moves but the sky (update) and what the shaders sway: three need not work the rest out each frame.
    this.root.updateMatrixWorld(true);
    this.root.traverse(o => { o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; });
    this.sky.matrixAutoUpdate = true;
  }

  private occluders: { mesh: T.Mesh; box: T.Box3 }[] = [];
  private lods: { near: T.Mesh; far: T.Mesh[]; at: T.Vector3 }[] = [];
  private trees: { near: T.InstancedMesh; far: T.InstancedMesh; at: Float32Array }[] = [];
  private groves: { mesh: T.InstancedMesh; source: Float32Array; bounds: T.Sphere }[] = [];
  private view = new T.Frustum();
  private clip = new T.Matrix4();
  private sphere = new T.Sphere();
  private ray = new T.Ray();
  private hit = new T.Vector3();
  private aim = new T.Vector3();

  /** Keep the far view centred on the camera, let the flags fly and the trees stir (seconds), and hide the dancer
   *  behind whatever solid prop stands between him (around `at`) and the camera. */
  update(cam: T.Camera, time: number, at?: T.Vector3) {
    this.sky.position.copy(cam.position);
    this.sky.updateMatrixWorld();
    this.flagTime.value = time;
    for (const l of this.lods) {
      const d = l.at.distanceTo(cam.position), k = d > FAR_BALUSTER[1] ? 2 : d > FAR_BALUSTER[0] ? 1 : 0;
      l.near.visible = k === 0; l.far[0].visible = k === 1; l.far[1].visible = k === 2;
    }
    // One large instance batch spans much more than the view, particularly on phones.
    // Test the individual crowns before submitting their triangles. Keep the original
    // bounds of each batch so turning back can bring any of its trees back into view.
    cam.updateMatrixWorld();
    const view = this.view.setFromProjectionMatrix(this.clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const ball = this.sphere;
    for (const { mesh, source, bounds } of this.groves) {
      if (!view.intersectsSphere(mesh.boundingSphere!)) { mesh.count = 0; continue; }
      const dst = mesh.instanceMatrix.array as Float32Array;
      ball.radius = bounds.radius + Math.hypot(bounds.center.x, bounds.center.z);
      let n = 0, dirty = false;
      for (let i = 0; i < source.length; i += 16) {
        ball.center.set(source[i + 12], source[i + 13] + bounds.center.y, source[i + 14]);
        if (!view.intersectsSphere(ball)) continue;
        if (dst[n + 12] !== source[i + 12] || dst[n + 14] !== source[i + 14]) {
          for (let j = 0; j < 16; j++) dst[n + j] = source[i + j];
          dirty = true;
        }
        n += 16;
      }
      mesh.count = n / 16;
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    }
    const c = cam.position, r2 = HILL_NEAR * HILL_NEAR;
    for (const t of this.trees) {
      const a = t.at, na = t.near.instanceMatrix.array as Float32Array, fa = t.far.instanceMatrix.array as Float32Array;
      const bounds = t.near.geometry.boundingSphere!;
      ball.radius = bounds.radius + Math.hypot(bounds.center.x, bounds.center.z);
      let n = 0, f = 0, newN = false, newF = false;
      for (let i = 0; i < a.length; i += 3) {
        ball.center.set(a[i], a[i + 1] + bounds.center.y, a[i + 2]);
        if (!view.intersectsSphere(ball)) continue;
        const dx = a[i] - c.x, dy = a[i + 1] - c.y, dz = a[i + 2] - c.z;
        const near = dx * dx + dy * dy + dz * dz < r2, m = near ? na : fa, j = 16 * (near ? n++ : f++);
        if (m[j + 12] === a[i] && m[j + 13] === a[i + 1] && m[j + 14] === a[i + 2]) continue;
        m[j + 12] = a[i]; m[j + 13] = a[i + 1]; m[j + 14] = a[i + 2];
        if (near) newN = true; else newF = true;
      }
      t.near.count = n; t.far.count = f;
      t.near.visible = n > 0; t.far.visible = f > 0;
      if (newN) t.near.instanceMatrix.needsUpdate = true;      // sent to the graphics chip only when a tree changed hands
      if (newF) t.far.instanceMatrix.needsUpdate = true;
    }
    for (const o of this.occluders) {
      let on = false;
      if (at) {
        for (const y of [0.15, 1.0, 1.75]) {
          this.aim.set(at.x, y, at.z);
          const d = this.aim.distanceTo(cam.position);
          this.ray.origin.copy(cam.position);
          this.ray.direction.copy(this.aim).sub(cam.position).normalize();
          if (this.ray.intersectBox(o.box, this.hit) && this.hit.distanceTo(cam.position) < d) { on = true; break; }
        }
      }
      o.mesh.visible = on;
    }
  }
}

// The terrace's paving pattern (metres; p = world x and z): grey granite slabs 1.25 m square in straight rows; red
// granite bands round the edges (deeper along the balustrade), across the terrace every 9 m (0.6 m squares; the first
// pair lines the path behind) and along the path. Returns the slab's number, how far the
// point is from the nearest joint, and whether it is red granite.
const PAVING = /* glsl */`
  const vec3 FIELD = vec3(5.4, -10.9, 19.25);       // the dark field: half its width, its far end (the balustrade's border), its near end (the path's)
  const vec3 FIELD_TINT = vec3(0.7, 0.71, 0.73);
  const vec3 FIELD_CALM = vec3(0.35, 0.5, 0.45);    // in the field: the slabs' spread of shade, of cast, and the stains' strength
  const float FIELD_JOINT = 0.85;                   // and its joints' strength
  vec3 slabAt(vec2 p) {
    float ax = abs(p.x), z = p.y, sx = p.x < 0.0 ? -1.0 : 1.0;
    bool path = z > 19.25 && ax < 6.0;
    float band = mod(ax - 5.4, 9.0);
    vec2 id, f, size;
    float red = 0.0;
    if (path && ax > 5.4) {
      red = 1.0; size = vec2(0.6);
      vec2 q = vec2(ax - 5.4, z);
      id = floor(q / 0.6) + vec2(sx * 100.0, 0.0); f = q - floor(q / 0.6) * 0.6;
    } else if (!path && (z < -10.9 || z > 19.25 || ax > 39.25)) {
      red = 1.0;
      if (ax > 39.25 && z >= -10.9 && z <= 19.25) {
        size = vec2(0.75, 1.2);
        vec2 q = vec2(ax - 39.25, z + 10.9);
        id = vec2(sx * 200.0, floor(q.y / 1.2)); f = vec2(q.x, q.y - floor(q.y / 1.2) * 1.2);
      } else {
        float z0 = z < 0.0 ? -12.35 : 19.25;
        size = vec2(1.2, z < 0.0 ? 1.45 : 0.75);
        id = vec2(floor(p.x / 1.2), z < 0.0 ? 300.0 : 400.0); f = vec2(p.x - floor(p.x / 1.2) * 1.2, z - z0);
      }
    } else if (!path && band < 0.6 && ax < 39.0) {
      red = 1.0; size = vec2(0.6);
      id = vec2(floor((ax - 5.4) / 9.0) * sx + sx * 50.0, floor(z / 0.6)); f = vec2(band, z - floor(z / 0.6) * 0.6);
    } else {
      // (square slabs in straight rows, as the 1950s laid them: narrow slabs in rows shifted half a slab read as
      // a 2010s pavement)
      size = vec2(1.25);
      vec2 q = vec2(p.x + 0.625, z);
      id = floor(q / 1.25); f = q - id * 1.25;
    }
    float d = min(min(f.x, size.x - f.x), min(f.y, size.y - f.y));
    if (red < 0.5) {
      // the field's own slabs end where a band begins
      d = min(d, min(abs(band - 0.6), 9.0 - band));
      if (!path) d = min(d, min(min(abs(z + 10.9), abs(z - 19.25)), abs(ax - 39.25)));
    }
    return vec3(dot(id, vec2(12.9898, 78.233)), d, red);
  }`;
