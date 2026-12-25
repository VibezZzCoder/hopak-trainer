// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
import * as T from 'three';
import portraitUrl from './assets/portrait.webp?url';
import type { Pose } from '../types';
import type { Group } from '../figure';
import type { GhostSource } from '../trail';
import { PoseFix } from './posefix';
import { HDRig, BONES, LAG, HEAD_K, EYES, SPIN, ARM_LINE } from './rig';
import { readHdm, unpackHdm, loadBytes, loadBitmap, type Hdm } from './hdm';

// The HD dancer: the Blender-built body and costume (hd/blender), skinned to the rig in rig.ts.
// The meshes are drawn by three.js on the graphics card; the afterimages bake the same skin on the processor, so a
// frozen copy has exactly the dancer's shape. The costume and hands share painted textures (hd/blender/texture.py):
// colour, surface detail (a normal map) and ORM (how much ambient light reaches each spot, and how rough it is); each
// kind of surface (skin, linen, wool, sash, leather, hair, eyes) has its own material over them (SURFACE).

const GROUP_ID: Record<Group, number> = { core: 0, legs: 1, arms: 2 };
/** The pieces of the head, which a highlight dims only part way (HEAD_PICKED of 255 counted as picked). */
const HEAD_PIECES = new Set(['head', 'facehair', 'eyes', 'iris', 'pupil']);
const HEAD_PICKED = 110;
/** Model the reflection on a smaller, forward corneal sphere so it stays clear of
 *  the iris at oblique angles. Distances in metres before head scaling. */
const GLINT = { r: 0.00115, cornea: 0.008, ahead: 0.0094, iris: 0.0067, edge: [0.8, 1.0], up: 0.26, side: 0.22, alpha: 0.92 };
const GC = new T.Vector3(), GG = new T.Vector3(), GV = new T.Vector3(), GN = new T.Vector3(), GUP = new T.Vector3(0, 1, 0);
const GP = new T.Vector3(), GL = new T.Vector3(), GR = new T.Vector3();
const FIXDIR = new T.Vector3();
const EM = new T.Matrix4(), EQ = new T.Quaternion();
const GZ = new T.Vector3(0, 0, 1), GQ = new T.Quaternion(), GS = new T.Vector3(1, 1, 1);
/** The shade under each boot where it meets the floor (the sun's shadow alone left the soles looking lifted): how dark
 *  at most, how wide (m), its length's least and most (m), its height over the floor, and the sole heights over which
 *  it fades out. */
// (batch 21: darker, with a tighter core under the sole's nearest part: a broad faint oval left a boot on the ball of
// its foot standing on the paving with no shade where it touches, round 12)
// (batch 28, round 18) The toe's small contact patch hid the whole dark core.
// Let the penumbra show along both sides of the ball, still fading as the sole lifts.
// (batch 29, round 19) Keep a short, dark core under the flat ball of the boot.
const SHADE = { alpha: 0.9, w: 0.2, len: [0.17, 0.4], y: 0.003, h: [0.07, 0.004] };
const FD = new T.Vector3();
const SC = { x: 0, z: 0, dx: 0, dz: 1, len: 0, h: 0 }, SY = new T.Vector3(0, 1, 0);
const SQX = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);

interface MatDef { color: string; rough: number; sheen?: number }
/** Flat colours, for a build made without textures: the same palette as the costume look. */
const MATS: Record<string, MatDef> = {
  linen: { color: '#EEE8DB', rough: 0.88 }, wool: { color: '#22367A', rough: 0.84 }, leatherL: { color: '#A3162A', rough: 0.6 },
  leatherR: { color: '#1E8E50', rough: 0.6 }, sole: { color: '#2A1E18', rough: 0.6 }, sash: { color: '#A3122A', rough: 0.7 },
  skin: { color: '#DBA585', rough: 0.55 }, hair: { color: '#3A2A1F', rough: 0.65 }, eye: { color: '#F4F1EA', rough: 0.2 },
  iris: { color: '#5A3B22', rough: 0.15 }, pupil: { color: '#0B0806', rough: 0.1 },
};

/** How each kind of surface takes the light, over the shared painted textures: only a faint, dull sheen on the wool
 *  and the linen (light caught by fibres at grazing angles: stronger, the same soft sheen on every cloth, the skin and
 *  the hair read as one satin toy), a little more on skin; the boots' saffian a smooth leather with a thin polish
 *  over it (dull, it read as suede); wet clear eyes. */
const SURFACE: Record<string, T.MeshPhysicalMaterialParameters> = {
  // (batch 28, round 17) Keep the pore highlight, but separate the cheek from the
  // jaw in shade. Sheen alone made little difference with the broad wrap below.
  skin: { sheen: 0.06, sheenRoughness: 0.64, sheenColor: new T.Color('#FFB89C'), specularIntensity: 0.29 },
  // (a matte cloth: with more of a shine the linen read as latex)
  // (batch 26: half the sheen, and the painted white a shade lower: the folds of the sleeves caught it in long plastic
  // streaks, and the chest blew out to a flat white dome in the sun, round 16)
  // (batch 28, round 17) Break up the bright vinyl and satin rims on folded cloth.
  // (batch 30: the baked folds' shade taken off the sky's light by 0.6, not in full: round 20 read the sleeves' folds
  // as grey smears of dirt that the silhouette did not follow)
  linen: { sheen: 0.035, sheenRoughness: 0.95, sheenColor: new T.Color('#FFF3DE'), specularIntensity: 0.06, color: new T.Color(0.95, 0.95, 0.95), aoMapIntensity: 0.6 },
  // (batch 27: half the sheen: the seat and the thighs' edges caught it as satin, round 17)
  wool: { sheen: 0.025, sheenRoughness: 0.95, sheenColor: new T.Color('#56628F'), specularIntensity: 0.04 },
  // (a woollen band: with a stronger sheen and shine it read as satin rubber)
  sash: { sheen: 0.16, sheenRoughness: 0.9, sheenColor: new T.Color('#E8828A'), specularIntensity: 0.18 },
  // (a soft polish: a stronger, sharper coat blew out to white streaks on the toes and shafts)
  leather: { clearcoat: 0.18, clearcoatRoughness: 0.42, specularIntensity: 0.45 },
  // the soles' cut edges: plain dull leather (under the boots' coat they caught the sun like chrome)
  sole: { specularIntensity: 0.22 },
  // (less of a sheen than at first: a broad soft shine over the whole crown read as a plastic shell)
  hair: { sheen: 0.12, sheenRoughness: 0.7, sheenColor: new T.Color('#A88466'), specularIntensity: 0.14 },
  eye: { clearcoat: 0.45, clearcoatRoughness: 0.06 },
  // the whites: wet, but lit by the sky as the skin round them is (taking the eyes' share of it, and the baked shade of
  // the socket in full, they read mid-grey, darker than the face, a dead stare)
  white: { clearcoat: 0.3, clearcoatRoughness: 0.08, specularIntensity: 0.3, aoMapIntensity: 0.35 },
};
/** The weave of each cloth, too fine for the painted maps (a texel there is a few millimetres): drawn in the shader as
 *  a small bump pattern laid over the cloth where it was cut (its bind pose), so it moves with the cloth, and faded out
 *  where a repeat spans fewer than about five screen pixels, so it never shimmers or makes moire. Repeat (m), depth of the bumps (m) and
 *  pattern: 0 a plain weave (linen), 1 a twill's diagonal rib (the sharovary's wool), 2 ribs along the band (the sash). */
// (batch 28: the wool's twill finer and shallower, a real twill's 0.8 mm rib, seen only close to: at 2 mm it read as
// corduroy)
const WEAVE: Record<string, [number, number, number]> = { linen: [0.0018, 0.00012, 0], wool: [0.0008, 0.00006, 1], sash: [0.0024, 0.00012, 2] };
/** The skin's grain, too fine for the painted maps: a soft bumpy noise from the bind pose (cell size and depth, m), so
 *  its shine breaks up close to, as real skin's does (round 11: wax). */
