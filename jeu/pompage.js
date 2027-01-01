// Dépannage Poids Lourds : vider une citerne. Deux tuyaux partent de la pompe du fourgon d'assistance, l'un vers la citerne, l'autre vers le réservoir pliable.
import * as THREE from './three.module.min.js';
import { hauteur } from './monde.js';
import { toile, salir, Atelier, std } from './modeles.js';
import { sortie } from './citerne.js';
import { VANNE } from './reservoir.js';
const V3 = THREE.Vector3, PI = Math.PI;
/* les deux bouches de la pompe et son pupitre, à l'arrière du fourgon ; longueur d'un tuyau */
export const BOUCHES = { asp: [-.60, 1.03, 2.34], ref: [-.26, 1.03, 2.34] }, LONG = 20;
export const NOMT = { asp: 'tuyau d\'aspiration', ref: 'tuyau de remplissage' };
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), d2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/* le fourgon qui sert cette citerne : le plus proche, portes ouvertes ou non */
export const fourgonDe = (v, l, max = LONG + 4) => { let r = null, m = max; const s = sortie(v); for (const d of l) { if (!d.f.assistance || d.arrime) continue; const e = d2(d.point(BOUCHES.asp), s); if (e < m) { m = e; r = d; } } return r; };
let MT = null; const mats = () => MT ||= (() => { const spire = c => toile(32, 64, (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#0b0c0d'); a.addColorStop(.35, c); a.addColorStop(.6, c); a.addColorStop(1, '#0b0c0d'); g.fillStyle = a; g.fillRect(0, 0, w, h); }), m = c => { const t = spire(c); return salir(std(0xffffff, .55, .05, { map: t, bumpMap: t, bumpScale: 2.2 }), .3); }; return { asp: m('#3a2224'), ref: m('#26313f'), fer: std(0xaab1b5, .3, .9), rouge: std(0xc4161c, .45), bleu: std(0x1c5aa8, .45) }; })();
const N = 74, K = 11;
class Tuyau {
  constructor(scene, k) { const g = this.g = new THREE.BufferGeometry(), ix = [], n = (N + 1) * (K + 1); this.P = new Float32Array(n * 3); this.Q = new Float32Array(n * 3); this.U = new Float32Array(n * 2); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.U, 2)); g.setAttribute('haut', new THREE.BufferAttribute(new Float32Array(n).fill(.1), 1)); for (let j = 0; j < N; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, b = a + K + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(ix); this.m = new THREE.Mesh(g, mats()[k]); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m); this.bouts = [0, 1].map(() => { const A = new Atelier(); A.c('fer', .072, .10, 'z', 0, 0, .02, 26); A.c('fer', .082, .022, 'z', 0, 0, .065, 26); A.c(k === 'asp' ? 'rouge' : 'bleu', .066, .05, 'z', 0, 0, -.045, 24); for (const s of [-1, 1]) A.b('fer', .018, .024, .11, s * .088, 0, .03, .006); const b = A.fin(mats()); b.visible = false; scene.add(b); return b; }); this.cle = ''; }
  cache() { if (this.m.visible) { this.m.visible = false; for (const b of this.bouts) b.visible = false; this.cle = ''; } }
  /* a et b : les deux bouts ; u et w : dans quel sens le tuyau en sort ; cote : de quel côté il fait son coude */
  pose(a, u, b, w, cote, main) {
    const c = [...a, ...b].map(x => x.toFixed(2)).join(); this.m.visible = true; this.bouts[0].visible = true; this.bouts[1].visible = true; if (c === this.cle) return; this.cle = c; const A = new V3(...a), B = new V3(...b), pa = A.clone().addScaledVector(new V3(...u), .38), pb = B.clone().addScaledVector(new V3(...w), main ? .15 : .38), D = pb.clone().sub(pa); D.y = 0; const L = D.length() || 1e-3; D.divideScalar(L); const X = new V3(-D.z, 0, D.x), sol = (x, z) => hauteur(x, z) + .062, pts = [A, A.clone().addScaledVector(new V3(...u), .16)], mou = Math.min(1.5, Math.max(0, LONG - L) * .10) * Math.min(1, L / 3);
    pa.y = Math.max(sol(pa.x, pa.z) + .22, pa.y - .30); pts.push(pa); const n = Math.max(2, Math.min(9, Math.round(L / 1.5))); for (let i = 1; i <= n; i++) { const t = i / (n + 1), p = pa.clone().lerp(pb, t).addScaledVector(X, cote * mou * (Math.sin(t * PI) + .25 * Math.sin(t * PI * 3))); p.y = sol(p.x, p.z); if (main && t > .55) p.y += (pb.y - p.y) * ((t - .55) / .45) ** 2.2; pts.push(p); } if (!main) { pb.y = Math.max(sol(pb.x, pb.z) + .10, Math.min(pb.y, sol(pb.x, pb.z) + .5)); pts.push(pb, B.clone().addScaledVector(new V3(...w), .16)); } pts.push(B);
    const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), q = C.getSpacedPoints(N), T = new V3(), H = new V3(0, 1, 0), S = new V3(), R = new V3(); let len = 0; const { P, Q, U } = this, r = .054; S.set(1, 0, 0);
    for (let j = 0; j <= N; j++) { T.copy(q[Math.min(N, j + 1)]).sub(q[Math.max(0, j - 1)]).normalize(); S.addScaledVector(T, -S.dot(T)); if (S.lengthSq() < .01) S.crossVectors(T, Math.abs(T.y) > .9 ? new V3(1, 0, 0) : H); S.normalize(); R.crossVectors(T, S); if (j) len += q[j].distanceTo(q[j - 1]); for (let i = 0; i <= K; i++) { const t = i / K * 2 * PI, x = Math.cos(t), y = Math.sin(t), o = (j * (K + 1) + i), nx = S.x * x + R.x * y, ny = S.y * x + R.y * y, nz = S.z * x + R.z * y; P[o * 3] = q[j].x + nx * r; P[o * 3 + 1] = q[j].y + ny * r; P[o * 3 + 2] = q[j].z + nz * r; Q[o * 3] = nx; Q[o * 3 + 1] = ny; Q[o * 3 + 2] = nz; U[o * 2] = i / K; U[o * 2 + 1] = len / .045; } }
    for (const k of ['position', 'normal', 'uv']) this.g.attributes[k].needsUpdate = true; const oriente = (o, p, d) => { o.position.copy(p); o.lookAt(p.clone().sub(new V3(...d))); }; oriente(this.bouts[0], A, u); oriente(this.bouts[1], B, w);
  }
}
/* ce qui se voit : les tuyaux branchés de chaque citerne, et celui qu'on a en main */
export class Pompage {
  constructor(scene) { this.scene = scene; this.l = new Map(); this.main = {}; }
  sens(d) { return [d.R[2], 0, d.R[8]]; }
  tuyaux(v) { let e = this.l.get(v); if (!e) this.l.set(v, e = { asp: new Tuyau(this.scene, 'asp'), ref: new Tuyau(this.scene, 'ref') }); return e; }
  /* citernes ; fourgons ; le réservoir d'une citerne ; p : où est l'oreille. Renvoie la distance de la pompe qui tourne la plus proche */
  maj(citernes, fourgons, sacDe, p) {
    let d = 1e9; for (const v of citernes) { const a = v.asp || v.ref || v.pompe, f = a && fourgonDe(v, fourgons); if (!a || !f) { const e = this.l.get(v); if (e) { e.asp.cache(); e.ref.cache(); } continue; } const e = this.tuyaux(v), s = sacDe(v), u = this.sens(f); if (v.asp) { const q = sortie(v); e.asp.pose(f.point(BOUCHES.asp), u, q, [v.R[2], v.R[5], v.R[8]], -1); } else e.asp.cache(); if (v.ref && s?.deplie) e.ref.pose(f.point(BOUCHES.ref), u, s.point(VANNE), [s.R[2], s.R[5], s.R[8]], 1); else e.ref.cache(); if (v.pompe) d = Math.min(d, d2(f.point(BOUCHES.asp), p)); }
    for (const [v, e] of this.l) if (!citernes.includes(v)) { e.asp.cache(); e.ref.cache(); } return d;
  }
  /* le tuyau qu'on tire à la main */
  tire(k, f, p, yaw) { for (const q of ['asp', 'ref']) if (q !== k) this.main[q]?.cache(); if (!k || !f) { if (k) this.main[k]?.cache(); return; } const t = this.main[k] ||= new Tuyau(this.scene, k), c = Math.cos(yaw), s = Math.sin(yaw), b = [p[0] + c * .26 - s * .42, p[1] + .12, p[2] - s * .26 - c * .42]; t.pose(f.point(BOUCHES[k]), this.sens(f), b, [s, -.35, c], k === 'asp' ? -1 : 1, true); }
}
export const trop = (f, k, p) => d3(f.point(BOUCHES[k]), p) > LONG;
