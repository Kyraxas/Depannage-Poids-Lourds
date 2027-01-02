// Dépannage Poids Lourds : la fiche technique de chaque véhicule de la flotte. Tout ce qui change d'un camion à l'autre est ici.
// Ordres de grandeur pris sur de vraies machines : 8x4 rotative de 50 t, 8x4 à flèche fixe de 30 à 35 t avec bras de remorquage.
import { clamp, lerp, DEG, G } from './phys.js';
/* distance entre l'essieu porté et l'axe où pivote la traverse du panier : la traverse passe devant les roues */
export const AXE_T = .62;
/* le bras de remorquage : l'articulation du pied est à ECART au-dessus de la ligne de charge, et à PIED du sol quand il est rangé */
export const ECART = .26, PIED = .70;
const roue = (x, z, dir, mot, N) => ({ x, z, R: .522, N0: N * G, dir, mot, dbl: mot, f: .1 });
const huit = (a, b, c, d, av, ar) => [[-1.04, a, 1, false, av], [1.04, a, 1, false, av], [-1.04, b, 1, false, av], [1.04, b, 1, false, av], [-.93, c, 0, true, ar], [.93, c, 0, true, ar], [-.93, d, 0, true, ar], [.93, d, 0, true, ar]].map(r => roue(...r));
/* Ce que la flèche peut porter, en tonnes, selon son allongement (0 à 1) et son angle. */
const capRot = (e, el) => { const d = el / DEG, a = 28 + 22 * clamp(d / 30, 0, 1), b = d < 30 ? lerp(5.9, 7.1, clamp(d / 30, 0, 1)) : lerp(7.1, 12.5, clamp((d - 30) / 36, 0, 1)); return a * Math.pow(b / a, Math.pow(e, .8)); };
const capFixe = (a0, a1, b0, b1) => (e, el) => { const k = clamp((el / DEG - 8) / 34, 0, 1), a = lerp(a0, a1, k), b = lerp(b0, b1, k); return a * Math.pow(b / a, Math.pow(e, .85)); };
const pan = (a, b) => e => lerp(a, b, Math.pow(e, .75));

