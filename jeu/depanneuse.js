// Dépannage Poids Lourds : la dépanneuse 8x4. Moteur, boîte, freins à air, grue rotative, treuils, stabilisateurs et panier.
// Ordres de grandeur pris sur de vraies machines de 50 tonnes : flèche 5,7 à 12,3 m, angle 66°, deux treuils de 22,5 t, calage 6,6 m devant et 5,6 m derrière, panier 22,5 t rentré et 5,6 t sorti.
import { RAPIER, Vehicule, Corps, Pied, Cable, Rotule, clamp, lerp, vers, lisse, DEG, G, PAS } from './phys.js';

export const BOITE = [20.81, 15.4, 11.9, 9.23, 7.19, 5.57, 4.33, 3.36, 2.6, 2.02, 1.57, 1.24, 1, .78], ARRIERE = [13.3, 7.6], PONT = 3.42;
const COURBE = [[400, 0], [500, 1800], [700, 2700], [1000, 3700], [1450, 3700], [1800, 3003], [1950, 2700], [2100, 1500], [2300, 0]];
export const couple = n => { for (let i = 1; i < COURBE.length; i++) if (n < COURBE[i][0]) { const [a, b] = COURBE[i - 1], [c, d] = COURBE[i]; return n < a ? 0 : lerp(b, d, (n - a) / (c - a)); } return 0; };
export const GEO = { tour: [0, 2.6, 1.35], recul: 1, base: 5.7, sortie: 6.6, elMax: 66 * DEG, elMin: -2 * DEG, repos: 12 * DEG, poulie: .29, panier: [5.4, 1.8, 1.95], pieds: [[-1, -1.1, 1.12, 2.2], [1, -1.1, 1.12, 2.2], [-1, 4.98, 1, 1.8], [1, 4.98, 1, 1.8]], course: 1.05, haut: .62 };
export const AXE_T = .25;
const E1 = -4, E2 = -2.05, E3 = 2.48, E4 = 3.855, PIV = (E3 + E4) / 2, roue = (x, z, dir, mot, N) => ({ x, z, R: .522, N0: N * G, dir, mot, dbl: mot, f: .1 });
const M0 = 25000, C0 = [0, 1.05, .4], MT = 1900, MB = 2500, MX = 1600;
export const SPEC = {
  m: M0 + MT + MB + MX, com: [0, 1.3, .6], I: [2.3e5, 2.35e5, 3.4e4], groupe: 'camion', trainee: 7.2,
  roues: [roue(-1.04, E1, 1, false, 3250), roue(1.04, E1, 1, false, 3250), roue(-1.04, E2, 1, false, 3250), roue(1.04, E2, 1, false, 3250), roue(-.93, E3, 0, true, 4500), roue(.93, E3, 0, true, 4500), roue(-.93, E4, 0, true, 4500), roue(.93, E4, 0, true, 4500)],
  boites: [[1.2, .3, 5.2, 0, 1.0, 0], [1.22, .87, .85, 0, 1.96, -4.52], [1.25, .7, 4.2, 0, 1.25, .8], [1.1, .5, .45, 0, 2.45, -3.0], [.45, .95, .15, 0, 1.35, 5.33]],
};
/* Ce que la flèche peut porter, en tonnes, selon son allongement (0 à 1) et son angle. */
export const capacite = (e, el) => { const d = el / DEG, a = 28 + 22 * clamp(d / 30, 0, 1), b = d < 30 ? lerp(5.9, 7.1, clamp(d / 30, 0, 1)) : lerp(7.1, 12.5, clamp((d - 30) / 36, 0, 1)); return a * Math.pow(b / a, Math.pow(e, .8)); };
export const capPanier = e => lerp(22.5, 5.6, Math.pow(e, .75));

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

