// Dépannage Poids Lourds : l'entreprise. Argent, réputation, appels des clients, factures et achats. Aucune image ici.
import { ROUTES, LIEUX_M, hauteur, distRoute, horsDalles, ENTREE, rect, BOUES, RAVIN } from './monde.js';
import { derriere } from './ensemble.js';
import { PRIXPNEU, PLACESP } from './tarifs.js'; export { PRIXPNEU, PLACESP };
const PI = Math.PI, cl = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.random() * l.length | 0], ent = (a, b) => a + Math.random() * (b - a);
export const euros = v => Math.round(v).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' €';
/* points de réputation pour chaque étoile */
export const PALIERS = [0, 40, 110, 220, 380, 600], etoiles = p => { let n = 0; while (n < 5 && p >= PALIERS[n + 1]) n++; return n; };
export const GASOIL = 1.72, REPRISE = .6;
export const PEINTURE = 450, PRIXSAC = 1900;
/* améliorations d'un camion, à l'atelier */
export const AMELIO = [['moteur', 'Moteur reprogrammé', '+ 9 % de couple à chaque étape', 3, 6500], ['pneus', 'Pneus neige et chantier', '+ 7 % d\'adhérence à chaque étape', 2, 4200], ['treuil', 'Treuils renforcés', '+ 12 % de force à chaque étape', 2, 7800], ['cuve', 'Grand réservoir', '+ 200 litres', 1, 1900]];
/* l'entretien : ce qui s'use, en combien de mètres, à partir de quand ça se sent, ce que ça coûte sur un camion (par roue pour les pneus) et sur une voiture */
export const ENTRETIEN = { pneus: ['Pneus', 'Usés, ils glissent et le camion s\'arrête plus tard.', 62000, .55, .28, 390, 105], freins: ['Plaquettes et disques', 'Usés, il faut freiner bien plus tôt.', 5200, .60, .42, 1480, 320], vidange: ['Vidange et filtres', 'Sans vidange, le moteur perd de la force et boit plus.', 42000, .75, .18, 560, 140] };
export const prixEntretien = (k, d) => { const q = ENTRETIEN[k]; return d.voiture ? q[6] * (k === 'pneus' ? 4 : 1) : q[5] * (k === 'pneus' ? d.roues.reduce((a, r) => a + (r.dbl ? 2 : 1), 0) : 1); };
export const neufs = () => ({ pneus: 0, freins: 0, vidange: 0 });
/* ce qu'il reste de force quand c'est usé */
export const reste = (us, k) => { const [, , , de, perte] = ENTRETIEN[k]; return 1 - perte * cl((us[k] - de) / (1 - de), 0, 1); };
export const etatMot = u => u < .4 ? 'bon' : u < .7 ? 'correct' : u < .92 ? 'à prévoir' : 'urgent';
/* la fourrière, l'équipe, le terrain et les travaux */
export const NEUF = () => ({ garde: [], equipe: {}, sortie: null, terrain: false, portail: false, jours: 0, tj: 0, bilan: null, sacs: 0, pneus: 0 });
export const neuve = (nom = '') => ({ mode: 'carriere', nom, argent: 20000, rep: 0, possede: ['court'], amelio: {}, gasoil: {}, objets: [], offres: [], mission: null, faites: 0, factures: [], num: 1, attend: 4, agrandi: false, ...NEUF() });
export const libre = () => ({ mode: 'libre', nom: '', argent: 0, rep: 0, possede: null, amelio: {}, gasoil: {}, objets: [], offres: [], mission: null, faites: 0, factures: [], num: 1, attend: 0, agrandi: false, ...NEUF() });

