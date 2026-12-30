// Dépannage Poids Lourds : la fiche technique de chaque véhicule de la flotte. Tout ce qui change d'un camion à l'autre est ici.
// Ordres de grandeur pris sur de vraies machines : 8x4 rotative de 50 t, 8x4 à flèche fixe de 30 à 35 t avec bras de remorquage.
import { clamp, lerp, DEG, G } from './phys.js';
/* distance entre l'essieu porté et l'axe où pivote la traverse du panier */
export const AXE_T = .25;
const roue = (x, z, dir, mot, N) => ({ x, z, R: .522, N0: N * G, dir, mot, dbl: mot, f: .1 });
const huit = (a, b, c, d, av, ar) => [[-1.04, a, 1, false, av], [1.04, a, 1, false, av], [-1.04, b, 1, false, av], [1.04, b, 1, false, av], [-.93, c, 0, true, ar], [.93, c, 0, true, ar], [-.93, d, 0, true, ar], [.93, d, 0, true, ar]].map(r => roue(...r));
/* Ce que la flèche peut porter, en tonnes, selon son allongement (0 à 1) et son angle. */
const capRot = (e, el) => { const d = el / DEG, a = 28 + 22 * clamp(d / 30, 0, 1), b = d < 30 ? lerp(5.9, 7.1, clamp(d / 30, 0, 1)) : lerp(7.1, 12.5, clamp((d - 30) / 36, 0, 1)); return a * Math.pow(b / a, Math.pow(e, .8)); };
const capFixe = (a0, a1, b0, b1) => (e, el) => { const k = clamp((el / DEG - 8) / 34, 0, 1), a = lerp(a0, a1, k), b = lerp(b0, b1, k); return a * Math.pow(b / a, Math.pow(e, .85)); };
const pan = (a, b) => e => lerp(a, b, Math.pow(e, .75));

export const FICHES = {
  rotator: {
    id: 'rotator', nom: '8x4 grue rotative 50 t', court: 'Grue rotative', texte: 'Flèche qui tourne sur 360 degrés, quatre stabilisateurs, deux treuils de 22,5 t. Pour les relevages lourds.', prix: 780000, coul: 0xc3161c, grue: 0xe9ebea,
    geo: { tour: [0, 2.6, 1.35], recul: 1, base: 5.7, sortie: 6.6, elMax: 66 * DEG, elMin: -2 * DEG, repos: 12 * DEG, poulie: .29, panier: [5.4, 1.8, 1.95], pieds: [[-1, -1.1, 1.12, 2.2], [1, -1.1, 1.12, 2.2], [-1, 4.98, 1, 1.8], [1, 4.98, 1, 1.8]], course: 1.05, haut: .62 },
    masses: { m0: 25000, c0: [0, 1.05, .4], mt: 1900, yt: 1.9, mb: 2500, mx: 1600 }, fl: [.27, .33, 2.2], cap: capRot, capPan: pan(22.5, 5.6), treuil: 22.5e3, tPan: '22,5',
    e1: -4, piv: 3.1675, pont: 3.42, moteur: 1, freins: [20000, 21000],
    spec: { m: 31000, com: [0, 1.3, .6], I: [2.3e5, 2.35e5, 3.4e4], groupe: 'camion', trainee: 7.2, roues: huit(-4, -2.05, 2.48, 3.855, 3250, 4500),
      boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, .87, .85, 0, 1.96, -4.52], [1.25, .7, 4.2, 0, 1.25, .8], [1.1, .5, .45, 0, 2.45, -3.0], [.45, .95, .15, 0, 1.35, 5.33]] },
  },
  fixe: {
    id: 'fixe', nom: '8x4 flèche fixe 32 t', court: 'Flèche fixe', texte: 'Flèche dans l\'axe, deux treuils de 20 t, bras de remorquage long et deux bêches arrière. Le camion de tous les jours pour remorquer lourd.', prix: 420000, coul: 0xf2b705, grue: 0xc4161c,
    geo: { fixe: true, tour: [0, 2.6, 1.35], recul: 1, base: 5.9, sortie: 4.2, elMax: 46 * DEG, elMin: 10 * DEG, repos: 10 * DEG, poulie: .16, panier: [5.32, 1.8, 2.25], repPhi: 84 * DEG, pieds: [[-1, 5.02, .80, 0], [1, 5.02, .80, 0]], course: .85, haut: .60 },
    masses: { m0: 25200, c0: [0, 1.08, .25], mt: 1300, yt: 1.9, mb: 2100, mx: 1100 }, fl: [.24, .31, 2.2], cap: capFixe(18, 32, 6, 9.5), capPan: pan(20, 5.2), treuil: 20e3, tPan: '20',
    e1: -4, piv: 3.11, pont: 3.42, moteur: .92, freins: [20000, 21000],
    spec: { m: 29700, com: [0, 1.25, .5], I: [2.2e5, 2.25e5, 3.2e4], groupe: 'camion', trainee: 7.4, roues: huit(-4, -2.05, 2.42, 3.80, 3300, 4100),
      boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, 1.35, 1.1, 0, 2.3, -4.4], [1.25, .82, 4.0, 0, 1.45, .85], [1.2, .7, .75, 0, 2.3, -2.3], [.45, 1.05, .2, 0, 1.45, 5.2]] },
  },
  secours: {
    id: 'secours', nom: '8x4 secours lourd 25 t', court: 'Secours lourd', texte: 'Coffres en escalier, flèche basse, panier noir et gros éclairage. Rapide sur la route, à l\'aise partout.', prix: 360000, coul: 0xffae00, grue: 0x17191b,
    geo: { fixe: true, tour: [0, 2.32, 1.55], recul: 1, base: 5.2, sortie: 3.6, elMax: 44 * DEG, elMin: 5 * DEG, repos: 5 * DEG, poulie: .16, panier: [5.32, 1.8, 1.95], repPhi: 80 * DEG, pieds: [[-1, 5.02, .80, 0], [1, 5.02, .80, 0]], course: .85, haut: .60 },
    masses: { m0: 23800, c0: [0, 1.06, .2], mt: 1100, yt: 1.7, mb: 1700, mx: 900 }, fl: [.21, .27, 2.0], cap: capFixe(15, 25, 5.5, 8), capPan: pan(18, 5), treuil: 18e3, tPan: '18',
    e1: -4, piv: 3.11, pont: 3.2, moteur: 1.02, freins: [20000, 21000],
    spec: { m: 27500, com: [0, 1.2, .45], I: [2.05e5, 2.1e5, 3.0e4], groupe: 'camion', trainee: 7.4, roues: huit(-4, -2.05, 2.42, 3.80, 3150, 3700),
      boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, 1.45, 1.1, 0, 2.4, -4.4], [1.25, .7, 4.0, 0, 1.3, .85], [1.2, .8, .6, 0, 2.3, -2.45], [.45, .95, .2, 0, 1.35, 5.2]] },
  },
};