/* dz : de combien la cabine et l'essieu avant reculent par rapport au 8x4. Zh : fin de la caisse haute. */
const essieux = (av, ar, Nav, Nar) => [...av.flatMap(z => [roue(-1.04, z, 1, false, Nav), roue(1.04, z, 1, false, Nav)]), ...ar.flatMap(z => [roue(-.93, z, 0, true, Nar), roue(.93, z, 0, true, Nar)])];
export const FICHES = {
  rotator: {
    essieux: '8x4', id: 'rotator', nom: '8x4 grue rotative 50 t', court: 'Grue rotative', texte: 'Flèche qui tourne sur 360 degrés, quatre stabilisateurs, deux treuils de 22,5 t. Pour les relevages lourds.', prix: 320000, coul: 0xc3161c, grue: 0xe9ebea,
    geo: { tour: [0, 2.6, 1.35], recul: 1, base: 5.7, sortie: 6.6, elMax: 66 * DEG, elMin: -2 * DEG, repos: 12 * DEG, poulie: .29, panier: [5.48, 2.15, 1.95], bras_: [1.28, 2.0], dessus: 18 * DEG, pieds: [[-1, -1.1, 1.12, 2.2], [1, -1.1, 1.12, 2.2], [-1, 4.98, 1, 1.8], [1, 4.98, 1, 1.8]], course: 1.05, haut: .62 },
    masses: { m0: 25000, c0: [0, 1.05, .4], mt: 1900, yt: 1.9, mb: 2500, mx: 1600 }, fl: [.27, .33, 2.2], cap: capRot, capPan: pan(22.5, 5.6), treuil: 22.5e3, tPan: '22,5',
    e1: -4, piv: 3.1675, pont: 3.42, moteur: 1, freins: [20000, 21000],
    spec: { m: 31000, com: [0, 1.3, .6], I: [2.3e5, 2.35e5, 3.4e4], groupe: 'camion', trainee: 7.2, roues: huit(-4, -2.05, 2.48, 3.855, 3250, 4500),
      boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, .87, .85, 0, 1.96, -4.52], [1.25, .7, 4.2, 0, 1.25, .8], [1.1, .5, .45, 0, 2.45, -3.0]] },
  },
  fixe: {
    essieux: '8x4', tFl: '32 T', id: 'fixe', nom: '8x4 flèche fixe 32 t', court: 'Flèche fixe', texte: 'Flèche dans l\'axe, deux treuils de 20 t, bras de remorquage long et deux bêches arrière. Le camion de tous les jours pour remorquer lourd.', prix: 140000, coul: 0xf2b705, grue: 0xc4161c,
    geo: { fixe: true, un: true, tour: [0, 2.15, 1.35], recul: 1, base: 5.1, sortie: 5.0, elMax: 48 * DEG, elMin: 10 * DEG, repos: 12 * DEG, poulie: .16, panier: [5.32, 2.15, 2.25], pieds: [[-1, 5.02, .80, 0], [1, 5.02, .80, 0]], course: .85, haut: .60 },
    masses: { m0: 25200, c0: [0, 1.08, .25], mt: 1300, yt: 1.9, mb: 2100, mx: 1100 }, fl: [.24, .31, 2.2], cap: capFixe(18, 32, 6, 9.5), capPan: pan(20, 5.2), treuil: 20e3, tPan: '20',
    e1: -4, piv: 3.11, pont: 3.42, moteur: .92, freins: [20000, 21000],
    spec: { m: 29700, com: [0, 1.25, .5], I: [2.2e5, 2.25e5, 3.2e4], groupe: 'camion', trainee: 7.4, roues: huit(-4, -2.05, 2.42, 3.80, 3300, 4100),
      boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, 1.35, 1.1, 0, 2.3, -4.4], [1.25, .82, 4.0, 0, 1.45, .85], [1.2, .7, .75, 0, 2.3, -2.3]] },
  },
  secours: {
    essieux: '8x4', id: 'secours', nom: '8x4 secours lourd 25 t', court: 'Secours lourd', texte: 'Coffres en escalier, flèche basse, panier noir et gros éclairage. Rapide sur la route, à l\'aise partout.', prix: 165000, coul: 0xffae00, grue: 0x17191b,
    geo: { fixe: true, un: true, tour: [0, 2.02, 1.55], recul: 1, base: 4.85, sortie: 3.95, elMax: 46 * DEG, elMin: 5 * DEG, repos: 9 * DEG, poulie: .16, panier: [5.32, 2.15, 1.95], pieds: [[-1, 5.02, .80, 0], [1, 5.02, .80, 0]], course: .85, haut: .60 },
    masses: { m0: 23800, c0: [0, 1.06, .2], mt: 1100, yt: 1.7, mb: 1700, mx: 900 }, fl: [.21, .27, 2.0], cap: capFixe(15, 25, 5.5, 8), capPan: pan(18, 5), treuil: 18e3, tPan: '18',
    e1: -4, piv: 3.11, pont: 3.2, moteur: 1.02, freins: [20000, 21000],
    spec: { m: 27500, com: [0, 1.2, .45], I: [2.05e5, 2.1e5, 3.0e4], groupe: 'camion', trainee: 7.4, roues: huit(-4, -2.05, 2.42, 3.80, 3150, 3700),
      boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, 1.45, 1.1, 0, 2.4, -4.4], [1.25, .7, 4.0, 0, 1.3, .85], [1.2, .8, .6, 0, 2.3, -2.45]] },
  },
  fixe6: {
    id: 'fixe6', nom: '6x4 flèche fixe 22 t', court: '6x4 flèche fixe', texte: 'Un essieu de moins et 1,20 m de moins que le 8x4 : il se faufile mieux. Deux treuils de 15 t et panier de 14 t.', prix: 85000, coul: 0x1c62b8, grue: 0xe9ebea, essieux: '6x4', dz: 1.2, tFl: '22 T',
    geo: { fixe: true, un: true, tour: [0, 2.12, 1.35], recul: 1, base: 5.1, sortie: 4.1, elMax: 48 * DEG, elMin: 10 * DEG, repos: 12 * DEG, poulie: .16, panier: [5.32, 2.15, 1.95], pieds: [[-1, 5.02, .80, 0], [1, 5.02, .80, 0]], course: .85, haut: .60 },
    masses: { m0: 19300, c0: [0, 1.05, .55], mt: 1100, yt: 1.9, mb: 1700, mx: 900 }, fl: [.21, .27, 2.0], cap: capFixe(13, 22, 4.5, 7), capPan: pan(14, 4), treuil: 15e3, tPan: '14',
    e1: -2.8, piv: 3.11, pont: 3.42, moteur: .78, freins: [20000, 19000],
    spec: { m: 23000, com: [0, 1.22, .8], I: [1.5e5, 1.55e5, 2.5e4], groupe: 'camion', trainee: 7.2, roues: essieux([-2.8], [2.42, 3.80], 3300, 4100),
      boites: [[1.2, .3, 4.6, 0, 1.0, .6], [1.22, 1.35, 1.1, 0, 2.3, -3.2], [1.25, .82, 3.4, 0, 1.45, 1.45], [1.2, .7, .5, 0, 2.3, -1.35]] },
  },
  court: {
    id: 'court', jante: 0x9aa1a6, nom: '4x2 dépanneuse courte 14 t', court: '4x2 courte', texte: 'La plus maniable : deux essieux, un rayon de braquage serré et de quoi remorquer un porteur ou un tracteur à vide.', prix: 45000, coul: 0xe9ebea, grue: 0xe2560c, essieux: '4x2', dz: 1.4, tFl: '14 T',
    geo: { fixe: true, un: true, tour: [0, 2.06, 1.30], recul: 1, base: 4.2, sortie: 3.4, elMax: 48 * DEG, elMin: 10 * DEG, repos: 12 * DEG, poulie: .16, panier: [4.42, 2.15, 1.65], pieds: [[-1, 4.12, .80, 0], [1, 4.12, .80, 0]], course: .85, haut: .60 },
    masses: { m0: 11900, c0: [0, 1.02, .05], mt: 800, yt: 1.8, mb: 1200, mx: 600 }, fl: [.19, .24, 1.7], cap: capFixe(8, 14, 3, 5), capPan: pan(9, 2.6), treuil: 10e3, tPan: '9',
    cuve: 300, e1: -2.6, piv: 2.75, pont: 3.9, moteur: .52, freins: [18500, 21000],
    spec: { m: 14500, com: [0, 1.2, .3], I: [7.6e4, 8.0e4, 1.6e4], groupe: 'camion', trainee: 6.8, roues: essieux([-2.6], [2.75], 3000, 4200),
      boites: [[1.2, .3, 4.0, 0, 1.0, .3], [1.22, 1.35, 1.1, 0, 2.3, -3.0], [1.25, .8, 2.9, 0, 1.45, 1.05], [1.2, .7, .35, 0, 2.3, -1.3]] },
  },
  plateau: {
    id: 'plateau', jante: 0x9aa1a6, nom: 'Plateau coulissant 7,2 t', court: 'Plateau léger', texte: 'Le plancher recule et bascule jusqu\'au sol, le treuil monte la voiture. Pour toutes les pannes de véhicules légers.', prix: 28000, coul: 0xf2b705, grue: 0xf2b705, essieux: '4x2', dz: 2.72, cuve: 120, charge: 2.9,
    carac: [['Plancher', '5,7 m'], ['Charge utile', '2,9 t'], ['Treuil', '3,6 t'], ['Course', '2,6 m']],
    geo: { fixe: true, pieds: [], repos: 0, plat: { y: .96, l: 1.06, z0: -.62, z1: 5.05, course: 2.6, piv: [.74, 3.35], incMax: 17 * DEG, treuil: [0, .17, .16] } },
    masses: { m0: 3850, c0: [0, .74, -.55], mp: 850 }, treuil: 3600, e1: -2.2, piv: 2.0, leger: { boite: [7.9, 4.4, 2.78, 1.88, 1.31, .93], arr: [7.4], tours: 1.65 }, pont: 2.55, moteur: .26, freins: [6400, 6800],
    spec: { m: 4700, com: [0, .8, 0], I: [1.15e4, 1.2e4, 2.6e3], groupe: 'camion', trainee: 4.6, roues: [[-.87, -2.2, 1, 0, 1250], [.87, -2.2, 1, 0, 1250], [-.80, 2.0, 0, 1, 1500], [.80, 2.0, 0, 1, 1500]].map(([x, z, dir, mot, N]) => ({ x, z, R: .354, N0: N * G, dir, mot: !!mot, dbl: !!mot, f: .09, Iw: mot ? 4.4 : 2.3 })),
      boites: [[.95, .16, 3.4, 0, .62, .35], [.98, .82, .95, 0, 1.24, -1.95]] },
  },
  alu: {
    id: 'alu', jante: 0x9aa1a6, nom: 'Plateau alu 8,5 t, cabine avancée', court: 'Plateau alu', texte: 'Cabine courte, plancher en alu plus long et treuil plus fort : il prend aussi les gros 4x4 et les fourgons.', prix: 43000, coul: 0xe9ebea, grue: 0xb3141a, essieux: '4x2', dz: 2.25, cuve: 150, charge: 3.9,
    carac: [['Plancher', '6,2 m'], ['Charge utile', '3,9 t'], ['Treuil', '4,5 t'], ['Course', '2,7 m']],
    geo: { fixe: true, alu: true, pieds: [], repos: 0, plat: { y: .97, l: 1.10, z0: -1.24, z1: 4.93, course: 2.7, piv: [.74, 3.02], incMax: 17 * DEG, treuil: [0, .17, .16] } },
    masses: { m0: 4250, c0: [0, .76, -.85], mp: 900 }, treuil: 4500, e1: -2.2, piv: 1.75, leger: { boite: [7.6, 4.25, 2.68, 1.8, 1.25, .89], arr: [7.1], tours: 1.65 }, pont: 2.7, moteur: .31, freins: [7000, 7400],
    spec: { m: 5150, com: [0, .8, 0], I: [1.3e4, 1.35e4, 2.8e3], groupe: 'camion', trainee: 5.2, roues: [[-.87, -2.2, 1, 0, 1420], [.87, -2.2, 1, 0, 1420], [-.80, 1.75, 0, 1, 1750], [.80, 1.75, 0, 1, 1750]].map(([x, z, dir, mot, N]) => ({ x, z, R: .354, N0: N * G, dir, mot: !!mot, dbl: !!mot, f: .09, Iw: mot ? 4.4 : 2.3 })),
      boites: [[.95, .16, 3.2, 0, .62, .05], [.98, .84, .84, 0, 1.36, -2.35]] },
  },
  bras: {
    id: 'bras', jante: 0x9aa1a6, nom: 'Plateau-grue 19 t', court: 'Plateau-grue', texte: 'Un grand plateau coulissant et une grue repliée derrière la cabine : il va chercher une voiture au fossé, la soulève et la pose sur son plancher.', prix: 98000, coul: 0xf2b705, grue: 0xf2b705, essieux: '4x2', dz: 1.0, cuve: 300, charge: 7.5, plaque: 'DP-719-PG',
    carac: [['Plancher', '6,7 m'], ['Charge utile', '7,5 t'], ['Grue', '4,2 t'], ['Portée', '8,3 m']],
    geo: { fixe: true, lourd: true, repos: 0, pieds: [[-1, -1.62, .98, .85], [1, -1.62, .98, .85]], course: 1.0, haut: .84, plat: { y: 1.27, l: 1.22, z0: -1.12, z1: 5.58, course: 2.9, piv: [1.02, 3.95], incMax: 19 * DEG, treuil: [0, .19, .18] },
      bras: { p: [-.86, 2.62, -1.62], l1: 2.10, l2: 2.05, d: .155, sortie: 4.1, elMin: -2 * DEG, elMax: 78 * DEG, plMin: -78 * DEG, max: 4.2, moment: 12.5, cab: -2.02, toit: 3.45 } },
    masses: { m0: 7600, c0: [0, .98, -.75], mp: 1350, mg: 1450 }, treuil: 6500, e1: -3.0, piv: 2.65, pont: 3.9, moteur: .50, freins: [16500, 18500],
    spec: { m: 10400, com: [0, 1.15, 0], I: [6.2e4, 6.5e4, 1.15e4], groupe: 'camion', trainee: 6.4, roues: essieux([-3.0], [2.65], 2700, 2600),
      boites: [[1.15, .24, 4.4, 0, .86, .6], [1.22, 1.3, 1.1, 0, 2.05, -3.32], [.30, .70, .30, -.70, 1.75, -1.62]] },
  },
  porte: {
    id: 'porte', nom: 'Tracteur et porte-engins 3 essieux', court: 'Porte-engins', texte: 'Semi surbaissée avec col de cygne et doubles rampes hydrauliques. Pour les engins de chantier et les camions qui ne roulent plus. La remorque se dételle et va avec tous les tracteurs.', prix: 118000, coul: 0xb3141a, grue: 0xb3141a, essieux: '4x2 + 3', dz: 2, cuve: 700, charge: 30,
    carac: [['Plancher', '8,6 m'], ['Charge utile', '30 t'], ['Treuil', '12 t'], ['Longueur', '17 m']],
    geo: { fixe: true, pieds: [], repos: 0 }, masses: { m0: 7900, c0: [0, .98, -.75] }, treuil: 12000, e1: -2, piv: 1.775, pont: 2.95, moteur: 1.0, freins: [20000, 21000], sellette: [0, 1.22, 1.22],
    spec: { m: 7900, com: [0, .98, -.75], I: [2.1e4, 2.2e4, 6.6e3], groupe: 'camion', trainee: 7.6, roues: [...[-1.04, 1.04].map(x => roue(x, -2, 1, false, 2850)), ...[-.93, .93].map(x => roue(x, 1.775, 0, true, 3300))], boites: [[1.05, .20, 2.75, 0, .92, -.30], [1.22, 1.35, 1.1, 0, 2.3, -2.4]] },
  },
  torpedo: {
    id: 'torpedo', nom: 'Tracteur torpédo V8 6x4', court: 'Torpédo V8', texte: 'Capot long, V8 de 650 ch et deux ponts moteurs. Il s\'attelle au porte-engins, livré avec si tu n\'en as pas.', prix: 164000, coul: 0x9d1218, grue: 0xb3141a, essieux: '6x4', dz: 1.4, pz: -1.65, cuve: 900, charge: 30, ech: [1.0, 4.14, -.20], fumee: 1, flex: .80,
    carac: [['Moteur', 'V8, 650 ch'], ['Charge utile', '30 t'], ['Treuil', '12 t sur la remorque']],
    geo: { fixe: true, pieds: [], repos: 0 }, masses: { m0: 10200, c0: [0, 1.04, -.95] }, treuil: 12000, e1: -2.6, piv: 1.81, pont: 2.95, moteur: 1.16, freins: [22000, 17500], sellette: [0, 1.22, 1.80],
    spec: { m: 10200, com: [0, 1.04, -.95], I: [3.4e4, 3.5e4, 7.4e3], groupe: 'camion', trainee: 7.2, roues: essieux([-2.6], [1.16, 2.46], 3700, 2500), boites: [[1.05, .20, 3.3, 0, .92, .15], [1.22, 1.22, 1.08, 0, 2.52, -1.10], [1.16, .62, .86, 0, 1.36, -3.05]] },
  },
  titan: {
    id: 'titan', nom: '6x4 torpédo V8 grue rotative 50 t', court: 'Torpédo rotative', texte: 'La grue rotative de 50 t sur un torpédo V8 à deux ponts : la même force, avec un essieu de moins et un capot devant.', prix: 352000, coul: 0x17191d, grue: 0xe2560c, essieux: '6x4', torpedo: true, dz: -.335, pz: -3.385, ech: [1.0, 4.14, -1.93], fumee: 1,
    geo: { tour: [0, 2.6, 1.35], recul: 1, base: 5.7, sortie: 6.6, elMax: 66 * DEG, elMin: -2 * DEG, repos: 12 * DEG, poulie: .29, panier: [5.48, 2.15, 1.95], bras_: [1.28, 2.0], dessus: 18 * DEG, pieds: [[-1, -1.1, 1.12, 2.2], [1, -1.1, 1.12, 2.2], [-1, 4.98, 1, 1.8], [1, 4.98, 1, 1.8]], course: 1.05, haut: .62 },
    masses: { m0: 25600, c0: [0, 1.06, .17], mt: 1900, yt: 1.9, mb: 2500, mx: 1600 }, fl: [.27, .33, 2.2], cap: capRot, capPan: pan(22.5, 5.6), treuil: 22.5e3, tPan: '22,5',
    e1: -4.335, piv: 3.1675, pont: 3.30, moteur: 1.16, freins: [26000, 21000],
    spec: { m: 31600, com: [0, 1.3, .65], I: [2.4e5, 2.45e5, 3.4e4], groupe: 'camion', trainee: 7.4, roues: essieux([-4.335], [2.48, 3.855], 5300, 5250), boites: null },
  },
  /* gros pneus simples, trois ponts moteurs, tout relevé de 26 cm ; avant : le treuil du pare-chocs, d'où sort son câble */
  baroud: {
    id: 'baroud', jante: 0x1b1d20, nom: 'Torpédo V8 6x6 tout-terrain', court: 'Torpédo 6x6', texte: 'Surélevé, gros pneus à crampons et trois ponts moteurs : il va chercher les camions dans la boue et les ravins. Flèche de 24 t, panier de 15 t et un treuil de 15 t dans le pare-chocs avant pour se sortir tout seul.', prix: 228000, coul: 0xe2560c, grue: 0x17191d, essieux: '6x6', torpedo: true, dz: .28, pz: -2.77, ech: [1.0, 4.40, -1.32], fumee: 1, cuve: 700, tFl: '24 T', plaque: 'DP-666-TT', adh: 1.06, treuilAv: 15e3,
    geo: { fixe: true, un: true, tour: [0, 2.30, 1.35], recul: 1, base: 4.38, sortie: 3.8, elMax: 50 * DEG, elMin: 10 * DEG, repos: 12 * DEG, poulie: .16, panier: [4.62, 2.15, 1.85], pieds: [[-1, 4.32, .80, 0], [1, 4.32, .80, 0]], course: .85, haut: .60, avant: [0, .99, -5.56] },
    masses: { m0: 17800, c0: [0, 1.22, .12], mt: 1000, yt: 2.0, mb: 1600, mx: 850 }, fl: [.21, .27, 1.8], cap: capFixe(14, 24, 5, 8), capPan: pan(15, 4.4), treuil: 16e3, tPan: '15',
    e1: -3.72, piv: 2.36, pont: 4.75, moteur: 1.16, freins: [22000, 22000],
    spec: { m: 21250, com: [0, 1.4, .5], I: [1.25e5, 1.3e5, 2.6e4], groupe: 'camion', trainee: 7.8, cram: 1, fr: .20, roues: [[-3.72, 1, 3250], [1.60, 0, 3690], [3.12, 0, 3690]].flatMap(([z, dir, N]) => [-1.04, 1.04].map(x => ({ x, z, R: .66, N0: N * G, dir, mot: true, dbl: false, f: .14, Iw: 46 }))),
      boites: [[1.05, .22, 3.9, 0, 1.12, .25], [1.22, 1.22, 1.08, 0, 2.78, -2.22], [1.16, .62, .86, 0, 1.64, -4.17], [1.25, .50, 2.65, 0, 1.55, 1.45], [1.18, .17, .16, 0, 1.0, -5.36]] },
  },
  colosse: {
    id: 'colosse', jante: 0xc4c9cd, nom: 'Torpédo V8 8x4 plateau-grue', court: 'Torpédo plateau-grue', texte: 'Capot long, quatre essieux, un plancher de 7,5 m et une grosse grue noire repliée derrière la cabine. Il porte un tracteur routier entier, ou va poser une charge à plus de 12 m.', prix: 298000, coul: 0xf0b000, grue: 0x17191b, essieux: '8x4', torpedo: true, dz: -.6, pz: -3.65, ech: [1.0, 4.14, -2.20], fumee: 1, cuve: 800, charge: 16, plaque: 'DP-880-VG',
    carac: [['Moteur', 'V8, 650 ch'], ['Plancher', '7,5 m'], ['Charge utile', '16 t'], ['Grue', '18 t'], ['Portée', '12,9 m'], ['Treuil', '12 t']],
    /* un pied : côté, z, x rentré, sortie de poutre, hauteur du patin rentré, course du vérin */
    geo: { fixe: true, lourd: true, haute: true, repos: 0, pieds: [[-1, -1.86, 1.10, 2.0, 1.17, 1.42], [1, -1.86, 1.10, 2.0, 1.17, 1.42], [-1, 5.43, 1.03, 0, .42, .70], [1, 5.43, 1.03, 0, .42, .70]], course: 1.42, haut: 1.17, plat: { y: 1.40, l: 1.22, z0: -1.05, z1: 6.45, course: 3.95, piv: [1.02, 5.75], incMax: 22 * DEG, treuil: [0, .19, .18], tet: .95, pres: .48 },
      bras: { p: [-.95, 3.05, -1.50], l1: 2.15, l2: 2.25, d: .20, sortie: 8.5, n: 5, doux: .45, ep: [.14, .17], elMin: -2 * DEG, elMax: 80 * DEG, plMin: -80 * DEG, max: 18, moment: 55, cab: -2.14, toit: 4.15 } },
    masses: { m0: 14000, c0: [0, 1.02, -.9], mp: 2300, mg: 4900 }, treuil: 12000, e1: -4.6, piv: 3.75, pont: 3.30, moteur: 1.16, freins: [20000, 21000],
    spec: { m: 21200, com: [0, 1.3, -.6], I: [1.9e5, 1.95e5, 2.6e4], groupe: 'camion', trainee: 7.4, roues: huit(-4.6, -1.15, 2.85, 4.65, 3900, 3900),
      boites: [[1.2, .28, 5.65, 0, .92, .25], [1.22, 1.22, 1.08, 0, 2.52, -3.10], [1.16, .62, .86, 0, 1.36, -5.05], [.24, .95, .26, -.95, 2.20, -1.50]] },
  },
};
/* ---------- Les voitures : pour se déplacer à plusieurs et tirer le porte-voiture ---------- */
const vl = (x0, x1, z, R, av, ar, mot, zr = z) => [[-x0, -z, 1, av], [x0, -z, 1, av], [-x1, zr, 0, ar], [x1, zr, 0, ar]].map(([x, z, dir, N], i) => ({ x, z, R, N0: N * G, dir: !!dir, mot: mot === 4 || (mot === 'av') === i < 2, dbl: false, f: .075, /* l'inertie de la roue suit la charge : trop légère, le frein ne mord plus à basse vitesse */ Iw: Math.max(1.3, N / 260) }));
const inertie = (m, L, l, h) => [m * (L * L + h * h) / 12, m * (L * L + l * l) / 12, m * (l * l + h * h) / 12];
const auto = o => ({ voiture: true, geo: { fixe: true, pieds: [], repos: 0 }, grue: 0x17191b, treuil: 0, moteur: 1, son: 'essence', tb: .16, dz: 0, ...o });
Object.assign(FICHES, {
  golf: auto({
    id: 'golf', nom: 'Compacte 5 portes turbo diesel préparée', court: 'Compacte TDI', texte: 'Une turbo diesel de 1999 au moteur gonflé à bloc : 400 ch et 900 Nm sur les roues avant. Elle a l\'air de rien, elle patine en troisième et elle crache un nuage noir quand on appuie. Vendue avec un porte-voiture si tu n\'en as pas.', prix: 16500, coul: 0x7f0d12, essieux: '4x2', cuve: 55, fumee: 1, son: 'diesel',
    carac: [['Moteur', '1.9 turbo diesel'], ['Puissance', '400 ch'], ['Couple', '900 Nm'], ['Places', '5'], ['Sur la remorque', '2,0 t']],
    mot: { type: 'diesel', cv: 400, nm: 900, n0: 850, n1: 2100, n2: 3100, nmax: 5000 }, boite: [3.5, 1.94, 1.29, .97, .76, .62], pont: 3.45, vmax: 76, patine: 1, adhV: 1.48, freins: [2500, 1250], masses: { m0: 1380, c0: [0, .53, -.22] },
    e1: -1.2675, piv: 1.2675, lum: [.60, .66, -1.95], ech: [-.42, .23, 1.98], pz: .12, attelage: [0, .43, 2.16], charge: 2.0,
    hab: { c: .42, h: .06, s: .345, la: .625, sol: .255, toit: 1.40, zb: -1.02, yb: .915, ar: .86, fin: 1.72 },
    spec: { m: 1380, com: [0, .53, -.22], I: inertie(1380, 4.15, 1.72, 1.4), groupe: 'camion', trainee: .75, roues: vl(.735, .728, 1.2675, .316, 405, 285, 'av'), boites: [[.82, .29, 2.0, 0, .56, -.05], [.60, .24, 1.12, 0, 1.12, .42]] },
  }),
  x6: auto({
    id: 'x6', nom: 'SUV coupé V8 M', court: 'SUV V8', texte: 'V8 biturbo de 575 ch et quatre roues motrices. Cinq places, 100 km/h en moins de cinq secondes, et il tire le porte-voiture chargé sans forcer. La remorque est livrée avec si tu n\'en as pas.', prix: 68000, coul: 0x0b1f4a, jante: 0x1b1d20, essieux: '4x4', cuve: 85,
    carac: [['Moteur', 'V8 biturbo'], ['Puissance', '575 ch'], ['Couple', '750 Nm'], ['Places', '5'], ['Sur la remorque', '2,7 t']],
    mot: { type: 'essence', cv: 575, nm: 750, n0: 700, n1: 2200, n2: 5000, nmax: 6900 }, boite: [4.71, 3.14, 2.11, 1.67, 1.29, 1, .84, .67], pont: 3.15, vmax: 70, freins: [3300, 2300], masses: { m0: 2400, c0: [0, .66, 0] },
    e1: -1.469, piv: 1.469, lum: [.72, .82, -2.10], ech: [-.62, .30, 2.50], pz: .15, attelage: [0, .43, 2.77], charge: 2.7,
    hab: { c: .715, h: .13, s: .375, la: .735, sol: .43, toit: 1.70, zb: -1.04, yb: 1.215, ar: .98, fin: 2.0, siege: 0x6b4128, bord: 0x2a2c30, cuir: 1, ecran: 1, insert: 0x7d8388 },
    spec: { m: 2400, com: [0, .66, 0], I: inertie(2400, 4.93, 1.96, 1.65), groupe: 'camion', trainee: 1.0, roues: vl(.835, .835, 1.469, .382, 600, 600, 4), boites: [[.94, .36, 2.36, 0, .70, .10], [.70, .28, 1.32, 0, 1.34, .45]] },
  }),
  pickup: auto({
    id: 'pickup', nom: 'Pick-up américain V8 4x4', court: 'Pick-up V8', texte: 'Cabine simple, grande benne et V8 de 400 ch sur les quatre roues. Le plus solide des utilitaires légers pour tirer le porte-voiture, livré avec si tu n\'en as pas.', prix: 39000, coul: 0xe9ebec, essieux: '4x4', cuve: 98, nb: 1,
    carac: [['Moteur', 'V8 essence'], ['Puissance', '400 ch'], ['Couple', '556 Nm'], ['Places', '2'], ['Sur la remorque', '2,7 t']],
    mot: { type: 'essence', cv: 400, nm: 556, n0: 650, n1: 2400, n2: 4200, nmax: 5800 }, boite: [4.71, 3.14, 2.10, 1.67, 1.29, 1, .84, .67], pont: 3.55, vmax: 50, freins: [4100, 2600], masses: { m0: 2450, c0: [0, 0.78, -0.115] },
    e1: -1.582, piv: 1.777, lum: [.80, 1.16, -2.30], ech: [.62, .42, 2.45], pz: -0.2, attelage: [0, .43, 2.80], charge: 2.7,
    hab: { c: .98, h: -.12, s: .485, la: .72, sol: .78, toit: 1.98, ar: 0 },
    spec: { m: 2450, com: [0, 0.78, -0.115], I: inertie(2450, 5.2, 2.1, 1.95), groupe: 'camion', trainee: 1.35, roues: vl(0.836, 0.836, 1.582, 0.4268, 690, 535, 4, 1.777), boites: [[.98, .38, 2.56, 0, .82, 0], [.80, .36, .76, 0, 1.56, -.20]] },
  }),
  break: auto({
    id: 'break', nom: 'Break familial 6 cylindres', court: 'Break 6 cylindres', texte: 'Un grand break allemand de 390 ch à quatre roues motrices : cinq vraies places, un toit vitré et de quoi suivre le SUV coupé. Livré avec le porte-voiture si tu n\'en as pas.', prix: 46000, coul: 0x3c4249, essieux: '4x4', cuve: 66,
    carac: [['Moteur', '6 cylindres turbo'], ['Puissance', '390 ch'], ['Couple', '520 Nm'], ['Places', '5'], ['Sur la remorque', '2,2 t']],
    mot: { type: 'essence', cv: 390, nm: 520, n0: 750, n1: 2300, n2: 5000, nmax: 6500 }, boite: [5.35, 3.24, 2.25, 1.64, 1.21, 1, .87, .72, .60], pont: 3.07, vmax: 69, freins: [2900, 1900], masses: { m0: 1865, c0: [0, 0.56, -0.059] },
    e1: -1.56, piv: 1.284, lum: [.68, .66, -2.12], ech: [.59, .32, 2.30], pz: -0.02, attelage: [0, .43, 2.55], charge: 2.2,
    hab: { c: .47, h: -.08, s: .403, la: .69, sol: .29, toit: 1.40, ar: .92 },
    spec: { m: 1865, com: [0, 0.56, -0.059], I: inertie(1865, 4.75, 1.82, 1.44), groupe: 'camion', trainee: 0.72, roues: vl(0.771, 0.771, 1.56, 0.324, 440, 492, 4, 1.284), boites: [[.86, .29, 2.30, 0, .56, 0], [.62, .23, 1.42, 0, 1.13, .52]] },
  }),
  suv: auto({
    id: 'suv', nom: 'SUV compact diesel', court: 'SUV compact', texte: 'Une voiture de tous les jours : 136 ch, cinq places et peu de gazole. Elle tire le porte-voiture avec une petite auto dessus, pas plus. Livrée avec si tu n\'en as pas.', prix: 21000, coul: 0x3f7d1c, jante: 0x17191c, essieux: '4x2', cuve: 50, son: 'diesel',
    carac: [['Moteur', '1.6 turbo diesel'], ['Puissance', '136 ch'], ['Couple', '320 Nm'], ['Places', '5'], ['Sur la remorque', '1,6 t']],
    mot: { type: 'diesel', cv: 136, nm: 320, n0: 800, n1: 1900, n2: 2700, nmax: 4700 }, boite: [3.95, 2.28, 1.46, 1.05, .84, .70, .60], pont: 3.9, vmax: 55, freins: [2500, 1450], masses: { m0: 1450, c0: [0, 0.58, -0.297] },
    e1: -1.394, piv: 1.258, lum: [.68, .68, -1.98], ech: [.55, .30, 2.22], pz: 0.02, attelage: [0, .43, 2.47], charge: 1.6,
    hab: { c: .50, h: -.10, s: .37, la: .68, sol: .32, toit: 1.42, ar: .72, ca: .495 },
    spec: { m: 1450, com: [0, 0.58, -0.297], I: inertie(1450, 4.4, 1.82, 1.5), groupe: 'camion', trainee: 0.8, roues: vl(0.78, 0.78, 1.394, 0.3315, 425, 300, 'av', 1.258), boites: [[.87, .31, 2.10, 0, .62, .08], [.63, .25, 1.15, 0, 1.18, .30]] },
  }),
  petit: auto({
    id: 'petit', nom: 'Petit SUV urbain essence', court: 'Petit SUV', texte: 'Le plus court de tous, facile à garer et facile à charger sur un plateau. 160 ch sous le capot, cinq places. Livré avec le porte-voiture si tu n\'en as pas.', prix: 19000, coul: 0x8d867a, essieux: '4x2', cuve: 48,
    carac: [['Moteur', '1.5 turbo essence'], ['Puissance', '160 ch'], ['Couple', '250 Nm'], ['Places', '5'], ['Sur la remorque', '1,5 t']],
    mot: { type: 'essence', cv: 160, nm: 250, n0: 800, n1: 1700, n2: 4000, nmax: 6300 }, boite: [3.9, 2.4, 1.6, 1.18, .92, .76, .62], pont: 4.1, vmax: 54, freins: [2450, 1400], masses: { m0: 1390, c0: [0, 0.6, -0.211] },
    e1: -1.3235, piv: 1.3435, lum: [.68, .88, -1.93], ech: [.50, .30, 2.05], pz: 0.05, attelage: [0, .43, 2.34], charge: 1.5,
    hab: { c: .54, h: 0, s: .37, la: .66, sol: .34, toit: 1.48, ar: .77, ca: .58 },
    spec: { m: 1390, com: [0, 0.6, -0.211], I: inertie(1390, 4.2, 1.76, 1.54), groupe: 'camion', trainee: 0.82, roues: vl(0.747, 0.747, 1.3235, 0.333, 405, 290, 'av', 1.3435), boites: [[.84, .32, 2.02, 0, .68, .04], [.61, .27, 1.05, 0, 1.24, .42]] },
  }),
  /* le fourgon d'assistance : une pompe, un réservoir pliable, l'outillage. places() lit « hab » */
  assistance: auto({
    id: 'assistance', assistance: true, nom: 'Fourgon d\'assistance poids lourds', court: 'Fourgon d\'assistance', texte: 'L\'atelier roulant : une pompe pour vider les citernes, deux tuyaux de 20 m, un réservoir pliable de 8 000 L, l\'établi et l\'outillage. Rampe orange et projecteurs. Il tire aussi le porte-voiture.', prix: 39000, coul: 0xf2b705, essieux: '4x2', cuve: 90, nb: 1, son: 'diesel',
    carac: [['Moteur', 'Diesel 3.0'], ['Puissance', '180 ch'], ['Couple', '430 Nm'], ['Places', '2'], ['Pompe', '8 000 L en 45 s'], ['Réservoir pliable', '8 000 L']],
    mot: { type: 'diesel', cv: 180, nm: 430, n0: 750, n1: 1500, n2: 2700, nmax: 4000 }, boite: [4.7, 3.13, 2.1, 1.67, 1.29, 1, .84, .67], pont: 3.9, vmax: 39, freins: [4800, 3600], masses: { m0: 4050, c0: [0, .86, -.10] },
    e1: -2.1179, piv: 1.5802, lum: [.744, 1.06, -2.78], ech: [-.72, .36, 2.30], pz: -1.52, attelage: [0, .46, 2.86], charge: 2.5,
    hab: { c: 1.10, h: -1.22, s: .5022, la: .84, sol: .60, toit: 2.05, zb: -2.35, yb: 1.45, ar: 0, fin: -.82, siege: 0x3b3f44, e: .05 },
    spec: { m: 4050, com: [0, .86, -.10], I: inertie(4050, 5.8, 2.1, 2.2), groupe: 'camion', trainee: 2.4, roues: vl(.91994, .91994, 2.1179, .3787, 925, 1100, 'ar', 1.5802), boites: [[1.02, .42, 2.86, 0, .86, -.28], [.94, .48, 2.02, 0, 1.74, .58]] },
  }),
  /* le fourgon pneus : machine à pneus sur coulisse, sortie par la porte latérale */
  pneus: auto({
    id: 'pneus', pneus: true, nom: 'Fourgon pneus poids lourds', court: 'Fourgon pneus', texte: 'L\'atelier pneus sur roues : la machine sort par la porte latérale sur sa coulisse, groupe hydraulique, compresseur, cric et pneus de camion à bord.', prix: 64000, coul: 0xf2b705, essieux: '4x2', cuve: 75, nb: 1, son: 'diesel',
    carac: [['Moteur', 'Diesel 3.0 V6'], ['Puissance', '190 ch'], ['Couple', '440 Nm'], ['Places', '2'], ['Machine à pneus', '13 à 26 pouces'], ['Pneus à bord', '4']],
    mot: { type: 'diesel', cv: 190, nm: 440, n0: 750, n1: 1500, n2: 2700, nmax: 4200 }, boite: [5.0, 2.61, 1.52, 1, .78, .68], pont: 3.9, vmax: 39, freins: [4800, 4000], masses: { m0: 4400, c0: [0, .92, .50] },
    e1: -1.9271, piv: 2.4094, lum: [.74, .98, -2.68], ech: [-.62, .33, 3.60], pz: -1.00, attelage: [0, .42, 4.20], charge: 2.5,
    hab: { c: 1.19, h: -.80, s: .4813, la: .82, sol: .62, toit: 2.40, zb: -2.0, yb: 1.50, ar: 0, fin: -.42, siege: 0x3b3f44, e: .05 },
    spec: { m: 4400, com: [0, .92, .50], I: inertie(4400, 6.9, 2.0, 2.7), groupe: 'camion', trainee: 2.7, roues: vl(.8361, .8361, 1.9271, .3668, 980, 1220, 'ar', 2.4094), boites: [[.96, .38, 3.40, 0, .82, .55], [.88, .66, 2.55, 0, 1.98, 1.35]] },
  }),
  fourgon: auto({
    id: 'fourgon', nom: 'Fourgon américain V8', court: 'Fourgon V8', texte: 'Un vieux fourgon de 1992 : V8 qui gronde, propulsion et beaucoup de place derrière. Il ne va pas vite, mais il tire fort. Livré avec le porte-voiture si tu n\'en as pas.', prix: 14500, coul: 0x101113, essieux: '4x2', cuve: 125, nb: 1,
    carac: [['Moteur', 'V8 essence'], ['Puissance', '210 ch'], ['Couple', '420 Nm'], ['Places', '2'], ['Sur la remorque', '2,5 t']],
    mot: { type: 'essence', cv: 210, nm: 420, n0: 600, n1: 1900, n2: 3000, nmax: 4600 }, boite: [3.06, 1.63, 1, .70], pont: 3.73, vmax: 44, freins: [3500, 2200], masses: { m0: 2250, c0: [0, 0.76, -0.239] },
    e1: -1.876, piv: 1.384, lum: [.68, .98, -2.52], ech: [.62, .36, 2.52], pz: -1.05, attelage: [0, .43, 2.70], charge: 2.5,
    hab: { c: .84, h: -1.02, s: .41, la: .84, sol: .60, toit: 1.94, zb: -1.95, yb: 1.42, ar: 0, fin: -.50, siege: 0x5a5f66, e: .09 },
    spec: { m: 2250, com: [0, 0.76, -0.239], I: inertie(2250, 5.1, 2.0, 2.0), groupe: 'camion', trainee: 1.6, roues: vl(0.862, 0.862, 1.876, 0.3641, 560, 565, 'ar', 1.384), boites: [[.96, .36, 2.42, 0, .78, -.03], [.84, .42, 2.05, 0, 1.52, .18]] },
  }),
});
/* la remorque : elle n'appartient à aucun tracteur */
export const REMORQUE = {
      geo: { y: .90, l: 1.27, z0: -5.15, z1: 3.15, yc: 1.48, c0: -10.35, c1: -6.35, pivot: [0, 1.22, -9.35], r: [.38, 1.24], lr: 3.55, leve: -88 * DEG, basse: 17 * DEG },
      spec: { m: 10400, com: [0, .72, -2.1], I: [1.35e5, 1.4e5, 8.8e3], groupe: 'charge', trainee: 1.2, fr: .5, roues: [.9, 2.25, 3.6].flatMap(z => [-1, 1].map(s => ({ x: s * .96, z: z - 2.25, R: .40, N0: 2700 * G, dir: false, mot: true, dbl: true, f: .1, Iw: 14 }))),
        boites: [[1.25, .13, 4.1, 0, .72, -1.0], [1.25, .10, 1.95, 0, 1.36, -8.35]] },
};
FICHES.titan.spec.boites = [...FICHES.rotator.spec.boites.filter(b => b[5] > -1.5), [1.22, 1.22, 1.08, 0, 2.52, -2.835], [1.16, .62, .86, 0, 1.36, -4.785]];
/* ---------- Le même sur quatre trains de chenilles : relevé de 34 cm, il flotte sur la boue, mais il ne dépasse pas 55 km/h ---------- */
{ const t = FICHES.titan, tc = (x, z, za, dir, N) => ({ x, z, za, R: .40, N0: N * G, dir: !!dir, mot: true, dbl: false, f: .12, Iw: 26 }), e1 = t.e1, pv = t.piv;
  FICHES.chenille = { ...t, id: 'chenille', chen: true, nom: 'Torpédo V8 à chenilles, grue rotative 50 t', court: 'Torpédo chenilles', texte: 'Quatre trains de chenilles à la place des roues : il flotte sur la boue et la neige là où les autres restent plantés. Grue rotative de 50 t, panier de 22,5 t et un treuil de 18 t dans le pare-chocs. Il ne dépasse pas 55 km/h.', prix: 420000, coul: 0xb3121a, grue: 0x1a55c4, essieux: 'chenilles', plaque: 'DP-950-CH', adh: 1.08, treuilAv: 18e3, vmax: 15.0, brMax: 33 * DEG, pont: 3.75, freins: [11500, 11500],
    geo: { ...t.geo, course: 1.30, avant: [0, .73, e1 - 1.84] }, masses: { ...t.masses, m0: 28600, c0: [0, .96, .17] },
    spec: { ...t.spec, m: 34600, com: [0, 1.2, .64], I: [2.6e5, 2.68e5, 3.8e4], cram: 2, leve: .34, fr: .12, roues: [...[-.30, .30].flatMap(z => [-1.06, 1.06].map(x => tc(x, e1 + z, e1, 1, 2910))), ...[-.97, -.323, .323, .97].flatMap(z => [-.99, .99].map(x => ({ ...tc(x, pv + z, undefined, 0, 2870), suit: true })))] } }; }