const PORE = [0.0011, 0.00008];
/** How much of the surroundings' light and reflection the eyes take, against the rest. */
const EYE_ENV = 0.4;
/** The whites' colour at the eyeball's sides (a share of the front's), where the lids and the socket shade them. */
// (batch 22: lighter: at 0.56-0.66 the whites either side of the iris went grey at play distance, and the eyes read as
// dark slits, round 13)
const WHITE_SIDE = [0.78, 0.72, 0.7];
/** Light of their own in the whites where they are seen edge on (a share of their colour; none where they face the
 *  camera), so an eye seen from the side still reads white: there the eyeball's front, seen at a slant, was darker
 *  than the skin round it, and the eye read as a grey glass disc (round 23). Also the white seen through the cornea
 *  from the side. */
const WHITE_LIFT = 0.36;
/** The iris seen through the clear cornea (batch 21): the dome over each iris (hd/blender/parts.py iris_mesh) is drawn
 *  as the cornea, and each point of it shows the iris where the view's ray, bent as it enters the cornea (refractive
 *  index n), meets the iris's flat disc a little behind the dome's rim (depth back from the rim, m); the pupil is drawn
 *  there too. The sphere and iris match the meshes. The pupil is drawn larger than the
 *  separate untextured pupil mesh. A curved shadow follows the upper lid. */
const IRIS = { eyeR: 0.0146, irisR: 0.007, pupilR: 0.00265, turn: 2.5 * Math.PI / 180, depth: 0.0003, n: 1.376, cornea: 0.0015, lift: 0.001,
  up: 20.5 * Math.PI / 180, lidIn: 67 * Math.PI / 180, lidOut: 77 * Math.PI / 180, corner: 5 * Math.PI / 180,
  inner: '#B78345', mid: '#805531', rim: '#301C15', pupil: '#070505', out: '#5A3E28', white: '#DDD2C5' };
const glslVec = (v: number[]) => `vec3( ${v.map(x => x.toFixed(6)).join(', ')} )`;
const glslCol = (hex: string) => { const c = new T.Color(hex); return glslVec([c.r, c.g, c.b]); };
/** Skin's light wrap: how far past the lit side's edge light still reaches (in the cosine), the warm tint it comes
 *  back with, and how much of the skin's light is taken this way. */
const SKIN_WRAP = 0.29, SKIN_TINT = [1.0, 0.6, 0.48], SKIN_MIX = 0.36;
/** The hip's crease (batch 31): where the trousers are shared between the pelvis and a thigh turned more than bend[0]
 *  from it (fully past bend[1], radians), from f[0] to f[1] of the most a point can be shared, the cloth darkens by
 *  `wool` and the stripe by `stripe` (its own colour, darker), as cloth folded into the crease does. Skinned, the
 *  stripe on the hip ran down from the sash into the crease and back up the raised thigh: a hook at the hip in the
 *  side split and the back-to-back squat kicks, round 21-22. Only the pelvis and the thighs (bone indices) count: the
 *  knee's fold keeps its stripe (batch 25's fade there lost the side split's green leg). */
/** The trousers' turning edges darker (how much at most, and the slant to the view, as a cosine, over which it fades
 *  in): a soft outline round each leg, so a leg in front of the other parts from it (round 23's learner read the far
 *  leg, the same blue behind the near one, as gone). */
const WOOL_EDGE = [0.4, 0.06, 0.42];
/** With the legs picked in the highlight, each trouser leg's colour: its side's (how far toward it). */
const LEG_TINT = { L: '#A8142C', R: '#1E9446', k: 0.85 };
const CREASE = { bend: [55 * Math.PI / 180, 95 * Math.PI / 180], f: [0.4, 0.8], wool: 0.1, stripe: 0.6, thighs: [8, 20, 14, 26] };
/** Loose cloth trails the limb inside it: the sharovary above and over the knee, and the sleeves, swing back from the way
 *  the limb moves (by `lag` seconds of its speed, eased off toward `max` metres) and hang a little where the limb lies
 *  level (`sag`, metres). Only across the limb, never along it. The side it is pressed against moves `press` of that.
 *  legs and arms: how loose the cloth is along the limb as built, by height (legs) and by distance from the middle
 *  (arms): none before the first number, all of it from the second to the third, none again from the fourth, where the
 *  boot's top and the cuff hold it. */
const FLOW = { lag: 0.022, max: 0.045, sag: 0.01, press: 0.4, legs: [0.93, 0.66, 0.5, 0.425], arms: [0.26, 0.42, 0.485, 0.525], arm: 0.7 };
const KIND: Record<string, string> = { skin: 'skin', linen: 'linen', wool: 'wool', sash: 'sash', leatherL: 'leather', leatherR: 'leather',
  sole: 'sole', hair: 'hair', eye: 'white', iris: 'eye', pupil: 'eye' };

/** Each upper arm's bone, and the skinning that lets its spin reach the cloth only along the sleeve (rig.ts SPIN): a
 *  point bound to an upper arm is first turned back about the arm's line as built by the part of the spin that does
 *  not reach it, then skinned as usual. Every other bone's share is skinned as three.js does. */
const UPPER = [BONES.indexOf('upperarmR'), BONES.indexOf('upperarmL')];
const SV = [0, 0, 0];
/** (u turned about the unit axis a by the angle whose cosine and sine are c and sn, into SV) */
function turnAbout(a: T.Vector3, c: number, sn: number, ux: number, uy: number, uz: number) {
  const dt = (a.x * ux + a.y * uy + a.z * uz) * (1 - c);
  SV[0] = ux * c + (a.y * uz - a.z * uy) * sn + a.x * dt;
  SV[1] = uy * c + (a.z * ux - a.x * uz) * sn + a.y * dt;
  SV[2] = uz * c + (a.x * uy - a.y * ux) * sn + a.z * dt;
}
const smooth = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const SPIN_GLSL = (() => {
  const f = (v: number) => v.toFixed(6), [R, L] = ARM_LINE;
  return `uniform vec2 uSpin;
vec4 spinTurn( float bone, vec3 p ) {
  // the line's point and the turn (as an axis scaled by its angle) for a point p bound to this bone
  float side = abs( bone - ${UPPER[0].toFixed(1)} ) < 0.5 ? 0.0 : abs( bone - ${UPPER[1].toFixed(1)} ) < 0.5 ? 1.0 : -1.0;
  if ( side < 0.0 ) return vec4( 0.0 );
  vec3 piv = side < 0.5 ? ${glslVec(R.p.toArray())} : ${glslVec(L.p.toArray())};
  vec3 ax = side < 0.5 ? ${glslVec(R.a.toArray())} : ${glslVec(L.a.toArray())};
  vec3 d = p - piv;
  float a = dot( d, ax ), rad = length( d - a * ax );
  float reach = smoothstep( ${f(SPIN.t[0])}, ${f(SPIN.t[1])}, a / ${f(R.len)} ) * ( 1.0 - smoothstep( ${f(SPIN.r[0])}, ${f(SPIN.r[1])}, rad ) );
  return vec4( ax, -( 1.0 - reach ) * ( side < 0.5 ? uSpin.x : uSpin.y ) );
}
vec3 spinVec( vec4 t, vec3 v ) {
  float c = cos( t.w ), s = sin( t.w );
  return v * c + cross( t.xyz, v ) * s + t.xyz * dot( t.xyz, v ) * ( 1.0 - c );
}
vec4 spinPos( float bone, vec4 p ) {
  vec4 t = spinTurn( bone, p.xyz );
  if ( t.w == 0.0 ) return p;
  vec3 piv = bone < ${f((UPPER[0] + UPPER[1]) / 2)} ? ${glslVec(R.p.toArray())} : ${glslVec(L.p.toArray())};
  return vec4( piv + spinVec( t, p.xyz - piv ), 1.0 );
}
vec4 spinDir( float bone, vec3 p, vec3 n ) {
  vec4 t = spinTurn( bone, p );
  return vec4( t.w == 0.0 ? n : spinVec( t, n ), 0.0 );
}`;
})();
const SPIN_SKIN_N = `#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	{
		vec3 sP = ( bindMatrix * vec4( position, 1.0 ) ).xyz, sN = ( bindMatrix * vec4( objectNormal, 0.0 ) ).xyz;
		objectNormal = ( bindMatrixInverse * ( skinWeight.x * ( boneMatX * spinDir( skinIndex.x, sP, sN ) )
			+ skinWeight.y * ( boneMatY * spinDir( skinIndex.y, sP, sN ) ) + skinWeight.z * ( boneMatZ * spinDir( skinIndex.z, sP, sN ) )
			+ skinWeight.w * ( boneMatW * spinDir( skinIndex.w, sP, sN ) ) ) ).xyz;
	}
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`;
const SPIN_SKIN = `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * spinPos( skinIndex.x, skinVertex ) * skinWeight.x;
	skinned += boneMatY * spinPos( skinIndex.y, skinVertex ) * skinWeight.y;
	skinned += boneMatZ * spinPos( skinIndex.z, skinVertex ) * skinWeight.z;
	skinned += boneMatW * spinPos( skinIndex.w, skinVertex ) * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`;
