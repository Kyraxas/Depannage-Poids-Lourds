// Dépannage Poids Lourds : le conducteur en panne. Il attend au bord de la route, monte avec toi, et descend à l'arrivée.
import { modeleHomme } from './homme.js';
import { places, asseoir } from './passagers.js';
import { hauteur, distRoute, LROUTE } from './monde.js';
import { TYPES } from './carriere.js';
const cle = m => { let a = 7; for (const c of String(m.id) + m.type) a = Math.imul(a, 31) + c.charCodeAt(0) | 0; return a >>> 0; }, pick = (l, n) => l[n % l.length];
/* on raccompagne quelqu'un quand on emporte son véhicule ; sur un dépannage sur place, il repart avec */
export const aRamener = m => !!m && !TYPES[m.type]?.place && m.type !== 'charge' && m.type !== 'boue';
export const tenue = m => 1 + cle(m) % 4;
const BONJOUR = ['Ah, enfin ! Je t\'attendais.', 'Merci d\'être venu si vite.', 'Elle s\'est arrêtée d\'un coup, plus rien.', 'Je commençais à avoir froid.'], MERCI = ['Merci pour le trajet !', 'Tu me sauves la journée. Merci !', 'Merci, bonne route à toi.', 'Impeccable, merci beaucoup !'];
export const bonjour = m => pick(BONJOUR, cle(m)), merci = m => pick(MERCI, cle(m) >>> 3);
/* où il attend : à côté de son véhicule, du côté opposé à la route */
export function ouAttend(m) {
  const c = m.corps[0], [x, , z] = c.p, o = c.q || { x: 0, y: 0, z: 0, w: 1 }, q = Array.isArray(o) ? o : [o.x, o.y, o.z, o.w], f = [-2 * (q[0] * q[2] + q[3] * q[1]), -(1 - 2 * (q[0] * q[0] + q[1] * q[1]))], n = Math.hypot(...f) || 1, a = [f[0] / n, f[1] / n], d = [-a[1], a[0]];
  /* véhicule au fossé : il est remonté sur l'accotement, côté fossé */
  if (Math.hypot(m.x - x, m.z - z) > 2) { let b = null, k = 1e9; for (let i = 0; i <= 30; i++) { const t = i / 30, X = x + (m.x - x) * t + 2.6, Z = z + (m.z - z) * t, e = Math.abs(Math.abs(distRoute(X, Z)) - LROUTE - 1.0); if (e < k) { k = e; b = [X, Z]; } } return [b[0], hauteur(...b), b[1], Math.atan2(b[0] - x, b[1] - z)]; }
  const av = m.type === 'eclat' ? 6.2 : .9, l = (m.type in { couche: 1, ensemble: 1, citerne: 1, carambolage: 1 } ? 3.3 : /tracteur|porteur|bus|benne|pompiers|chargeuse/.test(c.t) ? 2.5 : 2.05), p = [-1, 1].map(s => [x + d[0] * l * s + a[0] * av, z + d[1] * l * s + a[1] * av]), s = Math.abs(distRoute(...p[1])) >= Math.abs(distRoute(...p[0])) ? 1 : 0; return [p[s][0], hauteur(...p[s]), p[s][1], Math.atan2(p[s][0] - x, p[s][1] - z)];
}
const large = d => d.voiture ? 1.0 : 1.32;
export class Depanne {
  /* j : { scene, porteZ(d), camion(cl) -> { d, v } ou null, regard() -> [x, y, z], seul() } */
  constructor(j) { this.j = j; this.id = null; this.e = 'rien'; this.h = null; this.p = [0, 0, 0]; this.y = 0; this.but = []; this.t = 0; this.dit = false; this.dans = null; }
  modele(n) { if (this.n === n && this.h) return; if (this.h) this.j.scene.remove(this.h.G); this.n = n; this.h = modeleHomme(null, n); this.j.scene.add(this.h.G); }
  cache() { if (this.h) this.h.G.visible = false; }
  porte(d, s, v) { const c = places(v)[s]?.cote ?? 1; return d.point([c * (large(d) + .45), 0, this.j.porteZ(d) + .1]); }
  /* m : l'intervention en cours, ou null */
  maj(dt, t, m) {
    const cl = m?.cl, ici = m ? m.id : null; this.t += dt; if (m) this.m = m;
    if (ici !== this.id) {
      if (this.id !== null && this.e !== 'rien' && !m) this.lache(); else { this.e = 'rien'; }
      this.id = ici; this.dit = false; if (m && m.corps?.length) { if (cl?.e) this.e = 'bord'; else if (m.type !== 'charge') { const q = ouAttend(m); this.p = q.slice(0, 3); this.y = q[3]; this.y0 = q[3]; this.e = 'attend'; this.modele(tenue(m)); } }
    }
    if (m && this.e === 'attend' && cl?.e) { const w = this.j.camion(cl); if (w) { this.e = 'marche'; this.t = 0; const o = w.d.local(this.p), c = places(w.v)[cl.s]?.cote ?? 1, L = large(w.d) + .8, av = (w.d.voiture ? w.d.roues[0].z - 1.25 : w.d.roues[0].z - 1.9); this.but = []; if (o[0] * c < 0 && o[2] > av) this.but.push([Math.sign(o[0]) * L, av]); if (o[0] * c < L) this.but.push([c * L, av]); this.but.push([c * (large(w.d) + .45), this.j.porteZ(w.d) + .1]); } else this.e = 'bord'; }
    if (this.e === 'marche') { const w = cl && this.j.camion(cl), b = this.but[0]; if (!w || Math.abs(w.d.vz) > .8 || this.t > 25 || !b) this.monte(); else { const q = w.d.point([b[0], 0, b[1]]); if (this.va(q, dt, 1.75) < .3) { this.but.shift(); if (!this.but.length) this.monte(); } } }
    if (this.e === 'part') { if (this.but[0] && this.va(this.but[0], dt, 1.35) < .3) this.but.shift(); const g = this.j.regard(), d = Math.hypot(g[0] - this.p[0], g[2] - this.p[2]); if (this.t > 14 && d > 28 || this.t > 75) this.e = 'rien'; }
    const vu = this.e === 'attend' || this.e === 'marche' || this.e === 'part'; if (!vu) this.cache(); else {
      const G = this.h.G, g = this.j.regard(), dx = g[0] - this.p[0], dz = g[2] - this.p[2], d = Math.hypot(dx, dz), marche = this.but.length && this.e !== 'attend'; let cy = 0; if (!marche) { const v = d < 14 ? Math.atan2(-dx, -dz) : this.y0 ?? this.y; let e = v - this.y; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > .9 || this.tour) { this.y += e * Math.min(1, dt * 2.4); this.tour = Math.abs(e) > .12; } cy = d < 14 ? e : Math.sin(t * .37) * .5; }
      G.visible = d < 260; G.position.set(this.p[0], hauteur(this.p[0], this.p[2]), this.p[2]); G.rotation.y = this.y; this.h.maj(marche ? 1.7 : 0, t, cy, 0);
    }
    /* assis à bord ; à plusieurs, c'est la partie réseau qui place tout le monde */
    if (this.j.seul()) { const w = this.e === 'bord' && cl?.e ? this.j.camion(cl) : null; if (this.dans && this.dans !== w?.v) asseoir(this.dans, []); this.dans = w?.v || null; if (w) asseoir(w.v, [this.assis(m, t)], t); } else this.dans = null;
  }
  va(q, dt, v) { const dx = q[0] - this.p[0], dz = q[2] - this.p[2], d = Math.hypot(dx, dz) || 1e-6, u = Math.min(d, v * dt), a = Math.atan2(-dx, -dz), e = Math.atan2(Math.sin(a - this.y), Math.cos(a - this.y)); this.y += e * Math.min(1, dt * 7); this.p = [this.p[0] + dx / d * u, 0, this.p[2] + dz / d * u]; return d - u; }
  monte() { this.e = 'bord'; this.but = []; this.j.claque?.(this.p); }
  /* fini, ou abandonné : il descend et s'éloigne */
  lache() {
    const c = this.m?.cl, w = c?.e && this.j.camion(c); this.cache(); if (!this.h) this.modele(tenue(this.m)); if (this.e === 'bord' && w) { this.p = this.porte(w.d, c.s, w.v); const s = places(w.v)[c.s]?.cote ?? 1; this.y = Math.atan2(-w.d.R[0] * s, -w.d.R[2] * s); this.but = [w.d.point([s * 7, 0, this.j.porteZ(w.d) + 2]), w.d.point([s * 12, 0, this.j.porteZ(w.d) + 6])]; this.j.claque?.(this.p); } else if (this.e !== 'attend' && this.e !== 'marche') { this.e = 'rien'; return; } else this.but = [];
    this.y0 = undefined; this.t = 0; this.e = 'part';
  }
  assis(m, t) { return { s: m.cl.s, c: 'client' + tenue(m), civil: tenue(m), y: Math.sin(t * .23) * .55 + Math.sin(t * .61) * .25, x: -.04 }; }
  /* pour l'équipe : celui qui est assis dans le camion du joueur n */
  bord(n, pris, t) { const m = this.m, c = m?.cl; if (this.e !== 'bord' || !c?.e || (c.q || 0) !== n) return null; const w = this.j.camion(c); if (!w) return null; const g = this.assis(m, t); if (pris.includes(g.s)) { const l = places(w.v).map(p => p.i).filter(i => !pris.includes(i)); if (!l.length) return null; g.s = l[0]; } return g; }
}
