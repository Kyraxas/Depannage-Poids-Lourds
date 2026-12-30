// Dépannage Poids Lourds : le terrain d'essai. Relief, route, dépôt, matières du sol et obstacles. Aucune image ici, seulement la physique.
import { RAPIER, Simulation, clamp, lerp, lisse } from './phys.js';
export const N = 480, D = N / 2;
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y) => bruit(x, y) * .55 + bruit(x * 2.1 + 7, y * 2.1) * .28 + bruit(x * 4.3, y * 4.3 + 3) * .17;
export const alea = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* La route : une boucle de 1,1 km, plate au sud, en côte au nord */
const PTS = [[-130, 48], [-60, 48], [0, 48], [60, 48], [130, 48], [184, 30], [204, -30], [182, -100], [118, -146], [35, -138], [-40, -146], [-110, -168], [-178, -138], [-206, -60], [-184, 26]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const ROUTE = (() => { const l = [], n = PTS.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => PTS[(i + k + n) % n]), L = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.round(L * 1.1); for (let k = 0; k < m; k++) l.push([cr(a[0], b[0], c[0], d[0], k / m), cr(a[1], b[1], c[1], d[1], k / m)]); } let s = 0; return l.map((p, i) => { const q = l[(i + 1) % l.length], o = l[(i - 1 + l.length) % l.length], tx = q[0] - o[0], tz = q[1] - o[1], t = Math.hypot(tx, tz), r = { x: p[0], z: p[1], tx: tx / t, tz: tz / t, s }; s += Math.hypot(q[0] - p[0], q[1] - p[1]); return r; }); })();
export const LROUTE = 4; // demi-largeur, accotement non compris
const profil = z => 9 * lisse(12, -150, z);
export const NEIGE = { x: 24, z: 20.5 };
export const DEPOT = { x0: -40, x1: 40, z0: -40, z1: 26 }, ENTREE = { x0: -9, x1: 9, z0: 24, z1: 46 }, HANGAR = { x0: -17, x1: 17, z0: -39, z1: -25, h: 7.2 };
export const rect = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

