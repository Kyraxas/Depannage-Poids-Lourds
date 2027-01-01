// Dépannage Poids Lourds : le torpédo V8 à capot long. Cabine, intérieur et châssis d'après yarifmx (CC BY 4.0), sans les marques, montés pour le jeu.
import * as THREE from './three.module.min.js';
import { Atelier, matieres, peinture, std, salir, texte, poser } from './modeles.js';
import { matieresEquip, diodes } from './equipement.js';
import { roues } from './roues.js';
import { piece, tableau, matiereCamion } from './camion.js';
import { feux } from './flechefixe.js'; import { modeleHomme } from './homme.js';
const V3 = THREE.Vector3, VOLANT = [-.6811, 2.4025, .5357]; export const COLONNE_T = new V3(0, .8132, .582).normalize();
/* l'œil du chauffeur, compté depuis l'essieu avant */
export const OEIL = [-.68, 2.79, 1.10];
export const posteT = e1 => [OEIL[0] + .8, OEIL[1] - 2.2, OEIL[2] + 4.2 + e1];
const D2 = ['caisse', 'plast', 'noir', 'grille', 'inox', 'chrome', 'laque', 'galva', 'chassis', 'projo', 'phare', 'gabarit', 'clignG', 'clignD', 'garni', 'cuir', 'cuirN', 'rideau', 'moquette', 'dash', 'dashA', 'miroir', 'acier', 'laiton', 'flexible', 'stop'];
export function matTorpedo(M) {
  Object.assign(M, { grille: salir(std(0x24272b, .5, .25), .5), projo: std(0xf0f3f5, .07, 1, { emissive: 0xfff3dc, emissiveIntensity: 0, envMapIntensity: 1.2 }), gabarit: std(0xc06a10, .25, 0, { emissive: 0xff8a1a, emissiveIntensity: 0 }), miroir: std(0xf3f6f8, .02, 1), garni: std(0x8d8983, .92), cuir: std(0x7a2f22, .55), cuirN: std(0x17181b, .5), rideau: std(0x5b1a20, .95), moquette: std(0x25272b, 1), dashA: std(0x9aa0a4, .35, .8), laiton: std(0xb98a3a, .35, .9) });
  M.dash = std(0x3b3e43, .74); for (const k of D2) if (M[k]) M[k].side = THREE.DoubleSide; return M;
}
/* C : un groupe posé à l'essieu avant */
/* coupe les bas de caisse net à cette distance de l'essieu avant, quand une roue vient juste derrière */
const rogne = (G, zc) => { G.traverse(o => { if (!o.isMesh) return; const g = o.geometry = o.geometry.clone(), p = g.attributes.position = g.attributes.position.clone(); for (let i = 0; i < p.count; i++) if (p.getZ(i) > zc && Math.abs(p.getX(i)) > .54) p.setZ(i, zc); }); return G; };
export function cabineTorpedo(M, C, zc) {
  const ext = new THREE.Group(), vol = new THREE.Group(), v = new THREE.Group(); ext.add(piece('tv_cab', M), piece('tv_dos', M)); v.add(piece('tv_vol', M, { ombre: false, h: 2.4 })); v.position.set(...VOLANT); vol.add(v); vol.userData.v = v;
  const cab = tableau(), e = cab.g.children[0]; cab.g.position.set(.1285, .520, 5.198); e.rotation.x = -.53; e.scale.setScalar(.93); const conducteur = modeleHomme(true).G; conducteur.position.set(VOLANT[0], VOLANT[1] - 1.4438, VOLANT[2] + .4951);
  C.add(ext, piece('tv_int', { ...M, stop: M.rougeD }, { ombre: false }), zc ? rogne(piece('tv_av', M), zc) : piece('tv_av', M), vol, cab.g, conducteur); cab.ext = ext; const A = new Atelier();
  /* une seule rampe basse, boulonnée sur le plat du toit (3,84 m), avec son panneau au milieu ; verre du lanterneau dans la pente */
  const z = 1.52, y = 3.888; for (const x of [-.78, -.30, .30, .78]) { A.b('noir', .09, .10, .17, x, 3.842, z, .012); A.b('galva', .13, .012, .21, x, 3.852 - Math.abs(x) * .025, z, .004); for (const q of [-.085, .085]) A.c('inox', .010, .012, 'y', x, 3.863 - Math.abs(x) * .025, z + q, 12); }
  A.b('noir', 1.78, .022, .27, 0, y, z, .010); A.b('noir', 1.78, .014, .25, 0, y + .088, z, .007); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) A.b('gyro', .134, .066, .232, s * (.822 - i * .140), y + .044, z, .016); A.b('noir', .018, .078, .245, s * .885, y + .044, z, .008); A.b('noir', .014, .078, .236, s * .325, y + .044, z, .004); }
  A.b('noir', .63, .070, .21, 0, y + .044, z, .006); for (const s of [-1, 1]) poser(C, texte('DÉPANNAGE', .60, .062, { c: '#14171a', fond: '#ffffff', k: .82 }), 0, y + .044, z + s * .1066, s > 0 ? 0 : Math.PI);
  A.b('vitre', .90, .008, .64, 0, 3.772, .775, .003, -.158, 0, 0); A.b('noir', .54, .13, .02, 0, .47, -1.545, .006); C.add(A.fin(M)); return { cab, vol, conducteur, ext };
}
/* les feux de la cabine : appelé à chaque image */
export function feuxT(M, d, t) { const set = (m, v) => { if (M[m]) M[m].emissiveIntensity = v; }, cl = d.clign && t % .8 < .42 ? 6 : 0; set('phare', d.feux ? (d.feux > 1 ? 6 : 3) : 0); set('projo', d.feux > 1 ? 5 : 0); set('gabarit', d.feux ? 3 : .05); set('clignG', cl); set('clignD', cl); }

