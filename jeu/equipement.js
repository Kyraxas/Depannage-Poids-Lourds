// Dépannage Poids Lourds : stabilisateurs, vérins et panier. Chaque étage reste engagé dans le précédent, quelle que soit la sortie.
import * as THREE from './three.module.min.js';
import { Atelier, std, salir, texte, poser, bandes } from './modeles.js';
const V3 = THREE.Vector3, PI = Math.PI, grp = (...e) => { const g = new THREE.Group(); if (e.length) g.add(...e); return g; };
/* boulons en cercle ou en grille, tête à six pans */
const boulon = (A, x, y, z, ax = 'y', r = .013, m = 'galva') => { A.c(m, r, r * .9, ax, x, y, z, 6); A.c(m, r * 1.45, r * .25, ax, x + (ax === 'x' ? -Math.sign(x) * r * .45 : 0), y - (ax === 'y' ? r * .45 : 0), z, 14); };
/* raccord hydraulique et son écrou */
const raccord = (A, x, y, z, ax = 'y') => { A.c('acier', .015, .022, ax, x, y, z, 6); A.c('laiton', .011, .034, ax, x, y, z, 12); };
export function matieresEquip(M) {
  return Object.assign(M, { laiton: std(0xb58b3a, .3, .9), pan: salir(std(0x16181a, .42, .25), .3), joint: std(0x0a0a0b, .55), patin: std(0xd9d2bd, .6), frotte: salir(std(0xaab0b5, .24, .95), .25), chaineA: std(0x8d9296, .38, .85), porteF: std(0x101113, .62), panR: std(0xffffff, .3, 0, { map: (t => { t.offset.y = .5; return t; })(bandes('#f3f4f2', '#c4161c', 6)) }) });
}