/* ---------- Lieux ---------- */
const cap = (tx, tz) => Math.atan2(-tx, -tz), loin = r => horsDalles(r.x, r.z) > 20 && !(r.z > 40 && r.z < 60 && Math.abs(r.x) < 34) && !(r.x < -396 && r.z > -20 && r.z < 130), TOTAL = ROUTES.reduce((a, R) => a + R.l.length, 0);
/* un point du bord d'une route ; s = 1 : dans le sens du tracé, voie de droite. r porte sa route et son rang */
const bord = (o, ok = () => true) => { for (let k = 0; k < 600; k++) { let i = Math.random() * TOTAL | 0, R; for (R of ROUTES) { if (i < R.l.length) break; i -= R.l.length; } const r = R.l[i]; if (!R.boucle && (i < 26 || i > R.l.length - 26) || !loin(r) || !ok(r, i, R)) continue; const s = Math.random() < .5 ? 1 : -1, x = r.x - r.tz * o * s, z = r.z + r.tx * o * s; return { x, z, r, i, s, cap: cap(r.tx * s, r.tz * s) }; } return null; };
const droit = (r, i, R, e = 14) => { const l = R.l, n = l.length, a = l[(i + e) % n], b = l[(i - e + n) % n]; return Math.abs(r.tx * a.tz - r.tz * a.tx) < .07 && Math.abs(r.tx * b.tz - r.tz * b.tx) < .07; };
const plat = r => Math.abs(hauteur(r.x + r.tx * 5, r.z + r.tz * 5) - hauteur(r.x - r.tx * 5, r.z - r.tz * 5)) < .3;
const q = (y, r = 0) => { const a = Math.sin(y / 2), b = Math.cos(y / 2), c = Math.sin(r / 2), d = Math.cos(r / 2); return { x: a * 0 + b * 0 + 0, y: a * d, z: b * c, w: b * d, x2: a * c }; };
export const tourne = (y, r = 0) => { const k = q(y, r); return { x: k.x2, y: k.y, z: k.z, w: k.w }; };
const AUTOS = ['compact', 'citadine', 'berline', 'break', 'coupe', 'monospace', 'toutterrain', 'suv', 'pickup', 'sport'], PARTI = ['Assistance Mobilité', 'Madame Fabre', 'Monsieur Castel', 'Assurances du Rouergue', 'Taxi Bonnet', 'Auto-école du Pont', 'Madame Serres', 'Monsieur Delmas', 'Garage Lacoste'];
const TEINTES = [0x1d4e89, 0x2e7d4f, 0xd9d9d4, 0x8c2f1b, 0xc98a12, 0x37474f, 0x6a1b4d, 0x0f6f78, 0xb23a48, 0x1b1f24];
const BOITES = ['Transports Morel', 'Fret du Causse', 'Gravier et Fils', 'Primeurs Lantin', 'Transvallée', 'Scierie Aubrac', 'Froid Express Sud', 'Béton du Lot', 'Messageries Pinel', 'Déménagements Roussel', 'Céréales Duthil', 'Location Garrigue'];

const CONTRATS = ['Autoroutes du Massif', 'Assurances du Rouergue', 'Mutuelle des Transporteurs', 'Conseil départemental', 'Assistance Europe Route'];

