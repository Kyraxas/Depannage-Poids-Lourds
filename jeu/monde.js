// Dépannage Poids Lourds : le terrain d'essai. Relief, route, dépôt, matières du sol et obstacles. Aucune image ici, seulement la physique.
import { RAPIER, Simulation, clamp, lerp, lisse } from './phys.js';
export const N = 1200, D = N / 2;
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y) => bruit(x, y) * .55 + bruit(x * 2.1 + 7, y * 2.1) * .28 + bruit(x * 4.3, y * 4.3 + 3) * .17;
export const alea = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* Les routes : la boucle du dépôt, la départementale par le village et la zone, une liaison, et la route de montagne */
const PTS = [[-130, 48], [-60, 48], [0, 48], [60, 48], [130, 48], [184, 30], [204, -30], [182, -100], [118, -146], [35, -138], [-40, -146], [-110, -168], [-178, -138], [-206, -60], [-184, 26]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function trace(P, boucle) { const l = [], n = P.length, m1 = boucle ? n : n - 1, at = k => boucle ? P[(k + n) % n] : P[clamp(k, 0, n - 1)]; for (let i = 0; i < m1; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => at(i + k)), L = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.round(L * 1.1); for (let k = 0; k < m; k++) l.push([cr(a[0], b[0], c[0], d[0], k / m), cr(a[1], b[1], c[1], d[1], k / m)]); } if (!boucle) l.push([...P[n - 1]]); let s = 0; const N1 = l.length; return l.map((p, i) => { const q = l[boucle ? (i + 1) % N1 : Math.min(i + 1, N1 - 1)], o = l[boucle ? (i - 1 + N1) % N1 : Math.max(i - 1, 0)], tx = q[0] - o[0], tz = q[1] - o[1], t = Math.hypot(tx, tz) || 1, r = { x: p[0], z: p[1], tx: tx / t, tz: tz / t, s }; s += Math.hypot(q[0] - p[0], q[1] - p[1]); return r; }); }
export const ROUTE = trace(PTS, true);
export const LROUTE = 4; // demi-largeur, accotement non compris
const profil = z => 9 * lisse(12, -150, z);
/* le grand relief, sans les bosses : montagne au nord, vallons ailleurs */
const relief = (x, z) => { const e = Math.max(Math.abs(x), Math.abs(z)); return profil(z) + 50 * lisse(-185, -500, z) * (.62 + .5 * bruit(x / 130 + 7, z / 130)) + 13 * (bruit(x / 170 + 11, z / 170 + 5) - .42) * lisse(165, 300, e); };
const pres = (x, z) => { let b = 1e9, q = ROUTE[0]; for (const r of ROUTE) { const d = (r.x - x) ** 2 + (r.z - z) ** 2; if (d < b) { b = d; q = r; } } return [q.x, q.z]; };
const DEP = [pres(-206, -60), [-240, -62], [-300, -60], [-360, -55], [-402, -44], [-420, -12], [-420, 34], [-420, 80], [-420, 125], [-408, 165], [-375, 193], [-326, 205], [-262, 205], [-150, 205], [0, 205], [100, 205], [200, 205], [262, 203], [314, 188], [340, 153], [345, 105], [345, 40], [345, -22], [337, -60], [308, -82], [262, -88], [226, -80], pres(196, -72)];
const LIA = [pres(150, 44), [153, 66], [160, 108], [169, 150], [172, 182], [172, 205]], MON = [pres(35, -138), [36, -170], [50, -215], [92, -246], [140, -254], [172, -264], [186, -292], [172, -320], [140, -331], [88, -334], [40, -342], [12, -358], [2, -386], [16, -413], [48, -424], [108, -426], [160, -429], [192, -441], [205, -469], [191, -497], [158, -508], [82, -509], [0, -492], [-80, -470], [-150, -430], [-215, -380], [-262, -310], [-290, -230], [-308, -150], [-317, -98], [-318, -59.4]];
export const ROUTES = [{ nom: 'Nationale', l: ROUTE, boucle: true }, { nom: 'Départementale', l: trace(DEP) }, { nom: 'Liaison', l: trace(LIA) }, { nom: 'Montagne', l: trace(MON) }];
/* hauteur de chaque route : le grand relief adouci, raccordé aux croisements */
for (const r of ROUTE) r.y = profil(r.z); ROUTES.forEach((R, i) => { if (!i) return; const l = R.l, n = l.length; let y = l.map(p => relief(p.x, p.z)); for (let k = 0; k < 3; k++) { const S = [0]; for (const v of y) S.push(S[S.length - 1] + v); y = y.map((_, j) => { const w = Math.min(46, j, n - 1 - j), a = j - w, b = j + w + 1; return (S[b] - S[a]) / (b - a); }); } l.forEach((p, j) => { p.y = y[j]; }); });
/* à plat devant les dalles */
const AUTOUR = [[-34, 34, 209, 248, 0, 205], [96, 150, 209, 262, 122, 205], [349, 432, -34, 62, 345, 14], [-462, -424, 42, 84, -420, 62]]; for (const [x0, x1, z0, z1, cx, cz] of AUTOUR) { const l = ROUTES[1].l; let b = 1e9, y = 0; for (const p of l) { const d = (p.x - cx) ** 2 + (p.z - cz) ** 2; if (d < b) { b = d; y = p.y; } } for (const p of l) p.y = lerp(p.y, y, lisse(75, 12, Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)))); }
{ const yAu = (R, x, z) => { let b = 1e9, y = 0; for (const p of R.l) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; y = p.y; } } return y; }, colle = (R, bout, y) => { const l = R.l, n = l.length, e = bout ? l[n - 1] : l[0], dy = y - e.y; l.forEach(p => { const d = bout ? l[n - 1].s - p.s : p.s; p.y += dy * lisse(110, 0, d); }); }, [N0, De, Li, Mo] = ROUTES, bo = (R, b) => b ? R.l[R.l.length - 1] : R.l[0]; colle(De, 0, yAu(N0, bo(De, 0).x, bo(De, 0).z)); colle(De, 1, yAu(N0, bo(De, 1).x, bo(De, 1).z)); colle(Li, 0, yAu(N0, bo(Li, 0).x, bo(Li, 0).z)); colle(Li, 1, yAu(De, bo(Li, 1).x, bo(Li, 1).z)); colle(Mo, 0, yAu(N0, bo(Mo, 0).x, bo(Mo, 0).z)); colle(Mo, 1, yAu(De, bo(Mo, 1).x, bo(Mo, 1).z));
  /* jamais plus de 8,5 % : la pente en trop est étalée de part et d'autre */ for (const R of [De, Mo]) { const l = R.l, n = l.length, P = .085; for (let j = 1; j < n; j++) l[j].y = Math.min(l[j].y, l[j - 1].y + P * (l[j].s - l[j - 1].s)); for (let j = n - 2; j >= 0; j--) l[j].y = Math.min(l[j].y, l[j + 1].y + P * (l[j + 1].s - l[j].s)); const y = l.map(p => p.y); l.forEach((p, j) => { const w = Math.min(14, j, n - 1 - j); let t = 0; for (let i = j - w; i <= j + w; i++) t += y[i]; p.y = t / (2 * w + 1); }); } }