export function modeleTorpedo(f, couleur, c2) {
  const S = f.spec, M = matTorpedo(matieresEquip(matiereCamion(couleur, { ...matieres(), caisse: peinture(couleur), grue: peinture(c2) }))), G = new THREE.Group(), C = new THREE.Group(), A = new Atelier(), e1 = f.e1; M.clign = M.clignG; C.position.z = e1; G.add(C);
  const { cab, vol, conducteur, ext } = cabineTorpedo(M, C); C.add(piece('tv_ar', M)); const [, ys, zs] = f.sellette;
  /* essieux moteurs : ponts, soufflets, tirants ; prises d'air et électrique derrière la cabine */
  for (const z of [...new Set(S.roues.filter(r => r.dbl).map(r => r.z))]) { A.c('chassis', .10, 1.7, 'x', 0, .52, z, 18); A.geo('chassis', new THREE.SphereGeometry(.26, 22, 14), .05, .53, z); for (const s of [-1, 1]) A.b('chassis', .10, .05, .56, s * .38, .435, z + .20, .012); } A.c('chassis', .075, 1.9, 'x', 0, .52, e1, 16); poser(G, texte('DP-770-VT', .52, .11, { c: '#101214', fond: '#f4f5f4', k: .86 }), 0, .47, e1 - 1.5565, Math.PI); poser(G, texte('DP-770-VT', .52, .11, { c: '#101214', fond: '#f4f5f4', k: .86 }), 0, .62, e1 + 6.05, 0);
  /* arrière : traverse et deux blocs de feux */ A.b('chassis', 1.90, .09, .06, 0, .67, e1 + 5.99, .012); for (const s of [-1, 1]) { A.b('chassis', .07, .22, .05, s * .42, .78, e1 + 5.97, .01); feux(A, s, .86, .67, e1 + 6.035, false); A.b('chevR', .30, .12, .012, s * .56, .67, e1 + 6.026, .004); }
  G.add(A.fin(M)); const Rz = roues(S.roues, M); for (const q of Rz) G.add(q.g);
  return { f, G, M, solo: true, cab, vol, conducteur, ext, volC: [0, 0], poste: posteT(e1), dz: f.dz, poulies: [], guides: () => [], oriente() { },
    peindre(c, h) { M.caisse.color.set(c); M.grue.color.set(h); },
    maj(d, dt, t) { d.roues.forEach((r, i) => { const q = Rz[i]; q.g.position.set(r.x, r.y, r.z); q.g.rotation.y = r.br; q.spin.rotation.x = -r.rot; }); feuxT(M, d, t); const set = (m, v) => M[m].emissiveIntensity = v; set('stop', ((d.frein > .05 || d.retenue > .15) && d.marche ? 7 : 0) + (d.feux ? 1.2 : .06)); set('posR', d.feux ? 1.1 : .04); set('recul', d.sens < 0 && d.marche ? 5 : 0); set('travail', d.travail ? 12 : .08); const q = t * 7.5; set('gyro', d.gyro ? (Math.sin(q) > .25 ? 13 : Math.sin(q * 2 + 1) > .7 ? 7 : .4) : .05); cab.maj(d, dt); vol.userData.v.quaternion.setFromAxisAngle(COLONNE_T, (d.roues[0].br + d.roues[1].br) * 5); } };
}