/* ---------- Stabilisateur : poutre à deux étages, vérin vertical fermé en haut, patin sur rotule ---------- */
export function stabilisateur(M, i, GEO) {
  const [s, z, x0, ext] = GEO.pieds[i], G = grp(), g = grp(), m = grp(), e1 = grp(), e2 = grp(), j = grp(), Y = .96, H = { h: .35 };
  // étage extérieur de la poutre : sort de la caisse à mi-course
  { const A = new Atelier(); A.b('grue', 1.3, .27, .29, -s * .65, Y, 0, .014); A.b('grue', .075, .32, .34, -s * .04, Y, 0, .012); for (const y of [-1, 1]) { A.b('patin', .05, .022, .2, s * .004, Y + y * .117, 0, .004); A.b('patin', .05, .16, .022, s * .004, Y, y * .126, .004); for (const q of [-.12, 0, .12]) boulon(A, -s * .04, Y + y * .163, q, 'y', .011); for (const q of [-.09, .09]) boulon(A, -s * .04, Y + q, y * .173, 'z', .011); } A.b('acier', 1.18, .003, .05, -s * .66, Y - .137, .08, .001); A.b('acier', 1.18, .003, .05, -s * .66, Y - .137, -.08, .001); m.add(A.fin(M, H)); }
  // étage intérieur, avec ses repères de sortie et ses bandes
  { const A = new Atelier(), L = ext * .5 + .6; A.b('grue', L, .205, .225, -s * (L / 2 - .06), Y, 0, .012); A.b('panR', .46, .209, .229, -s * .36, Y, 0, .004); A.b('grue', .03, .30, .32, -s * .135, Y, 0, .006); for (const y of [-1, 1]) for (const q of [-1, 1]) boulon(A, -s * .155, Y + y * .125, q * .135, 'x', .012); for (let k = 0; k < 5; k++) A.b('blanc', .012, .002, k % 2 ? .10 : .17, -s * (.72 + k * .2), Y + .1035, 0, .0005); for (const y of [-.07, .07]) A.b('frotte', L - .1, .002, .022, -s * (L / 2), Y - .1035, y, .0005);
    /* fourreau du vérin : tube carré, collier du bas, tête fermée */
    A.b('grue', .245, .6, .265, 0, 1.04, 0, .022); A.b('grue', .285, .055, .305, 0, .768, 0, .010); A.b('grue', .275, .024, .295, 0, 1.352, 0, .008); A.c('pan', .072, .022, 'y', 0, 1.372, 0, 32); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 2 * PI; boulon(A, Math.cos(a) * .055, 1.386, Math.sin(a) * .055, 'y', .0075); } for (const x of [-1, 1]) for (const q of [-1, 1]) { boulon(A, x * .115, 1.37, q * .125, 'y', .011); boulon(A, x * .128, .768, q * .1, 'x', .009); }
    for (const q of [-1, 1]) A.p('grue', [[-.06, .845], [.06, .845], [.012, .74], [-.012, .74]], .018, -s * .28 + q * .0, .003, 1); A.b('panR', .010, .46, .215, s * .1265, 1.02, 0, .002); for (const q of [-1, 1]) A.b('gyro', .05, .03, .008, 0, 1.27, q * .1345, .003); A.b('travail', .008, .035, .09, s * .1275, 1.305, 0, .003);
    // bloc de sécurité hydraulique, tubes rigides et flexibles qui repartent le long de la poutre
    A.b('alu', .05, .13, .11, -s * .148, 1.235, 0, .006); A.c('pan', .019, .05, 'y', -s * .15, 1.325, .025, 16); A.c('laiton', .013, .03, 'y', -s * .15, 1.315, -.03, 14); for (const q of [-1, 1]) { raccord(A, -s * .178, 1.215, q * .034, 'x'); A.t('flexible', [[-s * .195, 1.215, q * .034], [-s * .25, 1.212, q * .036], [-s * .285, 1.15, q * .040], [-s * .33, 1.088, q * .045], [-s * .55, 1.078, q * .045], [-s * (L - .2), 1.078, q * .045]], .0105, 8, 46); A.c('acier', .013, .02, 'x', -s * .205, 1.215, q * .034, 12); } for (const x of [.5, .8]) A.b('galva', .025, .012, .14, -s * x, 1.09, 0, .003);
    g.add(A.fin(M, H)); poser(g, texte('RISQUE D\'ÉCRASEMENT', .19, .035, { c: '#fff', fond: '#a3151a' }), 0, 1.2, .1335, 0); poser(g, texte('RISQUE D\'ÉCRASEMENT', .19, .035, { c: '#fff', fond: '#a3151a' }), 0, 1.2, -.1335, PI); }
  // deux étages carrés puis la tige chromée
  const etage = (o, w, d, haut, y1) => { const A = new Atelier(); A.b('frotte', w, haut, d, 0, y1 + haut / 2, 0, .014); A.b('pan', w + .022, .045, d + .022, 0, y1 + .0225, 0, .008); A.b('joint', w * .84, .008, d * .84, 0, y1 - .003, 0, .003); for (const x of [-1, 1]) for (const q of [-1, 1]) { boulon(A, x * w * .36, y1 - .002, q * d * .36, 'y', .006); A.b('acier', .003, haut * .92, .02, x * (w / 2 + .0008), y1 + haut / 2, q * d * .26, .0008); } o.add(A.fin(M, H)); };
  etage(e1, .188, .208, .56, .742); etage(e2, .142, .160, .55, .744);
  { const A = new Atelier(); A.c('tige', .050, .52, 'y', 0, .385, 0, 30); A.c('joint', .058, .010, 'y', 0, .128, 0, 28);
    A.c('acier', .062, .05, 'y', 0, .148, 0, 28); A.geo('acier', new THREE.SphereGeometry(.060, 26, 16), 0, .096, 0); A.c('pan', .098, .045, 'y', 0, .062, 0, 32, .082); A.c('acier', .088, .014, 'y', 0, .090, 0, 32); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; boulon(A, Math.cos(a) * .078, .100, Math.sin(a) * .078, 'y', .0075); }
    A.c('grue', .245, .022, 'y', 0, .027, 0, 44, .238); A.c('joint', .240, .016, 'y', 0, .008, 0, 44); A.geo('grue', new THREE.TorusGeometry(.236, .0085, 8, 48), 0, .036, 0, PI / 2); for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; A.b('grue', .012, .042, .14, Math.sin(a) * .157, .055, Math.cos(a) * .157, .004, 0, a); } for (const q of [-1, 1]) A.t('acier', [[-.05, .036, q * .222], [-.05, .072, q * .232], [.05, .072, q * .232], [.05, .036, q * .222]], .007, 8, 26); j.add(A.fin(M, { h: .15 })); }
  const pl = new Atelier(); pl.b('plaque', .95, .07, .95, 0, -.035, 0, .02); for (const q of [-1, 1]) pl.t('sangle', [[-.09, -.03, q * .47], [-.06, -.03, q * .54], [.06, -.03, q * .54], [.09, -.03, q * .47]], .010, 6, 18); const Q = pl.fin({ ...M, plaque: std(0x1d1f21, .85) }); Q.visible = false; j.add(Q);
  g.add(e1, e2, j); m.position.z = g.position.z = z; G.add(m, g);
  return { G, maj(p, plaques) { g.position.x = s * (x0 + ext * p.sort); m.position.x = s * (x0 - .145 + ext * .5 * p.sort); const dq = plaques && p.sort > .3 ? .07 : 0, y = p.l[1] + dq, e = GEO.haut - y; e1.position.y = -e / 3; e2.position.y = -e * 2 / 3; j.position.y = y; Q.visible = dq > 0; } };
}

