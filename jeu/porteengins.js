// Dépannage Poids Lourds : les tracteurs et le porte-engins. Sellette, béquilles, col de cygne, trois essieux, doubles rampes hydrauliques, treuil et arrimage. La remorque se dételle et change de tracteur.
import { RAPIER, Vehicule, Plan, Pied, Rotule, clamp, vers, lisse, DEG, G } from './phys.js';
import { Camion, Crochet } from './depanneuse.js';
import { poserSangles, oterSangles, surPlans } from './sangles.js';
class CrochetTreuil extends Crochet {
  libere() { this.etat = 'range'; this.cible = null; this.cable.actif = false; this.cable.L = .4; this.vt = 0; this.cache(true); }
  ou() { if (this.etat === 'range') return this.dep.point(this.dep.tete(0)); return super.ou(); }
}
/* la semi surbaissée : son repère est au milieu des essieux, posé au sol */
export class Remorque extends Vehicule {
  constructor(monde, f, pos, q) {
    super(monde, f.spec, pos, q); this.f = f; const g = this.geo = f.geo; this.nom = 'Porte-engins'; this.rampe = { a: g.leve, va: 0 }; this.frein = 0; this.serre = true; this.tracteur = null; this.air = false; this.beq = 1; this.beqBut = 1; this.beqs = [-1, 1].map(() => new Pied(this)); this.plateau = true; this.porte = null; this.sangles = []; this.boue = .3;
    const P = this.pont = new Plan(this, [-g.l, g.l, g.z0, g.z1]); P.o = [0, g.y, 0]; const C = this.col_ = new Plan(this, [-g.l, g.l, g.c0, g.c1]); C.o = [0, g.yc, 0]; const L = Math.hypot(g.z0 - g.c1, g.yc - g.y), S = this.pente = new Plan(this, [-g.l, g.l, 0, L]); S.o = [0, g.yc, g.c1]; S.a = Math.atan2(g.yc - g.y, g.z0 - g.c1);
    this.rampes = [-1, 1].map(s => { const r = new Plan(this, s < 0 ? [-g.r[1], -g.r[0], 0, g.lr] : [g.r[0], g.r[1], 0, g.lr]); r.o = [0, g.y - .01, g.z1]; r.piv = r.o; r.on = false; r.sol = { mu: .85, crr: .012, mou: false, nom: 'tole' }; return r; }); this.plans = [P, C, S, ...this.rampes]; monde.plans.push(...this.plans);
    this.talons = [new Pied(this), new Pied(this)]; const box = (hx, hy, hz) => monde.w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setDensity(0).setFriction(.5).setCollisionGroups(monde.groupes('charge')), this.rb); this.bRampes = [-1, 1].map(() => box((g.r[1] - g.r[0]) / 2, .06, (g.lr - 1.3) / 2)); this.poseRampes(); /* la montée vers le col de cygne porte aussi un piéton */ { const q = this.pente, L = q.r[3], c = q.local(0, -.11, L / 2), b = box(g.l, .06, L / 2); b.setTranslationWrtParent({ x: c[0], y: c[1], z: c[2] }); b.setRotationWrtParent({ x: Math.sin(q.a / 2), y: 0, z: 0, w: Math.cos(q.a / 2) }); } this.crochets = [new CrochetTreuil(monde, this, 0)];
  }
  range() { return this.rampe.a < this.geo.leve + .01; }
  occupe() { return this.crochets[0].etat !== 'range' || Math.abs(this.vz) > .05; }
  ancrage() { const g = this.geo; return { a: this.point([0, g.yc + .24, g.c0 + .5]), t: this.point(this.tete()), repos: this.point([0, g.yc + .28, g.c0 + .98]), plans: [this.pont, this.col_, this.pente], k: .62 }; }
  dessus(l) { return l.find(v => v !== this.tracteur && surPlans(v, [this.pont, this.col_, this.pente])) || null; }
  sangle(v) { poserSangles(this, v, [this.pont, this.col_, this.pente]); }
  desangle() { oterSangles(this); }
  /* dételée, garée et sans rien autour : un simple obstacle */
  dormir(o) { if (!!this.dort === o) return; this.dort = this.hors = o; this.rb.setBodyType(o ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true); if (!o) { this.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); } }
  pivot() { return this.point(this.geo.pivot); }
  poseRampes() { const g = this.geo, a = this.rampe.a, bas = a > -.5; this.rampes.forEach((r, i) => { r.a = a; r.on = bas; r.va = this.rampe.va; const c = r.local((r.r[0] + r.r[1]) / 2, -.10, (g.lr - 1.3) / 2), b = this.bRampes[i]; b.setTranslationWrtParent({ x: c[0], y: c[1], z: c[2] }); b.setRotationWrtParent({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }); }); }
  bout() { let m = 9; for (const r of this.rampes) { const w = this.point(r.local((r.r[0] + r.r[1]) / 2, 0, this.geo.lr)), s = this.monde.rayon([w[0], w[1] + .6, w[2]], { x: 0, y: -1, z: 0 }, 6); m = Math.min(m, (s ? s.d : 6) - .6); } return m; }
  tete() { const g = this.geo; return [0, g.yc + .30, g.c0 + .75]; }
  prepare(dt) { if (!this.tracteur) this.serre = true; for (const r of this.roues) r.frein = this.serre ? 9e4 : this.frein * 16500; super.prepare(dt); this.beq = vers(this.beq, this.beqBut, dt * .28); this.beqs.forEach((t, i) => { const g = this.geo; t.l = [i ? .72 : -.72, .265 - .30 * this.beq, g.z0 + .75]; if (this.beq > .6) t.prepare(dt, true); else { t.ap.touche = false; t.ap.n = t.ap.a = t.ap.b = 0; } }); this.talons.forEach((t, i) => { const r = this.rampes[i]; t.l = r.local((r.r[0] + r.r[1]) / 2, 0, this.geo.lr); if (r.a > .02) t.prepare(dt, true); else { t.ap.touche = false; t.ap.n = t.ap.a = t.ap.b = 0; } }); }
  resous() { super.resous(); for (const t of this.talons) t.resous(); for (const t of this.beqs) t.resous(); }
}
/* un tracteur seul est un camion sans équipement ; attelé, il commande la remorque */
export class Tracteur extends Camion {
  constructor(monde, f, pos, cap = 0) { super(monde, f, pos, cap); this.cap = f.charge; this.semi = null; this.sellette = f.sellette; this.plateau = this.porteEngins = false; this.libreT = true; }
  /* direct : déjà en place, sans jeu à rattraper */
  atteler(s, direct) { if (this.semi) this.deteler(); this.semi = s; s.tracteur = this; const j = this.joint = new Rotule(this, s, this.sellette, s.geo.pivot); j.k = s.auto ? 1.6e6 : 9e6; j.doux = direct ? 1 : 0; this.monde.liens.push(j); this.crochets = s.crochets; this.plateau = true; this.porteEngins = !s.auto; this.porteAuto = !!s.auto; this.plan = s.pont; if (direct) { s.air = true; s.beq = s.beqBut = 0; } if (this.dort) { const l = this.monde.liens, i = l.indexOf(j); l.splice(i, 1); s.dormir(true); } else s.dormir(false); }
  deteler() { const s = this.semi; if (!s) return; const l = this.monde.liens, i = l.indexOf(this.joint); if (i >= 0) l.splice(i, 1); this.joint = null; this.semi = null; s.tracteur = null; s.air = false; s.serre = true; s.beqBut = 1; this.crochets = []; this.plateau = this.porteEngins = this.porteAuto = false; this.pdf = false; this.rangement = 0; this.charge_ = 0; this.libreT = false; }
  /* où est le pivot de la remorque, vu de la sellette : écart de côté, distance derrière, hauteur, angle */
  accostage(s) { const p = this.local(s.pivot()), a = this.sellette, v = Math.atan2(s.R[2], s.R[8]) - Math.atan2(this.R[2], this.R[8]); return { x: p[0] - a[0], y: p[1] - a[1], z: p[2] - a[2], ang: Math.atan2(Math.sin(v), Math.cos(v)) }; }
  get porte() { return this.semi ? this.semi.porte : null; } set porte(v) { if (this.semi) this.semi.porte = v; }
  get plat() { return this.semi ? { av: this.semi.rampe.a > -.5 ? 1 : 0, inc: this.semi.rampe.a } : null; }
  range() { return !this.semi || this.semi.range(); }
  tete() { return this.semi ? this.local(this.semi.point(this.semi.tete())) : [0, 2, 0]; }
  ancrage() { return this.semi.ancrage(); }
  infos() { if (!this.semi) return []; const R = this.semi.rampe; return [['Rampes', R.a / DEG, 0, '°'], ['Bout au sol', R.a > -.3 ? Math.max(0, this.semi.bout()) : null, 2, 'm'], ['Sellette', this.joint.F / G / 1000, 1, 't']]; }
  /* remet la semi derrière le tracteur */
  placer() { const s = this.semi; if (!s) return; const a = this.point([this.sellette[0], 0, this.sellette[2]]), k = s.geo.pivot, z = [this.R[2], this.R[8]], q = this.rb.rotation(); s.rb.setTranslation({ x: a[0] - k[2] * z[0], y: this.p[1], z: a[2] - k[2] * z[1] }, true); s.rb.setRotation(q, true); s.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); s.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); s.charge(0); this.joint.l = [0, 0, 0]; this.joint.lr = 0; }
  boutPanier() { return [0, 1, 6]; } prise() { return null; } rayonGrue() { return 0; } get longueur() { return 0; }
  bout() { return this.semi ? this.semi.bout() : 0; }
  equilibre() { }
  dormir(o) { super.dormir(o); const s = this.semi; if (!s || !!s.dort === o) return; s.dort = s.hors = o; s.rb.setBodyType(o ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true); if (!o) { s.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); s.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); } const j = this.monde.liens, i = j.indexOf(this.joint); if (!this.joint) return; if (o && i >= 0) j.splice(i, 1); else if (!o && i < 0) { this.joint.l = [0, 0, 0]; this.joint.lr = 0; j.push(this.joint); } }
  dessus(l) { return this.semi ? this.semi.dessus(l) : null; }
  sangle(v) { this.semi.sangle(v); }
  desangle() { this.semi?.desangle(); }
  occupe() { return super.occupe() || !!this.porte; }
  equipement(dt) {
    if (!this.semi) { this.hyd *= .9; this.pct = this.charge_ = 0; this.bloque = ''; return; }
    const c = this.cmd, s = this.semi, R = s.rampe, g = s.geo, on = this.pdf && this.marche, vit = on ? .55 + .45 * lisse(600, 1000, this.regime) : 0, h = this.crochets[0], w = h.cable; let i = c.lever ? -c.lever : c.tele, bouge = 0; this.bloque = ''; const bas = R.a > -.3 ? s.bout() : 9;
    if (this.rangement) { if (!on) this.rangement = 0; else if (this.rangement > 0) { i = 1; if (bas < .012 || R.a >= g.basse) this.rangement = 0; } else { i = -1; if (this.range()) this.rangement = 0; } }
    if (i > 0 && (bas < .012 || R.a >= g.basse)) i = 0; if (i < 0 && this.occupeRampe) { i = 0; this.bloque = 'Un véhicule est sur les rampes ou dépasse à l\'arrière.'; }
    R.va = vers(R.va, i * 9 * DEG * vit * (i > 0 && bas < .3 ? .3 : 1), dt * 14 * DEG); const a0 = R.a; R.a = clamp(R.a + R.va * dt, g.leve, g.basse); if (R.a === a0) R.va = 0; if (R.va || !this.pret) { this.pret = true; s.poseRampes(); } else for (const r of s.rampes) r.va = 0; bouge = Math.abs(R.va) / (9 * DEG);
    let t = c.t[0]; w.a = s.tete(); if (h.etat !== 'pris') h.vt = 0; else { if (t > 0 && (w.T > this.f.treuil * G || w.d < 1.4 || this.porte || h.cible.v.roues.some(r => r.plan === s.pente) || this.butee(h.cible.v))) t = 0; h.vt = vers(h.vt || 0, t * (c.vite ? .34 : .15) * (on ? 1 : 0), dt * .5); if (h.vt) { w.L = clamp(w.L - h.vt * dt, .5, 48); bouge = Math.max(bouge, Math.abs(h.vt) / .3); } if (w.T > this.f.treuil * 1.045 * G) w.L += dt * .4; }
    this.charge_ = this.porte ? this.porte.m / 1000 : 0; this.pct = Math.max(this.charge_ / this.f.charge, w.T / this.f.treuil / G); this.hyd += ((on ? clamp(bouge, 0, 1) : 0) - this.hyd) * Math.min(1, dt * 6);
  }
  /* les deux bouts du véhicule, dans le repère de la semi : [z, hauteur du bas de caisse] */
  bouts(v) { const s = this.semi; let a = [99, 0], b = [-99, 0]; for (const q of v.s.boites) for (const e of [q[5] - q[2], q[5] + q[2]]) { const l = s.local(v.point([0, q[4] - q[1], e])); if (l[2] < a[0]) a = [l[2], l[1], l[0]]; if (l[2] > b[0]) b = [l[2], l[1], l[0]]; } return [a, b]; }
  /* une roue ou le nez du véhicule arrive contre le col : le treuil s'arrête */
  butee(v) { const s = this.semi, g = s.geo, [a] = this.bouts(v); if (Math.abs(a[2]) > 2 || a[0] > g.z0 + 2) return false; if (v.roues.some(r => { const l = s.local(r.P); return l[2] < g.z0 + r.R + .08; })) return true; return a[0] < g.z0 && a[1] < g.y + (g.z0 - a[0]) * (g.yc - g.y) / (g.z0 - g.c1) + .06; }
  avant(dt) { this.piloter(dt); const s = this.semi; if (s) { s.frein = this.tire ? this.fr_ : this.frein * clamp(this.air / 6, 0, 1); s.serre = ((this.tire ? this.parc && !this.airOK : this.parc || this.air < 4.5) || !s.air) && !this.libre; s.boue = this.boue; } this.equipement(dt); }
}
