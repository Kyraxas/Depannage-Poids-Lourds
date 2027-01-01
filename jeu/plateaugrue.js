// Dépannage Poids Lourds : le plateau-grue. Un plateau coulissant de 19 t avec une grue hydraulique repliée derrière la cabine.
import { RAPIER, clamp, lerp, vers, lisse, DEG, G } from './phys.js';
import { Crochet, qmul } from './depanneuse.js';
import { Plateau } from './plateau.js';
const PI = Math.PI, tour = a => Math.atan2(Math.sin(a), Math.cos(a));
export class PlateauGrue extends Plateau {
  constructor(monde, f, pos, cap = 0) {
    super(monde, f, pos, cap); this.bras = this.repos_(); this.crochets.push(new Crochet(monde, this, 1)); this.cmd.bras = [0, 0, 0, 0, 0];
    this.bc = [0, 1].map(() => monde.w.createCollider(RAPIER.ColliderDesc.cuboid(.12, .14, 1).setDensity(0).setFriction(.3).setCollisionGroups(monde.groupes('camion')), this.rb)); this.pretB = true; this.equilibre();
  }
  repos_() { return { yaw: 90 * DEG, el: 0, pl: 180 * DEG, ext: 0, v: [0, 0, 0, 0], auto: 0 }; }
  /* pivot, coude, bout du bras : les trois points de la grue, dans le repère du camion */
  bras3(b = this.bras) {
    const g = this.geo.bras, s = Math.sin(b.yaw), c = Math.cos(b.yaw), a = e => [s * Math.cos(e), Math.sin(e), c * Math.cos(e)], n = e => [-s * Math.sin(e), Math.cos(e), -c * Math.sin(e)], P = g.p, a1 = a(b.el), n1 = n(b.el), t = b.el + b.pl, a2 = a(t), n2 = n(t), m = (p, u, k, w, q) => [p[0] + u[0] * k + w[0] * q, p[1] + u[1] * k + w[1] * q, p[2] + u[2] * k + w[2] * q], C = m(P, a1, g.l1, n1, g.d), L = g.l2 + g.sortie * b.ext, B = m(C, a2, L, n2, -g.d);
    return { P, C, B, a1, n1, a2, n2, L };
  }
  get replie() { const b = this.bras; return Math.abs(tour(b.yaw - PI / 2)) < .02 && b.el < .02 && b.pl > PI - .03 && b.ext < .01; }
  tete(i) { return i ? (({ B }) => [B[0], B[1] - .10, B[2]])(this.bras3()) : super.tete(); }
  occupe() { return super.occupe() || this.bras && !this.replie; }
  range() { return super.range() && (!this.bras || this.replie); }
  portee() { const { B, P } = this.bras3(); return Math.hypot(B[0] - P[0], B[2] - P[2]); }
  capBras(r = this.portee()) { const g = this.geo.bras; return Math.min(g.max, g.moment / Math.max(r, .8)); }
  equilibre() {
    super.equilibre(); if (!this.pretB) return; const M = this.f.masses, { P, C, B, a1, a2 } = this.bras3(), m = this.m, k = M.mg, q = m + k, c = this.com, g = [(P[0] + C[0]) / 2 * .5 + (C[0] + B[0]) / 2 * .3 + P[0] * .2, (P[1] + C[1]) / 2 * .5 + (C[1] + B[1]) / 2 * .3 + (P[1] - 1) * .2, (P[2] + C[2]) / 2 * .5 + (C[2] + B[2]) / 2 * .3 + P[2] * .2]; this.masse(q, [0, 1, 2].map(i => (c[i] * m + g[i] * k) / q), this.f.spec.I);
    const ep = this.geo.bras.ep || [.12, .14]; [[P, C, a1, this.bras.el], [C, B, a2, this.bras.el + this.bras.pl]].forEach(([p, r, , e], i) => { const f = this.bc[i], x = qmul({ x: 0, y: Math.sin(this.bras.yaw / 2), z: 0, w: Math.cos(this.bras.yaw / 2) }, { x: -Math.sin(e / 2), y: 0, z: 0, w: Math.cos(e / 2) }), l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); f.setHalfExtents({ x: ep[0], y: ep[1], z: Math.max(.2, l / 2 - .12) }); f.setTranslationWrtParent({ x: (p[0] + r[0]) / 2, y: (p[1] + r[1]) / 2, z: (p[2] + r[2]) / 2 }); f.setRotationWrtParent(x); });
  }
  /* le bras ne traverse ni la cabine, ni le plancher, ni le sol */
  gene(b) { const { P, C, B } = this.bras3(b), g = this.geo.bras, pl = this.geo.plat, z1 = pl.z1 + this.plat.av * pl.course; for (const [p, q] of [[P, C], [C, B]]) for (let i = 1; i <= 8; i++) { const k = i / 8, x = lerp(p[0], q[0], k), y = lerp(p[1], q[1], k), z = lerp(p[2], q[2], k); if (z < g.cab && y < g.toit && Math.abs(x) < 1.35) return 'La cabine est sur le passage : lève le bras.'; if (Math.abs(x) < pl.l + .12 && z > pl.z0 - .15 && z < z1 && y < pl.y + .32 && this.plat.inc < .01) return 'Le bras touche le plancher.'; if (pl.tet && Math.abs(x) < pl.l + .12 && Math.abs(z - pl.z0 - this.plat.av * pl.course) < .22 && y < pl.y + pl.tet && this.plat.inc < .01) return 'Le bras touche la têtière.'; if (y < .25) return 'Le bras touche le sol.'; if (q === B && i > 2 && Math.hypot(x - P[0], z - P[2]) < .30 && y < P[1] - .2) return 'Le bras touche la colonne.'; } return ''; }
  majBras(dt, vit) {
    const b = this.bras, g = this.geo.bras, c = this.cmd.bras, h = this.crochets[1], w = h.cable; let [rot, lev, pli, ext, tr] = c, bouge = 0; const charge = w.T / G / 1000, cap = this.capBras(), pct = this.pctB = charge / cap, plein = pct > 1, leve = 65 * DEG, tenu = h.etat === 'pris' || h.etat === 'main'; this.bloqueB = '';
    if (rot || lev || pli || ext) b.auto = 0;
    if (b.auto && (!vit || tenu)) b.auto = 0; if (b.auto) { const e = (x, y, k = 4) => clamp((y - x) * k, -1, 1); tr = h.etat === 'libre' && w.L > .85 ? 1 : 0; if (b.auto > 0) { if (b.pl > 100 * DEG && b.el < leve - .03) lev = 1; else if (b.pl > -.75) { pli = -1; lev = e(b.el, leve); } else b.auto = 0; } else if (b.ext > .002) ext = -1; else if (tr) tr = 1; else if (b.pl < PI - .012) { lev = b.el < leve - .03 ? 1 : 0; pli = lev && b.pl < 0 ? 0 : 1; } else { const y = tour(PI / 2 - b.yaw); if (Math.abs(y) > .006) { if (b.el < leve - .06) lev = 1; else rot = e(0, y, 5); } else { b.yaw = PI / 2; if (b.el > .004) lev = -clamp(b.el * 6, .12, 1); else { Object.assign(b, { el: 0, pl: PI, ext: 0, auto: 0 }); } } } }
    if (plein) { if (lev < 0) lev = 0; if (ext > 0) ext = 0; if (tr > 0) tr = 0; rot *= .35; const r0 = this.portee(), r1 = (({ B, P }) => Math.hypot(B[0] - P[0], B[2] - P[2]))(this.bras3({ ...b, pl: b.pl + Math.sign(pli) * .01 })); if (pli && r1 > r0) pli = 0; if (c.some(x => x)) this.bloqueB = 'Limiteur de charge : ce mouvement est coupé.'; }
    const v = b.v; /* une grosse grue chargée bouge doucement, sinon la charge se balance */ const dx = h.etat === 'pris' ? g.doux || 1 : 1; rot *= dx; ext *= dx; v[0] = vers(v[0], rot * 15 * DEG * vit, dt * 14 * DEG * dx * dx); v[1] = vers(v[1], lev * 7 * DEG * vit, dt * 9 * DEG); v[2] = vers(v[2], pli * (b.auto ? 22 : 13) * DEG * vit, dt * 20 * DEG); v[3] = vers(v[3], ext * .30 * vit / g.sortie, dt * .5 / g.sortie);
    if (v[0] || v[1] || v[2] || v[3]) { const n = { yaw: b.yaw + v[0] * dt, el: clamp(b.el + v[1] * dt, g.elMin, g.elMax), pl: clamp(b.pl + v[2] * dt, g.plMin, PI), ext: clamp(b.ext + v[3] * dt, 0, 1) }; if (n.el === g.elMin || n.el === g.elMax) v[1] = 0; if (n.pl === PI || n.pl === g.plMin) v[2] = 0; if (n.ext === 0 || n.ext === 1) v[3] = 0; const r = b.auto ? '' : this.gene(n), r0 = r && this.gene(b); if (r && !r0) { v.fill(0); this.bloqueB = r; } else { Object.assign(b, n); this.equilibre(); } bouge = Math.max(Math.abs(v[0]) / (15 * DEG), Math.abs(v[1]) / (7 * DEG), Math.abs(v[2]) / (13 * DEG), Math.abs(v[3]) * g.sortie / .3); }
    // le crochet et son petit treuil de bout de bras
    w.a = this.tete(1); if (h.etat === 'range') { h.vt = 0; if (!this.replie && this.pdf && b.auto >= 0 && b.el > .4 && b.pl < 1.9) h.libere(); return bouge; } if (h.etat === 'main') { h.vt = 0; return bouge; } if (tr > 0 && (plein || w.T > g.max * 1050 * G || (h.etat === 'libre' && w.L < .55) || (h.etat === 'pris' && w.d < .8))) tr = 0; if (tr < 0 && w.L > w.d + 1.6 && h.etat === 'libre') tr = 0; if (h.etat === 'libre' && this.gene_(h)) tr = Math.min(0, tr);
    // une voiture suspendue est guidée à la corde : elle se met dans l'axe du plancher
    if (h.etat === 'pris') { const q = h.cible.v; if (!q.hors && q.leger && q.roues.every(r => !r.ap.touche)) { let e = Math.atan2(this.R[2], this.R[8]) - Math.atan2(q.R[2], q.R[8]); e = Math.atan2(Math.sin(e * 2), Math.cos(e * 2)) / 2; q.w[1] += (clamp(e * 1.1, -.45, .45) - q.w[1]) * Math.min(1, dt * 3); } }
    h.vt = vers(h.vt || 0, tr * (this.cmd.vite ? .75 : .32) * vit, dt * .6); if (h.vt) { w.L = clamp(w.L - h.vt * dt, .5, 24); bouge = Math.max(bouge, Math.abs(h.vt) / .3); } if (w.T > g.max * 1250 * G) w.L += dt * .5; if (h.etat === 'libre' && (this.replie || b.auto < 0 && b.pl > 2.4) && w.L < .95) { h.etat = 'range'; h.cache(true); w.actif = false; } return bouge;
  }
  gene_() { return false; }
  equipement(dt) { super.equipement(dt); if (!this.bras) return; const on = this.pdf && this.marche, vit = on ? .55 + .45 * lisse(600, 1000, this.regime) : 0, b = Math.max(this.majBras(dt, vit), this.majPieds(dt, vit, on)); if (b > .02) this.hyd += (clamp(b, 0, 1) - this.hyd) * Math.min(1, dt * 9); }
  desangle() { super.desangle(); }
}