/* ---------- Bêche arrière des flèches fixes : fourreau soudé au châssis, jambe carrée, semelle à dents ---------- */
export function beche(M, i, GEO) {
  const [s, z, x0] = GEO.pieds[i], G = grp(), j = grp(), H = { h: .3 };
  { const A = new Atelier(); A.b('grue', .235, .74, .235, 0, 1.06, 0, .016); A.b('grue', .275, .05, .275, 0, .715, 0, .010); A.b('grue', .255, .024, .255, 0, 1.44, 0, .008); A.c('pan', .06, .03, 'y', 0, 1.465, 0, 28); for (const x of [-1, 1]) for (const q of [-1, 1]) { boulon(A, x * .112, 1.458, q * .112, 'y', .011); boulon(A, x * .115, .745, q * .115, 'y', .011); } A.b('grue', .30, .30, .10, -s * .24, 1.10, -.05, .014); A.b('grue', .30, .12, .16, -s * .24, .88, -.04, .012); A.b('panR', .19, .34, .006, 0, 1.10, .1195, .002); A.b('gyro', .05, .03, .008, 0, 1.36, .1205, .003); raccord(A, -s * .06, 1.40, .125, 'z'); raccord(A, s * .06, 1.40, .125, 'z'); for (const q of [-1, 1]) A.t('flexible', [[q * .06, 1.40, .14], [q * .07, 1.50, .13], [q * .05 - s * .10, 1.56, .02], [-s * .30, 1.50, -.10], [-s * .42, 1.30, -.12]], .0105, 7, 30); A.c('grue', .055, .06, 'z', s * .02, .80, .135, 22); A.geo('acier', new THREE.TorusGeometry(.045, .013, 8, 22), s * .02, .76, .17); G.add(A.fin(M, H)); }
  { const A = new Atelier(); A.b('frotte', .178, 1.02, .178, 0, .62, 0, .012); for (let k = 0; k < 6; k++) A.b('blanc', .06, .008, .002, 0, .34 + k * .1, .0897, .0005); A.b('grue', .52, .030, .40, 0, .125, .03, .008); for (const q of [-1, 1]) { A.p('grue', [[-.10, .13], [.20, .13], [.09, .34], [-.09, .34]], .018, q * .105, .003, 1); A.p('grue', [[-.17, .13], [.23, .13], [.23, .02], [-.17, .02]], .016, q * .252, .003, 1); } for (const y of [-.165, .225]) for (let k = 0; k < 8; k++) { const x = -.224 + k * .064, g = new THREE.ConeGeometry(.036, .13, 4); g.rotateX(PI); g.rotateY(PI / 4); g.scale(1, 1, .32); A.geo('acier', g, x, .062, y); } A.b('larmes', .46, .008, .34, 0, .144, .03, .002); A.b('grue', .5, .05, .02, 0, .115, .235, .004); j.add(A.fin(M, { h: .1 })); }
  const pl = new Atelier(); pl.b('plaque', .95, .07, .80, 0, -.035, .03, .02); const Q = pl.fin({ ...M, plaque: std(0x1d1f21, .85) }); Q.visible = false; j.add(Q); G.add(j); G.position.set(s * x0, 0, z);
  return { G, maj(p, plaques) { const dq = plaques ? .07 : 0; j.position.y = p.l[1] + dq; Q.visible = plaques && p.verin > .02; } };
}

