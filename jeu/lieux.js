// Dépannage Poids Lourds : ce qui est construit sur la carte. Le village, la station, la zone industrielle, la casse et le garage. Positions et murs seulement, les images sont dans lieuxvue.js.
import { hauteur, alea, LIEUX_M, ROUTES, presDe, rect } from './monde.js';
const PI = Math.PI, R = alea(5), P = [];
/* t : sorte, x z : centre, a : angle (la façade regarde +z du bâtiment), l p : largeur et profondeur, h : hauteur à l'égout */
const pose = (t, x, z, a, l, p, h, o = {}) => { const c = Math.cos(a), s = Math.sin(a); let y = o.y; if (y === undefined) { y = 1e9; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) y = Math.min(y, hauteur(x + u * l / 2 * c + v * p / 2 * s, z - u * l / 2 * s + v * p / 2 * c)); let m = 0; for (const u of [-1, 1]) m = Math.max(m, hauteur(x + u * l / 2 * c + p / 2 * s, z - u * l / 2 * s + p / 2 * c)); y = Math.max(y, m - .15); } P.push({ t, x, z, a, l, p, h, y, n: P.length, ...o }); };
/* ---------- Le village, de part et d'autre de la départementale ---------- */
for (const [z, o, e] of [[-26, 1, 1], [-6, 1, 1], [15, 1, 1], [35, 0, 1], [96, 1, 0], [116, 1, 1], [137, 1, 1]]) { if (o) pose('maison', -420 - 17 - R() * 4, z + R() * 3, PI / 2 + (R() - .5) * .08, 9 + R() * 4, 8 + R() * 1.5, R() < .45 ? 3.0 : 5.5, { s: R() }); if (e) pose('maison', -420 + 18 + R() * 4, z + R() * 3, -PI / 2 + (R() - .5) * .08, 9 + R() * 4, 8 + R() * 1.5, R() < .5 ? 3.0 : 5.5, { s: R() }); }
for (const [x, z, a] of [[-378, 4, -PI / 2], [-376, 104, -PI / 2 + .1], [-462, 6, PI / 2], [-464, 112, PI / 2 - .1], [-372, 222, PI], [-300, 224, PI + .05], [-338, 186, 0], [-210, 224, PI], [-262, 185, 0], [262, 222, PI], [298, 214, PI + .5], [326, 118, PI / 2], [324, -2, PI / 2 - .1], [-270, -83, 0], [-345, -76, .1], [84, -286, 0], [-60, -452, .1], [-240, -318, -1.1]]) pose('maison', x, z, a, 9 + R() * 4, 8 + R() * 1.5, R() < .5 ? 3.0 : 5.4, { s: R() });
pose('eglise', -386, 62, -PI / 2, 10, 24, 7.2); pose('mairie', -398, 78, -PI / 2, 13, 9, 6.4);
/* ---------- Garage du village ---------- */
{ const y = LIEUX_M.garage.y; pose('garage', -453, 62, PI / 2, 26, 13, 5.2, { y }); }
/* ---------- Station-service ---------- */
{ const y = LIEUX_M.station.y; pose('boutique', -21, 239, PI, 20, 11, 4, { y }); pose('auvent', 4, 227, 0, 17, 13, 5.6, { y }); }
/* ---------- Zone industrielle ---------- */
{ const y = LIEUX_M.zone.y; pose('entrepot', 409, -15, -PI / 2, 30, 38, 9.5, { y, nom: 'LOGISTIQUE DU PLATEAU', c: 0 }); pose('entrepot', 411, 24, -PI / 2, 30, 36, 8, { y, nom: 'MATÉRIAUX AUBRAC', c: 1 }); pose('silo', 420, 53, 0, 6, 6, 11, { y }); pose('silo', 412.5, 53, 0, 6, 6, 11, { y }); pose('conteneurs', 395, 54, 0, 13, 6, 5.2, { y }); }
/* ---------- Casse auto ---------- */
{ const y = LIEUX_M.casse.y; pose('cabane', 101, 252, 0, 7, 5, 2.9, { y }); pose('piles', 138, 226, 0, 18, 7, 4.2, { y }); pose('piles', 138, 243, 0, 18, 7, 4.2, { y, s: 1 }); pose('piles', 116, 255, 0, 14, 6, 3, { y, s: 2 }); pose('grue', 124, 236, .6, 3, 3, 9, { y }); }
export const BATIS = P;
/* voitures garées : elles ne bougent pas */
export const GAREES = [['berline', -412.6, 60, PI], ['citadine', -412.6, 66.5, PI], ['suv', -412.6, 104, PI + .03], ['break', -426.8, 8, 0], ['compact', -426.8, 122, 0], ['citadine', -30, 219, PI / 2], ['monospace', -30, 223, PI / 2], ['pickup', -459, 78, PI / 2], ['berline', 354, -29, PI / 2], ['suv', 354, -25.8, PI / 2], ['compact', 354, -22.6, -PI / 2], ['toutterrain', 99, 213, PI], ['break', -388, 12, .4], ['compact', -356, 218, 1.2]].map(([t, x, z, a]) => ({ t, x, z, a, y: hauteur(x, z) }));
export const LAMPADAIRES = [-24, 4, 32, 92, 120].flatMap(z => [[-420 - 6.2, z, 1], [-420 + 6.2, z + 14, -1]]).map(([x, z, s]) => ({ x, z, s, y: hauteur(x, z) }));
/* les murs de chaque sorte, dans son repère : [demi-tailles, centre] */
const murs = b => { const l = b.l / 2, p = b.p / 2, h = b.h; switch (b.t) { case 'eglise': return [[l, 4.6, p, 0, 4.6, 0], [2.6, 9, 2.6, 0, 9, p + 2.2]]; case 'auvent': return [...[-1, 1].flatMap(x => [[.16, h / 2, .16, x * 5, h / 2, 0], [1.9, .9, .5, x * 5, .9, 0]]), [l, .35, p, 0, h + .35, 0]]; case 'silo': return [[2.6, h / 2, 2.6, 0, h / 2, 0]]; case 'grue': return [[1.4, 1.4, 1.4, 0, 1.4, 0]]; default: return [[l, h / 2 + .6, p, 0, h / 2 + .6, 0]]; } };
export function solides(S, B) { for (const b of BATIS) { const c = Math.cos(b.a), s = Math.sin(b.a); for (const [hx, hy, hz, x, y, z] of murs(b)) B(hx, hy, hz, b.x + x * c + z * s, b.y + y, b.z - x * s + z * c, b.a); } for (const g of GAREES) B(.95, .65, 2.1, g.x, g.y + .75, g.z, g.a, .4); for (const l of LAMPADAIRES) B(.08, 3, .08, l.x, l.y + 3, l.z);
  /* clôture de la casse et de la zone, ouvertes sur la route */ for (const k of ['casse', 'zone']) for (const [a, b, c, d] of CLOTURES[k]) { const L = Math.hypot(c - a, d - b); B(L / 2, 1.2, .06, (a + c) / 2, LIEUX_M[k].y + 1.2, (b + d) / 2, Math.atan2(-(d - b), c - a), .3); } }
