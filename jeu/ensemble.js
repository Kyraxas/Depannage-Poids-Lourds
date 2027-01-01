// Dépannage Poids Lourds : un tracteur et sa semi, attelés par la sellette. Ils tombent ensemble, se relèvent ensemble, et se dételent pour repartir chacun de son côté.
import { Rotule } from './phys.js';
/* où la semi repose sur le tracteur : la sellette, et le pivot sous la semi */
export const SELLETTE = [0, 1.09, 1.42], PIVOT = [0, .99, -5.63];
export const semiV = v => v?.type === 'semi' || v?.type === 'bachee';
const jambes = (r, o) => { for (const i of [2, 3]) r.cols[i]?.setEnabled(o); };
/* t : le tracteur, r : la semi */
export function lier(S, t, r) {
  if (r.lien) return; const j = new Rotule(t, r, SELLETTE, PIVOT); /* la sellette est large, le verrou tient même couché */ Object.assign(j, { k: 8e6, doux: 1, kr0: 1.3e6, bras: .9, sangle: 1.9e5 }); S.liens.push(j); r.lien = j; r.devant = t; t.suite = r; jambes(r, false); /* la semi passe au-dessus du châssis : les deux boîtes ne doivent pas se gêner */ t.cols[0].setEnabled(false);
  for (const w of t.roues) if (w.mot) { w.k0 ??= w.k; w.k = w.k0 * 2.5; }
}
export function delier(S, r) {
  const j = r.lien; if (!j) return; const i = S.liens.indexOf(j); if (i >= 0) S.liens.splice(i, 1); r.lien = null; const t = r.devant; r.devant = null; jambes(r, true); if (t) { t.suite = null; t.sous = r; /* encore dessous : il redevient solide une fois sorti */ for (const w of t.roues) if (w.k0) w.k = w.k0; }
}
/* chaque image : qui est attelé à qui. tenu(v) : est-ce moi qui le calcule ? */
export function regler(S, clients, tenu) {
  for (const r of clients) { if (!semiV(r)) continue; const t = r.def?.lie && !r.delie ? clients.find(v => v.def?.cle === r.def.lie) : null; r.avec = t || null; if (t) t.derriere = r; if (r.lien && (r.lien.A !== t || !tenu(r) || !tenu(t))) delier(S, r); else if (t && !r.lien && tenu(r) && tenu(t)) lier(S, t, r); }
  for (const t of clients) if (t.sous) { const r = t.sous; if (t.suite || !clients.includes(r) || (p => p[2] > 9.2 || Math.abs(p[0]) > 3.4 || p[2] < -12)(t.local(r.point(PIVOT)))) { if (!t.suite) t.cols[0].setEnabled(true); t.sous = null; } }
  for (const t of clients) if (t.derriere && t.derriere.avec !== t) t.derriere = null;
}
/* place la semi derrière son tracteur, pour un accident : p et q du tracteur, angle entre les deux */
const tq = (q, [x, y, z]) => { const { x: a, y: b, z: c, w } = q, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), s = 2 * (a * y - b * x); return [x + w * u + b * s - c * v, y + w * v + c * u - a * s, z + w * s + a * v - b * u]; };
export function derriere(p, q, qr) { const a = tq(q, SELLETTE), b = tq(qr, PIVOT); return [0, 1, 2].map(i => p[i] + a[i] - b[i]); }
