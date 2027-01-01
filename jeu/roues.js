// Dépannage Poids Lourds : les roues. Pneus sculptés, jantes percées, écrous et moyeux, fabriqués par outils/roues.py et outils/roues_tex.py. Propres tant que le camion est propre.
import * as THREE from './three.module.min.js';
import { boue } from './modeles.js';
import { LOIN } from './ombre.js';
import { octets, texture } from './matieres.js';
const PI = Math.PI, P = {}, T = {}; let loin = 17;
/* La jante : alu poli, ou une couleur de peinture. */
export const ALU = 0x1000000, ACIER = 0x9aa1a6;
export async function chargerRoues(Q) {
  loin = [6, 11, 17][Q];
  const t = Q === 2 ? 0 : [1024, 2048][Q], an = [2, 8, 16][Q], [js, b, ...x] = await Promise.all([octets('roues.json'), octets('roues.bin'), texture('c_roue_c.jpg', { srgb: true, rep: true, t, an }), texture('c_roue_n.jpg', { rep: true, t, an }), texture('c_roue_r.jpg', { rep: true, t: t && t / 2, an }), texture('c_tour_n.jpg', { rep: true, an }), texture('c_tour_r.jpg', { rep: true, an })]), j = JSON.parse(new TextDecoder().decode(js)); [T.c, T.n, T.r, T.tn, T.tr] = x;
  for (const p in j) { P[p] = {}; for (const m in j[p]) { const [n, k, a, q, u, i, c] = j[p][m], g = new THREE.BufferGeometry(), A = (N, l, e, z) => new THREE.BufferAttribute(new N(b, l, n * e), e, z); g.setAttribute('position', A(Float32Array, a, 3)); g.setAttribute('normal', A(Int8Array, q, 4, true)); g.setAttribute('uv', A(Float32Array, u, 2)); g.setAttribute('color', A(Uint8Array, c, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, i, k), 1)); P[p][m] = g; } }
}
const BRUIT = 'float hR(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nR(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hR(i),hR(i+vec3(1,0,0)),f.x),mix(hR(i+vec3(0,1,0)),hR(i+vec3(1,1,0)),f.x),f.y),mix(mix(hR(i+vec3(0,0,1)),hR(i+vec3(1,0,1)),f.x),mix(hR(i+vec3(0,1,1)),hR(i+vec3(1,1,1)),f.x),f.y),f.z);}';
/* La boue tourne avec la roue. Rien sous 45 % de saleté : un camion entretenu garde des roues nettes. */
function terre(m, gomme) {
  const uB = boue.u; m.vertexColors = true; m.onBeforeCompile = s => { s.uniforms.uSale = uB; LOIN(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSale;${BRUIT}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat ps=smoothstep(.45,1.1,uSale),sa=0.;if(ps>0.){${gomme ? 'float fl=step(.37,vMapUv.y),an=vMapUv.x*mix(1.2566,12.566,fl),ra=mix(.536,.30+(1.-vMapUv.y)*.376,fl);vec3 q=vec3(cos(an)*ra,sin(an)*ra,(1.-fl)*vMapUv.y*.9);' : 'float an=vNormalMapUv.x*.7854,ra=vNormalMapUv.y*.25;vec3 q=vec3(cos(an)*ra,sin(an)*ra,0.);'}float b=nR(q*9.)*.45+nR(q*37.)*.33+nR(q*131.)*.22+${gomme ? '.34*smoothstep(.40,.535,ra)-.10' : '.25*(1.-vColor.g)-.10'};sa=${gomme ? '.80' : '.66'}*ps*smoothstep(.62-.60*ps,1.12-.45*ps,b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.138,.102)*(.55+.45*vColor.g),sa);roughnessFactor=mix(roughnessFactor,.95,sa);}`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-sa;'); };
  m.customProgramCacheKey = () => 'roue' + gomme; return m;
}
export function matRoues(M) {
  const n = new THREE.Vector2(1, 1), n2 = n.clone().multiplyScalar(.4); M.pneu = terre(new THREE.MeshStandardMaterial({ map: T.c, normalMap: T.n, roughnessMap: T.r, roughness: 1, normalScale: n }), 1); M.jante = terre(new THREE.MeshStandardMaterial({ normalMap: T.tn, roughnessMap: T.tr }), 0); M.moyeu = terre(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .9, roughness: .50, normalMap: T.tn, roughnessMap: T.tr, normalScale: n2 }), 0); finition(M, ACIER); return M;
}
export function finition(M, c) {
  const a = c === ALU, g = c === ACIER, m = M.jante; if (!m) return; m.color.set(a ? 0xdcdfe1 : c); m.metalness = a ? 1 : g ? .62 : .04; m.roughness = a ? .26 : g ? .62 : .52; m.envMapIntensity = a ? 1.12 : 1; m.normalScale.setScalar(a ? 1 : .25);
}
const pose = (n, M, k) => { const G = new THREE.Group(); for (const m in P[n]) { const o = new THREE.Mesh(P[n][m], M[m]); o.castShadow = m !== 'moyeu'; o.receiveShadow = true; G.add(o); } G.scale.setScalar(k); return G; };
/* un pneu de camion tout nu, ou une roue complète, hors d'un véhicule ; axe en x */
export const roueNue = (M, tout) => { const G = new THREE.Group(); for (const m in P.pl_av) if (tout === 'jante' ? m !== 'pneu' : tout || m === 'pneu') { const o = new THREE.Mesh(P.pl_av[m], M[m]); o.castShadow = o.receiveShadow = true; G.add(o); } return G; };
/* Une roue par essieu et par côté, face visible dehors. De loin, un modèle plus simple prend le relais. */
export function roues(S, M, petite) {
  const t = petite ? 'ul' : 'pl', R = petite ? .354 : .536;
  return S.map(r => { const g = new THREE.Group(), spin = new THREE.Group(), L = new THREE.LOD(), n = `${t}_${r.dbl ? 'ar' : 'av'}`; L.addLevel(pose(n, M, r.R / R), 0); L.addLevel(pose(n + '_l', M, r.R / R), loin, .08); if (r.x > 0) L.rotation.y = PI; spin.add(L); g.add(spin); return { g, spin }; });
}
