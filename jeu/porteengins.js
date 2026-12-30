// Dépannage Poids Lourds : le tracteur et son porte-engins. Sellette, col de cygne, trois essieux, doubles rampes hydrauliques, treuil et arrimage.
import { RAPIER, Vehicule, Plan, Pied, Rotule, clamp, vers, lisse, DEG, G } from './phys.js';
import { Camion, Crochet } from './depanneuse.js';
class CrochetTreuil extends Crochet {
  libere() { this.etat = 'range'; this.cible = null; this.cable.actif = false; this.cable.L = .4; this.vt = 0; this.cache(true); }
  ou() { if (this.etat === 'range') return this.dep.point(this.dep.tete(0)); return super.ou(); }
}
/* la semi surbaissée : son repère est au milieu des essieux, posé au sol */
export class Remorque extends Vehicule {
  constructor(monde, f, pos, q) {
    super(monde, f.spec, pos, q); this.f = f; const g = this.geo = f.geo; this.nom = 'Porte-engins'; this.rampe = { a: g.leve, va: 0 }; this.frein = 0; this.serre = true;
    const P = this.pont = new Plan(this, [-g.l, g.l, g.z0, g.z1]); P.o = [0, g.y, 0]; const C = this.col_ = new Plan(this, [-g.l, g.l, g.c0, g.c1]); C.o = [0, g.yc, 0]; const L = Math.hypot(g.z0 - g.c1, g.yc - g.y), S = this.pente = new Plan(this, [-g.l, g.l, 0, L]); S.o = [0, g.yc, g.c1]; S.a = Math.atan2(g.yc - g.y, g.z0 - g.c1);
    this.rampes = [-1, 1].map(s => { const r = new Plan(this, s < 0 ? [-g.r[1], -g.r[0], 0, g.lr] : [g.r[0], g.r[1], 0, g.lr]); r.o = [0, g.y - .01, g.z1]; r.piv = r.o; r.on = false; r.sol = { mu: .85, crr: .012, mou: false, nom: 'tole' }; return r; }); this.plans = [P, C, S, ...this.rampes]; monde.plans.push(...this.plans);
    this.talons = [new Pied(this), new Pied(this)]; const box = (hx, hy, hz) => monde.w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setDensity(0).setFriction(.5).setCollisionGroups(monde.groupes('charge')), this.rb); this.bRampes = [-1, 1].map(() => box((g.r[1] - g.r[0]) / 2, .06, (g.lr - 1.3) / 2)); this.poseRampes();
  }
  poseRampes() { const g = this.geo, a = this.rampe.a, bas = a > -.5; this.rampes.forEach((r, i) => { r.a = a; r.on = bas; r.va = this.rampe.va; const c = r.local((r.r[0] + r.r[1]) / 2, -.10, (g.lr - 1.3) / 2), b = this.bRampes[i]; b.setTranslationWrtParent({ x: c[0], y: c[1], z: c[2] }); b.setRotationWrtParent({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }); }); }
  bout() { let m = 9; for (const r of this.rampes) { const w = this.point(r.local((r.r[0] + r.r[1]) / 2, 0, this.geo.lr)), s = this.monde.rayon([w[0], w[1] + .6, w[2]], { x: 0, y: -1, z: 0 }, 6); m = Math.min(m, (s ? s.d : 6) - .6); } return m; }
  tete() { const g = this.geo; return [0, g.yc + .30, g.c0 + .75]; }
  prepare(dt) { for (const r of this.roues) r.frein = this.serre ? 9e4 : this.frein * 16500; super.prepare(dt); this.talons.forEach((t, i) => { const r = this.rampes[i]; t.l = r.local((r.r[0] + r.r[1]) / 2, 0, this.geo.lr); if (r.a > .02) t.prepare(dt, true); else { t.ap.touche = false; t.ap.n = t.ap.a = t.ap.b = 0; } }); }
  resous() { super.resous(); for (const t of this.talons) t.resous(); }
}
export class Tracteur extends Camion {
  constructor(monde, f, pos, cap = 0) {
    super(monde, f, pos, cap); this.plateau = true; this.porteEngins = true; this.cap = f.charge; const r = f.remorque, a = this.point([f.sellette[0], 0, f.sellette[2]]), q = { x: 0, y: Math.sin(cap / 2), z: 0, w: Math.cos(cap / 2) }, k = r.geo.pivot, s = Math.sin(cap), c = Math.cos(cap);
    this.semi = new Remorque(monde, r, [a[0] - k[2] * s, pos[1], a[2] - k[2] * c], q); this.attelle(); this.crochets = [new CrochetTreuil(monde, this.semi, 0)]; this.crochets[0].dep = this.semi; this.sangles = []; this.plan = this.semi.pont;
  }
  attelle() { const j = this.joint = new Rotule(this, this.semi, this.f.sellette, this.f.remorque.geo.pivot); j.k = 9e6; j.doux = 1; this.monde.liens.push(j); }
  get plat() { return { av: this.semi.rampe.a > -.5 ? 1 : 0, inc: this.semi.rampe.a }; }
  range() { return this.semi.rampe.a < this.semi.geo.leve + .01; }
  tete() { return this.local(this.semi.point(this.semi.tete())); }
  ancrage() { const s = this.semi, g = s.geo; return { a: s.point([0, g.yc + .24, g.c0 + .5]), t: s.point(s.tete()), repos: s.point([0, g.yc + .28, g.c0 + .98]), plans: [s.pont, s.col_, s.pente], k: .62 }; }
  infos() { const R = this.semi.rampe; return [['Rampes', R.a / DEG, 0, '°'], ['Bout au sol', R.a > -.3 ? Math.max(0, this.semi.bout()) : null, 2, 'm'], ['Sellette', this.joint.F / G / 1000, 1, 't']]; }
  /* remet la semi derrière le tracteur */
  placer() { const s = this.semi, a = this.point([this.f.sellette[0], 0, this.f.sellette[2]]), k = s.geo.pivot, z = [this.R[2], this.R[8]], q = this.rb.rotation(); s.rb.setTranslation({ x: a[0] - k[2] * z[0], y: this.p[1], z: a[2] - k[2] * z[1] }, true); s.rb.setRotation(q, true); s.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); s.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); s.charge(0); this.joint.l = [0, 0, 0]; this.joint.lr = 0; }
  boutPanier() { return [0, 1, 6]; } prise() { return null; } rayonGrue() { return 0; } get longueur() { return 0; }
  bout() { return this.semi.bout(); }
  equilibre() { }
  dormir(o) { super.dormir(o); const s = this.semi; if (!s || !!s.dort === o) return; s.dort = s.hors = o; s.rb.setBodyType(o ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true); if (!o) { s.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); s.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); } const j = this.monde.liens, i = j.indexOf(this.joint); if (o && i >= 0) j.splice(i, 1); else if (!o && i < 0) { this.joint.l = [0, 0, 0]; this.joint.lr = 0; j.push(this.joint); } }
  dessus(l) { const p = this.semi.plans; return l.find(v => v.roues.every(r => r.plan === p[0] || r.plan === p[1] || r.plan === p[2])) || null; }
  sangle(v) { this.desangle(); const z = v.s.roues.map(r => r.z); for (const e of [Math.min(...z), Math.max(...z)]) { const p = [0, .4, e], a = this.semi.local(v.point(p)), r = new Rotule(this.semi, v, a, p); r.k = v.m * 900; this.monde.liens.push(r); this.sangles.push({ r, v }); } this.porte = v; v.arrime = this; }
  desangle() { for (const s of this.sangles) { const l = this.monde.liens, i = l.indexOf(s.r); if (i >= 0) l.splice(i, 1); } this.sangles = []; if (this.porte) this.porte.arrime = null; this.porte = null; }
  occupe() { return super.occupe() || !!this.porte; }
  equipement(dt) {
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
  avant(dt) { this.piloter(dt); this.semi.frein = this.frein * clamp(this.air / 6, 0, 1); this.semi.serre = this.parc || this.air < 4.5; this.equipement(dt); }
}
