// Dépannage Poids Lourds : les plateaux. Le plancher glisse, bascule jusqu'au sol, le treuil monte la voiture et les sangles la tiennent.
import { RAPIER, Plan, Pied, Rotule, clamp, vers, lisse, DEG, G } from './phys.js';
import { Camion, Crochet } from './depanneuse.js';
/* le câble du treuil s'enroule tout seul quand on lâche son crochet */
class CrochetTreuil extends Crochet {
  libere() { this.etat = 'range'; this.cible = null; this.cable.actif = false; this.cable.L = .4; this.vt = 0; this.cache(true); }
  ou() { if (this.etat === 'range') return this.dep.point(this.dep.tete(0)); return super.ou(); }
}
export class Plateau extends Camion {
  constructor(monde, f, pos, cap = 0) {
    super(monde, f, pos, cap); this.plateau = true; const P = f.geo.plat; this.plat = { av: 0, inc: 0, va: 0, vi: 0 }; this.plan = new Plan(this, [-P.l, P.l, P.z0, P.z1]); this.plan.piv = [0, P.piv[0], P.piv[1]]; monde.plans.push(this.plan); this.sangles = []; this.talons = [new Pied(this), new Pied(this)]; this.crochets = [new CrochetTreuil(monde, this, 0)]; this.cap = f.charge;
    this.col = monde.w.createCollider(RAPIER.ColliderDesc.cuboid(P.l, .05, (P.z1 - P.z0 - 1.05) / 2).setDensity(0).setFriction(.5).setCollisionGroups(monde.groupes('camion')), this.rb); this.tetiere = monde.w.createCollider(RAPIER.ColliderDesc.cuboid(P.l, .3, .05).setDensity(0).setFriction(.4).setCollisionGroups(monde.groupes('camion')), this.rb); this.equilibre();
  }
  range() { return this.plat.av < .01 && this.plat.inc < .004; }
  /* sortie du câble, au treuil de la têtière */
  tete() { const P = this.geo.plat; return this.plan.local(P.treuil[0], P.treuil[1], P.z0 + P.treuil[2]); }
  boutPanier() { const P = this.geo.plat; return this.plan.local(0, 0, P.z1); }
  prise() { return null; }
  rayonGrue() { return 0; } get longueur() { return 0; }
  /* hauteur du bout du plancher au-dessus du sol */
  bout() { const P = this.geo.plat; let m = 9; for (const x of [-P.l, P.l]) { const w = this.point(this.plan.local(x, 0, P.z1)), s = this.monde.rayon([w[0], w[1] + .6, w[2]], { x: 0, y: -1, z: 0 }, 4); m = Math.min(m, (s ? s.d : 4) - .6); } return m; }
  pose() { const P = this.geo.plat, p = this.plat, i = p.inc, h = P.y - P.piv[0], pl = this.plan, z = -P.piv[1] + p.av * P.course; pl.a = i; pl.o[0] = 0; pl.o[1] = P.piv[0] + h * Math.cos(i) - z * Math.sin(i); pl.o[2] = P.piv[1] + h * Math.sin(i) + z * Math.cos(i); pl.vz = p.va * P.course; pl.va = p.vi; }
  equilibre() {
    this.pose(); const P = this.geo.plat, M = this.f.masses, m = M.m0 + M.mp, c = this.plan.local(0, -.1, (P.z0 + P.z1) / 2); this.masse(m, [0, (M.m0 * M.c0[1] + M.mp * c[1]) / m, (M.m0 * M.c0[2] + M.mp * c[2]) / m], this.f.spec.I);
    const i = this.plat.inc, q = { x: Math.sin(i / 2), y: 0, z: 0, w: Math.cos(i / 2) }, v = p => ({ x: p[0], y: p[1], z: p[2] }); this.col.setTranslationWrtParent(v(this.plan.local(0, -.07, (P.z0 + P.z1 - 1.05) / 2))); this.col.setRotationWrtParent(q); this.tetiere.setTranslationWrtParent(v(this.plan.local(0, .32, P.z0 - .05))); this.tetiere.setRotationWrtParent(q);
    for (const s of this.sangles) s.r.a = this.plan.local(...s.l);
  }
  /* le véhicule qui a toutes ses roues sur le plancher */
  dessus(l) { return l.find(v => v.roues.every(r => r.plan === this.plan)) || null; }
  sangle(v) { this.desangle(); const z = v.s.roues.map(r => r.z), a = Math.min(...z), b = Math.max(...z); for (const e of [a, b]) { const p = [0, .32, e], l = this.plan.dans(v.point(p)); const r = new Rotule(this, v, this.plan.local(...l), p); r.k = v.m * 900; this.monde.liens.push(r); this.sangles.push({ r, l, v }); } this.charge = this.charge; this.porte = v; v.arrime = this; }
  desangle() { for (const s of this.sangles) { const l = this.monde.liens, i = l.indexOf(s.r); if (i >= 0) l.splice(i, 1); } this.sangles = []; if (this.porte) this.porte.arrime = null; this.porte = null; }
  occupe() { return super.occupe() || !!this.porte; }
  equipement(dt) {
    const c = this.cmd, p = this.plat, P = this.geo.plat, on = this.pdf && this.marche, vit = on ? .55 + .45 * lisse(600, 1000, this.regime) : 0, h = this.crochets[0], w = h.cable; let s = c.tele, i = -c.lever, bouge = 0; const bas = this.bout();
    if (this.rangement) { if (!on) this.rangement = 0; else if (this.rangement > 0) { s = p.av < .999 ? 1 : 0; i = s ? 0 : 1; if (!s && (bas < .012 || p.inc >= P.incMax)) this.rangement = 0; } else { i = p.inc > .0005 ? -1 : 0; s = i ? 0 : -1; if (this.range()) this.rangement = 0; } }
    // la bascule ne marche que plancher reculé, et s'arrête quand le bout touche le sol
    this.bloque = ''; if (i > 0 && p.av < .55) { i = 0; if (c.lever < 0) this.bloque = 'Recule d\'abord le plancher.'; } if (i > 0 && bas < .012) i = 0; if (s && p.inc > .02 && !(s > 0 && bas > .03)) { if (c.tele < 0) this.bloque = 'Remets d\'abord le plancher à plat.'; if (s < 0) s = 0; else if (bas < .012) s = 0; } if (s < 0 && p.av < .56 && p.inc > .001) s = 0;
    p.va = vers(p.va, s * .20 * vit / P.course, dt * .5 / P.course); p.vi = vers(p.vi, i * 2.6 * DEG * vit * (bas < .12 && i > 0 ? .35 : 1), dt * 5 * DEG); const a0 = p.av, i0 = p.inc; p.av = clamp(p.av + p.va * dt, 0, 1); p.inc = clamp(p.inc + p.vi * dt, 0, P.incMax); if (p.av === a0) p.va = 0; if (p.inc === i0) p.vi = 0;
    if (p.va || p.vi || !this.pret) { this.pret = true; this.equilibre(); } else { this.plan.vz = this.plan.va = 0; } bouge = Math.max(Math.abs(p.va) * P.course / .2, Math.abs(p.vi) / (2.6 * DEG));
    // treuil
    w.a = this.tete(); let t = c.t[0]; if (h.etat !== 'pris') h.vt = 0; else { if (t > 0 && (w.T > this.f.treuil * G || w.d < 1.0 || this.porte)) t = 0; h.vt = vers(h.vt || 0, t * (c.vite ? .42 : .17) * (on ? 1 : 0), dt * .5); if (h.vt) { w.L = clamp(w.L - h.vt * dt, .4, 32); bouge = Math.max(bouge, Math.abs(h.vt) / .3); } if (w.T > this.f.treuil * 1.045 * G) w.L += dt * .4; }
    this.charge_ = this.porte ? this.porte.m / 1000 : 0; this.pct = Math.max(this.charge_ / this.f.charge, w.T / this.f.treuil / G); this.hyd += ((on ? clamp(bouge, 0, 1) : 0) - this.hyd) * Math.min(1, dt * 6);
  }
  avant(dt) { this.piloter(dt); this.equipement(dt); }
  /* pour dessiner le câble, et pour l'écran de la télécommande */
  ancrage() { const P = this.geo.plat; return { a: this.plan.monde(0, .13, P.z0 + .06), t: this.point(this.tete()), repos: this.plan.monde(0, P.treuil[1] - .02, P.z0 + P.treuil[2] + .22), plans: [this.plan], k: .42 }; }
  infos() { const p = this.plat; return [['Recul', p.av * this.geo.plat.course, 1, 'm'], ['Bascule', p.inc / DEG, 1, '°'], ['Bout au sol', p.av > .5 ? Math.max(0, this.bout()) : null, 2, 'm']]; }
  /* le bout du plancher s'appuie au sol quand la charge fait descendre l'arrière */
  prepare(dt) { super.prepare(dt); const P = this.geo.plat; this.talons.forEach((t, i) => { t.l = this.plan.local(i ? P.l * .9 : -P.l * .9, 0, P.z1); if (this.plat.av > .3 && this.plat.inc > .05) t.prepare(dt, true); else { t.ap.touche = false; t.ap.n = t.ap.a = t.ap.b = 0; } }); }
  resous() { super.resous(); for (const t of this.talons) t.resous(); }
}
