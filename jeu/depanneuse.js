// Dépannage Poids Lourds : la dépanneuse 8x4. Moteur, boîte, freins à air, grue rotative, treuils, stabilisateurs et panier.
// Ordres de grandeur pris sur de vraies machines de 50 tonnes : flèche 5,7 à 12,3 m, angle 66°, deux treuils de 22,5 t, calage 6,6 m devant et 5,6 m derrière, panier 22,5 t rentré et 5,6 t sorti.
import { RAPIER, Vehicule, Corps, Pied, Cable, Rotule, clamp, lerp, vers, lisse, DEG, G, PAS } from './phys.js';
import { FICHES, AXE_T, ECART, PIED } from './vehicules.js';
export { FICHES, AXE_T };
export const GEO = FICHES.rotator.geo, SPEC = FICHES.rotator.spec;

export const BOITE = [20.81, 15.4, 11.9, 9.23, 7.19, 5.57, 4.33, 3.36, 2.6, 2.02, 1.57, 1.24, 1, .78], ARRIERE = [13.3, 7.6];
const COURBE = [[400, 0], [500, 1800], [700, 2700], [1000, 3700], [1450, 3700], [1800, 3003], [1950, 2700], [2100, 1500], [2300, 0]];
export const couple = n => { for (let i = 1; i < COURBE.length; i++) if (n < COURBE[i][0]) { const [a, b] = COURBE[i - 1], [c, d] = COURBE[i]; return n < a ? 0 : lerp(b, d, (n - a) / (c - a)); } return 0; };
export class Crochet extends Corps {
  constructor(monde, dep, i) {
    const rb = monde.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 3, 40 + i).setCanSleep(false).setLinearDamping(.25).setAngularDamping(2.5)); monde.w.createCollider(RAPIER.ColliderDesc.ball(.17).setDensity(0).setFriction(.8).setCollisionGroups(monde.groupes('crochet')), rb);
    super(monde, rb, 70, [0, -.05, 0], [2.4, 2.4, 2.4]); this.dep = dep; this.i = i; this.etat = 'range'; this.cible = null; this.cable = new Cable(dep, this, [0, 0, 0], [0, .22, 0], .75); this.cable.actif = false; monde.liens.push(this.cable); this.cache(true);
  }
  cache(o) { this.hors = o; this.rb.setEnabled(!o); }
  place(p) { this.rb.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); this.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); this.p = [...p]; }
  /* où se trouve le crochet, quel que soit son état */
  ou() { if (this.etat === 'pris') return this.cible.v.point(this.cible.l); if (this.etat === 'range') { const t = this.dep.point(this.dep.tete(this.i)); t[1] -= this.cable.L; return t; } return this.etat === 'main' ? this.main : [...this.p]; }
  libere() { const t = this.ou(); this.etat = 'libre'; this.cible = null; this.cache(false); this.place(t); const c = this.cable; c.B = this; c.b = [0, .22, 0]; c.actif = true; c.lam = 0; }
  prendre() { this.etat = 'main'; this.cible = null; this.cache(true); this.cable.actif = false; this.main = this.ou(); }
  accroche(v, a) { this.etat = 'pris'; this.cible = { v, l: a.p, nom: a.nom }; this.cache(true); const c = this.cable; c.B = v; c.b = a.p; c.actif = true; c.lam = 0; const p = this.dep.point(this.dep.tete(this.i)), q = v.point(a.p); c.L = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) + .25; }
}

/* ---------- Tout camion que l'on conduit : moteur, boîte, freins à air, direction, prise de force, stabilisateurs, panier ---------- */
/* le volant : la butée dépend de la vitesse (ce que les pneus tiennent), et on y va vite. plein : secondes pour aller en butée ; rend : pour revenir droit.
   Réglage du joueur dans les options : douce, normale ou vive. À la manette, le manche donne la position, plus douce au centre */