export const NEIGE = { x: 24, z: 20.5 };
const hR = (x, z) => { let b = 1e9, y = 0; for (const p of ROUTES[1].l) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; y = p.y; } } return y; };
export const DEPOT = { x0: -40, x1: 40, z0: -40, z1: 26 }, ENTREE = { x0: -9, x1: 9, z0: 24, z1: 46 }, HANGAR = { x0: -17, x1: 17, z0: -39, z1: -25, h: 7.2 }, PARCELLE = { x0: 40, x1: 96, z0: -40, z1: 26 }; // le terrain voisin, à acheter
/* les autres lieux, en dalles de béton le long des routes, chacun avec sa zone de dépose */
const dalle = (x0, x1, z0, z1, y) => ({ x0, x1, z0, z1, y });
export const LIEUX_M = {
  depot: { nom: 'dépôt', de: 'au dépôt', zone: { x0: -28.5, x1: -19.5, z0: -23.5, z1: -10.5 }, y: 0 },
  station: { nom: 'station-service', de: 'à la station-service', dalles: [dalle(-34, 34, 209, 248, hR(0, 205))], zone: { x0: 21, x1: 30, z0: 224, z1: 242 }, y: hR(0, 205) },
  casse: { nom: 'casse auto', de: 'à la casse', dalles: [dalle(96, 150, 209, 262, hR(122, 205))], zone: { x0: 104, x1: 115, z0: 216, z1: 236 }, y: hR(122, 205) },
  zone: { nom: 'zone industrielle', de: 'à la zone industrielle', dalles: [dalle(349, 432, -34, 62, hR(345, 14))], zone: { x0: 356, x1: 367, z0: 36, z1: 56 }, y: hR(345, 14) },
  garage: { nom: 'garage du village', de: 'au garage du village', dalles: [dalle(-462, -424, 42, 84, hR(-420, 62))], zone: { x0: -442, x1: -431, z0: 62, z1: 80 }, y: hR(-420, 62) },
};
export const DALLES = [{ ...DEPOT, y: 0 }, { ...ENTREE, y: 0 }, { ...PARCELLE, y: 0 }, ...Object.values(LIEUX_M).flatMap(l => l.dalles || [])];
export const rect = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
export const horsDalles = (x, z) => { let m = 1e9; for (const r of DALLES) { const d = rect(r, x, z); if (d < m) m = d; } return m; };

