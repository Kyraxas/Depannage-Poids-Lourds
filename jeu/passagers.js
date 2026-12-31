// Dépannage Poids Lourds : les places assises de chaque cabine et ceux qui y montent.
import * as THREE from './three.module.min.js';
import { Atelier, std } from './modeles.js';
import { modeleHomme } from './homme.js';
import { INC, SOL } from './autosvue.js';
/* Par cabine, à partir de l'œil du chauffeur : hauteur de l'assise, dossier, plancher. x : largeur de la place, ry : jambes tournées vers le côté libre. */
const SIEGE = 'siège passager', MILIEU = 'place du milieu', COUCHETTE = 'couchette';
const CABINES = {
  grande: [{ n: SIEGE, x: .765, cu: -.67, ba: .09, fl: -1.07 }, { n: MILIEU, x: .235, cu: -.60, ba: .15, fl: -1.02, ry: -.34, pli: 1 }, { n: MILIEU, x: -.235, cu: -.60, ba: .15, fl: -1.02, ry: .34, pli: 1 }],
  legere: [{ n: SIEGE, x: .585, cu: -.77, ba: -.06, fl: -1.13 }, { n: MILIEU, x: .165, cu: -.77, ba: -.06, fl: -1.13 }],
  alu: [{ n: SIEGE, x: .515, cu: -.675, ba: -.02, fl: -.86 }, { n: MILIEU, x: 0, cu: -.62, ba: .03, fl: -.86, pli: 1 }],
  torpedo: [{ n: SIEGE, x: .68, cu: -.74, ba: .05, fl: -1.12 }, { n: COUCHETTE, x: .25, cu: -.50, ba: .63, fl: -.97 }, { n: COUCHETTE, x: -.25, cu: -.50, ba: .63, fl: -.97 }],
};
const cabine = f => f.id === 'plateau' ? 'legere' : f.id === 'alu' ? 'alu' : f.torpedo || f.id === 'torpedo' ? 'torpedo' : 'grande';
/* la banquette du milieu, dépliée au-dessus de la console quand quelqu'un s'y assoit */
function banquette(c) {
  const g = c === 'alu', w = g ? .45 : .475, n = g ? [0] : [-.2385, .2385], A = new Atelier(), M = { tissu: std(g ? 0x565c63 : 0x4b4e52, .95), bord: std(0x1b1d20, .7), acier: std(0x8d9296, .35, .8) }, h = .05;
  for (const x of n) { A.b('tissu', w - .07, h + .012, .44, x, -h / 2 + .004, -.23, .02); for (const s of [-1, 1]) A.b('bord', .036, h + .018, .46, x + s * (w / 2 - .018), -h / 2 + .004, -.23, .016); A.b('bord', w - .01, h, .05, x, -h / 2, -.455, .018); A.b('tissu', w - .07, .50, .06, x, .27, .035, .024, -.10); for (const s of [-1, 1]) A.b('bord', .036, .52, .072, x + s * (w / 2 - .018), .27, .033, .018, -.10); A.b('bord', .24, .15, .07, x, .625, .075, .028, -.10); for (const s of [-.05, .05]) A.c('acier', .007, .10, 'y', x + s, .535, .066, 10); }
  return A.fin(M);
}
/* Toutes les places d'un véhicule : où s'assoit le corps, d'où l'on regarde, de quel côté on descend. */
export function places(v) {
  if (v.places) return v.places; if (v.voiture) { const { c: cv, h, s, sol, ar, la, ca = cv } = v.f.hab, C = Math.cos(INC), N = Math.sin(INC), S = [[SIEGE, s, h, 1], ['place arrière gauche', -la * .60, ar, -1], ['place arrière droite', la * .60, ar, 1], ['place arrière du milieu', 0, ar, -1]]; return v.places = S.slice(0, v.f.nb ?? 4).map(([n, x, z, cote], i) => { const c = i ? ca : cv; return { i, n, inc: INC, p: [x, c - .02 - .865 * C, z - .865 * N], ry: 0, sol: SOL(c - .02 - sol - .02), th: 1.5, pli: false, oeil: [x, c + (i ? .72 : .70), z - (i ? .05 : .03)], cote, banc: null, c: 'voiture' }; }); }
  const o = v.poste, E = [-.8 + o[0], 2.2 + o[1], -4.2 + o[2]], c = cabine(v.f);
  return v.places = CABINES[c].map((q, i) => { const y = E[1] + q.cu - .865, z = E[2] + q.ba - .13; return { i, n: q.n, p: [q.x, y, z], ry: q.ry || 0, sol: E[1] + q.fl - y, th: q.th ?? 1.5, pli: !!q.pli, oeil: [q.x + (i ? 0 : -E[0] - q.x), i ? Math.min(y + 1.66, E[1] + .2) : E[1], i ? z - .10 : E[2]], cote: q.x < -.1 ? -1 : 1, banc: [0, E[1] + q.cu, E[2] + q.ba], c }; });
}
/* Ceux qui sont assis dans ce véhicule : [{ s: place, c: couleur, y, x: regard, moi: qui regarde depuis cette place }] */
export function asseoir(v, gens, t = 0) {
  if (!gens.length && !v.gens?.size) return; const G = v.gens ||= new Map(), P = places(v);
  for (const [s, h] of G) if (!gens.some(g => g.s === s && g.c === h.c)) { v.G.remove(h.m.G); G.delete(s); v.frais = 4; }
  for (const g of gens) { const q = P[g.s]; if (!q) continue; let h = G.get(g.s); if (!h) { const m = modeleHomme({ sol: q.sol, th: q.th, ec: q.ry ? .06 : .14 }, g.civil); if (g.c && !g.civil) m.teinte(g.c); m.G.position.set(...q.p); m.G.rotation.set(q.inc || 0, q.ry, 0); v.G.add(m.G); G.set(g.s, h = { m, c: g.c }); v.frais = 4; } h.m.G.visible = !g.moi; h.m.maj(0, t, (g.y || 0) - q.ry, (g.x || 0) - (q.inc || 0)); }
  const pli = gens.some(g => P[g.s]?.pli); if (pli && !v.banc) { v.banc = banquette(P[0].c); v.banc.position.set(...P.find(q => q.pli).banc); v.G.add(v.banc); } if (v.banc && v.banc.visible !== pli) { v.banc.visible = pli; v.frais = 4; }
}