export const DIRECTION = { douce: [.72, 1.7], normale: [1, 1], vive: [1.25, .6] }, volantR = { mode: 'normale' };
export function braquage(d, cmd, a, maxi, L, av, dt, plein, rend) {
  const [kl, kt] = DIRECTION[volantR.mode] || DIRECTION.normale, lim = d.butee = Math.min(maxi, Math.atan(L * a * kl / Math.max(av * av, 1))), u = clamp(d.volant / lim, -1, 1), net = Math.abs(cmd) > .98, but = net ? cmd : Math.sign(cmd) * Math.abs(cmd) ** 1.4, va = but && Math.abs(but) >= Math.abs(u) - 1e-4 && Math.sign(but) * u >= -1e-4, lent = 1 - clamp((av - 3) / 9, 0, 1);
  return vers(u, but, dt / ((va ? plein * (1 + lent * 1.6) : rend * (1 + lent * 1.6)) * kt)) * lim;
}
export class Camion extends Vehicule {
  constructor(monde, f, pos, cap = 0) {
    super(monde, f.spec, pos, { x: 0, y: Math.sin(cap / 2), z: 0, w: Math.cos(cap / 2) }); this.f = f; this.geo = f.geo; this.nom = f.nom; this.mot = this.roues.filter(r => r.mot); { /* de quoi le tirer au treuil à son tour */ const l = f.spec.boites, a = Math.min(...l.map(b => b[5] - b[2])), z = Math.max(...l.map(b => b[5] + b[2])); this.ancres = [{ nom: 'anneau avant', p: [0, .55, a - .04] }, { nom: 'anneau arrière', p: [0, .62, z + .04] }, /* et de quoi le relever s'il est couché */ ...[['avant', .2], ['arrière', .8]].flatMap(([n, k]) => [['gauche', -1], ['droit', 1]].map(([c, s]) => ({ nom: `flanc ${n} ${c}`, p: [s * Math.max(...l.map(b => Math.abs(b[3]) + b[0])), 1.15, a + (z - a) * k] })))]; const q = this.roues[0]; this.essieu = [0, q.R * .73, Math.min(...this.roues.map(r => r.z))]; } /* pris au panier : un confrère nous remorque */ this.tire = this.airOK = this.arr = false; this.fr_ = 0;
    Object.assign(this, { marche: false, demarre: 0, regime: 0, gaz: 0, frein: 0, volant: 0, sens: 1, rapport: 3, passe: 0, ralenti: 0, air: 9.4, gasoil: f.cuve || 400, conso: false, boue: .3, parc: true, blocage: false, pdf: false, asr: 1, feux: 0, gyro: false, klaxon: false, alarme: 0, hyd: 0, plaques: false, auto: null, km: 0, travail: false, clign: 0 });
    this.g = { yaw: 0, el: 0, ext: 0, vy: 0, ve: 0, vx: 0 }; this.pieds = (this.geo.pieds || []).map(p => Object.assign(new Pied(this), { sort: p[3] ? 0 : 1, verin: 0 })); this.crochets = []; this.charge_ = 0; this.pct = 0; this.cap = 0; this.clients = [];
    this.pan = { h: PIED - ECART, phi: 90 * DEG, ext: 0, vh: 0, vp: 0, vx: 0, ang: 0 }; this.remorque = null; this.rotule = null; this.garde = 1;
    this.cmd = { gaz: 0, frein: 0, volant: 0, rot: 0, lever: 0, tele: 0, t: [0, 0], vite: false, pieds: [0, 0, 0, 0], poutres: [0, 0, 0, 0], ph: 0, pp: 0, px: 0 };
  }
  /* quelque chose pend au crochet, tire ou s'appuie : le camion doit rester calculé */
  /* par l'arrière, seulement un tracteur dételé : ailleurs, le panier ou le plateau gêne */
  get essieuAr() { if (!this.sellette || this.voiture || this.semi) return null; const m = this.mot; return [0, m[0].R * .73, Math.max(...m.map(r => r.z))]; }
  occupe() { return !!this.rotule || !!this.arrime || !!this.tire || this.demarre > 0 || Math.abs(this.vz) > .05 || this.crochets.some(h => h.etat !== 'range'); }
  /* garé et inutilisé : il devient un simple obstacle, très léger à calculer */
  dormir(o) { if (!!this.dort === o) return; this.dort = o; this.hors = o; this.rb.setBodyType(o ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true); if (!o) { this.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); } }
  /* deux circuits de freinage : 1 à l'arrière, 2 à l'avant. air : le plus bas des deux. */
  get air() { return Math.min(this.air1, this.air2); }
  set air(v) { this.air1 = this.air2 = v; }
  /* Le bras de remorquage tourne autour d'un seul axe : celui de la flèche quand ils ne font qu'un, sinon le sien, derrière la couronne. Repère : [hauteur, longueur]. */
  get axeBras() { const g = this.geo; return this.axe_ ||= (() => { const c = g.un ? [g.tour[1], g.tour[2] - g.recul] : g.bras_, y = PIED - c[0], z = g.panier[0] - c[1]; return { c, y, z, r: Math.hypot(y, z), a: Math.atan2(y, z) }; })(); }
  /* de combien le bras a tourné depuis sa position rangée, pour une hauteur de charge h */
  tourBras(h = this.pan.h) { const b = this.axeBras; return Math.asin(clamp((h + ECART - b.c[0]) / b.r, -1, 1)) - b.a; }
  get deltaBras() { return this.geo.un ? this.g.el - this.geo.repos : this.tourBras(); }
  /* un point du bras rangé [hauteur, longueur], là où il est maintenant */
  surBras(y, z) { const b = this.axeBras, d = this.deltaBras, s = Math.sin(d), c = Math.cos(d), u = y - b.c[0], v = z - b.c[1]; return [b.c[0] + v * s + u * c, b.c[1] + v * c - u * s]; }
  /* l'articulation du pied */
  pinBras() { return this.surBras(PIED, this.geo.panier[0]); }
  /* recul : distance avant le bout ; l'axe où pivote la traverse est à AXE_T de l'essieu porté */
  boutPanier(recul = 0) { const { phi, ext } = this.pan, [y, z] = this.pinBras(), [, a, b] = this.geo.panier, L = a + ext * b - recul; return [0, y + Math.sin(phi) * L - Math.cos(phi) * ECART, z + Math.cos(phi) * L + Math.sin(phi) * ECART]; }
  /* le panier n'est plus replié contre le bras, ou il porte quelque chose */
  get panSorti() { return !!this.geo.panier && (!!this.rotule || this.pan.phi < 78 * DEG || this.pan.ext > .02 || !this.geo.un && this.pan.h > PIED - ECART + .25); }
  /* la grue rotative passe au-dessus du bras : couchée dans l'axe, elle l'empêche de bouger */
  get panBloque() { const g = this.geo; if (!g.dessus) return false; const y = Math.abs(Math.atan2(Math.sin(this.g.yaw), Math.cos(this.g.yaw))); return y < 42 * DEG && this.g.el < g.dessus - .5 * DEG; }
  /* chocs : la jambe du bras, et le pied quand il est relevé */
  chocBras() {
    const g = this.geo; if (!g.panier) return; if (!this.cb) { const M = this.monde; this.cb = [[.27, .80, .24], [.24, .85, .20]].map(h => M.w.createCollider(RAPIER.ColliderDesc.cuboid(...h).setDensity(0).setFriction(.4).setCollisionGroups(M.groupes('camion')), this.rb)); }
    const d = this.deltaBras, Z = g.panier[0], [y, z] = this.surBras(PIED + .95, Z - .22), [py, pz] = this.pinBras(), { phi } = this.pan, [J, K] = this.cb; J.setTranslationWrtParent({ x: 0, y, z }); J.setRotationWrtParent({ x: -Math.sin(d / 2 + .25), y: 0, z: 0, w: Math.cos(d / 2 + .25) });
    const on = phi > 45 * DEG; if (K.isEnabled() !== on) K.setEnabled(on); if (on) { const u = .45, v = .42, a = phi - Math.PI / 2; K.setTranslationWrtParent({ x: 0, y: py + Math.sin(phi) * u - Math.cos(phi) * v, z: pz + Math.cos(phi) * u + Math.sin(phi) * v }); K.setRotationWrtParent({ x: -Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }); }
  }
  cale() { return this.pieds.filter(p => p.kg > 800).length; }
  demarrer() { if (!this.marche && this.conso && this.gasoil <= 0) return 'Réservoir vide.'; if (this.marche) { this.marche = false; this.pdf = false; } else if (!this.demarre) this.demarre = 1.3; }
  /* Renvoie la raison du refus, ou rien si c'est fait. */
  prisedeforce() { if (this.pdf) { this.pdf = false; return; } if (!this.marche) return 'Démarre d\'abord le moteur.'; if (!this.parc) return 'Serre d\'abord le frein de parc.'; if (Math.abs(this.vz) > .3) return 'Arrête le camion.'; this.pdf = true; }
  freinparc() { if (this.parc && this.air < 6) return 'Pas assez d\'air : laisse tourner le moteur.'; if (this.parc && this.cale()) return 'Remonte d\'abord les stabilisateurs.'; this.parc = !this.parc; this.air1 -= .34; this.air2 -= .16; this.souffle = 1; }
  piloter(dt) {
    const c = this.cmd, v = this.vz = this.vitesse(), av = Math.abs(v), R = this.roues, mot = this.mot, nm = mot.length, F = this.f;
    if (this.demarre) { this.demarre = Math.max(0, this.demarre - dt); this.regime = vers(this.regime, 190, dt * 900); if (!this.demarre) { this.marche = true; this.regime = 750; } }
    // direction : quatre roues directrices, chacune à son angle
    const Lw = F.piv - F.e1; this.volant = braquage(this, c.volant, this.remorque || this.semi ? 3.6 : 4.8, F.brMax || 41 * DEG, Lw, av, dt, .42, .30); const k = Math.tan(this.volant) / Lw;
    for (const r of R) if (r.dir || /* un appui de chenille arrière suit son propre arc : sinon elle racle et freine tout */ r.suit) r.br = Math.abs(k) < 1e-5 ? 0 : Math.atan((F.piv - (r.za ?? r.z)) / (1 / k + r.x));
    // pédales : à l'arrêt, la pédale opposée change de sens
    let gaz = c.gaz, fr = c.frein; const pris = this.pdf || this.parc; if (av < .35 && !pris) { if (this.sens > 0 && c.frein > .1 && !c.gaz) this.arret = (this.arret || 0) + dt; else if (this.sens < 0 && c.gaz > .1 && !c.frein) this.arret = (this.arret || 0) + dt; else this.arret = 0; if (this.arret > .3) { this.sens *= -1; this.arret = 0; this.rapport = this.sens > 0 && !F.leger ? 3 : 0; } }
    if (this.sens < 0) [gaz, fr] = [fr, gaz]; if (c.frein && c.gaz) { gaz = 0; fr = 1; } if (pris) gaz = 0; const VM = F.vmax || 25.1; if (av > VM) gaz = Math.min(gaz, clamp((VM + .5 - av) * 2, 0, 1));
    this.gaz = vers(this.gaz, this.marche ? gaz : 0, dt * 2.4); const f1 = vers(this.frein, fr, dt * (fr > this.frein ? 2.6 : 4)); if (f1 > this.frein) { this.air1 -= (f1 - this.frein) * .32; this.air2 -= (f1 - this.frein) * .21; } else if (f1 < this.frein && !f1) this.souffle = Math.max(this.souffle || 0, .6); this.frein = f1;
    // boîte robotisée 14 rapports ; les petits plateaux ont une boîte de fourgon, 6 rapports et une marche arrière
    const om = mot.reduce((a, r) => a + r.om, 0) / nm, lg = F.leger, rp = this.sens > 0 ? lg ? lg.boite : BOITE : lg ? lg.arr : ARRIERE, g0 = lg ? 0 : 3, gm = rp.length - 1; this.rapport = Math.min(this.rapport, rp.length - 1); let it = rp[this.rapport] * F.pont; const rr = Math.abs(om) * 60 / (2 * Math.PI), nr = rr * it; let T = 0; const embraye = this.marche && !pris && !this.passe && (nr > 600 || this.gaz > .02);
    this.retient = 0; if (this.ralenti && c.gaz < .05) this.retient = this.ralenti; if (this.passe) { this.passe = Math.max(0, this.passe - dt); } else if (this.marche && !pris && this.sens > 0) {
      const rl = this.retient, bas = lg ? 690 + 130 * this.gaz : 820 + 190 * this.gaz + rl * 130, haut = lg ? 1480 + 600 * this.gaz : Math.max(1230 + 560 * this.gaz, bas + 620), nv = lg ? Math.min(nr, av / mot[0].R * 60 / (2 * Math.PI) * it * 1.06) : nr; let g = this.rapport; if (nv > haut && g < gm) { if (!lg) while (g < gm && rr * rp[g + 1] * F.pont > 900 + 340 * this.gaz) g++; if (g === this.rapport) g++; } else if (nr < bas && g > g0) { while (g > g0 && rr * rp[g] * F.pont < bas + 130) g--; }
      if (g !== this.rapport && !(nr > haut && av < 1)) { this.rapport = g; this.passe = lg ? .26 : .42; it = rp[g] * F.pont; }
    } else if (this.sens < 0 && !pris && gm) { /* en marche arrière, on juge sur la vitesse du camion : une roue qui patine ne fait pas changer de rapport */ const ng = Math.min(nr, av / mot[0].R * 60 / (2 * Math.PI) * it * 1.06), k = rp[1] / rp[0]; if (this.rapport < 1 && ng > 1500 && (ng * k > 780 || ng > 2000)) { this.rapport = 1; this.passe = .28; } else if (this.rapport && ng < Math.min(560, 1600 * k)) { this.rapport = 0; this.passe = .28; } }
    const ral = this.pdf ? (this.hyd > .04 ? 1050 : 650) : 560; let cible = this.marche ? ral : 0;
    if (embraye) { const nn = Math.max(nr, 600 + 500 * this.gaz); cible = nn; T = F.moteur * this.gaz * couple(nn); if (nr > 650) T -= F.moteur * ((180 + .16 * nn) * (1 - this.gaz) + (this.retient ? 260 * this.retient * nn / 1500 : 0)); } else if (this.passe) cible = Math.max(ral, rr * rp[this.rapport] * F.pont);
    if (!this.demarre) this.regime += (cible - this.regime) * Math.min(1, dt * (this.marche ? 9 : 2.2)); if (!this.marche && !this.demarre && this.regime < 30) this.regime = 0; this.puissance = clamp(T / 3700 / F.moteur, 0, 1);
    // gazole : le compteur va six fois plus vite que dans la réalité, à l'échelle de la carte
    if (this.conso && this.marche) { this.gasoil = Math.max(0, this.gasoil - dt * (2 - (this.fv ?? 1)) * (3.2 + 78 * this.puissance * F.moteur + (this.pdf ? 9 * this.hyd : 0)) / 600); if (!this.gasoil) { this.marche = this.pdf = false; } }
    const arbre = rr * F.pont, tr = this.retient && !pris ? -1450 * F.moteur * this.retient * clamp(arbre / 150, 0, 1) : 0; this.retenue = tr ? this.retient / 5 * clamp(arbre / 150, 0, 1) : 0; if (T > 0) T *= this.fv ?? 1; let W = (T * it * .93 * this.sens + tr * F.pont * Math.sign(om)) / nm;
    // antipatinage, puis blocage de différentiels
    /* en virage, la roue extérieure va plus vite que le camion sans patiner : chacune est jugée sur son propre arc */ const pat = Math.max(...mot.map(r => Math.abs(r.om) * r.R - av * (Math.abs(k) < 1e-5 ? 1 : Math.hypot(F.piv - r.z, 1 / k + r.x) * Math.abs(k)))); /* différentiels bloqués : plus d'antipatinage, les roues ont le droit de creuser pour sortir */ const sansAsr = this.sansAbs || this.blocage && !window.__asr; this.asr = vers(this.asr, T > 0 && !sansAsr && pat > Math.max(.7, av * .14) ? .04 : 1, dt * (pat > .7 ? 9 : 1.6)); if (T > 0) W *= this.asr; this.asrOn = this.asr < .6 && T > 0;
    // le compresseur remplit d'abord le circuit le plus bas, puis les deux ensemble
    { const q = this.marche ? dt * .32 * this.regime / 1000 : 0, e = clamp(.5 + (this.air2 - this.air1) * .9, .08, .92); this.air1 = clamp(this.air1 + (this.air1 < 12.5 ? q * e : 0), 0, 12.6); this.air2 = clamp(this.air2 + (this.air2 < 12.5 ? q * (1 - e) : 0), 0, 12.6); } const urg = this.air < 4.5; this.abs = false;
    for (const r of R) { const N = r.ap.n / PAS, max = (r.sol?.mu ?? .7) * N * r.R; r.couple = r.mot ? (W * this.sens < 0 ? Math.sign(W) * Math.min(Math.abs(W), max * .7) : this.blocage ? W : Math.sign(W) * Math.min(Math.abs(W), max * (this.adh || 1) * .97 + 300)) : 0; let f = (this.ff ?? 1) * this.frein * (r.mot ? F.freins[1] * clamp(this.air1 / 6, 0, 1) : F.freins[0] * clamp(this.air2 / 6, 0, 1)); if (!this.sansAbs && av > 1.4 && f > max * .93 * (this.ff ?? 1)) { f = max * .93 * (this.ff ?? 1); if (this.frein > .2) this.abs = true; } if ((this.parc || urg) && r.z > F.e1 + .5) f = 9e4; /* tiré au treuil, il roule ; sanglé, il ne bouge plus */ if (this.libre || this.arrime) { f = this.arrime ? 9e4 : 60; r.couple = 0; } else if (this.tire) { f = r.mot && this.parc && !this.airOK ? 9e4 : this.fr_ * 15000; r.couple = 0; } r.frein = f; }
    if (this.blocage && av < 9) { const m = om; for (const r of mot) r.om = m; }
    const t = this.remorque; if (t) { const f = t.airOK ? this.frein * clamp(this.air / 6, 0, 1) : 0; if (t.f) t.fr_ = f; else t.piloter(dt, f); t.derriere?.piloter(dt, f); } this.km += av * dt;
  }
  majPieds(dt, vit, on) {
    const c = this.cmd; let mp = 0; const P = c.pieds.slice(), Q = c.poutres.slice(); if (this.auto && on) this.calageAuto(P, Q); else if (this.auto && !on) this.auto = null;
    this.pieds.forEach((p, i) => {
      const [s, z, x0, dx, haut = this.geo.haut, course = this.geo.course] = this.geo.pieds[i]; let j = P[i], b = Q[i]; if (p.kg > 300 && b) b = 0; if (j > 0 && p.kg > 26000) j = 0; if (dx) p.sort = clamp(p.sort + b * dt * .32 * vit, 0, 1); const a = p.verin; p.verin = clamp(p.verin + j * dt * .17 * vit, 0, 1); if (p.verin !== a || (b && p.sort > 0 && p.sort < 1)) mp = 1;
      p.l[0] = s * (x0 + dx * p.sort); p.l[1] = haut - p.verin * course; p.l[2] = z;
    }); return mp * .8;
  }
  majPanier(dt, vit) {
    if (!this.geo.panier) return 0; const c = this.cmd; let bouge = 0; const n = this.pan, L = this.geo.panier[1] + n.ext * this.geo.panier[2], cp = this.f.capPan(n.ext), F = this.rotule ? this.rotule.F / G / 1000 : 0; this.pcp = F / cp; let ph = c.ph, pp = c.pp, px = c.px; if (F > cp) { ph = Math.min(0, ph); pp = Math.min(0, pp); px = Math.min(0, px); }
    const b = this.boutPanier(), w = this.point(b), sol = this.monde.rayon([w[0], w[1] + .5, w[2]], { x: 0, y: -1, z: 0 }, 3), garde = (sol ? sol.d - .5 : 3) - .26; if (this.rotule) n.ang = clamp(this.biais(this.remorque, this.rotule.ar), -85 * DEG, 85 * DEG); this.sousEssieu = false; if (!this.rotule) { const p = this.prise(this.clients || []); this.vise = p && p.h < 4 ? p.v : null; this.viseAr = !!p?.ar; n.ang = vers(n.ang, p && p.h < 1.6 && n.phi < .5 ? p.ang : 0, dt * 45 * DEG); if (p && p.h < .45 && Math.abs(p.y) < .2 && p.y < .03) { ph = Math.min(0, ph); pp = Math.min(0, pp); this.sousEssieu = true; } } if (garde < .09) { ph = Math.max(0, ph); pp = Math.max(0, pp); }
    if (this.panBloque && (ph || pp || px)) { ph = pp = px = 0; this.bloqueP = 'La grue est posée au-dessus du bras : lève-la d\'abord (panneau 1), ou tourne-la sur le côté.'; } else this.bloqueP = ''; if (this.geo.un) ph = 0; n.vh = vers(n.vh, ph * .16 * vit, dt * .5); n.vp = vers(n.vp, pp * 13 * DEG * vit * (this.rotule ? .3 : 1), dt * 40 * DEG); n.vx = vers(n.vx, px * .24 * vit / this.geo.panier[2], dt * .4); if (garde < .07) { n.vh = Math.max(0, n.vh); n.vp = Math.max(0, n.vp); }
    if (this.geo.un) n.h = this.pinBras()[0] - ECART; else n.h = clamp(n.h + n.vh * dt, .40 - this.leve, 1.4); n.phi = clamp(n.phi + n.vp * dt, -10 * DEG, (this.rotule ? 16 : 90) * DEG); n.ext = clamp(n.ext + n.vx * dt, 0, 1); bouge = Math.max(bouge, Math.abs(n.vh) / .16, Math.abs(n.vp) / (13 * DEG), Math.abs(n.vx) * this.geo.panier[2] / .24); if (this.rotule) this.rotule.a = this.boutPanier(AXE_T);
    this.garde = garde; if (bouge || this.cbv !== this.g.el + n.h) { this.cbv = this.g.el + n.h; this.chocBras(); } return bouge;
  }
  /* Calage automatique : poutres, puis vérins, puis mise à niveau. */
  calageAuto(P, Q) {
    const p = this.pieds, up = [this.R[1], this.R[4], this.R[7]]; if (this.auto === 'rentrer') { const haut = p.every(q => q.verin < .01); if (!haut) P.fill(-1); else if (p.some((q, i) => q.sort > 0 && this.geo.pieds[i][3])) Q.fill(-1); else this.auto = null; return; }
    if (p.some((q, i) => q.sort < 1 && this.geo.pieds[i][3])) { Q.fill(1); return; } if (p.some(q => q.kg < 1500)) { p.forEach((q, i) => P[i] = q.kg < 1500 ? 1 : 0); if (p.every(q => q.verin >= 1 || q.kg >= 1500)) this.auto = null; return; }
    if (p.length < 3) { p.forEach((q, i) => P[i] = q.kg < 5000 ? .6 : 0); if (p.every(q => q.kg >= 5000 || q.verin >= 1)) this.auto = null; return; }
    // pente du châssis lue sur chaque pied : le plus bas monte le plus
    const h = p.map(q => q.P[1] - q.l[1] * up[1]), max = Math.max(...h), moy = this.roues.reduce((a, r) => a + (r.ap.touche ? r.comp : 0), 0) / this.roues.length; let fini = true; p.forEach((q, i) => { const e = max - h[i]; if (e > .008) { P[i] = clamp(e * 20, .15, 1); fini = false; } else if (moy > .0005) { P[i] = .5; fini = false; } }); if (fini || p.some(q => q.verin >= 1)) this.auto = null;
  }
  /* L'essieu qu'on peut prendre avec le panier, s'il est bien placé. */
  /* de combien le camion pris est de travers par rapport à la dépanneuse */
  biais(v, ar) { const a = Math.atan2(v.R[2], v.R[8]) - Math.atan2(this.R[2], this.R[8]) + (ar ? Math.PI : 0); return Math.atan2(Math.sin(a), Math.cos(a)); }
  prise(l) { if (this.rotule) return null; const o = this.boutPanier(AXE_T); let r = null; /* par l'avant, ou par l'arrière s'il nous tourne le dos */
    for (const v of l) for (const ar of v.essieuAr ? [false, true] : [false]) { const e = ar ? v.essieuAr : v.essieu; if (!e || v.tire || v.avec || ar && v.derriere) continue; const bi = this.biais(v, ar); if (ar && Math.abs(bi) > 75 * DEG) continue; const ang = clamp(bi, -75 * DEG, 75 * DEG), b = this.point([o[0] + Math.sin(ang) * AXE_T, o[1], o[2] + Math.cos(ang) * AXE_T]), p = v.point(e), h = Math.hypot(p[0] - b[0], p[2] - b[2]), y = p[1] - b[1], travers = Math.abs(bi) > 75 * DEG, casse = !ar && !!v.avCasse, d = { v, h, y, ang, travers, ar, casse, ok: h < .32 && y > -.12 && y < .1 && !travers && !casse && v.R[4] > .9 && this.pan.phi < 20 * DEG }; if (h < 6 && (!r || h < r.h)) r = d; } return r; }
  verrouille(v, ar = false) { const e = ar ? v.essieuAr : v.essieu; this.rotule = new Rotule(this, v, this.boutPanier(AXE_T), [e[0], e[1], e[2] + (ar ? AXE_T : -AXE_T)]); this.rotule.ar = ar; v.arr = ar; /* les roues sont sanglées à plus d'un mètre de l'axe : le camion pris ne peut presque pas pencher */ Object.assign(this.rotule, { kr0: 9e5, bras: 1.0, sangle: 3.2e4 }); this.monde.liens.push(this.rotule); this.remorque = v; v.tire = true; if (v.f) { v.dormir(false); v.fr_ = 0; } }
  deverrouille() { const l = this.monde.liens, i = l.indexOf(this.rotule); if (i >= 0) l.splice(i, 1); this.rotule = null; if (this.remorque) { this.remorque.tire = false; this.remorque.airOK = false; this.remorque.arr = false; } this.remorque = null; }
  avant(dt) { this.piloter(dt); this.equipement(dt); }
  prepare(dt) { super.prepare(dt); for (const p of this.pieds) p.prepare(dt, this.plaques); }
  resous() { super.resous(); for (const p of this.pieds) p.resous(); }
  apres(dt) { super.apres(dt); for (const p of this.pieds) p.apres(); }
}