/* ---------- Vérin complet : corps soudé, tête boulonnée, alimentation, tige à chape. L'axe est Z ; a au pied, b au bout de la tige. ---------- */
export function verin(M, { R = .1, L = 1, Lt = L, r = R * .62, m = 'grue', oeil = R * .95, l = .14, tuyau = 1, h = 1.6 } = {}) {
  const a = grp(), b = grp(), A = new Atelier(), B = new Atelier();
  A.c(m, R, L - oeil * .6, 'z', 0, 0, oeil * .6 + (L - oeil * .6) / 2, 32); A.c(m, R * 1.08, R * .35, 'z', 0, 0, oeil * .85, 32); A.c(m, oeil, l, 'x', 0, 0, 0, 28); A.c('acier', oeil * .52, l * 1.18, 'x', 0, 0, 0, 24); A.c('laiton', oeil * .64, l * 1.03, 'x', 0, 0, 0, 24);
  A.c('acier', R * 1.16, R * .55, 'z', 0, 0, L - R * .1, 36); A.c('pan', R * 1.02, R * .22, 'z', 0, 0, L + R * .27, 36); A.c('joint', r * 1.13, R * .14, 'z', 0, 0, L + R * .42, 30); for (let k = 0; k < 8; k++) { const q = (k + .5) / 8 * 2 * PI; boulon(A, Math.cos(q) * R * .86, Math.sin(q) * R * .86, L + R * .42, 'z', R * .085); } for (const z of [.36, .72]) A.c('pan', R * 1.03, R * .28, 'z', 0, 0, L * z, 32);
  if (tuyau) { const y = R * 1.12, d = R * .42; A.b('acier', R * .75, R * .34, R * .75, 0, y, L - R * .6, .006); A.b('acier', R * .95, R * .40, R * 1.0, 0, y, oeil * 1.6, .006); for (const s of [-1, 1]) { raccord(A, s * d * .7, y + R * .24, oeil * 1.6, 'y'); A.t('frotte', [[s * d * .55, y + R * .10, oeil * 1.9], [s * d * .75, y + R * .16, L * .3], [s * d * .75, y + R * .16, L * .7], [s * d * .4, y + R * .10, L - R * .75]].slice(0, s > 0 ? 4 : 3), R * .085, 7, 26); } }
  B.c('tige', r, Lt, 'z', 0, 0, -Lt / 2 - oeil * .4, 32); B.c('acier', r * 1.22, oeil * .7, 'z', 0, 0, -oeil * .95, 28); B.c(m, oeil, l, 'x', 0, 0, 0, 28); B.c('acier', oeil * .52, l * 1.18, 'x', 0, 0, 0, 24); B.c('laiton', oeil * .64, l * 1.03, 'x', 0, 0, 0, 24);
  a.add(A.fin(M, { h })); b.add(B.fin(M, { h })); return { a, b };
}

/* ---------- Petites pièces de carrosserie, communes à tous les camions ---------- */
/* feu à diodes dans son cadre chromé. face : 'x' sur un flanc, 'z' à l'arrière */
export function diodes(A, m, x, y, z, face = 'x', c = 4, r = 2, p = .026) {
  const w = c * p + .016, h = r * p + .014, s = Math.sign(x) || 1, met = (k, a, b, e, da, db, de, bev) => face === 'x' ? A.b(k, e, b, a, x + s * de, y + db, z + da, bev) : A.b(k, a, b, e, x + da, y + db, z + de, bev);
  met('chrome', w + .014, h + .014, .010, 0, 0, 0, .004); met('noir', w, h, .014, 0, 0, .002, .004); for (let i = 0; i < c; i++) for (let k = 0; k < r; k++) met(m, .017, .017, .010, (i - (c - 1) / 2) * p, (k - (r - 1) / 2) * p, .006, .003);
}
/* bas de caisse en alu et ses feux à diodes */
export function basAlu(A, s, z0, z1, y, x, h = .085) { A.b('alu', .012, h, z1 - z0, s * (x + .004), y, (z0 + z1) / 2, .004); A.b('alu', .018, .012, z1 - z0, s * (x + .007), y + h / 2, (z0 + z1) / 2, .003); const n = Math.max(2, Math.round((z1 - z0) / 1.5)); for (let i = 0; i < n; i++) diodes(A, 'gyro', s * (x + .010), y, z0 + .16 + (z1 - z0 - .32) * i / (n - 1), 'x', 5, 2, .022); }
/* bavette pendue à sa barre, elle-même tenue au longeron */
export function bavette(A, s, x, y, z, w, h, xl = .42, yl = y + h / 2 + .02) { A.b('gomme', w, h, .014, s * x, y, z, .004, .05); A.b('galva', w - .04, .04, .022, s * x, y + h / 2 - .012, z, .003); A.c('chassis', .016, x + w / 2 - xl, 'x', s * (xl + (x + w / 2 - xl) / 2), yl - .01, z - .012, 12); A.b('chassis', .05, .10, .05, s * (xl + .01), yl + .02, z - .012, .008); for (const e of [-.3, 0, .3]) A.c('galva', .009, .03, 'z', s * (x + e * w), y + h / 2 - .012, z + .008, 6); }