/** The loose cloth's swing (FLOW), added to the skinned point: uFlow holds how far it hangs back at each limb's two
 *  places (right thigh and knee, left thigh and knee, then right elbow and forearm, left elbow and forearm). */
const FLOW_VERT = (legs: boolean) => {
  const f = (v: number) => v.toFixed(6), [a, b, c, d] = legs ? FLOW.legs : FLOW.arms;
  return `
#ifdef USE_SKINNING
{
	float along = ${legs ? '-position.y' : 'abs( position.x )'};
	float loose = smoothstep( ${f(legs ? -a : a)}, ${f(legs ? -b : b)}, along ) * ( 1.0 - smoothstep( ${f(legs ? -c : c)}, ${f(legs ? -d : d)}, along ) );
	if ( loose > 0.0 ) {
		int at = ${legs ? 0 : 4} + ( position.x > 0.0 ? 2 : 0 );
		vec3 hang = mix( uFlow[ at ], uFlow[ at + 1 ], smoothstep( ${f(legs ? -b : a)}, ${f(legs ? -c : c)}, along ) );
		float far = length( hang );
		if ( far > 1e-5 ) transformed += hang * loose * mix( ${f(FLOW.press)}, 1.0, smoothstep( -0.8, 0.8, dot( normalize( objectNormal ), hang ) / far ) );
	}
}
#endif`;
};

export class HDDancer implements GhostSource {
  readonly root = new T.Group();
  readonly rig = new HDRig();
  meshes: T.SkinnedMesh[] = [];
  private bones = BONES.map(() => new T.Bone());
  private skeleton = new T.Skeleton(this.bones, this.bones.map(() => new T.Matrix4()));
  private mats = new Map<string, T.MeshStandardMaterial>();
  private hiU = { uHi: { value: 0 }, uDim: { value: new T.Color(0x76839A) } };
  /** For the iris (IRIS): where each eye's middle is now (R, L), and the way back from now into the head's frame as
   *  built (its turn undone, its growth by HEAD_K undone), for the upper lid's shade. */
  private eyeU = { uEyeO: { value: [new T.Vector3(), new T.Vector3()] }, uHeadInv: { value: new T.Matrix3() } };
  /** Each upper arm's spin now, as far as the cloth takes it (rig.ts SPIN). */
  private spinU = { uSpin: { value: new T.Vector2() } };
  /** How far the loose cloth hangs back now, at each limb's two places (FLOW_VERT). */
  private flowU = { uFlow: { value: Array.from({ length: 8 }, () => new T.Vector3()) } };
  // The merged copy the afterimages bake from.
  count = 0; index = new Uint32Array(0); groups = new Float32Array(0);
  private pos = new Float32Array(0); private nor = new Float32Array(0);
  private skin = new Uint8Array(0); private wt = new Float32Array(0);
  private starts: number[] = [];            // where each piece's vertices begin in the merged copy, then the end

  private maps: { map: T.Texture; normalMap: T.Texture; ormMap: T.Texture; portrait: T.Texture } | null = null;
  // The shape fixes (hdm.ts fixes, posefix.ts): the shirt's round the shoulders, by the upper arms' directions, and
  // the trousers' round the hips, by the thighs' (leg): each piece's mesh, the blend, each fix's moves, and where its
  // vertices begin (and how many) in the merged copy.
  private fixes: { mesh: T.SkinnedMesh; blend: PoseFix; leg: boolean; moves: Float32Array[]; start: number; n: number; w: number[] }[] = [];

  static async load(url: string, tex?: { color: string; normal: string; orm: string }) {
    const d = new HDDancer();
    const [bytes, ...bm] = await Promise.all([loadBytes(url), ...(tex ? [loadBitmap(tex.color), loadBitmap(tex.normal), loadBitmap(tex.orm), loadBitmap(portraitUrl)] : [])]);
    if (tex) {
      const t = (b: ArrayBuffer | ImageBitmap, srgb: boolean) => {
        const x = new T.Texture(b as ImageBitmap);
        x.flipY = false;
        x.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
        x.anisotropy = 4;
        x.needsUpdate = true;
        return x;
      };
      d.maps = { map: t(bm[0], true), normalMap: t(bm[1], false), ormMap: t(bm[2], false), portrait: t(bm[3], true) };
    }
    d.build(readHdm(await unpackHdm(bytes as ArrayBuffer)));
    return d;
  }