export class Depanneuse extends Vehicule {
  constructor(monde, pos, cap = 0) {
    super(monde, SPEC, pos, { x: 0, y: Math.sin(cap / 2), z: 0, w: Math.cos(cap / 2) });
    Object.assign(this, { marche: false, demarre: 0, regime: 0, gaz: 0, frein: 0, volant: 0, sens: 1, rapport: 3, passe: 0, ralenti: 0, air: 9.4, parc: true, blocage: false, pdf: false, asr: 1, feux: 0, gyro: false, klaxon: false, alarme: 0, hyd: 0, plaques: false, auto: null, km: 0 });
    this.g = { yaw: 0, el: GEO.repos, ext: 0, vy: 0, ve: 0, vx: 0 }; this.pieds = GEO.pieds.map(() => Object.assign(new Pied(this), { sort: 0, verin: 0 }));
    this.pan = { h: .95, phi: 90 * DEG, ext: 0, vh: 0, vp: 0, vx: 0, ang: 0 }; this.remorque = null; this.rotule = null; this.pct = 0; this.charge_ = 0; this.cap = 50;
    this.crochets = [new Crochet(monde, this, 0), new Crochet(monde, this, 1)];
    this.fl = [0, 1].map(() => monde.w.createCollider(RAPIER.ColliderDesc.cuboid(.27, .33, 2.2).setDensity(0).setFriction(.3).setCollisionGroups(monde.groupes('camion')), this.rb));
    this.cmd = { gaz: 0, frein: 0, volant: 0, rot: 0, lever: 0, tele: 0, t: [0, 0], vite: false, pieds: [0, 0, 0, 0], poutres: [0, 0, 0, 0], ph: 0, pp: 0, px: 0 }; this.equilibre();
  }
  /* deux circuits de freinage : 1 à l'arrière, 2 à l'avant. air : le plus bas des deux. */
  get air() { return Math.min(this.air1, this.air2); }
  set air(v) { this.air1 = this.air2 = v; }
  get longueur() { return GEO.base + this.g.ext * GEO.sortie; }
  /* repère de la flèche : axe, pied et tête, dans le repère du camion */
  axe() { const { yaw, el } = this.g, s = Math.sin(yaw), c = Math.cos(yaw); return [s * Math.cos(el), Math.sin(el), c * Math.cos(el)]; }
  pivot() { const { yaw } = this.g, t = GEO.tour; return [t[0] - Math.sin(yaw) * GEO.recul, t[1], t[2] - Math.cos(yaw) * GEO.recul]; }
  tete(i) { const p = this.pivot(), a = this.axe(), L = this.longueur, y = this.g.yaw, s = (i ? 1 : -1) * GEO.poulie; /* le câble sort par le bec du réa : 14 cm devant son axe, 25 cm plus bas */ const l = L + .04; return [p[0] + a[0] * l + Math.cos(y) * s + Math.sin(y) * .137, p[1] + a[1] * l - .23, p[2] + a[2] * l - Math.sin(y) * s + Math.cos(y) * .137]; }
  rayonGrue() { return -Math.cos(this.g.el) * 0 + this.longueur * Math.cos(this.g.el) - GEO.recul; }
  /* recul : distance avant le bout ; l'axe où pivote la traverse est à AXE_T de l'essieu porté */
  boutPanier(recul = 0) { const { h, phi, ext } = this.pan, [z, a, b] = GEO.panier, L = a + ext * b - recul; return [0, h + Math.sin(phi) * L, z + Math.cos(phi) * L]; }
  range() { const g = this.g; return Math.abs(Math.sin(g.yaw / 2)) < .012 && g.el < GEO.repos + 1.2 * DEG && g.ext < .01; }
  cale() { return this.pieds.filter(p => p.kg > 800).length; }
  /* la grue bouge, le centre de gravité aussi */
  equilibre() {
    const p = this.pivot(), a = this.axe(), L = this.longueur, m = M0 + MT + MB + MX, c = [0, 0, 0], T = GEO.tour;
    for (const [k, x, y, z] of [[M0, ...C0], [MT, T[0], 1.9, T[2]], [MB, p[0] + a[0] * 3, p[1] + a[1] * 3, p[2] + a[2] * 3], [MX, p[0] + a[0] * (L - 2.6), p[1] + a[1] * (L - 2.6), p[2] + a[2] * (L - 2.6)]]) { c[0] += k * x / m; c[1] += k * y / m; c[2] += k * z / m; }
    this.masse(m, c, SPEC.I); const { yaw, el } = this.g, q = qmul({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, { x: -Math.sin(el / 2), y: 0, z: 0, w: Math.cos(el / 2) });
    [[2.4, 3], [L - 2.2, 2.9]].forEach(([d], i) => { const f = this.fl[i]; f.setTranslationWrtParent({ x: p[0] + a[0] * d, y: p[1] + a[1] * d + .05, z: p[2] + a[2] * d }); f.setRotationWrtParent(q); });
  }
  demarrer() { if (this.marche) { this.marche = false; this.pdf = false; } else if (!this.demarre) this.demarre = 1.3; }
  /* Renvoie la raison du refus, ou rien si c'est fait. */
  prisedeforce() { if (this.pdf) { this.pdf = false; return; } if (!this.marche) return 'Démarre d\'abord le moteur.'; if (!this.parc) return 'Serre d\'abord le frein de parc.'; if (Math.abs(this.vz) > .3) return 'Arrête le camion.'; this.pdf = true; }
  freinparc() { if (this.parc && this.air < 6) return 'Pas assez d\'air : laisse tourner le moteur.'; if (this.parc && this.cale()) return 'Remonte d\'abord les stabilisateurs.'; this.parc = !this.parc; this.air1 -= .34; this.air2 -= .16; this.souffle = 1; }
  piloter(dt) {
    const c = this.cmd, v = this.vz = this.vitesse(), av = Math.abs(v), R = this.roues, mot = R.slice(4);
    if (this.demarre) { this.demarre = Math.max(0, this.demarre - dt); this.regime = vers(this.regime, 190, dt * 900); if (!this.demarre) { this.marche = true; this.regime = 750; } }
    // direction : quatre roues directrices, chacune à son angle
    const Lw = PIV - E1, lim = Math.min(41 * DEG, Math.atan(Lw * 3.1 / Math.max(v * v, 1))), but = c.volant * lim, d0 = this.volant;
    this.volant = vers(d0, but, dt * (Math.abs(but) < Math.abs(d0) ? 48 : 34) * DEG); const k = Math.tan(this.volant) / Lw;
    for (const r of R) if (r.dir) r.br = Math.abs(k) < 1e-5 ? 0 : Math.atan((PIV - r.z) / (1 / k + r.x));
    // pédales : à l'arrêt, la pédale opposée change de sens
    let gaz = c.gaz, fr = c.frein; const pris = this.pdf || this.parc; if (av < .35 && !pris) { if (this.sens > 0 && c.frein > .1 && !c.gaz) this.arret = (this.arret || 0) + dt; else if (this.sens < 0 && c.gaz > .1 && !c.frein) this.arret = (this.arret || 0) + dt; else this.arret = 0; if (this.arret > .3) { this.sens *= -1; this.arret = 0; this.rapport = this.sens > 0 ? 3 : 0; } }
    if (this.sens < 0) [gaz, fr] = [fr, gaz]; if (c.frein && c.gaz) { gaz = 0; fr = 1; } if (pris) gaz = 0; if (av > 25.1) gaz = Math.min(gaz, clamp((25.6 - av) * 2, 0, 1));
    this.gaz = vers(this.gaz, this.marche ? gaz : 0, dt * 2.4); const f1 = vers(this.frein, fr, dt * (fr > this.frein ? 2.6 : 4)); if (f1 > this.frein) { this.air1 -= (f1 - this.frein) * .32; this.air2 -= (f1 - this.frein) * .21; } else if (f1 < this.frein && !f1) this.souffle = Math.max(this.souffle || 0, .6); this.frein = f1;
    // boîte robotisée 14 rapports
    const om = mot.reduce((a, r) => a + r.om, 0) / 4, rp = this.sens > 0 ? BOITE : ARRIERE; this.rapport = Math.min(this.rapport, rp.length - 1); let it = rp[this.rapport] * PONT; const rr = Math.abs(om) * 60 / (2 * Math.PI), nr = rr * it; let T = 0; const embraye = this.marche && !pris && !this.passe && (nr > 600 || this.gaz > .02);
    this.retient = 0; if (this.ralenti && c.gaz < .05) this.retient = this.ralenti; if (this.passe) { this.passe = Math.max(0, this.passe - dt); } else if (this.marche && !pris && this.sens > 0) {
      const rl = this.retient, bas = 840 + 260 * this.gaz + rl * 130, haut = Math.max(1230 + 560 * this.gaz, bas + 620); let g = this.rapport; if (nr > haut && g < 13) { while (g < 13 && rr * rp[g + 1] * PONT > 900 + 230 * this.gaz) g++; if (g === this.rapport) g++; } else if (nr < bas && g > 3) { while (g > 3 && rr * rp[g] * PONT < bas + 130) g--; }
      if (g !== this.rapport && !(nr > haut && av < 1)) { this.rapport = g; this.passe = .42; it = rp[g] * PONT; }
    } else if (this.sens < 0 && !pris) { if (nr > 1600 && this.rapport < 1) { this.rapport = 1; this.passe = .4; } else if (nr < 700 && this.rapport) { this.rapport = 0; this.passe = .4; } }
    const ral = this.pdf ? (this.hyd > .04 ? 1050 : 650) : 560; let cible = this.marche ? ral : 0;
    if (embraye) { const nm = Math.max(nr, 600 + 500 * this.gaz); cible = nm; T = this.gaz * couple(nm); if (nr > 650) T -= (180 + .16 * nm) * (1 - this.gaz) + (this.retient ? 260 * this.retient * nm / 1500 : 0); } else if (this.passe) cible = Math.max(ral, rr * rp[this.rapport] * PONT);
    if (!this.demarre) this.regime += (cible - this.regime) * Math.min(1, dt * (this.marche ? 9 : 2.2)); if (!this.marche && !this.demarre && this.regime < 30) this.regime = 0; this.puissance = clamp(T / 3700, 0, 1);
    const arbre = rr * PONT, tr = this.retient && !pris ? -1450 * this.retient * clamp(arbre / 150, 0, 1) : 0; this.retenue = tr ? this.retient / 5 * clamp(arbre / 150, 0, 1) : 0; let W = (T * it * .93 * this.sens + tr * PONT * Math.sign(om)) / 4;
    // antipatinage, puis blocage de différentiels
    const pat = Math.max(...mot.map(r => Math.abs(r.om) * r.R)) - av; this.asr = vers(this.asr, T > 0 && pat > Math.max(.7, av * .14) ? .04 : 1, dt * (pat > .7 ? 9 : 1.6)); if (T > 0) W *= this.asr; this.asrOn = this.asr < .6 && T > 0;
    // le compresseur remplit d'abord le circuit le plus bas, puis les deux ensemble
    { const q = this.marche ? dt * .32 * this.regime / 1000 : 0, e = clamp(.5 + (this.air2 - this.air1) * .9, .08, .92); this.air1 = clamp(this.air1 + (this.air1 < 12.5 ? q * e : 0), 0, 12.6); this.air2 = clamp(this.air2 + (this.air2 < 12.5 ? q * (1 - e) : 0), 0, 12.6); } const urg = this.air < 4.5; this.abs = false;
    for (const r of R) { const N = r.ap.n / PAS, max = (r.sol?.mu ?? .7) * N * r.R; r.couple = r.mot ? (W * this.sens < 0 ? Math.sign(W) * Math.min(Math.abs(W), max * .7) : W) : 0; let f = this.frein * (r.mot ? 21000 * clamp(this.air1 / 6, 0, 1) : 20000 * clamp(this.air2 / 6, 0, 1)); if (av > 1.4 && f > max * .93) { f = max * .93; if (this.frein > .2) this.abs = true; } if ((this.parc || urg) && r.z > -3) f = 9e4; r.frein = f; }
    if (this.blocage && av < 9) { const m = om; for (const r of mot) r.om = m; }
    const t = this.remorque; if (t) t.piloter(dt, t.airOK ? this.frein * clamp(this.air / 6, 0, 1) : 0); this.km += av * dt;
  }
  equipement(dt) {
    const c = this.cmd, g = this.g, on = this.pdf && this.marche, vit = on ? .55 + .45 * lisse(600, 1000, this.regime) : 0, T = this.crochets.map(h => h.cable.T / G / 1000); let bouge = 0;
    this.cap = capacite(g.ext, g.el); this.charge_ = T[0] + T[1]; this.pct = this.charge_ / this.cap; const plein = this.pct > 1, deux = this.crochets.some(h => h.etat === 'libre' && h.cable.L < .7), pose = !this.range();
    if (this.rangement) this.ranger(c); let rot = c.rot, lev = c.lever, tel = c.tele; if (plein) { lev = Math.max(0, lev); tel = Math.min(0, tel); rot *= .35; } if (g.el < GEO.repos + 2.5 * DEG && g.ext < .02 && Math.abs(Math.sin(g.yaw / 2)) < .02 && !(lev > 0) && !this.rangement) rot = 0; this.bloque = c.rot && !rot ? 'Lève un peu la flèche avant de tourner.' : plein && (c.lever < 0 || c.tele > 0 || c.t[0] > 0 || c.t[1] > 0) ? 'Limiteur de charge : ce mouvement est coupé.' : '';
    // au-dessus de la cabine, la flèche ne descend pas trop bas
    const y = ((g.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, ay = Math.abs(y), bas = ay > 128 * DEG ? 31 * DEG : ay < 24 * DEG ? GEO.repos : ay < 40 * DEG || ay > 112 * DEG ? 8 * DEG : GEO.elMin; if (g.el < bas + .001 && lev < 0) lev = 0; const loin = Math.sign(rot) * Math.sign(y), pres = (a, e, sens) => loin === sens && g.el < e * DEG && (sens > 0 ? ay > (a - 5) * DEG && ay < (a + 4) * DEG : ay < (a + 5) * DEG && ay > (a - 4) * DEG); if (rot && (pres(128, 31, 1) || pres(112, 8, 1))) { rot = 0; this.bloque = 'Lève la flèche pour passer au-dessus de la cabine.'; } if (rot && (pres(24, 17, -1) || pres(40, 8, -1))) { rot = 0; this.bloque = 'Lève la flèche pour revenir au-dessus de l\'arrière.'; }
    g.vy = vers(g.vy, rot * 9 * DEG * vit, dt * 9 * DEG); g.ve = vers(g.ve, lev * 4 * DEG * vit, dt * 6 * DEG); g.vx = vers(g.vx, tel * .26 * vit / GEO.sortie, dt * .4 / GEO.sortie);
    if (g.vy || g.ve || g.vx) { g.yaw += g.vy * dt; g.el = clamp(g.el + g.ve * dt, bas, GEO.elMax); g.ext = clamp(g.ext + g.vx * dt, 0, 1); if (g.el === bas || g.el === GEO.elMax) g.ve = 0; if (!g.ext || g.ext === 1) g.vx = 0; if (g.el < bas) g.el = bas; }
    this.equilibre(); bouge = Math.max(Math.abs(g.vy) / (9 * DEG), Math.abs(g.ve) / (4 * DEG), Math.abs(g.vx) * GEO.sortie / .26);
    this.crochets.forEach((h, i) => {
      const w = h.cable; w.a = this.tete(i); let t = c.t[i]; if (h.etat === 'range') { h.vt = 0; if (pose && this.pdf) h.libere(); else return; } if (h.etat === 'main') { h.vt = 0; return; }
      if (t > 0 && (plein || w.T > 22.5e3 * G || (h.etat === 'libre' && w.L < .55) || (h.etat === 'pris' && w.d < 1))) t = 0; if (plein && h.vt > 0) h.vt = 0; if (t < 0 && w.L > w.d + 1.6 && h.etat === 'libre') t = 0;
      h.vt = vers(h.vt || 0, t * (c.vite ? .6 : .22) * vit, dt * .6); if (h.vt) { w.L = clamp(w.L - h.vt * dt, .5, 60); bouge = Math.max(bouge, Math.abs(h.vt) / .3); } if (w.T > 23.5e3 * G) w.L += dt * .5; // le frein de treuil patine
      if (h.etat === 'libre' && !pose && w.L < .9 && !t) { h.etat = 'range'; h.cache(true); w.actif = false; }
    });
    // stabilisateurs
    let mp = 0; const P = c.pieds.slice(), Q = c.poutres.slice(); if (this.auto && on) this.calageAuto(P, Q); else if (this.auto && !on) this.auto = null;
    this.pieds.forEach((p, i) => {
      const [s, z, x0, dx] = GEO.pieds[i]; let j = P[i], b = Q[i]; if (p.kg > 300 && b) b = 0; if (j > 0 && p.kg > 26000) j = 0; p.sort = clamp(p.sort + b * dt * .32 * vit, 0, 1); const a = p.verin; p.verin = clamp(p.verin + j * dt * .17 * vit, 0, 1); if (p.verin !== a || (b && p.sort > 0 && p.sort < 1)) mp = 1;
      p.l[0] = s * (x0 + dx * p.sort); p.l[1] = GEO.haut - p.verin * GEO.course; p.l[2] = z;
    }); bouge = Math.max(bouge, mp * .8);
    // panier
    const n = this.pan, L = GEO.panier[1] + n.ext * GEO.panier[2], cp = capPanier(n.ext), F = this.rotule ? this.rotule.F / G / 1000 : 0; this.pcp = F / cp; let ph = c.ph, pp = c.pp, px = c.px; if (F > cp) { ph = Math.min(0, ph); pp = Math.min(0, pp); px = Math.min(0, px); }
    const b = this.boutPanier(), w = this.point(b), sol = this.monde.rayon([w[0], w[1] + .5, w[2]], { x: 0, y: -1, z: 0 }, 3), garde = (sol ? sol.d - .5 : 3) - .26; if (this.rotule) n.ang = clamp(this.biais(this.remorque), -85 * DEG, 85 * DEG); if (!this.rotule) { const p = this.prise(this.clients || []); n.ang = vers(n.ang, p && p.h < 1.6 && n.phi < .5 ? p.ang : 0, dt * 45 * DEG); if (p && p.h < .45 && Math.abs(p.y) < .2 && p.y < .03) { ph = Math.min(0, ph); pp = Math.min(0, pp); } } if (garde < .09) { ph = Math.max(0, ph); pp = Math.max(0, pp); }
    n.vh = vers(n.vh, ph * .16 * vit, dt * .5); n.vp = vers(n.vp, pp * 13 * DEG * vit * (this.rotule ? .3 : 1), dt * 40 * DEG); n.vx = vers(n.vx, px * .24 * vit / GEO.panier[2], dt * .4); if (garde < .07) { n.vh = Math.max(0, n.vh); n.vp = Math.max(0, n.vp); }
    n.h = clamp(n.h + n.vh * dt, .40, 1.4); n.phi = clamp(n.phi + n.vp * dt, -10 * DEG, (this.rotule ? 16 : 90) * DEG); n.ext = clamp(n.ext + n.vx * dt, 0, 1); bouge = Math.max(bouge, Math.abs(n.vh) / .16, Math.abs(n.vp) / (13 * DEG), Math.abs(n.vx) * GEO.panier[2] / .24); if (this.rotule) this.rotule.a = this.boutPanier(AXE_T);
    this.garde = garde; this.hyd += ((on ? clamp(bouge, 0, 1) : 0) - this.hyd) * Math.min(1, dt * 6);
  }
  /* Rangement automatique : crochets remontés, flèche rentrée, ramenée dans l'axe, puis couchée. */
  ranger(c) {
    const g = this.g; if (!this.pdf || this.crochets.some(h => h.etat === 'pris' || h.etat === 'main')) { this.rangement = false; return; } c.rot = c.lever = c.tele = 0; c.vite = true; let p = false; this.crochets.forEach((h, i) => { c.t[i] = 0; if (h.etat === 'libre' && h.cable.L > .8) { c.t[i] = 1; p = true; } });
    if (g.ext > .001) { c.tele = -1; return; } if (p) return; const e = Math.round(g.yaw / (2 * Math.PI)) * 2 * Math.PI - g.yaw; if (Math.abs(e) > .004) { const haut = Math.abs(e) > 105 * DEG ? 33 : 20; if (g.el < haut * DEG && Math.abs(e) > .03) { c.lever = 1; return; } c.rot = clamp(e * 5, -1, 1); return; } g.vy = 0; if (g.el > GEO.repos + .006) c.lever = -clamp((g.el - GEO.repos) * 6, .15, 1); else { g.el = GEO.repos; g.yaw = 0; this.rangement = false; }
  }
  /* Calage automatique : poutres, puis vérins, puis mise à niveau. */
  calageAuto(P, Q) {
    const p = this.pieds, up = [this.R[1], this.R[4], this.R[7]]; if (this.auto === 'rentrer') { const haut = p.every(q => q.verin < .01); if (!haut) P.fill(-1); else if (p.some(q => q.sort > 0)) Q.fill(-1); else this.auto = null; return; }
    if (p.some(q => q.sort < 1)) { Q.fill(1); return; } if (p.some(q => q.kg < 1500)) { p.forEach((q, i) => P[i] = q.kg < 1500 ? 1 : 0); if (p.every(q => q.verin >= 1 || q.kg >= 1500)) this.auto = null; return; }
    // pente du châssis lue sur chaque pied : le plus bas monte le plus
    const h = p.map(q => q.P[1] - q.l[1] * up[1]), max = Math.max(...h), moy = this.roues.reduce((a, r) => a + (r.ap.touche ? r.comp : 0), 0) / 8; let fini = true; p.forEach((q, i) => { const e = max - h[i]; if (e > .008) { P[i] = clamp(e * 20, .15, 1); fini = false; } else if (moy > .0005) { P[i] = .5; fini = false; } }); if (fini || p.some(q => q.verin >= 1)) this.auto = null;
  }
  /* L'essieu qu'on peut prendre avec le panier, s'il est bien placé. */
  /* de combien le camion pris est de travers par rapport à la dépanneuse */
  biais(v) { const a = Math.atan2(v.R[2], v.R[8]) - Math.atan2(this.R[2], this.R[8]); return Math.atan2(Math.sin(a), Math.cos(a)); }
  prise(l) { if (this.rotule) return null; const o = this.boutPanier(AXE_T); let r = null; for (const v of l) { if (!v.essieu) continue; const bi = this.biais(v), ang = clamp(bi, -75 * DEG, 75 * DEG), b = this.point([o[0] + Math.sin(ang) * AXE_T, o[1], o[2] + Math.cos(ang) * AXE_T]), p = v.point(v.essieu), h = Math.hypot(p[0] - b[0], p[2] - b[2]), y = p[1] - b[1], travers = Math.abs(bi) > 75 * DEG, d = { v, h, y, ang, travers, ok: h < .32 && y > -.12 && y < .1 && !travers && this.pan.phi < 20 * DEG }; if (h < 6 && (!r || h < r.h)) r = d; } return r; }
  verrouille(v) { const e = v.essieu; this.rotule = new Rotule(this, v, this.boutPanier(AXE_T), [e[0], e[1], e[2] - AXE_T]); this.monde.liens.push(this.rotule); this.remorque = v; v.tire = true; }
  deverrouille() { const l = this.monde.liens, i = l.indexOf(this.rotule); if (i >= 0) l.splice(i, 1); this.rotule = null; if (this.remorque) { this.remorque.tire = false; this.remorque.airOK = false; } this.remorque = null; }
  avant(dt) { this.piloter(dt); this.equipement(dt); }
  prepare(dt) { super.prepare(dt); for (const p of this.pieds) p.prepare(dt, this.plaques); }
  resous() { super.resous(); for (const p of this.pieds) p.resous(); }
  apres(dt) { super.apres(dt); for (const p of this.pieds) p.apres(); }
}
export const qmul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });

/* ---------- Les camions à dépanner ---------- */
const rl = (x, z, N, mot) => ({ x, z, R: .507, N0: N * G, dir: !mot, mot, dbl: mot, f: .1 });
export const CLIENTS = {
  tracteur: { nom: 'Tracteur routier', m: 8100, com: [0, .98, -.75], I: [2.1e4, 2.2e4, 6.6e3], groupe: 'charge', roues: [rl(-1.03, -2, 2850), rl(1.03, -2, 2850), rl(-.93, 1.75, 1200, true), rl(.93, 1.75, 1200, true)], boites: [[1.05, .22, 2.8, 0, .95, 0], [1.22, 1.3, 1.1, 0, 2.15, -2.2]], essieu: [0, .37, -2],
    ancres: [{ nom: 'châssis avant gauche', p: [-.42, .78, -3.1] }, { nom: 'châssis avant droit', p: [.42, .78, -3.1] }, { nom: 'châssis arrière gauche', p: [-.42, .95, 2.85] }, { nom: 'châssis arrière droit', p: [.42, .95, 2.85] }] },
  porteur: { nom: 'Porteur fourgon 19 t', m: 11800, com: [0, 1.45, .55], I: [7.6e4, 7.4e4, 1.55e4], groupe: 'charge', roues: [rl(-1.03, -3, 2300), rl(1.03, -3, 2300), rl(-.93, 2.2, 3600, true), rl(.93, 2.2, 3600, true)], boites: [[1.05, .22, 4.2, 0, .95, .2], [1.2, 1.2, 1, 0, 1.95, -3.3], [1.24, 1.28, 3.2, 0, 2.46, 1.45]], essieu: [0, .37, -3],
    ancres: [{ nom: 'élingue haut avant droit', p: [1.26, 3.6, -1.1] }, { nom: 'élingue haut arrière droit', p: [1.26, 3.6, 3.9] }, { nom: 'élingue haut avant gauche', p: [-1.26, 3.6, -1.1] }, { nom: 'élingue haut arrière gauche', p: [-1.26, 3.6, 3.9] }, { nom: 'châssis avant gauche', p: [-.5, .8, -4.15] }, { nom: 'châssis avant droit', p: [.5, .8, -4.15] }, { nom: 'châssis arrière gauche', p: [-.5, .9, 4.4] }, { nom: 'châssis arrière droit', p: [.5, .9, 4.4] }] },
  semi: { nom: 'Semi-remorque plateau', m: 6400, com: [0, .92, 1.5], I: [8.4e4, 8.8e4, 5.2e3], groupe: 'charge', roues: [3.39, 6.12].flatMap(z => [-.89, .89].map(x => ({ x, z, R: .51, N0: 1000 * G, dir: false, mot: true, dbl: true, f: .1 }))), boites: [[1.25, .12, 6.8, 0, 1.13, 0], [.45, .17, 6.2, 0, .86, .3], [.12, .42, .12, -.51, .43, -2.29], [.12, .42, .12, .51, .43, -2.29]], essieu: [0, .92, -5.63],
    ancres: [{ nom: 'pivot d\'attelage', p: [0, .95, -5.63] }, { nom: 'plateau avant gauche', p: [-1.2, 1.2, -5.6] }, { nom: 'plateau avant droit', p: [1.2, 1.2, -5.6] }, { nom: 'plateau arrière gauche', p: [-1.2, 1.2, 6] }, { nom: 'plateau arrière droit', p: [1.2, 1.2, 6] }] },
};
export class Client extends Vehicule {
  constructor(monde, type, pos, q) { const s = CLIENTS[type]; super(monde, s, pos, q); this.type = type; this.nom = s.nom; this.ancres = s.ancres; this.essieu = s.essieu; this.parc = true; this.airOK = false; this.tire = false; }
  piloter(dt, f = 0) { for (const r of this.roues) r.frein = r.mot && this.parc && !this.airOK ? 9e4 : f * 15000; }
  avant(dt) { if (!this.tire) this.piloter(dt); }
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