/* distance à la route la plus proche et hauteur du sol, une case par mètre */
export const DIST = new Float32Array((N + 1) * (N + 1)).fill(99), HAUT = new Float32Array((N + 1) * (N + 1));
{
  const W = new Float32Array(DIST.length), Y = new Float32Array(DIST.length), ab = new Float32Array(DIST.length).fill(99), RY = 26;
  for (const R of ROUTES) { const d2 = new Map(); R.l.forEach((r, k) => { const i0 = Math.round(r.x + D), j0 = Math.round(r.z + D); for (let j = Math.max(0, j0 - RY); j <= Math.min(N, j0 + RY); j++) for (let i = Math.max(0, i0 - RY); i <= Math.min(N, i0 + RY); i++) { const dx = i - D - r.x, dz = j - D - r.z, d = dx * dx + dz * dz, o = j * (N + 1) + i, q = d2.get(o); if (d < RY * RY && (q === undefined || d < q[0])) d2.set(o, [d, k]); } });
    for (const [o, [, k]] of d2) { const r = R.l[k], x = o % (N + 1) - D, z = (o / (N + 1) | 0) - D, c = (x - r.x) * -r.tz + (z - r.z) * r.tx, bout = !R.boucle && (k === 0 || k === R.l.length - 1), d = bout ? Math.hypot(x - r.x, z - r.z) : Math.abs(c), w = 1 / (d * d + .6) ** 1.5; W[o] += w; Y[o] += w * r.y; if (d < ab[o]) { ab[o] = d; DIST[o] = d; } } }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = i - D, z = j - D, o = j * (N + 1) + i, d = ab[o]; let rd = 1e9, ry = 0; for (const q of DALLES) { const a = rect(q, x, z); if (a < rd) { rd = a; ry = q.y; } }
    const m = Math.min(d, rd), e = Math.max(Math.abs(x), Math.abs(z));
    let h = relief(x, z) + (fbm(x / 34, z / 34) - .42) * 6 * lisse(6, 60, m) + (fbm(x / 7 + 40, z / 7) - .45) * .5 * lisse(5, 14, m) + 52 * Math.pow(lisse(476, 600, e + 22 * bruit(x / 40, z / 40)), 1.5) * (.6 + .6 * bruit(x / 55 + 5, z / 55));
    if (W[o]) { const hr = Y[o] / W[o]; h = lerp(hr, h, lisse(6.2, 25, d)); if (d < 9) h -= .1 * lisse(4.2, 6, d) * lisse(9, 6, d); // fossé, au sud de la grande ligne droite
      const f = lisse(150, 125, Math.abs(x)) * (z > 48 && z < 80 ? 1 : 0); if (f) h = lerp(h, hr - 1.75 * lisse(6.1, 8.6, d) * lisse(13.2, 10.2, d) + .25 * lisse(12, 15, d), f * lisse(24, 15, d)); }
    h = lerp(ry, h, lisse(1.5, 16, rd)); HAUT[o] = h;
  }
}
/* ---------- Terrains boueux près des chantiers, et le ravin de la route de montagne ---------- */
/* a : cap de la route ; l'ellipse fait 17 m le long de la route et 11 m de large */
export const BOUES = [[0, 800, 1], [1, 1340, 1], [2, 105, 1], [0, 1090, -1], [3, 1605, 1]].map(([i, k, s]) => { const r = ROUTES[i].l[k], o = 16.5; return { i, k, s, r, x: r.x - r.tz * o * s, z: r.z + r.tx * o * s, a: Math.atan2(-r.tx, -r.tz), tx: r.tx, tz: r.tz }; });
/* moins de 1 : dans la boue */
export const dansBoue = (x, z) => { let m = 9; for (const b of BOUES) { const u = x - b.x, v = z - b.z; if (Math.abs(u) > 14 || Math.abs(v) > 14) continue; m = Math.min(m, Math.hypot((u * b.tx + v * b.tz) / 8.5, (u * -b.tz + v * b.tx) / 5.6)); } return m; };
/* le ravin : o mètres à droite de la route, u mètres le long, autour du point k */
export const RAVIN = { i: 3, k: 205, s: 1, long: 15 }; const RL = ROUTES[3].l.slice(140, 271), ravin = (x, z) => { if (x < 80 || x > 205 || z < -275 || z > -175) return null; let b = 1e9, q = 0; RL.forEach((r, k) => { const d = (r.x - x) ** 2 + (r.z - z) ** 2; if (d < b) { b = d; q = k; } }); const r = RL[q], c = RL[RAVIN.k - 140]; return { o: (x - r.x) * -r.tz + (z - r.z) * r.tx, u: r.s - c.s }; };
for (let z = -275; z <= -175; z++) for (let x = 80; x <= 205; x++) { const q = ravin(x, z); if (q && q.o > 6) HAUT[(z + D) * (N + 1) + x + D] -= 4.6 * lisse(7.5, 30, q.o) * lisse(64, 42, q.o) * lisse(36, 20, Math.abs(q.u)); }
for (const b of BOUES) for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const x = Math.round(b.x) + i, z = Math.round(b.z) + j, e = dansBoue(x, z); if (e < 1.3) HAUT[(z + D) * (N + 1) + x + D] -= .16 * lisse(1.25, .7, e); }
/* rien ne pousse ici */
export const degage = (x, z) => { for (const b of BOUES) { const u = x - b.x, v = z - b.z; if (Math.hypot(u, v) < 12.5) return true; const o = (x - b.r.x) * -b.tz + (z - b.r.z) * b.tx; if (Math.abs(u * b.tx + v * b.tz) < 11 && o * b.s > 4 && o * b.s < 20) return true; } const q = ravin(x, z); return !!q && q.o > 4 && q.o < 50 && Math.abs(q.u) < 25; };
/* le plus proche point d'une route, avec son rang */
export const presDe = (x, z, sauf) => { let b = 1e9, q = null; ROUTES.forEach((R, i) => { if (i === sauf) return; R.l.forEach((r, k) => { const d = (r.x - x) ** 2 + (r.z - z) ** 2; if (d < b) { b = d; q = { R, i, k, r }; } }); }); return { ...q, d: Math.sqrt(b) }; };
const lire = (T, x, z) => { const u = clamp(x + D, 0, N - .001), v = clamp(z + D, 0, N - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * (N + 1) + i; return lerp(lerp(T[o], T[o + 1], f), lerp(T[o + N + 1], T[o + N + 2], f), g); };
export const hauteur = (x, z) => lire(HAUT, x, z), distRoute = (x, z) => lire(DIST, x, z);

/* Adhérence et résistance selon la matière et le temps */
const MU = { sec: { beton: .8, asphalte: .78, gravier: .58, herbe: .47 }, pluie: { beton: .54, asphalte: .52, gravier: .48, herbe: .29 }, neige: { beton: .25, asphalte: .23, gravier: .26, herbe: .22 } };
const CRR = { sec: { beton: .006, asphalte: .006, gravier: .016, herbe: .045 }, pluie: { beton: .007, asphalte: .007, gravier: .02, herbe: .07 }, neige: { beton: .02, asphalte: .02, gravier: .025, herbe: .05 } };
export const typeSol = (x, z) => { if (horsDalles(x, z) <= 0) return 'beton'; const d = Math.abs(distRoute(x, z)); return d < LROUTE + .15 ? 'asphalte' : d < 5.6 ? 'gravier' : 'herbe'; };

export function creer(lieux) {
  const S = new Simulation(), W = S.w, B = (hx, hy, hz, x, y, z, a = 0, f = .6) => W.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }).setFriction(f).setCollisionGroups(S.groupes('decor')));
  const H = new Float32Array(HAUT.length); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[i * (N + 1) + j] = HAUT[j * (N + 1) + i]; // Rapier range les hauteurs par colonnes
  S.terrain = W.createCollider(RAPIER.ColliderDesc.heightfield(N, N, H, { x: N, y: 1, z: N }).setFriction(.7).setCollisionGroups(S.groupes('decor'))); S.sol = hauteur;
  const cache = {}; for (const t in MU) for (const m in MU[t]) cache[t + m] = { mu: MU[t][m], crr: CRR[t][m], mou: m === 'herbe', nom: m }; /* la boue retient : les roues s'enfoncent et ne tournent plus */ const BOUE_ = { sec: { mu: .84, crr: .78 }, pluie: { mu: .80, crr: .72 }, neige: { mu: .66, crr: .60 } }; for (const t in BOUE_) Object.assign(BOUE_[t], { mou: true, nom: 'boue', enf: .17 }); S.matiere = (x, z, fixe) => !fixe && dansBoue(x, z) < 1 ? BOUE_[S.meteo] : cache[S.meteo + (fixe ? 'beton' : typeSol(x, z))];
  // hangar : trois murs, une façade à deux portes, un toit
  const { x0, x1, z0, z1, h } = HANGAR, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = (x1 - x0) / 2, p = (z1 - z0) / 2; B(w, h / 2, .15, cx, h / 2, z0); B(.15, h / 2, p, x0, h / 2, cz); B(.15, h / 2, p, x1, h / 2, cz); B(w, .15, p, cx, h, cz); B(1.5, h / 2, .15, cx, h / 2, z1); B(1.75, h / 2, .15, x0 + 1.75, h / 2, z1); B(1.75, h / 2, .15, x1 - 1.75, h / 2, z1); B(w, .9, .15, cx, h - .9, z1);
  // glissières dans le virage est
  S.glissieres = []; for (let i = 0; i < ROUTE.length; i += 4) { const r = ROUTE[i], q = ROUTE[(i + 4) % ROUTE.length]; if (r.x < 150 || r.z > 38 || r.z < -112 || Math.hypot(r.x - DEP[DEP.length - 1][0], r.z - DEP[DEP.length - 1][1]) < 13) continue; const o = 5.4, ax = r.x - r.tz * o, az = r.z + r.tx * o, bx = q.x - q.tz * o, bz = q.z + q.tx * o, L = Math.hypot(bx - ax, bz - az), y = (hauteur(ax, az) + hauteur(bx, bz)) / 2, a = Math.atan2(-(bz - az), bx - ax); B(L / 2 + .05, .22, .05, (ax + bx) / 2, y + .62, (az + bz) / 2, a, .3); S.glissieres.push({ x: (ax + bx) / 2, y, z: (az + bz) / 2, a, L, p: Math.atan2(hauteur(bx, bz) - hauteur(ax, az), L) }); }
  // glissières de la route de montagne, côté vide
  { const l = ROUTES[3].l; for (let i = 90; i < l.length - 60; i += 4) { const r = l[i], q = l[i + 4], cote = s => hauteur(r.x - r.tz * s * 13, r.z + r.tx * s * 13) - r.y; for (const s of [-1, 1]) { if (cote(s) > -2.2 || s === RAVIN.s && Math.abs(i + 2 - RAVIN.k) < 13) continue; const o = 5.2 * s, ax = r.x - r.tz * o, az = r.z + r.tx * o, bx = q.x - q.tz * o, bz = q.z + q.tx * o, L = Math.hypot(bx - ax, bz - az), ya = hauteur(ax, az), yb = hauteur(bx, bz), y = (ya + yb) / 2, a = Math.atan2(-(bz - az), bx - ax); B(L / 2 + .05, .22, .05, (ax + bx) / 2, y + .62, (az + bz) / 2, a, .3); S.glissieres.push({ x: (ax + bx) / 2, y, z: (az + bz) / 2, a, L, p: Math.atan2(yb - ya, L) }); } } }
  // la carte s'arrête là : murs invisibles
  for (const e of [-1, 1]) { B(.5, 80, D, e * (D - 4), 40, 0); B(D, 80, .5, 0, 40, e * (D - 4)); }
  if (lieux) { lieux.solides(S, B); S.libre = lieux.libre; }
  // arbres : ceux du centre gardent leur place, puis ceux des nouvelles routes
  const R = alea(77); S.arbres = []; const plante = (x, z, d) => { const t = { x, z, y: hauteur(x, z) - .1, s: .75 + R() * .7, a: R() * 6.28, t: bruit(x / 60, z / 60 + 30) + R() * .3 > .72 ? 1 : 0 }; if (degage(x, z)) return; S.arbres.push(t); if (d < 60 || horsDalles(x, z) < 40) W.createCollider(RAPIER.ColliderDesc.cylinder(2.5, .22 * t.s).setTranslation(x, t.y + 2.5, z).setFriction(.6).setCollisionGroups(S.groupes('decor'))); };
  for (let k = 0; k < 2600 && S.arbres.length < 420; k++) { const x = (R() - .5) * 460, z = (R() - .5) * 460, d = Math.abs(distRoute(x, z)); if (d < 12 || horsDalles(x, z) < 9 || bruit(x / 46 + 9, z / 46) < .5 && R() > .12) continue; if (z > 40 && z < 66 && Math.abs(x) < 150) continue; plante(x, z, d); }
  for (let k = 0, n = S.arbres.length; k < 9000 && S.arbres.length < n + 760; k++) { const i = 1 + (R() * 3 | 0), l = ROUTES[i].l, r = l[R() * l.length | 0], o = (R() < .5 ? -1 : 1) * (11 + R() * R() * 52), x = r.x - r.tz * o, z = r.z + r.tx * o, d = Math.abs(distRoute(x, z)); if (d < 10.5 || Math.max(Math.abs(x), Math.abs(z)) > 585 || horsDalles(x, z) < 9 || (bruit(x / 46 + 9, z / 46) < .5 && R() > .16) || S.libre?.(x, z)) continue; plante(x, z, d); }
  // mâts d'éclairage du dépôt
  /* ce que l'éditeur peut déplacer : lampadaires, conteneurs, pneus. [sorte, x, y, z, angle, couleur] */
  S.fixes = []; S.fixe = ([k, x, y, z, a, c]) => { const b = W.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) })), [hx, hy, hz] = { ct: [3.03, 1.3, 1.22], pn: [1.08, .76, 1.08], mt: [.18, 4.5, .18] }[k]; W.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(0, hy, 0).setFriction(.6).setCollisionGroups(S.groupes('decor')), b); const f = { k, c, rb: b }; S.fixes.push(f); return f; };
  S.fixesDepart = [['mt', -36, 0, 22, Math.PI, 0], ['mt', 36, 0, 22, 0, 0], ['mt', -36, 0, -20, Math.PI, 0], ['mt', 36, 0, -20, 0, 0], ['ct', -31, 0, -34, 0, 0x2d5f7a], ['ct', -31, 0, -30.8, 0, 0x8c3b22], ['ct', -31, 2.6, -33.9, .03, 0x5d6b38], ['pn', 32.6, 0, -37.4, 0, 0]]; for (const e of S.fixesDepart) S.fixe(e);
  // l'ensemble garé sous la neige : ses volumes ne comptent que par ce temps
  S.neige = [B(3.2, 1.5, 1.2, NEIGE.x + 4.6, 1.6, NEIGE.z), B(5.15, 2, 1.35, NEIGE.x - 2.9, 2.05, NEIGE.z)]; S.neige.forEach(c => c.setEnabled(false));
  // l'atelier de peinture, au fond du hangar
  B(1.3, 1.05, .3, -13.2, 1.05, z0 + .55); B(.85, .6, .35, -10.85, .6, z0 + .6);
  // cônes, légers, qu'on peut renverser
  S.cones = []; const cone = S.cone = (x, z) => { const b = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, hauteur(x, z) + .02, z).setLinearDamping(.3).setAngularDamping(.6)); W.createCollider(RAPIER.ColliderDesc.cylinder(.03, .2).setTranslation(0, .03, 0).setMass(4).setFriction(.8).setCollisionGroups(S.groupes('charge')), b); W.createCollider(RAPIER.ColliderDesc.cone(.34, .14).setTranslation(0, .4, 0).setMass(1.2).setFriction(.5).setCollisionGroups(S.groupes('charge')), b); S.cones.push(b); return b; };
  S.conesDepart = [...Array.from({ length: 6 }, (_, i) => [-20 + i * 8, 14]), [62, 47.2], [66, 48.4], [70, 49.8], [74, 51.4], [104, 47], [104, 50], [104, 53]]; for (const [x, z] of S.conesDepart) cone(x, z);
  W.step(); return S;
}