export class Depanneuse extends Camion {
  constructor(monde, f, pos, cap = 0) {
    super(monde, f, pos, cap); this.g.el = this.geo.repos; this.cap = 50; this.crochets = [0, 1, ...(this.geo.avant ? [2] : [])].map(i => new Crochet(monde, this, i)); const [hx, hy, hz] = f.fl;
    this.garde = 1; this.fl = [0, 1].map(() => monde.w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setDensity(0).setFriction(.3).setCollisionGroups(monde.groupes('camion')), this.rb)); this.equilibre();
  }
  get longueur() { return this.geo.base + this.g.ext * this.geo.sortie; }
  /* repère de la flèche : axe, pied et tête, dans le repère du camion */
  axe() { const { yaw, el } = this.g, s = Math.sin(yaw), c = Math.cos(yaw); return [s * Math.cos(el), Math.sin(el), c * Math.cos(el)]; }
  pivot() { const { yaw } = this.g, t = this.geo.tour; return [t[0] - Math.sin(yaw) * this.geo.recul, t[1], t[2] - Math.cos(yaw) * this.geo.recul]; }
  tete(i) { if (i === 2) return this.geo.avant; const p = this.pivot(), a = this.axe(), L = this.longueur, y = this.g.yaw, s = (i ? 1 : -1) * this.geo.poulie; /* le câble sort par le bec du réa : 14 cm devant son axe, 25 cm plus bas */ const l = L + .04; return [p[0] + a[0] * l + Math.cos(y) * s + Math.sin(y) * .137, p[1] + a[1] * l - .23, p[2] + a[2] * l - Math.sin(y) * s + Math.cos(y) * .137]; }
  rayonGrue() { return this.longueur * Math.cos(this.g.el) - this.geo.recul; }
  /* jusqu'où la flèche peut être levée sur la route : avec un camion au panier, le bras reste haut */
  get elRoute() { const g = this.geo; return !this.panSorti ? g.repos + 1.2 * DEG : g.un ? this.elDe(1.36) : g.dessus + 8 * DEG; }
  /* l'angle de la flèche qui met le panier à la hauteur h, quand le bras et la flèche ne font qu'un */
  elDe(h) { return this.geo.repos + this.tourBras(h); }
  range() { const g = this.g; return Math.abs(Math.sin(g.yaw / 2)) < .012 && g.el < this.elRoute && g.ext < .01; }
  /* la grue bouge, le centre de gravité aussi */
  equilibre() {
    const p = this.pivot(), a = this.axe(), L = this.longueur, M = this.f.masses, m = M.m0 + M.mt + M.mb + M.mx, c = [0, 0, 0], T = this.geo.tour;
    for (const [k, x, y, z] of [[M.m0, ...M.c0], [M.mt, T[0], M.yt, T[2]], [M.mb, p[0] + a[0] * 3, p[1] + a[1] * 3, p[2] + a[2] * 3], [M.mx, p[0] + a[0] * (L - 2.6), p[1] + a[1] * (L - 2.6), p[2] + a[2] * (L - 2.6)]]) { c[0] += k * x / m; c[1] += k * y / m; c[2] += k * z / m; }
    this.masse(m, c, this.f.spec.I); const { yaw, el } = this.g, q = qmul({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, { x: -Math.sin(el / 2), y: 0, z: 0, w: Math.cos(el / 2) });
    [[2.4, 3], [L - 2.2, 2.9]].forEach(([d], i) => { const f = this.fl[i]; f.setTranslationWrtParent({ x: p[0] + a[0] * d, y: p[1] + a[1] * d + .05, z: p[2] + a[2] * d }); f.setRotationWrtParent(q); });
  }
  equipement(dt) {
    const c = this.cmd, g = this.g, on = this.pdf && this.marche, vit = on ? .55 + .45 * lisse(600, 1000, this.regime) : 0, T = this.crochets.map(h => h.cable.T / G / 1000); let bouge = 0;
    this.cap = this.f.cap(g.ext, g.el); this.charge_ = T[0] + T[1]; this.pct = this.charge_ / this.cap; const plein = this.pct > 1, pose = !this.range();
    if (this.rangement) this.ranger(c); let rot = c.rot, lev = c.lever, tel = c.tele; const un = this.geo.un; let noteP = ''; if (un && c.ph) lev = clamp(lev + c.ph * .45, -1, 1); if (un) { if (lev < 0 && (this.garde < .09 || this.pan.h < .41)) lev = 0; if (lev > 0 && (this.sousEssieu || this.rotule && (this.pcp > 1 || this.pan.h > 1.39))) { lev = 0; if (this.sousEssieu) noteP = 'Le panier touche le camion : verrouille-le d\'abord.'; } } if (plein) { lev = Math.max(0, lev); tel = Math.min(0, tel); rot *= .35; } if (g.el < this.geo.repos + 2.5 * DEG && g.ext < .02 && Math.abs(Math.sin(g.yaw / 2)) < .02 && !(lev > 0) && !this.rangement) rot = 0; if (this.geo.fixe) rot = 0; this.bloque = c.rot && !rot ? this.geo.fixe ? 'Flèche fixe : c\'est le camion qui se place dans l\'axe.' : 'Lève un peu la flèche avant de tourner.' : plein && (c.lever < 0 || c.tele > 0 || c.t[0] > 0 || c.t[1] > 0) ? 'Limiteur de charge : ce mouvement est coupé.' : '';
    // au-dessus de la cabine, la flèche ne descend pas trop bas
    const y = ((g.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, ay = Math.abs(y), bas = un ? this.elDe(.40) : this.geo.fixe ? this.geo.elMin : this.panSorti && ay < 42 * DEG ? this.geo.dessus : ay > 128 * DEG ? 31 * DEG : ay < 24 * DEG ? this.geo.repos : ay < 40 * DEG || ay > 112 * DEG ? 8 * DEG : this.geo.elMin; if (g.el < bas + .001 && lev < 0) lev = 0; const loin = Math.sign(rot) * Math.sign(y), pres = (a, e, sens) => loin === sens && g.el < e * DEG && (sens > 0 ? ay > (a - 5) * DEG && ay < (a + 4) * DEG : ay < (a + 5) * DEG && ay > (a - 4) * DEG); if (rot && (pres(128, 31, 1) || pres(112, 8, 1))) { rot = 0; this.bloque = 'Lève la flèche pour passer au-dessus de la cabine.'; } if (rot && (pres(24, 17, -1) || pres(40, 8, -1))) { rot = 0; this.bloque = 'Lève la flèche pour revenir au-dessus de l\'arrière.'; } if (rot && !un && this.panSorti && loin === -1 && ay < 47 * DEG && ay > 40 * DEG && g.el < this.geo.dessus) { rot = 0; this.bloque = 'Lève la flèche : le bras du panier est dessous.'; } if (noteP && !this.bloque) this.bloque = noteP;
    g.vy = vers(g.vy, rot * 9 * DEG * vit, dt * 9 * DEG); g.ve = vers(g.ve, lev * 4 * DEG * vit, dt * 6 * DEG); g.vx = vers(g.vx, tel * .26 * vit / this.geo.sortie, dt * .4 / this.geo.sortie);
    if (g.vy || g.ve || g.vx) { g.yaw += g.vy * dt; g.el = clamp(g.el + g.ve * dt, Math.min(bas, g.el), this.geo.elMax); g.ext = clamp(g.ext + g.vx * dt, 0, 1); if (g.el === bas || g.el === this.geo.elMax) g.ve = 0; if (!g.ext || g.ext === 1) g.vx = 0; if (g.el < bas) g.el = Math.min(bas, g.el + 5 * DEG * dt); }
    this.equilibre(); bouge = Math.max(Math.abs(g.vy) / (9 * DEG), Math.abs(g.ve) / (4 * DEG), Math.abs(g.vx) * this.geo.sortie / .26);
    this.crochets.forEach((h, i) => {
      if (i === 2) return this.treuilAvant(h, dt); const w = h.cable; w.a = this.tete(i); let t = c.t[i]; if (h.etat === 'range') { h.vt = 0; if (pose && this.pdf) h.libere(); else return; } if (h.etat === 'main') { h.vt = 0; return; }
      if (t > 0 && (plein || w.T > this.f.treuil * G || (h.etat === 'libre' && w.L < .55) || (h.etat === 'pris' && w.d < 1))) t = 0; if (plein && h.vt > 0) h.vt = 0; if (t < 0 && w.L > w.d + 1.6 && h.etat === 'libre') t = 0;
      h.vt = vers(h.vt || 0, t * (c.vite ? .6 : .22) * vit, dt * .6); if (h.vt) { w.L = clamp(w.L - h.vt * dt, .5, 60); bouge = Math.max(bouge, Math.abs(h.vt) / .3); } if (w.T > this.f.treuil * 1.045 * G) w.L += dt * .5; // le frein de treuil patine
      if (h.etat === 'libre' && !pose && w.L < .9 && !t) { h.etat = 'range'; h.cache(true); w.actif = false; }
    });
    bouge = Math.max(bouge, this.majPieds(dt, vit, on), this.majPanier(dt, vit));
    this.hyd += ((on ? clamp(bouge, 0, 1) : 0) - this.hyd) * Math.min(1, dt * 6);
  }
  /* le treuil du pare-chocs : il marche moteur tournant, sans prise de force, même au volant */
  treuilAvant(h, dt) {
    const w = h.cable, c = this.cmd, F = this.f.treuilAv * G; w.a = this.geo.avant; if (h.etat === 'range' || h.etat === 'main') { h.vt = 0; if (h.etat === 'range') w.L = .10; return; } const p = h.etat === 'pris'; let t = this.marche ? c.t[2] || 0 : 0; if (t > 0 && (w.T > F || w.L < (p ? 1.1 : .36)) || t < 0 && !p && w.L > w.d + 1.6) t = 0;
    h.vt = vers(h.vt || 0, t * (c.vite ? .55 : .24), dt * .7); if (h.vt) { /* du mou à reprendre : il l'avale vite */ w.L = clamp(w.L - h.vt * (h.vt > 0 && w.L > w.d + .1 ? 3 : 1) * dt, .35, 45); } if (w.T > F * 1.05) w.L += dt * .5; if (!p && w.L < .37 && c.t[2] > 0) { h.etat = 'range'; h.cache(true); w.actif = false; h.vt = 0; }
  }
  /* Rangement automatique : crochets remontés, flèche rentrée, ramenée dans l'axe, puis couchée. */
  ranger(c) {
    const g = this.g; if (!this.pdf || this.crochets.some(h => h.etat === 'pris' || h.etat === 'main')) { this.rangement = false; return; } c.rot = c.lever = c.tele = 0; c.vite = true; let p = false; this.crochets.forEach((h, i) => { c.t[i] = 0; if (h.etat === 'libre' && h.cable.L > .8) { c.t[i] = 1; p = true; } });
    if (g.ext > .001) { c.tele = -1; return; } if (p) return; const e = Math.round(g.yaw / (2 * Math.PI)) * 2 * Math.PI - g.yaw; if (Math.abs(e) > .004) { const haut = Math.abs(e) > 105 * DEG ? 33 : 20; if (g.el < haut * DEG && Math.abs(e) > .03) { c.lever = 1; return; } c.rot = clamp(e * 5, -1, 1); return; } g.vy = 0; const but = this.rotule && this.geo.un ? g.el : !this.geo.un && this.panSorti ? this.geo.dessus : this.geo.repos; if (g.el > but + .006) c.lever = -clamp((g.el - but) * 6, .15, 1); else { if (!this.geo.un || !this.rotule) g.el = Math.max(but, g.el); g.yaw = 0; this.rangement = false; }
  }
}
export const qmul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });

/* ---------- Les camions à dépanner ---------- */
const rl = (x, z, N, mot) => ({ x, z, R: .507, N0: N * G, dir: !mot, mot, dbl: mot, f: .1 });
export const CLIENTS = {
  tracteur: { nom: 'Tracteur routier', m: 8100, com: [0, .98, -.75], I: [2.1e4, 2.2e4, 6.6e3], groupe: 'charge', roues: [rl(-1.03, -2, 2850), rl(1.03, -2, 2850), rl(-.93, 1.75, 1200, true), rl(.93, 1.75, 1200, true)], boites: [[1.05, .22, 2.8, 0, .95, 0], [1.22, 1.3, 1.1, 0, 2.15, -2.2]], essieu: [0, .37, -2],
    ancres: [{ nom: 'châssis avant gauche', p: [-.42, .78, -3.1] }, { nom: 'châssis avant droit', p: [.42, .78, -3.1] }, { nom: 'châssis arrière gauche', p: [-.42, .95, 2.85] }, { nom: 'châssis arrière droit', p: [.42, .95, 2.85] }, { nom: 'anneau de remorquage', p: [0, .62, -3.46] }] },
  porteur: { nom: 'Porteur fourgon 19 t', m: 11800, com: [0, 1.45, .55], I: [7.6e4, 7.4e4, 1.55e4], groupe: 'charge', roues: [rl(-1.03, -3, 2300), rl(1.03, -3, 2300), rl(-.93, 2.2, 3600, true), rl(.93, 2.2, 3600, true)], boites: [[1.05, .22, 4.2, 0, .95, .2], [1.2, 1.2, 1, 0, 1.95, -3.3], [1.24, 1.28, 3.2, 0, 2.46, 1.45]], essieu: [0, .37, -3],
    ancres: [{ nom: 'élingue haut avant droit', p: [1.26, 3.6, -1.1] }, { nom: 'élingue haut arrière droit', p: [1.26, 3.6, 3.9] }, { nom: 'élingue haut avant gauche', p: [-1.26, 3.6, -1.1] }, { nom: 'élingue haut arrière gauche', p: [-1.26, 3.6, 3.9] }, { nom: 'châssis avant gauche', p: [-.5, .8, -4.15] }, { nom: 'châssis avant droit', p: [.5, .8, -4.15] }, { nom: 'châssis arrière gauche', p: [-.5, .9, 4.4] }, { nom: 'châssis arrière droit', p: [.5, .9, 4.4] }, { nom: 'anneau de remorquage', p: [0, .62, -4.46] }] },
  /* la citerne : pleine ici, citerne.js l'allège quand on la vide */
  citerne: { nom: 'Camion-citerne 19 t', m: 16200, com: [0, 1.517, .359], I: [8.6e4, 8.4e4, 1.7e4], groupe: 'charge', roues: [rl(-1.03, -3, 2850), rl(1.03, -3, 2850), rl(-.93, 2.2, 5050, true), rl(.93, 2.2, 5050, true)], boites: [[1.05, .22, 4.22, 0, .95, .36], [1.2, 1.2, 1, 0, 1.95, -3.3], [1.215, .80, 2.95, 0, 2.02, 1.40]], essieu: [0, .37, -3],
    ancres: [{ nom: 'élingue haut avant droit', p: [1.18, 2.42, -.85] }, { nom: 'élingue haut arrière droit', p: [1.18, 2.42, 3.55] }, { nom: 'élingue haut avant gauche', p: [-1.18, 2.42, -.85] }, { nom: 'élingue haut arrière gauche', p: [-1.18, 2.42, 3.55] }, { nom: 'châssis avant gauche', p: [-.5, .8, -4.15] }, { nom: 'châssis avant droit', p: [.5, .8, -4.15] }, { nom: 'châssis arrière gauche', p: [-.5, .9, 4.4] }, { nom: 'châssis arrière droit', p: [.5, .9, 4.4] }, { nom: 'anneau de remorquage', p: [0, .62, -4.46] }] },
  semi: { nom: 'Semi-remorque plateau', m: 6400, com: [0, .92, 1.5], I: [8.4e4, 8.8e4, 5.2e3], groupe: 'charge', roues: [3.39, 6.12].flatMap(z => [-.89, .89].map(x => ({ x, z, R: .51, N0: 1000 * G, dir: false, mot: true, dbl: true, f: .1 }))), boites: [[1.25, .12, 6.8, 0, 1.13, 0], [.45, .17, 6.2, 0, .86, .3], [.12, .42, .12, -.51, .43, -2.29], [.12, .42, .12, .51, .43, -2.29]], essieu: [0, .92, -5.63],
    ancres: [{ nom: 'pivot d\'attelage', p: [0, .95, -5.63] }, { nom: 'plateau avant gauche', p: [-1.2, 1.2, -5.6] }, { nom: 'plateau avant droit', p: [1.2, 1.2, -5.6] }, { nom: 'plateau arrière gauche', p: [-1.2, 1.2, 6] }, { nom: 'plateau arrière droit', p: [1.2, 1.2, 6] }] },
  /* la même, bâchée et chargée */
  bachee: { nom: 'Semi-remorque bâchée', m: 11800, com: [0, 1.52, 1.4], I: [1.9e5, 1.9e5, 1.95e4], groupe: 'charge', roues: [3.39, 6.12].flatMap(z => [-.89, .89].map(x => ({ x, z, R: .51, N0: 2000 * G, dir: false, mot: true, dbl: true, f: .1 }))), boites: [[1.25, 1.42, 6.8, 0, 2.47, 0], [.45, .17, 6.2, 0, .86, .3], [.12, .42, .12, -.51, .43, -2.29], [.12, .42, .12, .51, .43, -2.29]], essieu: [0, .92, -5.63],
    ancres: [{ nom: 'élingue haut avant droit', p: [1.27, 3.72, -3.6] }, { nom: 'élingue haut arrière droit', p: [1.27, 3.72, 4.4] }, { nom: 'élingue haut avant gauche', p: [-1.27, 3.72, -3.6] }, { nom: 'élingue haut arrière gauche', p: [-1.27, 3.72, 4.4] }, { nom: 'châssis arrière gauche', p: [-.5, .9, 6.7] }, { nom: 'châssis arrière droit', p: [.5, .9, 6.7] }] },
};
export class Client extends Vehicule {
  constructor(monde, type, pos, q) { const s = CLIENTS[type]; if (!s) throw new Error('véhicule inconnu : ' + type); super(monde, s, pos, q); this.type = type; this.nom = s.nom; this.ancres = s.ancres; this.essieu = s.essieu; this.parc = true; this.airOK = false; this.tire = false; this.leger = !!s.leger; /* préparé pour la route : arbre démonté, rampe de feux, direction bloquée ; pris par l'arrière ; avant enfoncé */ this.arbre = this.rampe = this.dirB = this.arr = this.delie = false; this.avCasse = false; const m = this.roues.filter(r => r.mot), z = Math.max(...m.map(r => r.z)); this.essieuAr = s.leger || !s.essieu || type === 'semi' || type === 'bachee' ? null : [0, m[0].R * .73, z]; }
  piloter(dt, f = 0) { /* tiré par l'arrière sans bloquer la direction : les roues avant flottent */ if (this.arr && !this.dirB) { const v = Math.min(1, Math.abs(this.vz) / 6); this.fl_ = (this.fl_ || 0) + dt * (1.1 + v * 2.2); for (const r of this.roues) if (r.dir) r.br = Math.sin(this.fl_) * .17 * v; } else if (this.br_) for (const r of this.roues) if (r.dir) r.br = 0; this.br_ = this.arr && !this.dirB; for (const r of this.roues) r.frein = this.arrime ? 9e4 : this.leger ? (this.libre ? 40 : this.m * 3.2) : r.mot && this.parc && !this.airOK && !this.libre ? 9e4 : this.libre ? 150 : f * 15000; }
  avant(dt) { if (this.avec) this.airOK = !!this.avec.tire && this.avec.airOK; if (!this.tire && !this.avec?.tire) this.piloter(dt); }
  /* 1 debout, 0 couché */
  debout() { return this.R[4]; }
}
/* Un bloc de béton avec son anneau : la charge d'essai, au poids connu. */
export class Bloc extends Corps {
  constructor(monde, t, pos) {
    const c = Math.cbrt(t / 2.4), h = [c / 2 * 1.15, c / 2 * .8, c / 2 * 1.15], m = t * 1000, I = [m / 3 * (h[1] ** 2 + h[2] ** 2), m / 3 * (h[0] ** 2 + h[2] ** 2), m / 3 * (h[0] ** 2 + h[1] ** 2)];
    const rb = monde.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1] + h[1] + .02, pos[2]).setCanSleep(false).setAngularDamping(.15)); monde.w.createCollider(RAPIER.ColliderDesc.cuboid(...h).setDensity(0).setFriction(.65).setRestitution(0).setCollisionGroups(monde.groupes('charge')), rb);
    super(monde, rb, m, [0, 0, 0], I); this.h = h; this.t = t; this.nom = `Bloc de ${t} t`; this.ancres = [{ nom: 'anneau', p: [0, h[1] + .16, 0] }];
  }
}