/* ---------- Les sortes d'appels ---------- */
/* le réservoir attend, plié, dans le fourgon */
const SACPLIE = { k: 'r', t: 8, p: [-590, -50, -590], q: { x: 0, y: 0, z: 0, w: 1 } };
/* une citerne acceptée avant la 1.13 : on lui ajoute son réservoir */
export const aJour = m => m?.type === 'citerne' && m.corps?.length === 1 ? { ...m, corps: [...m.corps, { ...SACPLIE, cle: m.id + '-1' }], etapes: TYPES.citerne.etapes, etape: Math.min(m.etape | 0, 3) } : m;
export const TYPES = {
  panne: { dest: ['depot', 'zone', 'garage'], nom: 'Panne sur la route', niv: 0, base: 2400, but: 9, rep: 9, texte: (v, b) => `${b} : ${v} en panne moteur au bord de la route. À déposer LIEU.`,
    fait(niv, gros) { const t = gros && Math.random() < .55 ? pick(['bus', 'benne', 'pompiers']) : Math.random() < .6 ? 'tracteur' : 'porteur', l = bord(3.15, droit); return l && { corps: [{ k: 'c', t, c: pick(TEINTES), p: [l.x, hauteur(l.x, l.z) + .12, l.z], q: tourne(l.cap) }], x: l.x, z: l.z }; }, etapes: ['aller', 'prendre', 'arbre', 'air', 'rampe', 'ramener', 'poser'] },
  voiture: { dest: ['depot', 'garage', 'station'], nom: 'Voiture en panne', niv: 0, base: 1450, but: 9, rep: 8, plateau: true, texte: (v, b) => `${b} : ${v} en panne au bord de la route. Charge-la sur le plateau et dépose-la LIEU.`,
    fait() { const t = pick(AUTOS), l = bord(3.5, droit); return l && { corps: [{ k: 'c', t, p: [l.x, hauteur(l.x, l.z) + .12, l.z], q: tourne(l.cap) }], x: l.x, z: l.z }; }, etapes: ['aller', 'monter', 'sangler', 'rapporter', 'descendre'] },
  sortie: { dest: ['garage', 'casse', 'depot'], nom: 'Voiture au fossé', niv: 0, base: 2600, but: 13, rep: 13, plateau: true, texte: (v, b) => `${b} : ${v} sortie de route. Treuille-la jusque sur le plateau, puis dépose-la LIEU.`,
    fait() { const t = pick(AUTOS), x = Math.random() < .5 ? ent(-72, -34) : ent(34, 72), y = PI + ent(-.35, .35); return { corps: [{ k: 'c', t, p: [x, .1, 57.4], q: tourne(y + PI) }], x, z: 52 }; }, etapes: ['aller', 'monter', 'sangler', 'rapporter', 'descendre'] },
  transport: { dest: ['zone', 'depot'], nom: 'Transport d\'engin', niv: 0, base: 8800, but: 18, rep: 17, engins: true, texte: (v, b) => `${b} : ${v} en panne sur le bas-côté. Charge l'engin sur le porte-engins, ou sur un grand plateau, et livre-le LIEU.`,
    fait() { const l = bord(3.3, (r, i, R) => droit(r, i, R) && plat(r)); return l && { corps: [{ k: 'c', t: 'chargeuse', c: pick([0xf0a800, 0xf0a800, 0xd8481c, 0x3f7f3a]), p: [l.x, hauteur(l.x, l.z) + .12, l.z], q: tourne(l.cap + PI) }], x: l.x, z: l.z }; }, etapes: ['aller', 'monter', 'sangler', 'rapporter', 'descendre'] },
  epave: { dest: ['casse'], nom: 'Poids lourd hors d\'usage', niv: 1, base: 9600, but: 20, rep: 20, engins: true, texte: (v, b) => `${b} : ${v} ne peut plus être remorqué, le pont est cassé. Treuille-le sur le porte-engins, ou sur un grand plateau, et livre-le LIEU.`,
    fait() { const t = pick(['benne', 'tracteur', 'porteur']), l = bord(3.2, (r, i, R) => droit(r, i, R) && plat(r)); return l && { corps: [{ k: 'c', t, c: t === 'benne' ? 0 : pick(TEINTES), p: [l.x, hauteur(l.x, l.z) + .12, l.z], q: tourne(l.cap) }], x: l.x, z: l.z }; }, etapes: ['aller', 'monter', 'sangler', 'rapporter', 'descendre'] },
  fosse: { dest: ['depot', 'zone'], nom: 'Camion au fossé', niv: 0, base: 5600, but: 16, rep: 16, texte: (v, b) => `${b} : ${v} parti au fossé. Treuille-le jusqu'à la route, puis dépose-le LIEU.`,
    fait() { const x = Math.random() < .5 ? ent(-72, -34) : ent(34, 72), y = Math.random() < .5 ? -PI * .72 : PI * .72; return { corps: [{ k: 'c', t: 'tracteur', c: pick(TEINTES), p: [x, .6, 55.6], q: tourne(y + ent(-.03, .03)) }], x, z: 52 }; }, etapes: ['aller', 'sortir', 'prendre', 'arbre', 'air', 'rampe', 'ramener', 'poser'] },
  couche: { dest: ['depot', 'casse', 'zone'], nom: 'Porteur couché', niv: 1, base: 14500, but: 24, rep: 28, texte: (v, b) => `${b} : ${v} couché sur le flanc, il bloque la route. Relève-le sans l'abîmer, puis dépose-le LIEU.`,
    fait() { const l = bord(1.9, (r, i, R) => droit(r, i, R) && plat(r)); if (!l) return null; const c = Math.random() < .5 ? 1 : -1; return { corps: [{ k: 'c', t: 'porteur', c: pick(TEINTES), p: [l.x, hauteur(l.x, l.z) + 1.42, l.z], q: tourne(l.cap, c * PI / 2) }], x: l.x, z: l.z }; }, etapes: ['aller', 'relever', 'prendre', 'arbre', 'air', 'rampe', 'ramener', 'poser'] },
  ensemble: { equipe: true, dest: ['casse', 'zone'], nom: 'Semi couchée', niv: 2, base: 33000, but: 42, rep: 46, texte: (v, b) => `${b} : un ensemble routier entier, tracteur et semi, couché sur la route. Redresse-le à deux dépanneuses, dételle la semi, puis ramène les deux LIEU.`,
    fait() { const l = bord(1.9, (r, i, R) => droit(r, i, R, 24) && plat(r)); if (!l) return null; const c = Math.random() < .6 ? -1 : 1, y = hauteur(l.x, l.z) + 1.40, q = tourne(l.cap, c * PI / 2), r = tourne(l.cap + (Math.random() < .5 ? -.10 : .10), c * PI / 2), p = [l.x, y, l.z]; return { corps: [{ k: 'c', t: 'tracteur', c: pick(TEINTES), p, q }, { k: 'c', t: 'bachee', c: pick(TEINTES), p: derriere(p, q, r), q: r, lie: 0 }], x: l.x, z: l.z }; }, etapes: ['aller', 'redresser', 'deteler', 'evacuer'] },
  citerne: { dest: ['depot', 'zone', 'garage'], nom: 'Citerne couchée', niv: 1, base: 25500, but: 45, rep: 36, texte: (v, b) => `${b} : ${v} pleine de gazole, couchée sur la route. Viens avec le fourgon d'assistance, vide-la dans le réservoir pliable, relève-la, puis ramène les deux LIEU. Le réservoir plein pèse 7 t : il faut une grue et un plateau.`,
    fait() { const l = bord(1.9, (r, i, R) => droit(r, i, R) && plat(r)); if (!l) return null; const c = Math.random() < .5 ? 1 : -1; return { corps: [{ k: 'c', t: 'citerne', c: pick(TEINTES), p: [l.x, hauteur(l.x, l.z) + 1.40, l.z], q: tourne(l.cap, c * PI / 2) }, { ...SACPLIE }], x: l.x, z: l.z }; }, etapes: ['aller', 'pomper', 'relever', 'evacuer'] },
  /* trois véhicules emmêlés, la nuit, sous la pluie : un camion à panier pour le porteur, un plateau pour les voitures */
  carambolage: { equipe: true, ciel: ['nuit', 'pluie'], dest: ['casse', 'zone', 'garage'], nom: 'Carambolage de nuit', niv: 2, base: 24500, but: 48, rep: 44, texte: (v, b) => `${b} : ${v} et deux voitures se sont percutés, de nuit, sous la pluie. Balise, puis ramène les trois LIEU. Il faut un panier et un plateau : à plusieurs, ça va vite.`,
    fait() {
      const l = bord(1.9, (r, i, R) => droit(r, i, R, 20) && plat(r)); if (!l) return null; const f = [l.r.tx * l.s, l.r.tz * l.s], d = [-f[1], f[0]], auto = ['compact', 'citadine', 'berline', 'break', 'coupe', 'monospace', 'suv'], a = pick(auto), b = pick(auto.filter(t => t !== a)), mets = (k, t, o, av, co, y, c) => { const x = l.x + f[0] * av + d[0] * co, z = l.z + f[1] * av + d[1] * co; return { k: 'c', t, ...(c ? { c } : {}), o, p: [x, hauteur(x, z) + .12, z], q: tourne(l.cap + y) }; };
      return { corps: [mets(0, 'porteur', 2, 0, .2, -.16, pick(TEINTES)), mets(1, a, 1, -7.9, -.35, .14), mets(2, b, 2, -13.4, 1.0, .85)], x: l.x, z: l.z };
    }, etapes: ['aller', 'baliser', 'evacuer'] },
  accident: { dest: ['garage', 'casse', 'depot'], nom: 'Camion accidenté', niv: 0, base: 4300, but: 13, rep: 14, texte: (v, b) => `${b} : ${v} a tapé, tout l'avant est enfoncé. Impossible de le prendre par devant : prends-le par l'arrière et bloque sa direction. À déposer LIEU.`,
    fait(niv, gros) { const t = gros && Math.random() < .5 ? 'porteur' : 'tracteur', l = bord(3.05, droit); return l && { corps: [{ k: 'c', t, c: pick(TEINTES), o: 1, p: [l.x, hauteur(l.x, l.z) + .12, l.z], q: tourne(l.cap + ent(-.05, .05)) }], x: l.x, z: l.z }; }, etapes: ['aller', 'prendre', 'arbre', 'air', 'rampe', 'ramener', 'poser'] },
  boue: { nom: 'Camion embourbé', niv: 0, base: 3900, but: 11, rep: 12, texte: (v, b) => `${b} : ${v} enfoncé jusqu'aux essieux sur un chantier. Reste sur la route, treuille-le hors de la boue, et il repart tout seul.`,
    fait(niv, gros) { const b = pick(BOUES), t = pick(gros ? ['benne', 'porteur', 'tracteur'] : ['tracteur', 'porteur']), dx = -b.tz * b.s, dz = b.tx * b.s, u = ent(-2.5, 2.5), x = b.x + b.tx * u, z = b.z + b.tz * u; return { corps: [{ k: 'c', t, c: t === 'benne' ? 0 : pick(TEINTES), p: [x, hauteur(x, z) + .05, z], q: tourne(cap(dx, dz) + ent(-.45, .45)) }], x: b.r.x - b.tz * 4.4 * b.s, z: b.r.z + b.tx * 4.4 * b.s }; }, etapes: ['aller', 'desembourber'] },
  ravin: { dest: ['depot', 'casse', 'garage'], nom: 'Camion au fond du ravin', niv: 1, base: 15500, but: 26, rep: 27, texte: (v, b) => `${b} : ${v} a traversé la glissière dans la montagne, il est dix mètres plus bas. Descends le câble à pied, remonte-le jusqu'à la route, puis dépose-le LIEU.`,
    fait(niv, gros) { const l = ROUTES[RAVIN.i].l, r = l[RAVIN.k + (Math.random() * 13 | 0) - 6], o = ent(31, 34) * RAVIN.s, x = r.x - r.tz * o, z = r.z + r.tx * o, t = gros && Math.random() < .45 ? 'porteur' : 'tracteur', nez = Math.random() < .5; /* parti le nez en avant, ou en marche arrière */ return { corps: [{ k: 'c', t, c: pick(TEINTES), o: nez ? 1 : 2, p: [x, hauteur(x, z) + .25, z], q: tourne(cap(-r.tz * RAVIN.s, r.tx * RAVIN.s) + (nez ? 0 : PI) + ent(-.16, .16)) }], x: r.x - r.tz * 4.6 * RAVIN.s, z: r.z + r.tx * 4.6 * RAVIN.s }; }, etapes: ['aller', 'remonter', 'prendre', 'arbre', 'air', 'rampe', 'ramener', 'poser'] },
  charge: { nom: 'Chargement perdu', niv: 1, base: 5200, but: 14, rep: 15, texte: (v, b, m) => `${b} : une semi a perdu un bloc de ${m.t} t sur la chaussée. Repose-le sur le plateau.`,
    fait(niv) { const l = bord(3.0, (r, i, R) => droit(r, i, R) && plat(r)); if (!l) return null; const t = niv < 2 ? pick([3, 4, 5]) : pick([5, 7, 9]), r = l.r, a = -1.5 * l.s, d = 2.5; return { corps: [{ k: 'c', t: 'semi', p: [l.x, hauteur(l.x, l.z) + .1, l.z], q: tourne(l.cap) }, { k: 'b', t, p: [r.x - r.tz * a + r.tx * d, hauteur(r.x, r.z), r.z + r.tx * a + r.tz * d] }], x: l.x, z: l.z, t }; }, etapes: ['aller', 'lever', 'charger'] },
};
/* les dépannages sur place : pas de remorquage, on répare au bord de la route avec l'outillage du camion */
const enPanne = (t, o = {}) => { const l = bord(t in { tracteur: 1, porteur: 1 } ? 3.15 : 3.5, (r, i, R) => droit(r, i, R) && plat(r)); return l && { corps: [{ k: 'c', t, c: pick(TEINTES), p: [l.x, hauteur(l.x, l.z) + .12, l.z], q: tourne(l.cap) }], x: l.x, z: l.z, ...o }; };
Object.assign(TYPES, {
  pneu: { place: true, nom: 'Crevaison', niv: 0, base: 520, but: 6, rep: 6, texte: (v, b) => `${b} : ${v} avec un pneu à plat. Change la roue sur place.`, fait() { const t = Math.random() < .3 ? 'tracteur' : pick(AUTOS); return enPanne(t, { roue: Math.random() * 4 | 0 }); }, etapes: ['aller', 'cric', 'roue', 'boulons'] },
  /* un pneu de camion éclaté : avec le fourgon pneus et sa machine */
  eclat: { place: true, nom: 'Pneu éclaté', niv: 0, base: 2900, but: 22, rep: 14, texte: (v, b, f) => `${b} : ${v} avec un pneu éclaté, à l'${['avant gauche', 'avant droit', 'arrière gauche', 'arrière droit'][f?.roue ?? 1]}. Viens avec le fourgon pneus : lève, démonte la roue, change le pneu sur la machine et remonte tout.`, fait() { return enPanne(Math.random() < .5 ? 'tracteur' : 'porteur', { roue: Math.random() * 4 | 0 }); }, etapes: ['aller', 'demonter', 'changer', 'reposer', 'plier'] },
  batterie: { place: true, nom: 'Batterie à plat', niv: 0, base: 380, but: 5, rep: 5, texte: (v, b) => `${b} : ${v} ne démarre plus, la batterie est vide. Branche le booster.`, fait() { return enPanne(Math.random() < .35 ? pick(['tracteur', 'porteur']) : pick(AUTOS)); }, etapes: ['aller', 'capot', 'booster', 'lancer'] },
  chauffe: { place: true, nom: 'Moteur qui chauffe', niv: 0, base: 460, but: 6, rep: 6, texte: (v, b) => `${b} : ${v} arrêté, de la vapeur sort du capot. Laisse refroidir et refais le niveau.`, fait() { return enPanne(Math.random() < .4 ? pick(['tracteur', 'porteur']) : pick(AUTOS)); }, etapes: ['aller', 'capot', 'refroidir', 'liquide'] },
  seche: { place: true, nom: 'Panne sèche', niv: 0, base: 320, but: 5, rep: 4, texte: (v, b) => `${b} : ${v} en panne sèche. Apporte un bidon.`, fait() { return enPanne(Math.random() < .4 ? 'porteur' : pick(AUTOS)); }, etapes: ['aller', 'bidon', 'lancer'] },
});
/* un plateau assez fort pour porter un camion ou un engin */
export const porteLourd = d => !!d.bras && d.f.charge > 12;
/* ajoutés plus tard par d'autres fichiers : voitures à charger sur un plateau, transports d'engins… */
export const VEHICULE = { tracteur: 'un tracteur', porteur: 'un porteur fourgon', citerne: 'une citerne', semi: 'une semi', bachee: 'une semi bâchée', chargeuse: 'une chargeuse sur pneus', bus: 'un autobus', benne: 'une benne à ordures', pompiers: 'un camion de pompiers', compact: 'une petite citadine', citadine: 'une citadine', berline: 'une berline', break: 'un break', coupe: 'un coupé', monospace: 'un monospace', toutterrain: 'un tout-terrain', suv: 'un gros 4x4', pickup: 'un pick-up', sport: 'une voiture de sport' };
const CIEUX = [['jour', 'sec', 9], ['soir', 'sec', 3], ['nuit', 'sec', 2], ['jour', 'pluie', 3], ['soir', 'pluie', 1], ['nuit', 'pluie', 1], ['jour', 'neige', 1.4], ['nuit', 'neige', .6]], MH = { jour: 1, soir: 1.1, nuit: 1.3 }, MT = { sec: 1, pluie: 1.12, neige: 1.35 };
export const CIEL = { jour: 'jour', soir: 'soir', nuit: 'nuit', sec: 'temps sec', pluie: 'pluie', neige: 'neige' };
const ciel = niv => { const l = CIEUX.map(c => [...c.slice(0, 2), c[0] === 'jour' && c[1] === 'sec' ? c[2] : c[2] * (niv ? 1 : .4)]); let s = l.reduce((a, c) => a + c[2], 0) * Math.random(); for (const c of l) if ((s -= c[2]) <= 0) return c; return l[0]; };