export const CLOTURES = { casse: [[96, 210, 96, 262], [96, 262, 150, 262], [150, 262, 150, 210], [126, 210, 150, 210]], zone: [[432, -34, 432, 62], [349.5, -34, 432, -34], [349.5, 62, 432, 62], [350, -34, 350, -14], [350, 34, 350, 62]] };
/* pas d'arbre ni de haie ici */
export const libre = (x, z) => { for (const b of BATIS) { const r = Math.max(b.l, b.p) / 2 + 5; if (Math.abs(x - b.x) < r && Math.abs(z - b.z) < r) return true; } return x > -434 && x < -404 && z > -40 && z < 150 && (x < -426 || x > -414); };
/* panneaux : [x, z, angle de face, sorte, texte] posés près des croisements */
export const PANNEAUX = (() => { const l = [], bout = (i, e) => { const r = ROUTES[i].l, q = e ? r[r.length - 1] : r[0], d = e ? -1 : 1; return { x: q.x, z: q.z, tx: q.tx * d, tz: q.tz * d }; };
  for (const [i, e] of [[1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1]]) { const b = bout(i, e), o = -5.6, a = Math.atan2(b.tx, b.tz); l.push({ t: 'cedez', x: b.x + b.tx * 9 + b.tz * -o * -1, z: b.z + b.tz * 9 + b.tx * o * -1 * -1, a }); }
  return l; })();