  private material(name: string, portrait = false) {
    if (this.maps) name = KIND[name] ?? 'linen';
    const key = portrait ? 'portrait-' + name : name;
    let m = this.mats.get(key);
    if (m) return m;
    if (this.maps) {
      const { map, normalMap, ormMap } = this.maps;
      if (portrait) {
        // The brow and moustache strips sit directly over opaque skin. Blend individual tips
        // even when multisampling is off. Each strip has a single layer of fibres.
        const hair = name === 'hair';
        m = new T.MeshPhysicalMaterial({ map: this.maps.portrait, ...SURFACE[name], roughness: hair ? 0.78 : 0.63,
          transparent: hair, depthWrite: !hair, side: hair ? T.DoubleSide : T.FrontSide });
        m.forceSinglePass = hair;
      } else {
        m = new T.MeshPhysicalMaterial({ map, normalMap, aoMap: ormMap, aoMapIntensity: 1, roughnessMap: ormMap,
          roughness: 1, metalness: 0, ...SURFACE[name] });
      }
    } else {
      const def = MATS[name] ?? MATS.linen;
      m = new T.MeshStandardMaterial({ color: new T.Color(def.color), roughness: def.rough, metalness: 0 });
    }
    m.name = name;
    // Highlight: the parts not picked turn a dark, dull grey, the picked ones keep their colours; the head keeps its own
    // (batch 24: a flat warm grey, under the sun the dimmed body was light clay brighter than the paving and the head a
    // white plaster mask, so the eye went to the face, not the legs, round 14)
    // (batch 27: darker and a cool slate: the warm grey was the paving's own, 135 of 255, round 17)
    // (batch 36: darker again, a charcoal well under the paving: lit by the sun the slate came out at the paving's own
    // grey, and the dimmed arms melted into the ground, round 26)
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.hiU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMember;\nuniform float uHi;\nvarying float vDim;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDim = uHi < 0.5 ? 0.0 : 1.0 - (uHi < 1.5 ? aMember.y : aMember.x);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDim;\nvarying float vDim;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n'
          + 'float lumD = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\n'
          + 'diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(lumD), uDim, 0.75) * 0.13, vDim);');
      // Skin: light reaches a little past the edge of the lit side and comes back warm, as it does through real
      // skin (a cheap stand-in for light scattered under the surface), so the face never looks like painted plastic.
      if (name === 'skin' && this.maps) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>',
        T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
          `float wrapNL = saturate( ( dot( geometryNormal, directLight.direction ) + ${SKIN_WRAP.toFixed(2)} ) / ${(1 + SKIN_WRAP).toFixed(2)} );
          vec3 through = mix( vec3( ${SKIN_TINT.map(v => v.toFixed(2)).join(', ')} ), vec3( 1.0 ), dotNL );
          reflectedLight.directDiffuse += mix( vec3( dotNL ), wrapNL * through, ${SKIN_MIX.toFixed(2)} ) * directLight.color * BRDF_Lambert( material.diffuseColor );`));
      // The whites: shaded toward the eyeball's sides (its turn from straight ahead in the bind pose), a little
      // warmer there, as the lids and the socket shade a real eye: evenly lit, the eye seen from the side read as a
      // flat white disc (round 11).
      if (name === 'white' && this.maps) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeN;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeN = normal;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeN;')
          .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= mix( vec3( ${WHITE_SIDE.map(v => v.toFixed(2)).join(', ')} ), vec3( 1.0 ), smoothstep( 0.15, 0.8, normalize( vEyeN ).z ) );`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * ${WHITE_LIFT.toFixed(2)} * ( 1.0 - smoothstep( 0.2, 0.65, abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ) );`);
      }
      if (name === 'eye' && this.maps) {
        Object.assign(sh.uniforms, this.eyeU);
        const f = (v: number) => v.toFixed(6);
        const cR = EYES.eyeR, cL = EYES.eyeL, sa = Math.sin(IRIS.turn), ca = Math.cos(IRIS.turn);
        // (the dome as built, CORNEA in parts.py, raised by IRIS.lift over the iris's middle, its rim left flush; the
        // normal worked out from the dome's own curve, so the cornea's shine and the bend of the rays follow it)
        const thI = Math.asin(IRIS.irisR / IRIS.eyeR);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vEyeBind;
varying vec3 vEyeBN;
varying vec3 vEyeL;
varying vec3 vEyeView;
vec3 corneaLift( vec3 p, out vec3 nrm ) {
  bool lf = p.x > 0.0;
  vec3 ec = lf ? ${glslVec(cL)} : ${glslVec(cR)};
  vec3 ea = vec3( ( lf ? 1.0 : -1.0 ) * ${f(sa)}, 0.0, ${f(ca)} );
  vec3 ev = p - ec;
  float r = length( ev );
  vec3 rh = ev / r;
  float th = acos( clamp( dot( rh, ea ), -1.0, 1.0 ) ), a = th / ${f(thI)};
  float g = clamp( 1.0 - ( a / 0.8 ) * ( a / 0.8 ), 0.0, 1.0 );
  float dg = a < 0.8 ? -2.0 * a / 0.64 : 0.0;
  float rn = r + ${f(IRIS.lift)} * g;
  float drdth = ${f(IRIS.cornea + IRIS.lift)} * dg / ${f(thI)};
  vec3 thh = th > 1e-4 ? ( cos( th ) * rh - ea ) / sin( th ) : vec3( 0.0 );
  nrm = normalize( rh - ( drdth / rn ) * thh );
  return ec + rh * rn;
}`)
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
{ vec3 cn; corneaLift( position, cn ); objectNormal = cn; }`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed = corneaLift( position, vEyeBN );
vEyeBind = transformed;`)
          .replace('#include <skinning_vertex>', `#include <skinning_vertex>
vEyeL = transformed;
#ifdef USE_SKINNING
vEyeView = transpose( mat3( modelMatrix ) * mat3( skinMatrix ) ) * ( ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition );
#else
vEyeView = transpose( mat3( modelMatrix ) ) * ( ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition );
#endif`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 uEyeO[ 2 ];
uniform mat3 uHeadInv;
varying vec3 vEyeBind;
varying vec3 vEyeBN;
varying vec3 vEyeL;
varying vec3 vEyeView;
float upperLidShade( vec3 v, float sx ) {
  float rr = max( length( v ), 1e-6 );
  float e = asin( clamp( v.y / rr, -1.0, 1.0 ) );
  float phi = atan( v.x * sx, v.z );
  bool inner = phi < 0.0;
  float span = inner ? ${f(IRIS.lidIn)} : ${f(IRIS.lidOut)};
  float u = abs( phi ) < span ? sin( abs( phi ) ) / sin( span ) : 1.0;
  float ff = clamp( inner ? 1.0 - pow( u, 2.4 ) : 1.0 - u * u, 0.0, 1.0 );
  float corner = ${f(IRIS.corner)} * smoothstep( -0.2, 0.9, phi / ${f(IRIS.lidOut)} );
  float up = corner + ( ${f(IRIS.up)} - corner ) * pow( ff, inner ? 0.8 : 1.0 )
    * ( 1.0 + 0.06 * clamp( -phi / ${f(IRIS.lidIn)}, 0.0, 1.0 ) - 0.05 * clamp( phi / ${f(IRIS.lidOut)}, 0.0, 1.0 ) );
  return smoothstep( -0.0048, 0.0004, ( e - up ) * rr );
}`).replace('#include <color_fragment>', `#include <color_fragment>
float eyeLid = 0.0, eyeSide = 0.0, eyeWhite = 0.0;
{
  bool left = vEyeBind.x > 0.0;
  float sx = left ? 1.0 : -1.0;
  vec3 c = left ? ${glslVec(cL)} : ${glslVec(cR)};
  vec3 a = vec3( sx * ${f(sa)}, 0.0, ${f(ca)} );
  // (batch 28, round 17) The game dome magnifies the iris all the way across the
  // opening in profile. Ease the bend of grazing rays and let the far rim go pale
  // like the neighbouring sclera. Keep the full refraction when he faces us.
  vec3 ray = normalize( vEyeView );
  float profile = 1.0 - smoothstep( 0.05, 0.65, abs( dot( ray, a ) ) );
  eyeSide = profile;
  vec3 t = refract( ray, normalize( vEyeBN ), mix( ${f(1 / IRIS.n)}, 0.78, profile ) );
  float d0 = ${f(Math.sqrt(IRIS.eyeR ** 2 - IRIS.irisR ** 2) - IRIS.depth)};
  // (batch 33: a ray at a slant of less than about 17 degrees into the eye, or out of it, as seen from the side or a
  // little behind it, is tipped in to that slant, so the iris still shows through the dome as a brown D beside the
  // white: grazing, such rays met the iris's plane far off and the dome went a grey-brown, split by the iris's edge
  // as a black line, round 23)
  t -= a * ( dot( t, a ) - min( dot( t, a ), -0.3 ) );
  float s = ( d0 - dot( vEyeBind - c, a ) ) / dot( t, a );
  vec3 r = vEyeBind + t * s - c - a * d0;
  float rad = length( r ) / ${f(IRIS.irisR)};
  float ang = atan( r.y, dot( r, vec3( a.z, 0.0, -a.x ) ) );
  float fib = 0.5 + 0.5 * sin( ang * 40.0 + 1.7 * sin( ang * 7.0 + rad * 9.0 ) ) * sin( ang * 17.0 + rad * 6.0 );
  vec3 col = mix( mix( ${glslCol(IRIS.inner)}, ${glslCol(IRIS.mid)}, smoothstep( 0.25, 0.65, rad ) ), ${glslCol(IRIS.rim)}, smoothstep( 0.9, 1.0, rad ) ) * ( 0.7 + 0.6 * fib );
  col = mix( ${glslCol(IRIS.pupil)}, col, smoothstep( ${f(IRIS.pupilR / IRIS.irisR - 0.02)}, ${f(IRIS.pupilR / IRIS.irisR + 0.03)}, rad ) );
  // (past the iris's edge, as from the side: the iris's root and the dark angle round it, a deep brown)
  col = mix( col, ${glslCol(IRIS.out)}, smoothstep( 1.0, 1.15, rad ) );
  // The outer shell is wider than the iris from the side. Lighten only that
  // perimeter. Tinting every ray missing the disc washed out the whole profile.
  vec3 dome = vEyeBind - c;
  float edge = length( dome - a * dot( dome, a ) ) / ${f(IRIS.irisR)};
  col = mix( col, vec3( 0.58, 0.48, 0.40 ), profile * smoothstep( 0.4, 0.94, edge )
    * smoothstep( 1.0, 1.42, rad ) );
  // (batch 33) From the side, where the bent ray misses the iris on the near side (the dome's rim over the white),
  // the dome shows the white behind it, not a brown-grey: round 23 read the profile eye as a grey glass disc split
  // by a black line. (Past the iris's far side, at the dome's front edge, it stays the dark of the eye's depth.)
  vec3 across = t - a * dot( t, a );
  float miss = smoothstep( 1.0, 1.25, rad ) * smoothstep( 0.2, -0.2, dot( r, across ) / max( length( across ), 1e-4 ) / ${f(IRIS.irisR)} );
  col = mix( col, ${glslCol(IRIS.white)}, profile * miss );
  eyeWhite = profile * miss;
  vec3 vh = uHeadInv * ( vEyeL - ( left ? uEyeO[ 1 ] : uEyeO[ 0 ] ) );
  eyeLid = upperLidShade( vh, sx );
  // (batch 30: deeper and a millimetre lower, the lid's shadow over the iris's top: round 20 read a lidless stare)
  // The upper lid casts a broad shadow. Light scattered back through the lower
  // iris keeps the pupil and dark limbal ring distinct at play distance.
  float lower = smoothstep( 0.0, 0.005, -vh.y ) * (1.0 - smoothstep( 0.72, 1.0, rad ));
  diffuseColor.rgb = col * ( 1.0 - 0.68 * eyeLid + 0.35 * lower );
}`)
          .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
// (no sky mirrored on the cornea where the upper lid shades it: a bright arc there ringed the iris's top)
// (batch 30: and less of it from the side, the cornea bending a little more: round 20 read the profile eye as a grey
// glassy disc split by a black line)
material.clearcoat *= ( 1.0 - 0.85 * eyeLid ) * ( 1.0 - 0.7 * eyeSide );
material.specularColor *= ( 1.0 - 0.85 * eyeLid ) * ( 1.0 - 0.6 * eyeSide );`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * ${WHITE_LIFT.toFixed(2)} * eyeWhite;`);
      }
      if (name === 'skin' && this.maps) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBindPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindPos = position;');
        const f = (v: number) => v.toFixed(6);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBindPos;
float poreHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float poreNoise( vec3 x ) {
  vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( poreHash( i ), poreHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( poreHash( i + vec3( 0.0, 1.0, 0.0 ) ), poreHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),
    mix( mix( poreHash( i + vec3( 0.0, 0.0, 1.0 ) ), poreHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( poreHash( i + vec3( 0.0, 1.0, 1.0 ) ), poreHash( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ), f.z );
}
vec3 poreN( vec3 n, float face ) {
  vec3 p = vBindPos / ${f(PORE[0])};
  float h = ${f(PORE[1])} * ( poreNoise( p ) + 0.5 * poreNoise( p * 2.3 + 7.1 ) );
  float fade = 1.0 - smoothstep( 0.18, 0.32, length( fwidth( vBindPos ) ) / ${f(PORE[0])} );
  if ( fade <= 0.0 ) return n;
  vec3 sp = -vViewPosition, sx = dFdx( sp ), sy = dFdy( sp );
  vec3 r1 = cross( sy, n ), r2 = cross( n, sx );
  float det = dot( sx, r1 ) * face;
  vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) * fade;
  return normalize( abs( det ) * n - g );
}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = poreN( normal, faceDirection );');
      }
      const wv = this.maps && WEAVE[name];
      if (wv) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBindPos;\nvarying vec3 vBindNrm;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindPos = position; vBindNrm = normal;');
        const f = (v: number) => v.toFixed(6);
        const pattern = wv[2] === 0 ? 'sin(q.x) * sin(q.y) + 0.35 * sin(q.x * 0.5 + 1.3) * sin(q.y * 0.5)'
          : wv[2] === 1 ? 'sin(q.x + q.y) + 0.3 * sin(2.0 * q.x - q.y)' : 'sin(q.y) + 0.25 * sin(q.x * 0.5 + q.y * 0.5)';
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBindPos;
varying vec3 vBindNrm;
float weaveH( vec2 p ) { vec2 q = p * ${f(2 * Math.PI / wv[0])}; return ${pattern}; }
vec3 weaveN( vec3 n, float face ) {
  vec3 a = pow( abs( normalize( vBindNrm ) ), vec3( 4.0 ) ); a /= a.x + a.y + a.z;
  float h = ${f(wv[1])} * ( a.x * weaveH( vBindPos.zy ) + a.y * weaveH( vBindPos.xz ) + a.z * weaveH( vBindPos.xy ) );
  float fade = 1.0 - smoothstep( 0.18, 0.32, length( fwidth( vBindPos ) ) / ${f(wv[0])} );
  if ( fade <= 0.0 ) return n;
  vec3 sp = -vViewPosition, sx = dFdx( sp ), sy = dFdy( sp );
  vec3 r1 = cross( sy, n ), r2 = cross( n, sx );
  float det = dot( sx, r1 ) * face;
  vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) * fade;
  return normalize( abs( det ) * n - g );
}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = weaveN( normal, faceDirection );');
      }
      if (name === 'wool' && this.maps) {
        // The deep crease at the hip (CREASE): where the cloth is shared between the pelvis and a thigh turned far
        // from it, all of it, stripe and wool alike, lies in the fold's shade, and the stripe's colour sinks to its own
        // dark there (its hue kept: batch 25's fade of the stripe toward the wool's blue passed through magenta)
        const f = (v: number) => v.toFixed(6);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying float vCrease;
float creaseBend( mat4 a, mat4 b ) {
  float c = 0.5 * ( dot( a[0].xyz, b[0].xyz ) + dot( a[1].xyz, b[1].xyz ) + dot( a[2].xyz, b[2].xyz ) - 1.0 );
  return smoothstep( ${f(Math.cos(CREASE.bend[0]))}, ${f(Math.cos(CREASE.bend[1]))}, c );
}
varying float vLegSide;
float legSide( float i, float w ) {
  return ( abs( i - 8.0 ) < 0.5 || abs( i - 9.0 ) < 0.5 || abs( i - 14.0 ) < 0.5 || abs( i - 15.0 ) < 0.5 ) ? w
    : ( abs( i - 20.0 ) < 0.5 || abs( i - 21.0 ) < 0.5 || abs( i - 26.0 ) < 0.5 || abs( i - 27.0 ) < 0.5 ) ? -w : 0.0;
}
float creasePair( float i, float j, float wi, float wj, mat4 a, mat4 b ) {
  float hip = ( i < 0.5 && ( abs( j - ${f(CREASE.thighs[0])} ) < 0.5 || abs( j - ${f(CREASE.thighs[1])} ) < 0.5
    || abs( j - ${f(CREASE.thighs[2])} ) < 0.5 || abs( j - ${f(CREASE.thighs[3])} ) < 0.5 ) ) ? 1.0 : 0.0;
  return hip * 4.0 * wi * wj * creaseBend( a, b );
}`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
#ifdef USE_SKINNING
vCrease = clamp( creasePair( skinIndex.x, skinIndex.y, skinWeight.x, skinWeight.y, boneMatX, boneMatY )
  + creasePair( skinIndex.y, skinIndex.x, skinWeight.y, skinWeight.x, boneMatY, boneMatX )
  + creasePair( skinIndex.x, skinIndex.z, skinWeight.x, skinWeight.z, boneMatX, boneMatZ )
  + creasePair( skinIndex.z, skinIndex.x, skinWeight.z, skinWeight.x, boneMatZ, boneMatX )
  + creasePair( skinIndex.y, skinIndex.z, skinWeight.y, skinWeight.z, boneMatY, boneMatZ )
  + creasePair( skinIndex.z, skinIndex.y, skinWeight.z, skinWeight.y, boneMatZ, boneMatY ), 0.0, 1.0 );
vLegSide = legSide( skinIndex.x, skinWeight.x ) + legSide( skinIndex.y, skinWeight.y ) + legSide( skinIndex.z, skinWeight.z )
  + legSide( skinIndex.w, skinWeight.w );
// (batch 35) the seat and the crotch, held by the pelvis, take the side they lie on at rest (his right at -x), so the
// two colours meet at the middle seam
if ( abs( vLegSide ) < 0.3 ) vLegSide = -position.x;
#else
vCrease = 0.0;
vLegSide = 0.0;
#endif`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCrease;\nvarying float vLegSide;\nuniform float uHi;')
          .replace('#include <color_fragment>', `#include <color_fragment>
// (batch 34) with the legs picked in the highlight, each trouser leg takes its side's colour (LEG_TINT) outright, so
// the far leg behind the near one still says which it is: both the same blue, the learner lost the far leg, round 23
// (batch 33's red glow on the blue edges read magenta, round 24; batch 34's seat left blue read as a third colour,
// round 25: now split down the middle seam)
if ( uHi > 0.5 && uHi < 1.5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vLegSide > 0.0 ? ${glslCol(LEG_TINT.R)} : ${glslCol(LEG_TINT.L)},
  ${f(LEG_TINT.k)} );
{ float lampas = smoothstep( -0.04, 0.1, max( diffuseColor.r, diffuseColor.g ) - diffuseColor.b );
  float k = smoothstep( ${f(CREASE.f[0])}, ${f(CREASE.f[1])}, vCrease );
  diffuseColor.rgb *= 1.0 - k * ( ${f(CREASE.wool)} + ${f(CREASE.stripe - CREASE.wool)} * lampas ); }`)
          .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ float nv = abs( dot( normalize( normal ), normalize( vViewPosition ) ) );
  float edge = 1.0 - ${f(WOOL_EDGE[0])} * ( 1.0 - smoothstep( ${f(WOOL_EDGE[1])}, ${f(WOOL_EDGE[2])}, nv ) );
  reflectedLight.directDiffuse *= edge; reflectedLight.indirectDiffuse *= edge;
}`);
      }
      // (last: the blocks above add their own lines after these two includes)
      const flows = name === 'wool' || name === 'linen';
      Object.assign(sh.uniforms, this.spinU, flows ? this.flowU : {});
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + (flows ? 'uniform vec3 uFlow[ 8 ];\n' : '') + SPIN_GLSL)
        .replace('#include <skinnormal_vertex>', SPIN_SKIN_N).replace('#include <skinning_vertex>', SPIN_SKIN + (flows ? FLOW_VERT(name === 'wool') : ''));
    };
    // (each kind its own program: the same compile hook's source for all of them would let three.js share one)
    if (this.maps) m.customProgramCacheKey = () => 'hd-' + key;
    this.mats.set(key, m);
    return m;
  }

  private build(h: Hdm) {
    if (h.bones.join() !== BONES.join()) throw new Error('the mesh and the rig name different bones');
    let nV = 0, nI = 0;
    for (const p of h.pieces) { nV += p.geometry.attributes.position.count; nI += p.geometry.index!.count; }
    this.count = nV;
    this.index = new Uint32Array(nI); this.groups = new Float32Array(nV);
    this.pos = new Float32Array(nV * 3); this.nor = new Float32Array(nV * 3);
    this.skin = new Uint8Array(nV * 4); this.wt = new Float32Array(nV * 4);
    let v = 0, o = 0;
    for (const p of h.pieces) {
      this.starts.push(v);
      const g = p.geometry, n = g.attributes.position.count, src = g.index!.array;
      for (let i = 0; i < src.length; i++) this.index[o++] = src[i] + v;
      this.pos.set(g.attributes.position.array as Float32Array, v * 3);
      const nn = g.attributes.normal.array as Int16Array;
      for (let i = 0; i < n * 3; i++) this.nor[v * 3 + i] = nn[i] / 32767;
      this.skin.set(g.attributes.skinIndex.array as Uint8Array, v * 4);
      const w = g.attributes.skinWeight.array as Uint8Array;
      for (let i = 0; i < n * 4; i++) this.wt[v * 4 + i] = w[i] / 255;
      const mem = p.member ?? new Uint8Array(n * 2);
      for (let i = 0; i < n; i++) this.groups[v + i] = mem[i * 2] > 127 ? GROUP_ID.arms : mem[i * 2 + 1] > 127 ? GROUP_ID.legs : GROUP_ID.core;
      // (the head's pieces count as partly picked in either highlight, so the face is dimmed only part way: kept in
      // full colour since batch 24, a pink face over the slate body drew the eye from the picked limbs, round 23)
      g.setAttribute('aMember', new T.BufferAttribute(HEAD_PIECES.has(p.name) ? new Uint8Array(n * 2).fill(HEAD_PICKED) : mem, 2, true));
      if (p.fixes) {
        g.morphAttributes.position = p.fixes.targets.map(t => new T.BufferAttribute(t.moves, 3));
        g.morphTargetsRelative = true;
      }
      const mesh = new T.SkinnedMesh(g, this.material(p.mat, p.name === 'head' || p.name === 'facehair'));
      if (p.fixes) this.fixes.push({ mesh, blend: new PoseFix(p.fixes), leg: p.fixes.driver === 'leg', moves: p.fixes.targets.map(t => t.moves),
        start: v, n, w: p.fixes.targets.map(() => 0) });
      mesh.name = p.name;
      // (the pupil's own small dome too, with textures: the iris's shader draws the pupil through the cornea, IRIS)
      mesh.visible = !(this.maps && p.name === 'pupil');
      mesh.bind(this.skeleton, new T.Matrix4());
      mesh.frustumCulled = false;
      // Drawn once a frame, in the pass that puts the dancer over his afterimages (src/main.ts, layer 1): the first
      // pass would only be covered by it. His shadow comes from a lighter stand-in in the first pass (below).
      mesh.layers.set(1);
      this.root.add(mesh);
      this.meshes.push(mesh);
      v += n;
    }
    this.starts.push(v);
    // The soles' bottoms, for the rig's floor rule (rig.ts ground): the points within 8 mm of each sole's lowest.
    for (const [side, name] of [[0, 'soleR'], [1, 'soleL']] as const) {
      const k = this.meshes.findIndex(m => m.name === name);
      if (k < 0) continue;
      const a = this.starts[k], b = this.starts[k + 1];
      this.rig.soleAt(side, this.pos, this.skin, this.wt, a, b);
    }
    // The hands' own points, for the rig's rule on hands shading the eyes (rig.ts BROW_HAND).
    for (const [side, name] of [[0, 'handR'], [1, 'handL']] as const) {
      const k = this.meshes.findIndex(m => m.name === name);
      if (k < 0) continue;
      const a = this.starts[k], b = this.starts[k + 1], step = Math.max(1, Math.floor((b - a) / 200)), pts: number[] = [];
      for (let i = a; i < b; i += step) pts.push(this.pos[3 * i], this.pos[3 * i + 1], this.pos[3 * i + 2]);
      this.rig.handAt(side, new Float32Array(pts));
    }
    // The sun's shadow: the same body merged on a 4.5 cm grid (see merge), skinned to the same bones, that casts the
    // shadow and draws nothing itself.
    const m = this.merge(0.045), gs = new T.BufferGeometry(), k = m.list.length;
    const sp = new Float32Array(k * 3), si = new Uint8Array(k * 4), sw = new Float32Array(k * 4);
    m.list.forEach((i, j) => { sp.set(this.pos.subarray(i * 3, i * 3 + 3), j * 3); si.set(this.skin.subarray(i * 4, i * 4 + 4), j * 4);
      sw.set(this.wt.subarray(i * 4, i * 4 + 4), j * 4); });
    gs.setAttribute('position', new T.BufferAttribute(sp, 3));
    gs.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    gs.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    gs.setIndex(new T.BufferAttribute(m.index, 1));
    const caster = new T.SkinnedMesh(gs, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    caster.name = 'shadow';
    caster.bind(this.skeleton, new T.Matrix4());
    caster.frustumCulled = false;
    caster.castShadow = true;
    caster.layers.set(1);
    this.root.add(caster);
    // The shade under each boot (see shadeFeet): a soft oval, darkest in the middle, lying on the floor.
    const blot = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const r2 = ((x - 31.5) / 31.5) ** 2 + ((y - 31.5) / 31.5) ** 2, v = r2 >= 1 ? 0 : 0.5 * (1 - r2) ** 1.5 + 0.5 * Math.min(1, 1.6 * Math.max(0, 1 - r2 / 0.45));
      blot.fill(Math.round(255 * v), (y * 64 + x) * 4, (y * 64 + x) * 4 + 4);
    }
    const blotTex = new T.DataTexture(blot, 64, 64);
    blotTex.needsUpdate = true;
    for (let i = 0; i < 2; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x000000, alphaMap: blotTex, transparent: true,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.name = 'shade';
      m.frustumCulled = false;
      m.visible = false;
      this.root.add(m);
      this.shades.push(m);
    }
    // The eyes' catch lights (see glint).
    for (let i = 0; i < 2; i++) {
      const g = new T.Mesh(new T.CircleGeometry(GLINT.r * HEAD_K, 14), new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, depthWrite: false,
        toneMapped: false }));
      g.name = 'glint';
      g.layers.set(1);
      g.frustumCulled = false;
      g.matrixAutoUpdate = false;
      g.renderOrder = 2;
      this.root.add(g);
      this.glints.push(g);
    }
    // The bones carry him; the root and the skinned pieces themselves never move, so three need not work them out again.
    this.root.updateMatrixWorld(true);
    this.root.matrixAutoUpdate = false;
    for (const o of [...this.meshes, caster]) o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false;
  }

  private glints: T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>[] = [];
  private shades: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];

  /** The shade under each boot, for the pose put on last (apply): under the part of the sole nearest the floor, as
   *  long as that part, darkest with the sole on the floor and gone by SHADE.h[0] over it. */
  shadeFeet() {
    for (let i = 0; i < 2; i++) {
      const m = this.shades[i];
      this.rig.contact(i as 0 | 1, SC);
      const u = Math.min(1, Math.max(0, (SC.h - SHADE.h[0]) / (SHADE.h[1] - SHADE.h[0]))), k = u * u * (3 - 2 * u);
      m.visible = k > 0.01;
      if (!m.visible) continue;
      m.material.opacity = SHADE.alpha * k;
      m.position.set(SC.x, SHADE.y, SC.z);
      m.quaternion.setFromAxisAngle(SY, Math.atan2(-SC.dx, -SC.dz)).multiply(SQX);
      m.scale.set(SHADE.w, Math.min(SHADE.len[1], Math.max(SHADE.len[0], SC.len)), 1);
    }
  }

  /** The catch light in each eye: the bright sky in front of him mirrored on the cornea, a small white disc where the
   *  camera would see it (where the cornea faces half way between the way to the camera and up), shown only while it
   *  lies over the iris and hidden by the lids like the eye itself. Call once the pose and the camera are set. */
  glint(cam: T.Camera) {
    for (let i = 0; i < 2; i++) {
      const g = this.glints[i];
      this.rig.eye(i, GC, GG);
      GV.subVectors(cam.position, GC).normalize();
      GN.copy(GV).addScaledVector(GUP, GLINT.up).addScaledVector(GR.setFromMatrixColumn(cam.matrixWorld, 0), GLINT.side).normalize();
      GP.copy(GC).addScaledVector(GG, GLINT.ahead * HEAD_K).addScaledVector(GN, GLINT.cornea * HEAD_K);
      GL.subVectors(GP, GC);
      GL.addScaledVector(GG, -GL.dot(GG));
      const u = Math.min(1, Math.max(0, (GL.length() / (GLINT.iris * HEAD_K) - GLINT.edge[0]) / (GLINT.edge[1] - GLINT.edge[0])));
      const k = GN.dot(GG) > 0.2 ? 1 - u * u * (3 - 2 * u) : 0;
      g.visible = k > 0.01;
      if (!g.visible) continue;
      g.material.opacity = GLINT.alpha * k;
      GQ.setFromUnitVectors(GZ, GV);
      g.matrix.compose(GP, GQ, GS);
      g.matrixWorldNeedsUpdate = true;
    }
  }

  /** The loose cloth's swing for pose P (FLOW): at t of the way from joint a to joint b of a limb. */
  private flow(out: T.Vector3, a: T.Vector3, b: T.Vector3, t: number, k: number, a0?: T.Vector3, b0?: T.Vector3) {
    out.set(0, 0, 0);
    if (a0 && b0) out.addScaledVector(a0, 1 - t).addScaledVector(b0, t).addScaledVector(a, t - 1).addScaledVector(b, -t).multiplyScalar(FLOW.lag / LAG);
    out.y -= FLOW.sag;
    FD.subVectors(b, a).normalize();
    out.addScaledVector(FD, -out.dot(FD));
    const m = out.length();
    if (m > 1e-6) out.multiplyScalar(k * FLOW.max * Math.tanh(m / FLOW.max) / m);
  }

  /** Put the dancer in pose P; lag is the pose a moment before (rig.ts LAG), for the swing of the sash and the loose cloth. */
  apply(P: Pose, lag?: Pose) {
    const fl = this.flowU.uFlow.value;
    for (let i = 0; i < 2; i++) {
      const s = P.side[i], b = lag?.side[i];
      this.flow(fl[2 * i], s.hip, s.kn, 0.65, 1, b?.hip, b?.kn);
      this.flow(fl[2 * i + 1], s.kn, s.an, 0.12, 1, b?.kn, b?.an);
      this.flow(fl[2 * i + 4], s.sh, s.el, 0.9, FLOW.arm, b?.sh, b?.el);
      this.flow(fl[2 * i + 5], s.el, s.ha, 0.45, FLOW.arm, b?.el, b?.ha);
    }
    this.rig.thighHang.copy(fl[2]);
    this.rig.update(P, lag);
    const m = this.rig.mats;
    for (let i = 0; i < this.bones.length; i++) this.bones[i].matrixWorld.fromArray(m, i * 16);
    const eu = this.eyeU;
    for (let i = 0; i < 2; i++) this.rig.eye(i, eu.uEyeO.value[i], GG);
    eu.uHeadInv.value.setFromMatrix4(EM.makeRotationFromQuaternion(this.rig.headTurn(EQ).invert())).multiplyScalar(1 / HEAD_K);
    this.spinU.uSpin.value.fromArray(this.rig.spin);
    for (const f of this.fixes) {
      for (const side of [0, 1]) {
        if (f.leg) f.blend.shares(side, this.rig.legDir(side, FIXDIR), f.w, this.rig.legTwist(side));
        else f.blend.shares(side, this.rig.armDir(side, FIXDIR), f.w, this.rig.armTwist(side));
      }
      const inf = f.mesh.morphTargetInfluences!;
      for (let k = 0; k < f.w.length; k++) inf[k] = f.w[k];
    }
  }

  setHighlight(g: Group | null) { this.hiU.uHi.value = g ? GROUP_ID[g] : 0; }

  /** Let the eyes turn toward p (a live point, the camera's position) while it is in front of him (rig.ts GAZE). */
  lookAt(p: T.Vector3 | null) { this.rig.gazeAt = p; }

  /** Light and reflections from the surroundings (the setting's far view). The eyes take less of it: a full mirror
   *  of the sky at a glancing angle turns brown irises blue-grey (the catch lights keep them wet). */
  setEnv(tex: T.Texture, intensity: number) {
    for (const m of this.mats.values()) {
      m.envMap = tex; m.envMapIntensity = intensity * (m.name === 'eye' ? EYE_ENV : 1); m.needsUpdate = true;
    }
  }

  /** The shape as it is now, skinned on the processor. */
  bake(pos: Float32Array, nor: Float32Array) { this.skinTo(null, pos, nor); }

  /** Skin the vertices in `list` (all of them when it is null) into pos and nor, one after another. */
  private skinTo(list: Uint32Array | null, pos: Float32Array, nor: Float32Array) {
    const M = this.rig.mats, P = this.pos, N = this.nor, S = this.skin, W = this.wt, n = list ? list.length : this.count;
    for (let j = 0; j < n; j++) {
      const i = list ? list[j] : j, i3 = i * 3, i4 = i * 4, o = j * 3;
      let x = P[i3], y = P[i3 + 1], z = P[i3 + 2];
      const nx = N[i3], ny = N[i3 + 1], nz = N[i3 + 2], f = this.fixes.find(f => i >= f.start && i < f.start + f.n);
      if (f) {
        const l = (i - f.start) * 3;
        for (let k = 0; k < f.w.length; k++) if (f.w[k] > 0) { x += f.w[k] * f.moves[k][l]; y += f.w[k] * f.moves[k][l + 1]; z += f.w[k] * f.moves[k][l + 2]; }
      }
      let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
      for (let k = 0; k < 4; k++) {
        const w = W[i4 + k];
        if (w === 0) continue;
        const b = S[i4 + k], e = b * 16;
        let vx = x, vy = y, vz = z, mx = nx, my = ny, mz = nz;
        const side = b === UPPER[0] ? 0 : b === UPPER[1] ? 1 : -1;
        if (side >= 0 && this.rig.spin[side] !== 0) {
          // (as the shader's spinPos and spinDir: the part of the arm's spin that does not reach this point undone)
          const ln = ARM_LINE[side], a = ln.a, dx = x - ln.p.x, dy = y - ln.p.y, dz = z - ln.p.z;
          const along = dx * a.x + dy * a.y + dz * a.z;
          const rad = Math.hypot(dx - along * a.x, dy - along * a.y, dz - along * a.z);
          const reach = smooth(SPIN.t[0], SPIN.t[1], along / ln.len) * (1 - smooth(SPIN.r[0], SPIN.r[1], rad));
          const ang = -(1 - reach) * this.rig.spin[side];
          if (ang !== 0) {
            const c = Math.cos(ang), sn = Math.sin(ang);
            turnAbout(a, c, sn, dx, dy, dz); vx = ln.p.x + SV[0]; vy = ln.p.y + SV[1]; vz = ln.p.z + SV[2];
            turnAbout(a, c, sn, nx, ny, nz); mx = SV[0]; my = SV[1]; mz = SV[2];
          }
        }
        px += w * (M[e] * vx + M[e + 4] * vy + M[e + 8] * vz + M[e + 12]);
        py += w * (M[e + 1] * vx + M[e + 5] * vy + M[e + 9] * vz + M[e + 13]);
        pz += w * (M[e + 2] * vx + M[e + 6] * vy + M[e + 10] * vz + M[e + 14]);
        qx += w * (M[e] * mx + M[e + 4] * my + M[e + 8] * mz);
        qy += w * (M[e + 1] * mx + M[e + 5] * my + M[e + 9] * mz);
        qz += w * (M[e + 2] * mx + M[e + 6] * my + M[e + 10] * mz);
      }
      pos[o] = px; pos[o + 1] = py; pos[o + 2] = pz;
      nor[o] = qx; nor[o + 1] = qy; nor[o + 2] = qz;
    }
  }

  /** The body made lighter: the vertices merged on a grid `cell` metres wide, each piece and each bone on its own so
   *  nothing fuses across a joint, every merged point being the original vertex nearest the middle of its group, so it
   *  keeps that vertex's skin. list: the vertex each merged point stands on; index: the triangles over the points. */
  private merge(cell: number) {
    const P = this.pos, S = this.skin, W = this.wt, n = this.count, of = (x: number) => Math.floor(x / cell) + 128;
    const at = new Int32Array(n), ids = new Map<number, number>(), sum: number[] = [];
    for (let piece = 0, i = 0; i < n; i++) {
      while (i >= this.starts[piece + 1]) piece++;
      let bone = 0, most = -1;
      for (let k = 0; k < 4; k++) if (W[i * 4 + k] > most) { most = W[i * 4 + k]; bone = S[i * 4 + k]; }
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const key = (((piece * 64 + bone) * 256 + of(x)) * 256 + of(y)) * 256 + of(z);
      let c = ids.get(key);
      if (c === undefined) { c = ids.size; ids.set(key, c); sum.push(0, 0, 0, 0); }
      at[i] = c; sum[c * 4] += x; sum[c * 4 + 1] += y; sum[c * 4 + 2] += z; sum[c * 4 + 3]++;
    }
    const nc = ids.size, list = new Uint32Array(nc), near = new Float32Array(nc).fill(Infinity);
    for (let i = 0; i < n; i++) {
      const c = at[i], m = sum[c * 4 + 3];
      const d = (P[i * 3] - sum[c * 4] / m) ** 2 + (P[i * 3 + 1] - sum[c * 4 + 1] / m) ** 2 + (P[i * 3 + 2] - sum[c * 4 + 2] / m) ** 2;
      if (d < near[c]) { near[c] = d; list[c] = i; }
    }
    // Each triangle joins the groups of its corners; one that has shrunk to a line or a point goes, and so does a second
    // copy of the same three (two sides of a thin piece fold into one sheet).
    const tri: number[] = [], had = new Set<number>(), I = this.index;
    for (let t = 0; t < I.length; t += 3) {
      const a = at[I[t]], b = at[I[t + 1]], c = at[I[t + 2]];
      if (a === b || b === c || a === c) continue;
      const lo = Math.min(a, b, c), hi = Math.max(a, b, c), mid = a + b + c - lo - hi, key = (lo * 131072 + mid) * 131072 + hi;
      if (had.has(key)) continue;
      had.add(key); tri.push(a, b, c);
    }
    return { list, index: new Uint32Array(tri) };
  }

  /** A lighter body for the afterimages, which show an outline and a glow, not stitches (see merge): freezing a pose
   *  costs a small part of the full body's work, and each afterimage draws a small part of its triangles. */
  lite(cell: number): GhostSource {
    const { list, index } = this.merge(cell), groups = new Float32Array(list.length);
    list.forEach((i, j) => { groups[j] = this.groups[i]; });
    const self = this;
    return { count: list.length, index, groups, bake(pos, nor) { self.skinTo(list, pos, nor); } };
  }
}

export { BONES, LAG };