/* Un nouvel appel, à la portée de la flotte et de la réputation */
export function appel(E, flotte, force, nous = 1) {
  const gros = flotte.some(d => d.geo.panier && d.f.capPan(.4) > 11), peut = t => TYPES[t].equipe && nous < 2 ? false : t === 'eclat' ? flotte.some(d => d.f.pneus) : TYPES[t].place ? true : TYPES[t].engins ? flotte.some(d => d.sellette && !d.voiture || porteLourd(d)) : t === 'citerne' ? flotte.some(d => d.f.assistance) && flotte.some(d => d.geo.panier && !d.plateau) && flotte.some(d => d.sellette && !d.voiture || d.plateau && d.f.charge > 7.2) : t === 'carambolage' ? flotte.some(d => d.geo.panier && !d.plateau) && flotte.some(d => d.voiture || d.plateau && !d.porteEngins) : TYPES[t].plateau ? flotte.some(d => d.voiture || d.plateau && !d.porteEngins) : flotte.some(d => d.geo.panier && !d.plateau || t === 'charge' && d.geo.bras?.max > 10);
  const niv = etoiles(E.rep), deja = new Set(E.offres.map(o => o.type)); let l = Object.keys(TYPES).filter(t => TYPES[t].niv <= niv && peut(t)); if (force) l = [force]; else { const n = l.filter(t => !deja.has(t)); if (n.length) l = n; } /* à plusieurs, les gros chantiers tombent plus souvent */ const gr = nous > 1 && !force && Math.random() < .35 ? l.filter(t => TYPES[t].equipe) : []; const type = pick(gr.length ? gr : l), T = TYPES[type]; if (!T) return null; const f = T.fait(niv, gros); if (!f) return null;
  const [heure, temps] = T.ciel || (E.faites ? ciel(niv) : ['jour', 'sec']), contrat = E.objets.some(o => o.id === 'siege') && Math.random() < .35, boite = contrat ? pick(CONTRATS) : pick(T.plateau || T.place && f.corps[0].t in { ...Object.fromEntries(AUTOS.map(a => [a, 1])) } ? PARTI : BOITES), a = id => E.objets.some(o => o.id === id), dest = T.dest ? pick(a('fourriere') && T.dest.includes('depot') ? [...T.dest, 'depot', 'depot'] : T.dest) : 'depot', L = LIEUX_M[dest], za = [(L.zone.x0 + L.zone.x1) / 2, (L.zone.z0 + L.zone.z1) / 2], dist = 1.25 * (Math.hypot(f.x, f.z - 10) + (dest === 'depot' ? 0 : Math.hypot(f.x - za[0], f.z - za[1]) * .8)), id = 'm' + E.num++; f.corps.forEach((c, i) => { c.cle = id + '-' + i; if (c.lie !== undefined) c.lie = id + '-' + c.lie; });
  const paie = Math.round((T.base * (1 + .07 * niv) * MH[heure] * MT[temps] * ent(.93, 1.1) + dist * (T.place ? .45 : 2.6)) * (contrat ? 1.25 : 1) * (T.place && a('pieces') ? 1.3 : 1) / (T.place ? 10 : 50)) * (T.place ? 10 : 50);
  return { id, type, nom: T.nom + (contrat ? ', contrat' : ''), boite, ...f, dest, texte: T.texte(VEHICULE[f.corps[0].t] || f.corps[0].t, boite, f).replace('LIEU', L.de), heure, temps, paie, but: Math.round(T.but + dist / 110 + (temps === 'neige' ? 4 : 0)), rep: T.rep + (contrat ? 3 : 0), dist, etapes: T.etapes, etape: 0, duree: 0, degats: 0 };
}
/* le gazole, moins cher avec une cuve à soi */
export const litre = E => E.objets.some(o => o.id === 'cuve') ? 1.34 : GASOIL;
/* la facture d'une intervention finie */
export function facture(E, m, propre) {
  const vite = m.duree < m.but * 60, l = [[m.nom, m.paie]]; const prime = vite ? Math.round(m.paie * .15 / 10) * 10 : 0; if (prime) l.push(['Intervention rapide', prime]); const etoile = etoiles(E.rep); if (etoile) l.push([`Réputation ${etoile} sur 5`, Math.round(m.paie * .02 * etoile / 10) * 10]);
  if (m.balise) l.push(['Chantier balisé', Math.max(50, Math.round(m.paie * .04 / 10) * 10)]); if (m.amende) l.push(['Amende : feux arrière', -m.amende]);
  if (m.cl?.e) l.push(['Client raccompagné', Math.max(40, Math.round(m.paie * .025 / 10) * 10)]); const deg = Math.min(Math.round(m.degats / 10) * 10, Math.round(m.paie * .6 / 10) * 10); if (deg) l.push(['Dégâts sur le véhicule', -deg]); const total = l.reduce((a, x) => a + x[1], 0), rep = Math.max(1, Math.round((m.rep * (vite ? 1.25 : 1) + (propre || 0) + (m.balise ? 2 : 0)) * (E.objets.some(o => o.id === 'totem') ? 1.1 : 1) * (1 - deg / m.paie)));
  return { quand: Date.now(), nom: m.nom, boite: m.boite, lignes: l, total, rep, propre, duree: Math.round(m.duree) };
}
export const amelioration = (E, id) => E.amelio[id] || {};
export const prixAmelio = (a, n) => Math.round(a[4] * (1 + .6 * n) / 50) * 50;
/* La fiche d'un camion, avec ses améliorations */
export function fiche(base, a = {}) { if (!a.moteur && !a.treuil && !a.pneus && !a.cuve) return base; return { ...base, moteur: base.moteur * (1 + .09 * (a.moteur || 0)), treuil: base.treuil * (1 + .12 * (a.treuil || 0)), adh: 1 + .07 * (a.pneus || 0), cuve: (base.cuve || 400) + 200 * (a.cuve || 0) }; }
export const reserve = f => f.cuve || 400;
