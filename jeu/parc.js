// Dépannage Poids Lourds : ce qu'on voit de l'entreprise. Les véhicules en fourrière ou au pont, et les employés dans la cour.
import { CLIENTS } from './depanneuse.js';
import { PLACES_F, POSTES } from './batiments.js';
import { PANNES, cat, etapesDe, nomV } from './gestion.js';
import { clamp } from './phys.js';
const PI = Math.PI, etendue = t => { const b = CLIENTS[t].boites; return [Math.min(...b.map(b => b[5] - b[2])), Math.max(...b.map(b => b[5] + b[2]))]; };
/* j : scene, S, Dep, prend(t, c) et rend(vue) pour les modèles, homme() */
export class Parc {
  constructor(j) { this.j = j; this.l = new Map(); this.h = {}; this.t = 0; }
  /* liste : les véhicules gardés ; la : ce client est-il encore là en vrai ? */
  regle(liste, la) {
    const F = this.j.Dep.un('fourriere'), R = this.j.Dep.un('reparation'), vus = new Set(); for (const g of liste) { const at = g.et && R, o = at ? R : F; if (!o || g.cle && la(g.cle)) continue; vus.add(g.id); let q = this.l.get(g.id); if (!q) { q = { vue: this.j.prend(g.t, g.c), cols: [], cle: '', y: 0 }; q.G = q.vue.G; q.G.visible = true; this.j.scene.add(q.G); const v = { tire: false, arrime: true, roues: CLIENTS[g.t].roues.map(r => ({ x: r.x, z: r.z, y: r.R, R: r.R, br: 0, rot: 0 })) }; q.vue.maj?.(v, 0, .6); this.l.set(g.id, q); }
      q.g = g; q.at = !!at; const c = cat(g.t), [x, z] = at ? POSTES[c] : PLACES_F[c][g.sl], k = `${o.o.n}/${o.o.x}/${o.o.z}/${o.o.a}/${at ? 'a' : g.sl}`; if (q.cle !== k) { q.cle = k; const e = etendue(g.t), m = (e[0] + e[1]) / 2, [wx, wz] = this.j.Dep.versO(o.o, x, z - m); q.x = wx; q.z = wz; q.a = o.o.a; if (!at) q.y = 0; q.G.position.set(wx, q.y, wz); q.G.rotation.set(0, q.a, 0); this.murs(q); } }
    for (const [id, q] of this.l) if (!vus.has(id)) { for (const c of q.cols) this.j.S.w.removeCollider(c, false); this.j.rend(q.g.t, q.g.c, q.vue); this.l.delete(id); }
  }
  murs(q) { for (const c of q.cols) this.j.S.w.removeCollider(c, false); q.yc = q.y; q.cols = CLIENTS[q.g.t].boites.map(([a, b, d, x, y, z]) => { const c = Math.cos(q.a), s = Math.sin(q.a); return this.j.Dep.mur(a, b, d, q.x + x * c + z * s, y + q.y, q.z - x * s + z * c, q.a); }); }
  /* le point où travailler, dans le monde */
  ou(g) {
    const q = this.l.get(g.id), e = etapesDe(g)[g.pas]; if (!q || !q.at || !e) return null; const s = CLIENTS[g.t], [za, zb] = etendue(g.t), L = s.leger, r0 = s.roues[0], r1 = s.roues[s.roues.length - 1], P = { nez: [0, .9, za - .32], arriere: [0, .4, zb * .55], dessous: [0, .4, za * .45], flanc: [L ? -1.25 : -1.62, .9, za + (L ? 1.5 : 1.2)], roue: [r0.x + Math.sign(r0.x) * .55, r0.R, r0.z], roueAr: [r1.x + Math.sign(r1.x) * .7, r1.R, r1.z] }[e[0]], c = Math.cos(q.a), n = Math.sin(q.a); return [q.x + P[0] * c + P[2] * n, P[1] + q.y, q.z - P[0] * n + P[2] * c];
  }
  pret(g) { const q = this.l.get(g.id); return !!q && q.at && Math.abs(q.y - this.but(q)) < .03; }
  but(q) { if (!q.at || q.g.et !== 1) return 0; return POSTES[cat(q.g.t)][2] * PANNES[q.g.f].haut; }
  /* les ponts montent et descendent, les employés vivent leur vie */
  maj(dt, equipe, t) {
    const R = this.j.Dep.un('reparation'), lev = { vl: 0, pl: 0 }; let bruit = 0; for (const q of this.l.values()) { const b = this.but(q); if (q.at) { if (Math.abs(q.y - b) > .001) { q.y += clamp(b - q.y, -dt * .22, dt * .22); q.G.position.y = q.y; bruit = 1; if (Math.abs(q.y - q.yc) > .35 || Math.abs(q.y - b) < .002) this.murs(q); } lev[cat(q.g.t)] = q.y; } else if (q.y) { q.y = 0; q.G.position.y = 0; this.murs(q); } }
    if (R?.an) for (const c of ['vl', 'pl']) R.an[c].position.y = lev[c];
    for (const k of ['mecano', 'chauffeur']) { const on = equipe[k]; if (!on) { if (this.h[k]) this.h[k].G.visible = false; continue; } const H = this.h[k] ||= (() => { const h = this.j.homme(); this.j.scene.add(h.G); if (h.tc) h.tc.G.visible = false; return h; })(); H.G.visible = true; H.G.position.set(on.p[0], on.p[1], on.p[2]); H.G.rotation.y = on.a; H.maj(0, t + (k === 'mecano' ? 1.7 : 0)); }
    return bruit;
  }
  texte(g) { const e = etapesDe(g)[g.pas]; return e ? e[2] : ''; }
  nom(g) { return nomV(g); }
}