/* distance signée à la route (positive à l'extérieur de la boucle) et hauteur du sol, une case par mètre */
export const DIST = new Float32Array((N + 1) * (N + 1)).fill(99), HAUT = new Float32Array((N + 1) * (N + 1));
{
  const ix = new Int16Array(DIST.length).fill(-1); ROUTE.forEach((r, k) => { const i0 = Math.round(r.x + D), j0 = Math.round(r.z + D); for (let j = Math.max(0, j0 - 26); j <= Math.min(N, j0 + 26); j++) for (let i = Math.max(0, i0 - 26); i <= Math.min(N, i0 + 26); i++) { const dx = i - D - r.x, dz = j - D - r.z, d = Math.hypot(dx, dz), o = j * (N + 1) + i; if (d < Math.abs(DIST[o])) { DIST[o] = d; ix[o] = k; } } });
  for (let o = 0; o < DIST.length; o++) if (ix[o] >= 0) { const r = ROUTE[ix[o]], x = o % (N + 1) - D, z = (o / (N + 1) | 0) - D, k = (x - r.x) * -r.tz + (z - r.z) * r.tx; DIST[o] = k; }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = i - D, z = j - D, o = j * (N + 1) + i, d = Math.abs(DIST[o]), rd = Math.min(rect(DEPOT, x, z), rect(ENTREE, x, z)), k = ix[o] >= 0 ? ROUTE[ix[o]] : null;
    let h = profil(z) + (fbm(x / 34, z / 34) - .42) * 6 * lisse(6, 60, Math.min(d, rd)) + (fbm(x / 7 + 40, z / 7) - .45) * .5 * lisse(5, 14, Math.min(d, rd)) + 34 * Math.pow(lisse(150, 262, Math.max(Math.abs(x), Math.abs(z)) + 18 * bruit(x / 40, z / 40)), 1.5) * (.6 + .6 * bruit(x / 55 + 5, z / 55));
    if (k) { const hr = profil(k.z); h = lerp(hr, h, lisse(6.2, 24, d)); if (d < 9) h -= .1 * lisse(4.2, 6, d) * lisse(9, 6, d); // fossé, au sud de la grande ligne droite
      const f = lisse(150, 125, Math.abs(x)) * (z > 48 ? 1 : 0); if (f) h = lerp(h, hr - 1.75 * lisse(6.1, 8.6, d) * lisse(13.2, 10.2, d) + .25 * lisse(12, 15, d), f * lisse(24, 15, d)); }
    h = lerp(0, h, lisse(1.5, 16, rd)); HAUT[o] = h;
  }
}
const lire = (T, x, z) => { const u = clamp(x + D, 0, N - .001), v = clamp(z + D, 0, N - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * (N + 1) + i; return lerp(lerp(T[o], T[o + 1], f), lerp(T[o + N + 1], T[o + N + 2], f), g); };
export const hauteur = (x, z) => lire(HAUT, x, z), distRoute = (x, z) => lire(DIST, x, z);

/* Adhérence et résistance selon la matière et le temps */
const MU = { sec: { beton: .8, asphalte: .78, gravier: .58, herbe: .47 }, pluie: { beton: .54, asphalte: .52, gravier: .48, herbe: .29 }, neige: { beton: .25, asphalte: .23, gravier: .26, herbe: .22 } };
const CRR = { sec: { beton: .006, asphalte: .006, gravier: .016, herbe: .045 }, pluie: { beton: .007, asphalte: .007, gravier: .02, herbe: .07 }, neige: { beton: .02, asphalte: .02, gravier: .025, herbe: .05 } };
export const typeSol = (x, z) => { if (rect(DEPOT, x, z) <= 0 || rect(ENTREE, x, z) <= 0) return 'beton'; const d = Math.abs(distRoute(x, z)); return d < LROUTE + .15 ? 'asphalte' : d < 5.6 ? 'gravier' : 'herbe'; };

export function creer() {
  const S = new Simulation(), W = S.w, B = (hx, hy, hz, x, y, z, a = 0, f = .6) => W.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }).setFriction(f).setCollisionGroups(S.groupes('decor')));
  const H = new Float32Array(HAUT.length); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[i * (N + 1) + j] = HAUT[j * (N + 1) + i]; // Rapier range les hauteurs par colonnes
  S.terrain = W.createCollider(RAPIER.ColliderDesc.heightfield(N, N, H, { x: N, y: 1, z: N }).setFriction(.7).setCollisionGroups(S.groupes('decor'))); S.sol = hauteur;
  const cache = {}; for (const t in MU) for (const m in MU[t]) cache[t + m] = { mu: MU[t][m], crr: CRR[t][m], mou: m === 'herbe', nom: m }; S.matiere = (x, z, fixe) => cache[S.meteo + (fixe ? 'beton' : typeSol(x, z))];
  // hangar : trois murs, une façade à deux portes, un toit
  const { x0, x1, z0, z1, h } = HANGAR, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = (x1 - x0) / 2, p = (z1 - z0) / 2; B(w, h / 2, .15, cx, h / 2, z0); B(.15, h / 2, p, x0, h / 2, cz); B(.15, h / 2, p, x1, h / 2, cz); B(w, .15, p, cx, h, cz); B(1.5, h / 2, .15, cx, h / 2, z1); B(1.75, h / 2, .15, x0 + 1.75, h / 2, z1); B(1.75, h / 2, .15, x1 - 1.75, h / 2, z1); B(w, .9, .15, cx, h - .9, z1);
  // glissières dans le virage est
  S.glissieres = []; for (let i = 0; i < ROUTE.length; i += 4) { const r = ROUTE[i], q = ROUTE[(i + 4) % ROUTE.length]; if (r.x < 150 || r.z > 38 || r.z < -112) continue; const o = 5.4, ax = r.x - r.tz * o, az = r.z + r.tx * o, bx = q.x - q.tz * o, bz = q.z + q.tx * o, L = Math.hypot(bx - ax, bz - az), y = (hauteur(ax, az) + hauteur(bx, bz)) / 2, a = Math.atan2(-(bz - az), bx - ax); B(L / 2 + .05, .22, .05, (ax + bx) / 2, y + .62, (az + bz) / 2, a, .3); S.glissieres.push({ x: (ax + bx) / 2, y, z: (az + bz) / 2, a, L, p: Math.atan2(hauteur(bx, bz) - hauteur(ax, az), L) }); }
  // arbres
  const R = alea(77); S.arbres = []; for (let k = 0; k < 2600 && S.arbres.length < 420; k++) { const x = (R() - .5) * 460, z = (R() - .5) * 460, d = Math.abs(distRoute(x, z)); if (d < 12 || Math.min(rect(DEPOT, x, z), rect(ENTREE, x, z)) < 9 || bruit(x / 46 + 9, z / 46) < .5 && R() > .12) continue; if (z > 40 && z < 66 && Math.abs(x) < 150) continue; const t = { x, z, y: hauteur(x, z) - .1, s: .75 + R() * .7, a: R() * 6.28, t: bruit(x / 60, z / 60 + 30) + R() * .3 > .72 ? 1 : 0 }; S.arbres.push(t); if (d < 60 || rect(DEPOT, x, z) < 40) W.createCollider(RAPIER.ColliderDesc.cylinder(2.5, .22 * t.s).setTranslation(x, t.y + 2.5, z).setFriction(.6).setCollisionGroups(S.groupes('decor'))); }
  // mâts d'éclairage du dépôt
  S.mats = [[-36, 22], [36, 22], [-36, -20], [36, -20]]; for (const [x, z] of S.mats) B(.18, 4.5, .18, x, 4.5, z);
  // l'ensemble garé sous la neige : ses volumes ne comptent que par ce temps
  S.neige = [B(3.2, 1.5, 1.2, NEIGE.x + 4.6, 1.6, NEIGE.z), B(5.15, 2, 1.35, NEIGE.x - 2.9, 2.05, NEIGE.z)]; S.neige.forEach(c => c.setEnabled(false));
  // conteneurs et pile de pneus contre le hangar
  S.boites = [[-31, 0, -34, 0, 0x2d5f7a], [-31, 0, -30.8, 0, 0x8c3b22], [-31, 2.6, -33.9, .03, 0x5d6b38]]; for (const [x, y, z, a] of S.boites) B(3.03, 1.3, 1.22, x, y + 1.3, z, a); B(1.2, .8, 1.2, 32.6, .8, -37.4); B(1.3, 1.05, .3, -13.2, 1.05, z0 + .55); B(.85, .6, .35, -10.85, .6, z0 + .6);
  // cônes, légers, qu'on peut renverser
  S.cones = []; const cone = (x, z) => { const b = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, hauteur(x, z) + .02, z).setLinearDamping(.3).setAngularDamping(.6)); W.createCollider(RAPIER.ColliderDesc.cylinder(.03, .2).setTranslation(0, .03, 0).setMass(4).setFriction(.8).setCollisionGroups(S.groupes('charge')), b); W.createCollider(RAPIER.ColliderDesc.cone(.34, .14).setTranslation(0, .4, 0).setMass(1.2).setFriction(.5).setCollisionGroups(S.groupes('charge')), b); S.cones.push(b); };
  for (let i = 0; i < 6; i++) cone(-20 + i * 8, 14); for (const [x, z] of [[62, 47.2], [66, 48.4], [70, 49.8], [74, 51.4], [104, 47], [104, 50], [104, 53]]) cone(x, z);
  W.step(); return S;
}
