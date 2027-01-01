// Dépannage Poids Lourds : préparer un camion avant de le tirer. Arbre de transmission, rampe de feux, direction bloquée. Les gestes, leurs effets et ce qui se voit.
import * as THREE from './three.module.min.js';
import { Atelier, std, salir } from './modeles.js';
const PI = Math.PI, vl = v => Math.hypot(...v);
/* l'état d'un véhicule pris en charge tient dans un nombre : pour la sauvegarde et les autres joueurs */
export const ETATS = { arbre: 1, rampe: 2, dirB: 4, arr: 8, delie: 16, pompe: 32, vide: 64, asp: 128, ref: 256 };
/* pour une citerne, ce qui est déjà parti tient dans quatre bits de plus */
export const code = v => { let n = 0; for (const k in ETATS) if (v[k]) n |= ETATS[k]; if (v.type === 'citerne') n |= Math.round((1 - (v.niveau ?? 1)) * 15) << 9; else n |= (v.pn || 0) << 9; return n; };
export const decode = (v, n) => { for (const k in ETATS) v[k] = !!(n & ETATS[k]); if (v.type === 'citerne') { const k = 1 - (n >> 9 & 15) / 15; if (Math.abs(k - (v.niveau ?? 1)) > .07) v.niveau = k; } else v.pn = n >> 9 & 15; };
/* un camion, avec un pont moteur : ni voiture, ni engin, ni remorque */
export const camionV = v => !!v.roues && !v.leger && v.type !== 'semi' && v.type !== 'bachee';
const bouts = v => v.bouts_ ||= [Math.min(...v.s.boites.map(b => b[5] - b[2])), Math.max(...v.s.boites.map(b => b[5] + b[2]))];
/* où l'on travaille : l'arbre sur les côtés, entre les roues ; la rampe derrière ; la direction à la portière */
const zArbre = v => { const r = v.roues, a = r[0].z, b = Math.min(...r.filter(q => q.mot).map(q => q.z)); return a + (b - a) * .55; };
export const OU = { asp: v => v.point([-.46, 1.16, 4.95]), arbre: (v, c) => v.point([1.45 * c, .4, zArbre(v)]), dessous: v => v.point([0, .4, zArbre(v)]), dirB: (v, c) => v.point([-1.5, .4, bouts(v)[0] + 1.25]), delie: (v, c) => v.point([1.35 * c, .5, -4.7]), rampe: v => v.point([0, .8, (v.arr ? bouts(v)[0] - .45 : bouts(v)[1] + .45)]) };
/* trop bas pour se glisser dessous : on passe les bras par le côté, couché contre lui */
export const basse = v => v.bas_ ??= Math.min(...v.s.boites.map(b => b[4] - b[1])) < .58;
export const GESTES = {
  arbre: { s: 7, r: 1.25, t: 'démonter l\'arbre de transmission', fait: 'Arbre de transmission démonté et attaché au châssis : la boîte ne tournera pas.' },
  'arbre-': { s: 7, r: 1.25, t: 'remonter l\'arbre de transmission', fait: 'Arbre de transmission remonté et serré : il peut repartir par ses propres moyens.' },
  'dirB-': { s: 2, r: 1.7, t: 'débloquer la direction', fait: 'Sangle retirée : la direction est libre.' },
  dirB: { s: 3, r: 1.7, t: 'bloquer la direction', fait: 'Direction bloquée avec une sangle : les roues avant resteront droites.' },
  delie: { s: 5, r: 2.1, t: 'baisser les béquilles et tirer le verrou de sellette', fait: 'Semi dételée, posée sur ses béquilles. Le tracteur et la semi repartent chacun de leur côté.' },
  rampe: { s: 2.5, r: 2.1, t: 'poser la rampe de feux', fait: 'Rampe de feux posée et branchée : ceux de derrière te voient freiner.' },
};
/* ce qui manque encore pour rouler avec lui */
export const aFaire = v => [v.arr ? !v.dirB && 'dirB' : camionV(v) && !v.arbre && 'arbre', !(v.derriere || v).rampe && 'rampe'].filter(Boolean);
export const pret = v => !aFaire(v).length;
/* ce qu'on peut faire à pied, autour d'un véhicule immobile : ajoute(point, rayon, texte, geste ou rien, secondes) */
export function gestes(v, ajoute) {
  if (v.leger || v.R[4] < .9 || vl(v.v) > .35) return; const c = camionV(v); if (v.avec) for (const s of [-1, 1]) ajoute(OU.delie(v, s), GESTES.delie.r, 'delie');
  /* démonter avant de tirer ; remonter une fois reposé au sol */ const a = v.arbre ? v.tire ? '' : 'arbre-' : v.arr ? '' : 'arbre'; if (c && a) { if (basse(v)) for (const s of [-1, 1]) ajoute(OU.arbre(v, s), 1.1, a); else ajoute(OU.dessous(v), GESTES.arbre.r, a); } if (c && v.dirB && !v.tire) ajoute(OU.dirB(v), GESTES.dirB.r, 'dirB-'); if (c && v.arr && !v.dirB) ajoute(OU.dirB(v), GESTES.dirB.r, 'dirB'); if (!v.derriere) ajoute(OU.rampe(v), GESTES.rampe.r, v.rampe ? '' : 'rampe');
}

