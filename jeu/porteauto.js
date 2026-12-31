// Dépannage Poids Lourds : la remorque porte-voiture à deux essieux, tirée par une voiture. Boule, prise, roue jockey, plateau qui bascule, rampes rangées dans le châssis, treuil électrique, sangles.
import { RAPIER, Vehicule, Plan, Pied, Rotule, clamp, vers, DEG, G } from './phys.js';
import { Crochet } from './depanneuse.js';
/* y : dessus du plateau ; piv : l'axe de bascule ; br : bascule ; lr : longueur des rampes ; voie : bandes de roulement. Repère posé au sol, entre les essieux. */
export const PORTEAUTO = { y: .575, l: 1.03, z0: -2.55, z1: 2.45, ess: [-.38, .38], x: 1.185, R: .312, boule: [0, .43, -4.30], piv: [.455, .62], br: 7 * DEG, lr: 1.42, voie: [.46, .985], pivot: [0, .43, -4.30], jockey: [.22, -3.36], leve: 0, treuil: 2700 };
const SPEC = { m: 690, com: [0, .46, -.30], I: [1150, 1500, 420], groupe: 'charge', trainee: .7, fr: .5, roues: PORTEAUTO.ess.flatMap(z => [-1, 1].map(s => ({ x: s * PORTEAUTO.x, z, R: PORTEAUTO.R, N0: 800 * G, dir: false, mot: true, dbl: false, f: .075, Iw: .9 }))), boites: [[.98, .04, 1.85, 0, .485, -.45], [.07, .06, .85, 0, .42, -3.35]] };
class CrochetTreuil extends Crochet {
  libere() { this.etat = 'range'; this.cible = null; this.cable.actif = false; this.cable.L = .4; this.vt = 0; this.cache(true); }
  ou() { if (this.etat === 'range') return this.dep.point(this.dep.tete(0)); return super.ou(); }
}
export class PorteAuto extends Vehicule {
  constructor(monde, pos, q) {
    super(monde, SPEC, pos, q); this.f = { id: 'auto', treuil: PORTEAUTO.treuil }; const g = this.geo = PORTEAUTO; this.nom = 'Porte-voiture'; this.auto = true; this.rampe = { a: 0, va: 0 }; this.ram = 0; this.frein = 0; this.serre = true; this.tracteur = null; this.air = false; this.beq = 1; this.beqBut = 1; this.plateau = true; this.porte = null; this.sangles = []; this.boue = .2; this.adh = 1.2;
    this.pont = new Plan(this, [-1.0, 1.0, g.z0, g.z1 - .06]); this.pont.piv = [0, g.piv[0], g.piv[1]]; this.rampes = [-1, 1].map(s => { const r = new Plan(this, s < 0 ? [-.95, -.49, -.04, g.lr] : [.49, .95, -.04, g.lr]); r.on = false; r.piv = r.o; r.sol = { mu: .85, crr: .012, mou: false, nom: 'tole' }; return r; }); this.plans = [this.pont, ...this.rampes]; monde.plans.push(...this.plans);
    this.pied = new Pied(this); this.talons = [new Pied(this), new Pied(this)]; this.crochets = [new CrochetTreuil(monde, this, 0)]; this.poseRampes();
  }
  range() { return this.rampe.a < .003 && this.ram < .01; }
  occupe() { return this.crochets[0].etat !== 'range' || Math.abs(this.vz) > .05; }
  pivot() { return this.point(this.geo.pivot); }
  /* le plateau tourne autour de son axe, les rampes suivent son bord et touchent le sol */
  poseRampes() {
    const g = this.geo, i = this.rampe.a, [py, pz] = g.piv, h = g.y - py, z = -pz, C = Math.cos(i), N = Math.sin(i), p = this.pont; p.a = i; p.o = [0, py + h * C - z * N, pz + h * N + z * C]; p.va = this.rampe.va;
    const b = p.local(0, 0, g.z1 - .10), on = this.ram > .97, a = Math.asin(clamp((b[1] + (this.haut || 0) - .012) / g.lr, 0, .9)); for (const r of this.rampes) { r.o = b; r.piv = [0, py, pz]; r.a = a; r.on = on; r.va = 0; }
  }
  /* à vide, les ressorts soulèvent le châssis : les rampes descendent d'autant */
  mesure() { const g = this.geo, b = this.pont.local(0, 0, g.z1), w = this.point(b), s = this.monde.rayon([w[0], w[1] + .3, w[2]], { x: 0, y: -1, z: 0 }, 3), h = s ? clamp(s.d - .3 - b[1], -.12, .25) : 0; if (Math.abs(h - (this.haut || 0)) > .002) { this.haut = h; this.poseRampes(); } }
  /* hauteur du bout des rampes au-dessus du sol */
  bout() { let m = 9; for (const r of this.rampes) { const w = this.point(r.local((r.r[0] + r.r[1]) / 2, 0, this.geo.lr)), s = this.monde.rayon([w[0], w[1] + .6, w[2]], { x: 0, y: -1, z: 0 }, 6); m = Math.min(m, (s ? s.d : 6) - .6); } return m; }
  tete() { return this.pont.local(-.23, .05, this.geo.z0 + .36); }
  ancrage() { const g = this.geo; return { a: this.pont.monde(-.24, .07, g.z0 + .19), t: this.point(this.tete()), repos: this.pont.monde(-.21, .035, g.z0 + .56), plans: [this.pont], k: .30 }; }
  sangle(v) { this.desangle(); const z = v.s.roues.map(r => r.z); for (const e of [Math.min(...z), Math.max(...z)]) { const p = [0, .32, e], r = new Rotule(this, v, this.local(v.point(p)), p); r.k = v.m * 900; this.monde.liens.push(r); this.sangles.push({ r, v }); } this.porte = v; v.arrime = this; }
  desangle() { for (const s of this.sangles) { const l = this.monde.liens, i = l.indexOf(s.r); if (i >= 0) l.splice(i, 1); } this.sangles = []; if (this.porte) this.porte.arrime = null; this.porte = null; }
  dormir(o) { if (!!this.dort === o) return; this.dort = this.hors = o; this.rb.setBodyType(o ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true); if (!o) { this.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); } }
  neuf() { this.rampe.a = this.rampe.va = 0; this.ram = 0; this.poseRampes(); }
  dessus(l) { return l.find(v => v !== this.tracteur && v.roues.every(r => r.plan === this.pont)) || null; }
  /* frein à inertie : la remorque pousse, elle freine ; frein de stationnement dès qu'elle n'est plus branchée */
  prepare(dt) {
    if (!this.tracteur) this.serre = true; const ch = this.porte ? this.porte.m : 0; for (const r of this.roues) r.frein = this.serre ? 5e3 : this.frein * (330 + ch * .55); if (this.ram > .7 && (this.tic = (this.tic || 0) + 1) % 6 === 0) this.mesure(); super.prepare(dt); this.beq = vers(this.beq, this.beqBut, dt * .45); const g = this.geo;
    this.pied.l = [0, .235 - .24 * this.beq, g.jockey[1]]; const vide = p => { p.ap.touche = false; p.ap.n = p.ap.a = p.ap.b = 0; }; if (this.beq > .5) this.pied.prepare(dt, true); else vide(this.pied);
    this.talons.forEach((t, i) => { const r = this.rampes[i]; t.l = r.local((r.r[0] + r.r[1]) / 2, 0, g.lr); if (r.on) t.prepare(dt, true); else vide(t); });
  }
  resous() { super.resous(); this.pied.resous(); for (const t of this.talons) t.resous(); }
  /* la télécommande : bascule, rampes, treuil. Batterie sur la remorque : rien à demander à la voiture. */
  travaille(dt, c, d) {
    const g = this.geo, R = this.rampe, h = this.crochets[0], w = h.cable, on = d.parc; let i = -c.lever, s = c.tele, bouge = 0; d.bloque = '';
    if (d.rangement) { if (d.rangement > 0) { s = this.ram < 1 ? 1 : 0; i = s ? 0 : 1; if (this.ram >= 1 && R.a >= g.br) d.rangement = 0; } else { i = R.a > 0 ? -1 : 0; s = i ? 0 : -1; if (this.range()) d.rangement = 0; } }
    if (d.occupeRampe && (i || s)) { i = s = 0; d.bloque = 'Un véhicule est sur les rampes ou dépasse à l\'arrière.'; d.rangement = 0; } if (!on && (i || s || c.t[0])) { i = s = 0; d.bloque = 'Serre d\'abord le frein à main de la voiture.'; }
    if (s < 0 && R.a > .004) { s = 0; if (c.tele) d.bloque = 'Remets d\'abord le plateau à plat.'; }
    R.va = vers(R.va, i * 1.5 * DEG, dt * 4 * DEG); const a0 = R.a, r0 = this.ram; R.a = clamp(R.a + R.va * dt, 0, g.br); if (R.a === a0) R.va = 0; this.ram = clamp(this.ram + s * dt * .24, 0, 1); if (R.va || this.ram !== r0 || this.pont.va) this.poseRampes(); bouge = Math.max(Math.abs(R.va) / (1.5 * DEG), Math.abs(this.ram - r0) / dt / .24);
    let t = on ? c.t[0] : 0; w.a = this.tete(); if (h.etat !== 'pris') h.vt = 0; else { if (t > 0 && (w.T > g.treuil * G || w.d < .75 || this.porte || this.butee(h.cible.v))) t = 0; h.vt = vers(h.vt || 0, t * (c.vite ? .30 : .13), dt * .5); if (h.vt) { w.L = clamp(w.L - h.vt * dt, .4, 24); bouge = Math.max(bouge, Math.abs(h.vt) / .3); } if (w.T > g.treuil * 1.045 * G) w.L += dt * .4; }
    d.charge_ = this.porte ? this.porte.m / 1000 : 0; d.pct = Math.max(d.charge_ / d.f.charge, w.T / g.treuil / G); d.hyd += (clamp(bouge, 0, 1) * .6 - d.hyd) * Math.min(1, dt * 6);
  }
  /* la première roue arrive au treuil : il s'arrête */
  butee(v) { return v.roues.some(r => { if (r.plan !== this.pont) return false; return this.pont.dans(r.P)[2] < this.geo.z0 + .52 + r.R * .75; }); }
  bouts(v) { let a = [99, 0], b = [-99, 0]; for (const q of v.s.boites) for (const e of [q[5] - q[2], q[5] + q[2]]) { const l = this.local(v.point([0, q[4] - q[1], e])); if (l[2] < a[0]) a = [l[2], l[1], l[0]]; if (l[2] > b[0]) b = [l[2], l[1], l[0]]; } return [a, b]; }
  infos() { return [['Rampes', this.ram * 100, 0, '%'], ['Bascule', this.rampe.a / DEG, 1, '°'], ['Bout au sol', this.ram > .9 ? Math.max(0, this.bout()) : null, 2, 'm']]; }
}
