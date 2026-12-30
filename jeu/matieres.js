// Dépannage Poids Lourds : chargement des matières photo (sols, ciels, écorces, feuillages). Tout vient du dossier « m ».
import * as THREE from './three.module.min.js';
import { U as OL } from './ombre.js';
const B = new URL('./m/', import.meta.url).href;
export const SOLS = ['herbe', 'pre', 'boue', 'gravier', 'route', 'fissure', 'beton', 'neige'];
export const P = { sols: null, normes: null, ciels: {}, infos: {}, aniso: 8 };
const lu = new Map();
export const octets = async n => { for (let k = 0; ; k++) try { const r = await fetch(B + n); if (!r.ok) throw Error(n + ' : ' + r.status); return await r.arrayBuffer(); } catch (e) { if (k > 2) throw Error('Fichier manquant : m/' + n); await new Promise(f => setTimeout(f, 400 * (k + 1))); } };
export const image = async (n, t) => { const b = new Blob([await octets(n)]), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (t) Object.assign(o, { resizeWidth: t, resizeHeight: t, resizeQuality: 'high' }); return createImageBitmap(b, o); };
/* Une texture ordinaire. L'image est déjà à l'endroit pour la carte graphique : v = 0 en haut. */
export async function texture(n, { srgb = false, rep = false, mip = true, t = 0, an = 8 } = {}) { const k = n + srgb + rep + t; if (lu.has(k)) return lu.get(k); const p = (async () => { const x = new THREE.Texture(await image(n, t)); x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) x.wrapS = x.wrapT = THREE.RepeatWrapping; x.generateMipmaps = mip; x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.anisotropy = mip ? an : 1; x.needsUpdate = true; return x; })(); lu.set(k, p); return p; }
const pixels = (i, t) => { const c = new OffscreenCanvas(t, t), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, t, t); i.close?.(); return g.getImageData(0, 0, t, t).data; };
const pile = (d, t, n, srgb, an) => { const x = new THREE.DataArrayTexture(d, t, t, n); x.format = THREE.RGBAFormat; x.type = THREE.UnsignedByteType; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = an; x.needsUpdate = true; x.onUpdate = () => { x.image.data = null; x.onUpdate = null; }; return x; };
/* Les sols : couleur et hauteur dans une pile, relief et rugosité dans l'autre. */
export async function charger(Q, avance = () => { }) {
  const t = [512, 1024, 2048][Q], n = SOLS.length, a = new Uint8Array(t * t * 4 * n), b = new Uint8Array(t * t * 4 * n); let fait = 0;
  P.infos = JSON.parse(new TextDecoder().decode(await octets('ciels.json')));
  const un = async i => { const s = 's_' + SOLS[i], [c, q, h] = await Promise.all(['_c', '_n', '_h'].map(x => image(s + x + '.jpg', Q === 2 ? 0 : t))), o = t * t * 4 * i, H = pixels(h, t), A = pixels(c, t); for (let k = 3; k < A.length; k += 4) A[k] = H[k - 3]; a.set(A, o); b.set(pixels(q, t), o); avance(++fait / n); };
  for (let i = 0; i < n; i += 2) await Promise.all([un(i), i + 1 < n && un(i + 1)]);
  P.sols = pile(a, t, n, true, [2, 8, 16][Q]); P.normes = pile(b, t, n, false, [2, 4, 8][Q]);
}
/* Le ciel photo, chargé quand on en a besoin. */
export async function ciel(k, Q) { if (!P.ciels[k]) { for (const o in P.ciels) { P.ciels[o].dispose(); delete P.ciels[o]; lu.clear(); } const x = await texture(`ciel_${k}${Q === 2 ? '' : '_4k'}.jpg`, { mip: false }); x.wrapS = THREE.RepeatWrapping; P.ciels[k] = x; } return P.ciels[k]; }

/* La brume prend la couleur du ciel dans la direction regardée. */
OL.tHz = { value: null }; OL.hzA = { value: new THREE.Vector2(0, 0) };
const C = THREE.ShaderChunk; C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFD;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFD=mvPosition.xyz*mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFD;uniform sampler2D tHz;uniform vec2 hzA;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n#endif';
C.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
#else
float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
#endif
vec3 fogC=hzA.y>.5?textureLod(tHz,vec2((atan(vFD.x,-vFD.z)-hzA.x)*.15915494,.5),0.).rgb*fogColor:fogColor;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,fogFactor);
#endif`;
export function horizon(k) { const h = P.infos[k].hz, n = h.length, d = new Uint16Array(n * 4), f = THREE.DataUtils.toHalfFloat, u0 = Math.round(P.infos[k].u * n), L = h.map((_, i) => { const s = [0, 0, 0]; for (let j = -3; j <= 3; j++) for (let c = 0; c < 3; c++) s[c] += Math.min(h[(i + j + n) % n][c], 4) / 7; return s; }); for (let i = 0; i < n; i++) { const c = L[(i + u0 + n) % n]; for (let j = 0; j < 3; j++) d[i * 4 + j] = f(c[j]); d[i * 4 + 3] = f(1); } const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; OL.tHz.value?.dispose(); OL.tHz.value = t; return L.reduce((a, c) => a.map((x, i) => x + c[i] / n), [0, 0, 0]); }