/* ---------- Ce qui se voit ---------- */
let M = null; const mats = () => M ||= { noir: salir(std(0x17191c, .5, .2), .4), jaune: salir(std(0xe9b200, .45, .1), .4), fer: salir(std(0x8d9498, .38, .85), .6), gris: salir(std(0x3b3f43, .55, .5), 1), sangle: std(0xe8590c, .8), aimant: std(0x2a2d30, .7) };
const feu = (c, o) => std(c, .22, 0, { emissive: c, emissiveIntensity: .03, ...o });
/* rampe de feux : une barre alu noire et jaune, un bloc de feux à chaque bout, le câble qui repart devant */
export function modeleRampe() {
  const G = new THREE.Group(), A = new Atelier(), F = { stop: feu(0xd3160e), cligG: feu(0xff8a12), cligD: feu(0xff8a12), pos: feu(0xb0120c) }, N = { ...mats(), ...F };
  A.b('noir', 2.06, .085, .045, 0, 0, 0, .008); for (let i = 0; i < 9; i++) if (i % 2 === 0) A.b('jaune', .17, .088, .048, -.80 + i * .20, 0, 0, .006);
  for (const s of [-1, 1]) { A.b('noir', .36, .155, .085, s * .86, 0, .035, .016); A.b('stop', .120, .105, .014, s * .775, 0, .081, .008); A.b('pos', .075, .105, .014, s * .885, 0, .081, .008); A.b(s < 0 ? 'cligG' : 'cligD', .085, .105, .014, s * .980, 0, .081, .008); A.c('aimant', .050, .05, 'z', s * .52, 0, -.045, 24); A.c('fer', .018, .07, 'z', s * .52, 0, -.03, 12); A.b('fer', .05, .15, .012, s * .52, 0, .026, .003); }
  A.t('noir', [[.60, -.03, -.01], [.52, -.20, -.02], [.30, -.25, -.06], [.06, -.20, -.16], [-.02, -.16, -.42]], .011, 7, 30); G.add(A.fin(N, { h: 1 }));
  return { G, maj(d, t) { const f = d?.marche && d.frein > .05, c = d?.clign && t % .8 < .42 ? 6 : .03, w = d?.feux ? 1.4 : .04; F.stop.emissiveIntensity = f ? 8 : w * .8; F.pos.emissiveIntensity = w; F.cligG.emissiveIntensity = F.cligD.emissiveIntensity = c; } };
}
/* l'arbre : un tube, deux cardans. En place sous le châssis, ou attaché le long du longeron */
function modeleArbre(L) { const G = new THREE.Group(), A = new Atelier(), N = mats(); A.c('gris', .052, L - .34, 'z', 0, 0, 0, 22); A.c('gris', .062, .22, 'z', 0, 0, -L / 2 + .36, 22); for (const s of [-1, 1]) { const z = s * (L / 2 - .09); A.c('fer', .075, .022, 'z', 0, 0, s * (L / 2 - .012), 24); for (const q of [-1, 1]) { A.b('gris', .024, .085, .10, q * .046, 0, z, .008); A.b('gris', .085, .024, .09, 0, q * .046, z - s * .06, .008); } A.c('fer', .019, .12, 'x', 0, 0, z, 12); A.c('fer', .019, .12, 'y', 0, 0, z, 12); } G.add(A.fin(N, { h: .6 })); return G; }
/* hauteur de la rampe, et où passe l'arbre : [avant, arrière, hauteur avant, hauteur arrière, côté du longeron] ; rien s'il ne se voit pas */
const HAUT = { tracteur: .93, porteur: 1.02, semi: 1.0, bachee: 1.0, citerne: .98 }, ARBRE = { tracteur: [-.62, 1.34, .74, .60, .56], porteur: [-1.55, 1.78, .76, .60, .56], citerne: [-1.55, 1.78, .76, .60, .30] };
/* chaque image : la rampe suit les feux de celui qui tire (d) */
export function montre(v, d, t) {
  const g = v.vue?.G; if (!g || v.leger) return; const a = g.userData.attirail ||= {};
  if (v.rampe) { if (!a.rampe) { a.rampe = modeleRampe(); g.add(a.rampe.G); } const [z0, z1] = bouts(v), R = a.rampe.G, y = HAUT[v.type] || 1.0; R.visible = true; if (v.arr) { R.position.set(0, .86, z0 - .07); R.rotation.y = PI; } else { R.position.set(0, y, z1 + .07); R.rotation.y = 0; } a.rampe.maj(d, t); } else if (a.rampe) a.rampe.G.visible = false;
  const q = ARBRE[v.type]; if (!q) return; if (!a.arbre) { const L = Math.hypot(q[1] - q[0], q[3] - q[2]); a.arbre = modeleArbre(L); g.add(a.arbre); a.sangles = new THREE.Group(); const S = mats().sangle; for (const z of [-.32, .32]) { const m = new THREE.Mesh(new THREE.TorusGeometry(.085, .008, 6, 22), S); m.scale.set(1.15, 1.5, 2.4); m.position.set(q[4] - .03, .93, (q[0] + q[1]) / 2 + z * L); a.sangles.add(m); } g.add(a.sangles); }
  if (a.pose !== !!v.arbre) { a.pose = !!v.arbre; a.sangles.visible = a.pose; if (v.arbre) { a.arbre.position.set(q[4], .93, (q[0] + q[1]) / 2); a.arbre.rotation.x = 0; } else { a.arbre.position.set(0, (q[2] + q[3]) / 2, (q[0] + q[1]) / 2); a.arbre.rotation.x = Math.atan2(q[2] - q[3], q[1] - q[0]); } }
}
