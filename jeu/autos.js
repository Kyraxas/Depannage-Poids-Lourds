// Dépannage Poids Lourds : les voitures que l'on conduit. Moteur, boîte automatique, freins hydrauliques, direction. Ni air, ni prise de force.
import { clamp, lerp, vers, DEG } from './phys.js';
import { braquage } from './depanneuse.js';
import { Tracteur } from './porteengins.js';
/* couple à pleine charge : le turbo donne tout entre n1 et n2, puis la puissance plafonne */
export const coupleAuto = (m, n) => { const fin = m.cv * 7022 / m.nmax / m.nm; return n < m.n0 * .6 ? 0 : n < m.n1 ? m.nm * lerp(.42, 1, clamp((n - m.n0) / (m.n1 - m.n0), 0, 1)) : n < m.n2 ? m.nm : n < m.nmax ? m.nm * lerp(1, fin, (n - m.n2) / (m.nmax - m.n2)) : 0; };
/* une voiture tire le porte-voiture comme un tracteur tire sa semi : boule, prise, et elle commande la remorque */
export class Voiture extends Tracteur {
  constructor(monde, f, pos, cap = 0) { super(monde, f, pos, cap); this.sellette = f.attelage; this.voiture = true; this.essieu = null; this.air = 10; this.turbo = 0; this.rapport = 0; this.crochets = []; const b = f.spec.boites[0], hb = f.spec.boites[1]; /* pour la charger à son tour : où accrocher le treuil et la grue */ this.leger = true; this.nom = f.court; this.ancres = [{ nom: 'anneau avant', p: [0, .36, b[5] - b[2] + .02] }, { nom: 'anneau arrière', p: [0, .38, b[5] + b[2] - .02] }, { nom: 'sangles de levage aux roues', p: [0, hb[4] + hb[1] + .75, f.spec.com[2]] }, ...[['gauche', -1], ['droit', 1]].map(([c, s]) => ({ nom: `bas de caisse ${c}`, p: [s * b[0], .42, b[5]] }))]; }
  get adh() { return (this.ad_ || 1) * (this.f.adhV || 1.22); } set adh(v) { this.ad_ = v; }
  occupe() { return this.demarre > 0 || Math.abs(this.vz) > .05 || !!this.porte || !!this.arrime || this.crochets.some(h => h.etat !== 'range'); }
  freinparc() { this.parc = !this.parc; }
  prisedeforce() { return 'Une voiture n\'a pas de prise de force.'; }
  tete() { return this.semi ? this.local(this.semi.point(this.semi.tete())) : [0, 1, 2]; }
  get plat() { const s = this.semi; return s ? { av: s.ram, inc: s.rampe.a } : null; }
  infos() { return this.semi ? this.semi.infos() : []; }
  dessus(l) { return this.semi ? this.semi.dessus(l) : null; }
  bouts(v) { return this.semi.bouts(v); }
  piloter(dt) {
    const c = this.cmd, v = this.vz = this.vitesse(), av = Math.abs(v), R = this.roues, mot = this.mot, nm = mot.length, F = this.f, E = F.mot; this.air1 = this.air2 = 10; this.pdf = !!this.semi && this.parc; this.blocage = false; this.ralenti = 0;
    if (this.demarre) { this.demarre = Math.max(0, this.demarre - dt * 1.4); this.regime = vers(this.regime, 260, dt * 1400); if (!this.demarre) { this.marche = true; this.regime = E.n0 * 1.35; } }
    /* direction : moins de braquage quand ça va vite */
    const Lw = F.piv - F.e1; this.volant = braquage(this, c.volant, this.semi ? 5.5 : 8.5, 37 * DEG, Lw, av, dt, .30, .24); const k = Math.tan(this.volant) / Lw; for (const r of R) if (r.dir) r.br = Math.abs(k) < 1e-5 ? 0 : Math.atan((F.piv - r.z) / (1 / k + r.x));
    let gaz = c.gaz, fr = c.frein; if (this.arrime) gaz = fr = 0; if (av < .5 && !this.parc) { if (this.sens > 0 && c.frein > .1 && !c.gaz) this.arret = (this.arret || 0) + dt; else if (this.sens < 0 && c.gaz > .1 && !c.frein) this.arret = (this.arret || 0) + dt; else this.arret = 0; if (this.arret > .2) { this.sens *= -1; this.arret = 0; this.rapport = 0; } }
    if (this.sens < 0) [gaz, fr] = [fr, gaz]; if (c.frein && c.gaz) { gaz = 0; fr = 1; } if (this.parc) gaz = 0; if (this.sens < 0 && av > 9) gaz = 0; if (av > F.vmax) gaz = Math.min(gaz, clamp((F.vmax + .6 - av) * 2, 0, 1));
    this.gaz = vers(this.gaz, this.marche ? gaz : 0, dt * (gaz > this.gaz ? 4.2 : 7)); this.frein = vers(this.frein, fr, dt * (fr > this.frein ? 5 : 8));
    /* boîte automatique */
    const om = mot.reduce((a, r) => a + r.om, 0) / nm, B = this.sens > 0 ? F.boite : [F.boite[0] * .92]; this.rapport = Math.min(this.rapport, B.length - 1); const rr = Math.abs(om) * 60 / (2 * Math.PI) * F.pont; let nr = rr * B[this.rapport]; this.passe = Math.max(0, this.passe - dt); this.depuis = (this.depuis || 0) + dt;
    const haut = lerp(E.n1 * 1.18, E.nmax * .95, Math.pow(this.gaz, 1.6)), bas = lerp(E.n1 * .62, E.n2 * .62, Math.pow(this.gaz, 2)); if (!this.passe && this.sens > 0 && !this.parc) { if (nr > haut && this.rapport < B.length - 1 && this.depuis > .35) { this.rapport++; this.passe = F.tb; this.depuis = 0; } else if (nr < bas && this.rapport && rr * B[this.rapport - 1] < E.nmax * .93 && this.depuis > .5) { this.rapport--; this.passe = F.tb * .8; this.depuis = 0; } nr = rr * B[this.rapport]; }
    const it = B[this.rapport] * F.pont, lance = lerp(E.n0, E.n1 * .92, this.gaz), n = Math.max(nr, lance); let T = 0; this.turbo += ((this.marche ? this.gaz : 0) - this.turbo) * Math.min(1, dt * (this.gaz > this.turbo ? 1.15 + n / E.nmax * 1.6 : 5));
    if (this.marche && !this.parc) { if (!this.passe) { T = F.moteur * this.gaz * coupleAuto(E, n) * (.55 + .45 * Math.min(1, this.turbo / Math.max(this.gaz, .05))); if (!this.gaz && av < 1.6 && !this.frein) T = E.nm * .10; } if (nr > E.n0 * 1.15) T -= E.nm * (.05 + .10 * n / E.nmax) * (1 - this.gaz); if (nr > E.nmax) T = Math.min(T, -E.nm * .1); }
    const cible = !this.marche ? 0 : this.parc ? lerp(E.n0, E.nmax * .9, c.gaz) : this.passe ? Math.max(E.n0, nr) : n; if (!this.demarre) this.regime += (cible - this.regime) * Math.min(1, dt * (this.marche ? 11 : 3.5)); if (!this.marche && !this.demarre && this.regime < 40) this.regime = 0; if (this.marche && this.parc) this.gaz = Math.max(this.gaz, c.gaz * .8);
    this.puissance = this.marche ? clamp(this.gaz * (.25 + .75 * n / E.nmax), 0, 1) : 0; if (this.conso && this.marche) { this.gasoil = Math.max(0, this.gasoil - dt * (.8 + E.cv * .22 * this.puissance) / 600); if (!this.gasoil) this.marche = false; }
    if (T > 0) T *= this.fv ?? 1; let W = T * it * .92 * this.sens / nm; /* antipatinage ; sur la compacte préparée, il laisse cirer les pneus */ const pat = Math.max(...mot.map(r => Math.abs(r.om) * r.R)) - av, tol = F.patine ? 4.5 : 1.1; this.asr = vers(this.asr, T > 0 && pat > Math.max(tol, av * (F.patine ? .28 : .16)) ? .08 : 1, dt * (pat > tol ? 9 : 2.4)); if (T > 0) W *= this.asr * (1 - .6 * Math.min(1, Math.abs(this.volant / this.butee)) * clamp((av - 9) / 12, 0, 1)) /* roues braquées en vitesse : il lève un peu le pied, l'avant garde son grip */; this.asrOn = this.asr < .6 && T > 0; this.abs = false; this.retenue = 0;
    for (const r of R) { const N = r.ap.n / (1 / 120), max = (r.sol?.mu ?? .7) * this.adh * N * r.R; r.couple = r.mot ? Math.sign(W) * Math.min(Math.abs(W), max * (this.sansAbs ? 2 : F.patine ? 1.35 : .97) + 60) : 0; const ff = this.ff ?? 1; let f = ff * this.frein * (r.z < 0 ? F.freins[0] : F.freins[1]); if (!this.sansAbs && av > 1.2 && f > max * .94 * ff) { f = max * .94 * ff; if (this.frein > .3) this.abs = true; } if (this.parc && r.z > 0) f = 9e3; if (this.libre) { f = 40; r.couple = 0; } if (this.arrime) { f = 9e4; r.couple = 0; } r.frein = f; }
    /* correcteur de trajectoire : freine le lacet qui ne correspond plus au volant */
    if (av > 7) { const y = this.w[0] * this.R[1] + this.w[1] * this.R[4] + this.w[2] * this.R[7], vise = v * k, tol = clamp(.9 / av, .03, .2), e = clamp(y, Math.min(0, vise) - tol, Math.max(0, vise) + tol) - y; if (e) { const u = [this.R[1], this.R[4], this.R[7]], q = e * Math.min(1, dt * 7); this.w[0] += u[0] * q; this.w[1] += u[1] * q; this.w[2] += u[2] * q; } }
    this.km += av * dt;
  }
  equipement(dt) { if (this.semi) this.semi.travaille(dt, this.cmd, this); else { this.hyd = this.pct = this.charge_ = 0; this.bloque = ''; } }
  avant(dt) { this.piloter(dt); const s = this.semi; if (s) { s.frein = clamp(this.frein + (this.retient || 0), 0, 1); s.serre = (!s.air || this.parc) && !this.libre; s.boue = this.boue; } this.equipement(dt); }
}
