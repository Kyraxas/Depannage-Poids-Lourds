// Dépannage Poids Lourds : les voitures et les véhicules de service à dépanner, avec leur fiche physique tirée du modèle.
import { G } from './phys.js';
import { CLIENTS } from './depanneuse.js';
/* nom, masse, puis pour les lourds la charge avant */
export const LEGERS = { compact: ['Petite citadine', 940], citadine: ['Citadine', 1180], berline: ['Berline', 1520], break: ['Break', 1590], coupe: ['Coupé', 1380], monospace: ['Monospace', 1890], toutterrain: ['Tout-terrain', 1820], suv: ['Grand 4x4', 2320], pickup: ['Pick-up', 2150], sport: ['Voiture de sport', 1290] };
export const LOURDS = { bus: ['Autobus', 11200], pompiers: ['Camion de pompiers', 13400], benne: ['Benne à ordures', 14600] };
/* m : la fiche lue dans v_nom.json */
export function inscrire(nom, m) {
  if (CLIENTS[nom]) return; const [titre, M] = LEGERS[nom] || LOURDS[nom], leger = nom in LEGERS, [a, b] = m.L, L = b - a, l = Math.min(m.l, leger ? 2.0 : 2.56), h = m.h, za = Math.min(...m.roues.map(r => r[1])), zb = Math.max(...m.roues.map(r => r[1])), n = m.roues.length, cy = leger ? .36 * h : .40 * h, cz = leger ? -.06 * (zb - za) : .04;
  const N = r => { const av = r[1] < za + .2, d = zb - za, q = Math.min(...m.roues.filter(x => x[1] > za + .2).map(x => x[1])), arr = (q + zb) / 2; const fa = (arr - cz) / (arr - za); return M * G * (av ? fa / 2 : (1 - fa) / (n - 2)); };
  const y0 = leger ? .30 : .42, y1 = leger ? h * .60 : h * .97, x = l / 2 - (leger ? .1 : .06), boites = [[x, (y1 - y0) / 2, L / 2 - .06, 0, (y0 + y1) / 2, (a + b) / 2]]; if (leger) boites.push([x - .16, h * .18, L * (nom === 'monospace' || nom === 'suv' || nom === 'break' ? .30 : .20), 0, h * .78, (a + b) / 2 + L * (nom === 'pickup' ? -.04 : .06)]);
  CLIENTS[nom] = { nom: titre, leger, m: M, com: [0, cy, cz], I: [M / 12 * (L * L * .8 + h * h), M / 12 * (L * L * .85 + l * l), M / 12 * (l * l + h * h) * .9], groupe: 'charge', trainee: leger ? .9 : 6, fr: .35, boites, voiture: nom,
    roues: m.roues.map(r => ({ x: r[0], z: r[1], R: r[2], N0: N(r), dir: r[1] < za + .2, mot: r[1] > za + .2, dbl: !leger && r[1] > za + .2, f: leger ? .085 : .1, Iw: leger ? .5 * 18 * r[2] * r[2] * 1.6 : undefined })),
    essieu: leger ? undefined : [0, m.roues[0][2] * .73, za], ancres: [{ nom: 'anneau avant', p: [0, leger ? .36 : .62, a + .04] }, { nom: 'anneau arrière', p: [0, leger ? .38 : .66, b - .04] }, ...(leger ? [{ nom: 'sangles de levage aux roues', p: [0, h + .72, cz] }] : [{ nom: 'châssis avant gauche', p: [-.5, .62, a + .3] }, { nom: 'châssis avant droit', p: [.5, .62, a + .3] }])] };
}
/* la chargeuse sur pneus : freinée quand rien ne la tire, elle se laisse treuiller */
CLIENTS.chargeuse = { nom: 'Chargeuse sur pneus', leger: true, engin: true, m: 9200, com: [0, .92, .35], I: [2.2e4, 2.3e4, 6.2e3], groupe: 'charge', trainee: 4, fr: .4, boites: [[.62, .62, 1.35, 0, 1.2, 1.3], [.66, .9, .72, 0, 2.05, .16], [1.16, .42, .55, 0, 1.52, -2.72], [.5, .4, 1.2, 0, 1.2, -1.5]], roues: [[-.92, -1.38], [.92, -1.38], [-.92, 1.38], [.92, 1.38]].map(([x, z]) => ({ x, z, R: .68, N0: 2300 * G, dir: z < 0, mot: z > 0, dbl: true, f: .06, Iw: 40 })), ancres: [{ nom: 'anneau arrière', p: [0, .62, 2.76] }, { nom: 'anneau avant', p: [0, .60, -1.86] }] };
