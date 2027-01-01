// Dépannage Poids Lourds : l'arrimage par les roues. Une sangle par roue, posée sur la bande de roulement et clipsée au plancher devant et derrière le pneu.
// Les roues ne bougent plus ; la caisse, elle, continue de travailler sur ses suspensions, comme en vrai.
import { clamp } from './phys.js';
const mou = (k, c, dt) => 1 / (dt * (c + dt * k)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* Une roue tenue sur un plancher : bloquée en long et en large, et le débattement vers le haut limité. l : où elle est posée, dans le plancher. */
export class SangleRoue {
  constructor(plan, v, r, l) { this.plan = plan; this.A = plan.A; this.B = v; this.r = r; this.l = l; this.f = [0, 0, 0]; this.F = 0; this.rg = [null, null, null]; }
  prepare(dt) {
    const { plan: P, A, B, r, l, f } = this, n = (B.roues || B.coins).length, p = this.p = A.point(P.local(l[0], 0, l[2])), q = this.q = B.point([r.x, r.y - r.R, r.z]), e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], h = B.point([r.x, 0, r.z]), haut = dot([h[0] - p[0], h[1] - p[1], h[2] - p[2]], P.Y) - .045; this.libre = A.hors;
    [P.X, P.Z, P.Y].forEach((d, i) => { const C = i < 2 ? clamp(dot(e, d), -.2, .2) : haut, K = B.K(q, d) + (A.hors ? 0 : A.K(p, d)), k = B.m * (i < 2 ? 4200 : 2600) / n, c = 1.5 * Math.sqrt(k / K), g = mou(k, c, dt); if (i === 2 && C <= 0) { f[2] = 0; this.rg[2] = null; return; } this.rg[i] = { d, g, b: dt * k * g * C, K: 1 / (K + g), pv: P.vit(p, d) }; if (f[i]) { B.pousse(q, d, -f[i]); if (!A.hors) A.pousse(p, d, f[i]); } });
  }
  resous() {
    const { A, B, p, q, f, rg } = this; for (let i = 0; i < 3; i++) { const o = rg[i]; if (!o) continue; const fixe = A.hors, x = (B.vit(q, o.d) - (fixe ? 0 : A.vit(p, o.d)) - o.pv + o.b - o.g * f[i]) * o.K, n = i === 2 ? Math.max(0, f[2] + x) : f[i] + x, d = n - f[i]; if (!d) continue; f[i] = n; B.pousse(q, o.d, -d); if (!fixe) A.pousse(p, o.d, d); }
  }
  apres(dt) { this.F += (Math.hypot(this.f[0], this.f[1], this.f[2]) / dt - this.F) * .05; }
}
/* Sur quel plancher chaque roue est posée. Le véhicule d'un ami est mené par son ordinateur : on regarde où il est. */
const sousRoue = (v, r, plans) => { if (r.plan && !v.loin) return plans.includes(r.plan) ? r.plan : null; if (!v.loin) return null; const w = v.point([r.x, 0, r.z]); for (const p of plans) { if (p.on === false) continue; const [x, y, z] = p.dans(w); if (Math.abs(y) < .2 && x > p.r[0] && x < p.r[1] && z > p.r[2] && z < p.r[3]) return p; } return null; };
/* un réservoir n'a pas de roues : ses quatre coins doivent être posés */
const sousCoin = (v, r, plans) => { const w = v.point([r.x, 0, r.z]); for (const p of plans) { if (!p || p.on === false) continue; p.calc(); const [x, y, z] = p.dans(w); if (Math.abs(y) < .22 && x > p.r[0] - .16 && x < p.r[1] + .16 && z > p.r[2] - .12 && z < p.r[3] + .12) return p; } return null; };
/* posé de travers ou trop au bord : de combien le décaler */
export function decale(v, plans) { for (const p of plans) { if (!p || p.on === false) continue; p.calc(); const q = v.coins.map(r => p.dans(v.point([r.x, 0, r.z]))); if (q.some(c => c[1] < -.3 || c[1] > .5) && !q.some(c => Math.abs(c[1]) < .22)) continue; const m = [0, 2].map((i, k) => { const a = Math.max(0, p.r[k * 2] - Math.min(...q.map(c => c[i]))), b = Math.max(0, Math.max(...q.map(c => c[i])) - p.r[k * 2 + 1]); return a > .02 && b > .02 ? NaN : a - b; }); if (m.some(x => Math.abs(x) > 3)) continue; if (m.some(isNaN)) return 'Il est de travers : tourne-le dans l\'axe du plancher.'; const o = [], cm = x => Math.ceil(Math.abs(x) * 10 + .4) * 10 + ' cm '; if (Math.abs(m[0]) > .1) o.push(cm(m[0]) + (m[0] > 0 ? 'à droite' : 'à gauche')); if (Math.abs(m[1]) > .1) o.push(cm(m[1]) + (m[1] > 0 ? 'vers l\'arrière' : 'vers la cabine')); if (o.length) return 'Il dépasse du plancher : reprends-le et décale-le de ' + o.join(' et ') + '.'; } return ''; }
export const surPlans = (v, plans) => v.coins ? v.coins.every(r => sousCoin(v, r, plans)) : !!v.roues?.length && v.roues.every(r => sousRoue(v, r, plans));
/* A : le plateau ou la remorque ; plans : là où l'on peut poser une roue */
export function poserSangles(A, v, plans) {
  oterSangles(A); if (v.loin) for (const p of plans) p.calc(); A.sangles = (v.roues || v.coins).map(r => { const p = (v.coins ? sousCoin : sousRoue)(v, r, plans) || plans[0], w = v.point([r.x, v.loin ? 0 : r.y - r.R, r.z]), l = p.dans(w); return new SangleRoue(p, v, r, [l[0], 0, l[2]]); }); if (v.loin) { const p = A.sangles[0].plan, l = relatif(A, v); A.colle = { plan: p, l: [...tourne({ x: -Math.sin(p.a / 2), y: 0, z: 0, w: Math.cos(p.a / 2) }, [0, 1, 2].map(i => l[i] - p.o[i])), ...(q => [q.x, q.y, q.z, q.w])(qm({ x: -Math.sin(p.a / 2), y: 0, z: 0, w: Math.cos(p.a / 2) }, { x: l[3], y: l[4], z: l[5], w: l[6] }))] }; } else A.monde.liens.push(...A.sangles); A.porte = v; v.arrime = A; if (v.loin) lester(A, v);
}
export function oterSangles(A) { const L = A.monde.liens; for (const s of A.sangles || []) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } A.sangles = []; const v = A.porte; if (v) { if (v.arrime === A) v.arrime = null; if (A.colle) { A.colle = null; lester(A, null); } } A.porte = null; }
/* la voiture d'un ami ne pèse pas sur nos ressorts : on ajoute son poids à la remorque */
function lester(A, v) { if (!v) { if (A.nu) { A.masse(A.nu.m, A.nu.com, A.nu.I); A.nu = null; A.lest = null; A.equilibre?.(); } return; } A.nu ||= { m: A.m, com: A.com, I: A.I }; const c = A.local(v.c), m = A.nu.m + v.m; A.lest = { m: v.m, c }; A.masse(m, [0, 1, 2].map(i => (A.nu.com[i] * A.nu.m + c[i] * v.m) / m), [A.nu.I[0] + v.I[0] + v.m * 1.2, A.nu.I[1] + v.I[1] + v.m * 1.2, A.nu.I[2] + v.I[2]]); }
/* place d'un corps vue d'un autre, et retour */
const qm = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
const tourne = (q, v) => { const { x, y, z, w } = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const relatif = (A, v) => { const p = A.local(v.p), a = A.q, q = qm({ x: -a.x, y: -a.y, z: -a.z, w: a.w }, v.q); return [...p, q.x, q.y, q.z, q.w]; };
export const compose = (P, l) => { const d = tourne(P.q, l), q = qm(P.q, { x: l[3], y: l[4], z: l[5], w: l[6] }); return { p: [P.p[0] + d[0], P.p[1] + d[1], P.p[2] + d[2]], q }; };
/* les planchers d'un plateau, d'une semi ou d'un porte-voiture ; et la place devant et derrière une roue posée dessus, dans le sens du véhicule */
export const planchers = A => A.auto || !A.col_ ? [A.pont || A.plan] : [A.pont, A.col_, A.pente];
export function surQuoi(A, v, r) { const P = planchers(A), w = v.point([r.x, 0, r.z]), u = v.point([r.x, 0, r.z - .2]); for (const p of P) { if (!p) continue; p.calc(); const a = p.dans(w), b = p.dans(u); if (Math.abs(a[1]) > .3 || a[2] < p.r[2] || a[2] > p.r[3]) continue; const m = a[2] - p.r[2], n = p.r[3] - a[2]; return b[2] < a[2] ? [m, n] : [n, m]; } return [9, 9]; }
/* où est la voiture de l'ami, vue du porteur : elle suit le plancher quand il bascule ou qu'il glisse */
export const placeColle = A => { const { plan: p, l } = A.colle, P = compose({ p: p.o, q: { x: Math.sin(p.a / 2), y: 0, z: 0, w: Math.cos(p.a / 2) } }, l); return [...P.p, P.q.x, P.q.y, P.q.z, P.q.w]; };
