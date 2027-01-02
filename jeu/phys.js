// Dépannage Poids Lourds : le moteur physique.
// Rapier gère les chocs. Les roues, câbles, stabilisateurs et le panier passent par un solveur maison, plus stable avec des masses de 40 tonnes.
import RAPIER from './rapier.js';
export { RAPIER };
export const G = 9.81, PAS = 1 / 120;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const vers = (x, c, p) => x < c ? Math.min(c, x + p) : Math.max(c, x - p);
export const lisse = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const DEG = Math.PI / 180;
export const vlen = a => Math.hypot(a[0], a[1], a[2]);
export const quatY = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });

/* Un corps rigide : on garde ici une copie de ses vitesses, que toutes les contraintes corrigent à tour de rôle. */
export class Corps {
  constructor(monde, rb, m, com, I) {
    this.monde = monde; this.rb = rb; this.p = [0, 0, 0]; this.R = new Float64Array(9); this.J = new Float64Array(9);
    this.c = [0, 0, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = { x: 0, y: 0, z: 0, w: 1 };
    rb.setGravityScale(0, true); this.masse(m, com, I); this.charge(0); monde.corps.push(this);
  }
  masse(m, com, I) {
    this.m = m; this.im = 1 / m; this.com = com; this.I = I;
    this.rb.setAdditionalMassProperties(m, { x: com[0], y: com[1], z: com[2] }, { x: I[0], y: I[1], z: I[2] }, { x: 0, y: 0, z: 0, w: 1 }, true);
  }
  charge(dt) {
    const t = this.rb.translation(), q = this.rb.rotation(), v = this.rb.linvel(), w = this.rb.angvel(), R = this.R, J = this.J, I = this.I; this.q = q; this.lisse = false; this.p[0] = t.x; this.p[1] = t.y; this.p[2] = t.z; this.repere();
    const a = 1 / I[0], b = 1 / I[1], c = 1 / I[2];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) J[i * 3 + j] = R[i * 3] * a * R[j * 3] + R[i * 3 + 1] * b * R[j * 3 + 1] + R[i * 3 + 2] * c * R[j * 3 + 2];
    this.point(this.com, this.c); this.v[0] = v.x; this.v[1] = v.y - G * dt; this.v[2] = v.z; this.w[0] = w.x; this.w[1] = w.y; this.w[2] = w.z;
  }
  repere() {
    const { x, y, z, w: s } = this.q, R = this.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * s); R[2] = 2 * (x * z + y * s);
    R[3] = 2 * (x * y + z * s); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * s);
    R[6] = 2 * (x * z - y * s); R[7] = 2 * (y * z + x * s); R[8] = 1 - 2 * (x * x + y * y);
  }
  /* L'image tombe entre deux pas de calcul : on montre le corps entre sa position d'avant et celle d'après, sinon il avance par à-coups. */
  memo() { const a = this.av ||= new Float64Array(7), { p, q } = this; a[0] = p[0]; a[1] = p[1]; a[2] = p[2]; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; }
  entre(k) { const a = this.av, { p, q } = this; if (!a || Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) + Math.abs(p[2] - a[2]) > .7) return; const e = 1 - k, s = a[3] * q.x + a[4] * q.y + a[5] * q.z + a[6] * q.w < 0 ? -e : e, x = a[3] * s + q.x * k, y = a[4] * s + q.y * k, z = a[5] * s + q.z * k, w = a[6] * s + q.w * k, l = 1 / Math.hypot(x, y, z, w); for (let i = 0; i < 3; i++) p[i] = a[i] * e + p[i] * k; this.q = { x: x * l, y: y * l, z: z * l, w: w * l }; this.repere(); this.lisse = true; }
  rend() { const { v, w } = this; this.rb.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); this.rb.setAngvel({ x: w[0], y: w[1], z: w[2] }, true); }
  /* repère du véhicule vers le monde */
  point(l, o = [0, 0, 0]) { const R = this.R, p = this.p, [x, y, z] = l; o[0] = R[0] * x + R[1] * y + R[2] * z + p[0]; o[1] = R[3] * x + R[4] * y + R[5] * z + p[1]; o[2] = R[6] * x + R[7] * y + R[8] * z + p[2]; return o; }
  dir(l, o = [0, 0, 0]) { const R = this.R, [x, y, z] = l; o[0] = R[0] * x + R[1] * y + R[2] * z; o[1] = R[3] * x + R[4] * y + R[5] * z; o[2] = R[6] * x + R[7] * y + R[8] * z; return o; }
  local(w) { const R = this.R, x = w[0] - this.p[0], y = w[1] - this.p[1], z = w[2] - this.p[2]; return [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z]; }
  /* vitesse d'un point du corps, le long de n */
  vit(p, n) { const c = this.c, w = this.w, v = this.v, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; return (v[0] + w[1] * z - w[2] * y) * n[0] + (v[1] + w[2] * x - w[0] * z) * n[1] + (v[2] + w[0] * y - w[1] * x) * n[2]; }
  K(p, n) {
    const c = this.c, J = this.J, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], a = y * n[2] - z * n[1], b = z * n[0] - x * n[2], d = x * n[1] - y * n[0];
    return this.im + a * (J[0] * a + J[1] * b + J[2] * d) + b * (J[3] * a + J[4] * b + J[5] * d) + d * (J[6] * a + J[7] * b + J[8] * d);
  }
  pousse(p, n, k) {
    const c = this.c, J = this.J, v = this.v, w = this.w, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], i = k * this.im; v[0] += n[0] * i; v[1] += n[1] * i; v[2] += n[2] * i;
    const a = (y * n[2] - z * n[1]) * k, b = (z * n[0] - x * n[2]) * k, d = (x * n[1] - y * n[0]) * k;
    w[0] += J[0] * a + J[1] * b + J[2] * d; w[1] += J[3] * a + J[4] * b + J[5] * d; w[2] += J[6] * a + J[7] * b + J[8] * d;
  }
}

/* Ressort amorti résolu en implicite : k en N/m, c en N·s/m. Il ne peut pas exploser, même très raide. */
const mou = (k, c, dt) => 1 / (dt * (c + dt * k));

/* Contact d'un pied ou d'un pneu avec le sol, frottement compris, sous forme de rangées réutilisées d'un pas à l'autre. */
class Appui {
  constructor() { this.n = 0; this.a = 0; this.b = 0; this.touche = false; }
}

export class Vehicule extends Corps {
  /* s : masse, centre de gravité, inerties, roues [{x, z, R, N0, dir, mot, dbl}], boîtes de choc [[hx,hy,hz,x,y,z]] */
  constructor(monde, s, pos, q) { const lv = s.leve || 0; /* leve : toute la caisse est relevée d'autant sur ses trains */
    const rb = monde.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...pos).setRotation(q || quatY(0)).setCanSleep(false).setAdditionalSolverIterations(4));
    super(monde, rb, s.m, s.com, s.I); this.s = s; this.cols = [];
    for (const [hx, hy, hz, x, y, z] of s.boites) this.cols.push(monde.w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setDensity(0).setFriction(s.fr ?? .45).setRestitution(.02).setCollisionGroups(monde.groupes(s.groupe || 'camion')), rb));
    this.roues = s.roues.map((r, i) => {
      const f = r.f ?? .1, k = r.N0 / f;
      if (r.choc !== false) this.cols.push(monde.w.createCollider(RAPIER.ColliderDesc.cylinder((r.dbl ? .3 : .16), r.R - .13).setTranslation(r.x, r.R - lv, r.z).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setDensity(0).setFriction(.7).setCollisionGroups(monde.groupes(s.groupe || 'camion')), rb));
      return { ...r, i, f, k, am: 2 * .36 * Math.sqrt(k * r.N0 / G), Iw: r.Iw ?? (r.dbl ? 34 : 17), A: null, plan: null, va: 0, vb: 0, vv: 0, om: 0, rot: 0, br: 0, comp: 0, y: r.R - lv, ap: new Appui(), frein: 0, couple: 0, gl: 0, sol: null, P: [0, 0, 0], N: [0, 1, 0], F: [0, 0, 0], S: [0, 0, 0] };
    });
    this.trainee = s.trainee ?? 6.5; this.vz = 0; this.leve = lv;
  }
  vitesse() { return -(this.v[0] * this.R[2] + this.v[1] * this.R[5] + this.v[2] * this.R[8]); }
  prepare(dt) {
    const M = this.monde, up = [this.R[1], this.R[4], this.R[7]], dn = { x: -up[0], y: -up[1], z: -up[2] }, H = 1.15, lv = this.leve; this.vz = this.vitesse();
    for (const r of this.roues) {
      const o = this.point([r.x, H, r.z], r.P), a = r.ap; r.couple ||= 0;
      let h = up[1] > .25 ? M.rayon(o, dn, H + r.f + lv + .02) : null, pl = null;
      for (const p of M.plans) if (p.A !== this && p.on && !p.A.ote) { /* ote : rangé hors du dépôt, son plancher n'existe plus */ const t = p.coupe(o, dn, h ? h.d : H + r.f + lv + .02); if (t !== null) { h = { d: t, n: { x: p.Y[0], y: p.Y[1], z: p.Y[2] }, fixe: true }; pl = p; } }
      /* dans la boue, la roue s'enfonce : le sol est plus bas qu'il n'en a l'air */ const so = h && !pl ? this.crampe(M.matiere(o[0] + dn.x * h.d, o[2] + dn.z * h.d, h.fixe)) : null; if (so?.enf) h.d += so.enf * Math.min(1, r.R * 1.6);
      if (pl !== r.plan) { r.plan = pl; a.a = a.b = 0; } r.A = pl && !pl.A.hors ? pl.A : null;
      if (!h || H - h.d + r.f + lv <= 0) { r.plan = r.A = null; a.touche = false; a.n = a.a = a.b = 0; r.comp = 0; r.y = vers(r.y, this.tire && this.essieu && Math.abs(r.z - (this.arr ? this.essieuAr : this.essieu)[2]) < .3 ? r.R - lv : r.R - lv - r.f, dt * 1.2); r.sol = null; r.gl = 0; continue; }
      const yg = H - h.d, x = r.comp = yg + r.f + lv; r.y = yg + r.R; a.touche = true; const n = r.N; n[0] = h.n.x; n[1] = h.n.y; n[2] = h.n.z;
      o[0] += dn.x * h.d; o[1] += dn.y * h.d; o[2] += dn.z * h.d; r.sol = pl ? pl.sol : so; const Q = r.A;
      r.vv = pl ? pl.vit(o, n) : 0; const vn = this.vit(o, n) - (Q ? Q.vit(o, n) : 0) - r.vv, but = .24, k = x > but ? (r.k * x + r.k * 9 * (x - but)) / x : r.k, c = r.am * (vn > 0 ? 1.5 : .8) * (x > but ? 3 : 1);
      r.g = mou(k, c, dt); r.b = dt * k * r.g * x; r.Kn = 1 / (this.K(o, n) + (Q ? Q.K(o, n) : 0) + r.g);
      // directions de roulement et de travers, dans le plan du sol
      const s = Math.sin(r.br), cs = Math.cos(r.br), f = this.dir([-s, 0, -cs], r.F), dd = f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; f[0] -= dd * n[0]; f[1] -= dd * n[1]; f[2] -= dd * n[2]; const l = 1 / (vlen(f) || 1); f[0] *= l; f[1] *= l; f[2] *= l;
      const S = r.S; S[0] = f[1] * n[2] - f[2] * n[1]; S[1] = f[2] * n[0] - f[0] * n[2]; S[2] = f[0] * n[1] - f[1] * n[0]; if (pl) { r.va = pl.vit(o, f); r.vb = pl.vit(o, S); } else r.va = r.vb = 0;
    }
    // couple moteur et freins, avant de répartir l'adhérence
    for (const r of this.roues) {
      const a = r.ap, N = a.n / dt, lim = r.sol ? r.sol.mu * (this.adh || 1) * N * r.R : 0; r.bloq = r.frein > 0 && r.frein > lim * 1.6 + 500;
      if (r.bloq) { r.om = 0; r.couple = 0; } else {
        r.om += r.couple * dt / r.Iw; const t = (r.frein + (r.sol ? r.sol.crr * (this.cmd && r.sol.enf ? .42 : 1) * N * r.R : 12)) * dt / r.Iw; r.om = Math.abs(r.om) < t ? 0 : r.om - Math.sign(r.om) * t;
      }
      if (!a.touche) continue; const Q = r.A, vf = Math.abs(this.vit(r.P, r.F) - (Q ? Q.vit(r.P, r.F) : 0) - r.va), vs = Math.abs(this.vit(r.P, r.S) - (Q ? Q.vit(r.P, r.S) : 0) - r.vb), v = Math.max(vf, Math.abs(r.om * r.R), .02), NN = Math.max(N, 800);
      const ti = r.bloq && vf < .3 ? .1 : 1; r.ga = ti * v / (14 * NN * dt); r.gb = ti * Math.max(vf, .02) / (7.5 * NN * dt); r.iw = r.bloq ? 0 : r.R * r.R / r.Iw;
      r.Ka = 1 / (this.K(r.P, r.F) + (Q ? Q.K(r.P, r.F) : 0) + r.iw + r.ga); r.Kb = 1 / (this.K(r.P, r.S) + (Q ? Q.K(r.P, r.S) : 0) + r.gb); if (Q) { Q.pousse(r.P, r.N, -a.n); Q.pousse(r.P, r.F, -a.a); Q.pousse(r.P, r.S, -a.b); }
      this.pousse(r.P, r.N, a.n); this.pousse(r.P, r.F, a.a); if (r.iw) r.om -= a.a * r.R / r.Iw; this.pousse(r.P, r.S, a.b);
      r.gl = Math.max(vs, Math.abs(vf - Math.abs(r.om * r.R)));
    }
    // l'air
    const V = vlen(this.v), D = .5 * 1.2 * this.trainee * V * dt * this.im; this.v[0] -= this.v[0] * D; this.v[1] -= this.v[1] * D; this.v[2] -= this.v[2] * D;
  }
  resous() {
    for (const r of this.roues) {
      const a = r.ap, Q = r.A; if (!a.touche) continue;
      let l = Math.max(0, a.n - (this.vit(r.P, r.N) - (Q ? Q.vit(r.P, r.N) : 0) - r.vv - r.b + r.g * a.n) * r.Kn), d = l - a.n; a.n = l; this.pousse(r.P, r.N, d); if (Q) Q.pousse(r.P, r.N, -d);
      const x0 = a.a, y0 = a.b; let x = x0 - (this.vit(r.P, r.F) - (Q ? Q.vit(r.P, r.F) : 0) - r.va - (r.bloq ? 0 : r.om * r.R) + r.ga * x0) * r.Ka, y = y0 - (this.vit(r.P, r.S) - (Q ? Q.vit(r.P, r.S) : 0) - r.vb + r.gb * y0) * r.Kb;
      const m = Math.hypot(x, y), lim = r.sol.mu * (this.adh || 1) * a.n; r.sat = m > lim; if (m > lim) { const k = lim / m * (r.gl > 1.5 ? .86 : 1); x *= k; y *= k; }
      a.a = x; a.b = y; this.pousse(r.P, r.F, x - x0); if (r.iw) r.om -= (x - x0) * r.R / r.Iw; this.pousse(r.P, r.S, y - y0); if (Q) { Q.pousse(r.P, r.F, x0 - x); Q.pousse(r.P, r.S, y0 - y); }
    }
  }
  apres(dt) { for (const r of this.roues) r.rot += r.om * dt; }
  /* des pneus à crampons mordent la terre, l'herbe et la neige, et s'enfoncent moins dans la boue */
  crampe(m) { if (!this.s.cram || !(m.mou || m.enf)) return m; const k = this.cr_ ||= new Map(), ch = this.s.cram > 1; /* 2 : des chenilles, la charge s'étale, elles flottent sur la boue */ if (!k.has(m)) k.set(m, { ...m, mu: Math.min(ch ? .98 : .88, m.mu * (ch ? 1.75 : 1.4)), crr: m.crr * (m.enf ? ch ? .16 : .34 : ch ? .5 : .6), ...(m.enf ? { enf: m.enf * (ch ? .14 : .45) } : null) }); return k.get(m); }
  /* charge sur chaque roue, en kg */
  poids(r) { return r.ap.n / PAS / G; }
}

/* Un plan porté par un véhicule : plateau, rampe, plancher. Les roues des autres roulent dessus, et leur poids revient à celui qui porte.
   o : origine, a : inclinaison autour de x (arrière vers le bas), r : [x0, x1, z0, z1] dans le plan. vz et va : vitesses de glissement et de bascule. */
export class Plan {
  constructor(A, r) { Object.assign(this, { A, r, o: [0, 0, 0], a: 0, on: true, vz: 0, va: 0, piv: null, sol: { mu: .72, crr: .008, mou: false, nom: 'tole' } }); this.O = [0, 0, 0]; this.X = [1, 0, 0]; this.Y = [0, 1, 0]; this.Z = [0, 0, 1]; this.V = [0, 0, 0]; }
  calc() { const s = Math.sin(this.a), c = Math.cos(this.a), A = this.A; A.point(this.o, this.O); A.dir([1, 0, 0], this.X); A.dir([0, c, s], this.Y); A.dir([0, -s, c], this.Z); }
  /* point du plan vers le repère du véhicule */
  local(x, y, z) { const s = Math.sin(this.a), c = Math.cos(this.a), o = this.o; return [o[0] + x, o[1] + y * c - z * s, o[2] + y * s + z * c]; }
  monde(x, y, z) { return this.A.point(this.local(x, y, z)); }
  /* un point du monde, dans le repère du plan */
  dans(p) { const O = this.O, a = p[0] - O[0], b = p[1] - O[1], c = p[2] - O[2], f = v => a * v[0] + b * v[1] + c * v[2]; return [f(this.X), f(this.Y), f(this.Z)]; }
  coupe(o, d, max) { const O = this.O, Y = this.Y, a = O[0] - o[0], b = O[1] - o[1], c = O[2] - o[2]; if (a * a + b * b + c * c > 250) return null; const k = d.x * Y[0] + d.y * Y[1] + d.z * Y[2]; if (k > -.2) return null; const t = (a * Y[0] + b * Y[1] + c * Y[2]) / k; if (t < .15 || t >= max) return null; const x = d.x * t - a, y = d.y * t - b, z = d.z * t - c, X = this.X, Z = this.Z, u = x * X[0] + y * X[1] + z * X[2], v = x * Z[0] + y * Z[1] + z * Z[2], r = this.r; return u > r[0] && u < r[1] && v > r[2] && v < r[3] ? t : null; }
  /* vitesse propre du plan (il glisse, il bascule) le long de n */
  vit(p, n) { let v = this.vz * (this.Z[0] * n[0] + this.Z[1] * n[1] + this.Z[2] * n[2]); if (this.va) { const c = this.C ||= [0, 0, 0]; this.A.point(this.piv, c); const w = this.X, k = this.va, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; v += k * ((w[1] * z - w[2] * y) * n[0] + (w[2] * x - w[0] * z) * n[1] + (w[0] * y - w[1] * x) * n[2]); } return v; }
}

/* Un pied de stabilisateur : ressort très raide vers le sol, avec frottement. */
export class Pied {
  constructor(v) { this.v = v; this.ap = new Appui(); this.P = [0, 0, 0]; this.l = [0, 0, 0]; this.kg = 0; this.enf = 0; }
  prepare(dt, plaque) {
    const v = this.v, M = v.monde, a = this.ap, o = v.point(this.l, this.P), h = M.rayon([o[0], o[1] + .8, o[2]], { x: 0, y: -1, z: 0 }, 1.2);
    this.sol = h ? .8 - h.d : -1; if (!h || this.sol <= 0) { a.touche = false; a.n = a.a = a.b = 0; this.kg = 0; this.enf = 0; return; }
    const m = M.matiere(o[0], o[2], h.fixe), k = m.mou ? (plaque ? 3.2e6 : 7e5) : 9e6, c = 2 * Math.sqrt(k * v.m / 4); this.mou = m.mou; this.enf = this.sol; a.touche = true; this.mu = m.mou ? .55 : .62 * Math.min(1, m.mu / .7 + .15);
    this.g = mou(k, c, dt); this.b = dt * k * this.g * this.sol; this.Kn = 1 / (v.K(o, UP) + this.g); this.Kx = 1 / v.K(o, AX); this.Kz = 1 / v.K(o, AZ);
    v.pousse(o, UP, a.n); v.pousse(o, AX, a.a); v.pousse(o, AZ, a.b);
  }
  resous() {
    const a = this.ap, v = this.v, o = this.P; if (!a.touche) return;
    const l = Math.max(0, a.n - (v.vit(o, UP) - this.b + this.g * a.n) * this.Kn); v.pousse(o, UP, l - a.n); a.n = l;
    let x = a.a - v.vit(o, AX) * this.Kx, z = a.b - v.vit(o, AZ) * this.Kz; const m = Math.hypot(x, z), lim = this.mu * a.n; if (m > lim) { x *= lim / m; z *= lim / m; }
    v.pousse(o, AX, x - a.a); v.pousse(o, AZ, z - a.b); a.a = x; a.b = z;
  }
  apres() { this.kg = this.ap.n / PAS / G; }
}
const UP = [0, 1, 0], AX = [1, 0, 0], AZ = [0, 0, 1];

/* Un câble : il tire, il ne pousse jamais. A et B sont des corps, a et b des points dans leur repère. */
export class Cable {
  constructor(A, B, a, b, L) { Object.assign(this, { A, B, a, b, L }); this.lam = 0; this.T = 0; this.u = [0, -1, 0]; this.pa = [0, 0, 0]; this.pb = [0, 0, 0]; this.d = 0; this.actif = true; }
  prepare(dt) {
    if (!this.actif) { this.lam = 0; return; }
    const { A, B, u } = this, p = A.point(this.a, this.pa), q = B.point(this.b, this.pb); u[0] = q[0] - p[0]; u[1] = q[1] - p[1]; u[2] = q[2] - p[2]; const d = this.d = vlen(u) || 1e-6; u[0] /= d; u[1] /= d; u[2] /= d;
    /* à plusieurs : la charge est calculée chez un autre joueur, on ne fait que subir la tension qu'il mesure */ if (this.subi !== undefined) { this.lam = Math.max(0, this.subi) * dt; if (this.lam) A.pousse(p, u, this.lam); return; }
    const fx = this.fixe, C = d - this.L, ke = 1 / (Math.max(this.L, 2) / 2.5e7 + 1 / (fx ? 7e5 : 2.4e6)), Kab = (fx ? 0 : A.K(p, u)) + B.K(q, u);
    if (C > 0) { const c = .55 * Math.sqrt(ke / Kab); this.g = mou(ke, c, dt); this.bi = dt * ke * this.g * C; } else { this.g = 0; this.bi = C / dt; }
    this.K = 1 / (Kab + this.g); if (C < -.05) this.lam = 0; if (this.lam) { if (!fx) A.pousse(p, u, this.lam); B.pousse(q, u, -this.lam); }
  }
  resous() {
    if (!this.actif || this.subi !== undefined) return; const { A, B, u, pa, pb, fixe } = this, l = Math.max(0, this.lam + (B.vit(pb, u) - (fixe ? 0 : A.vit(pa, u)) + this.bi - this.g * this.lam) * this.K), d = l - this.lam;
    if (d) { this.lam = l; if (!fixe) A.pousse(pa, u, d); B.pousse(pb, u, -d); }
  }
  apres(dt) { const T = this.actif ? this.lam / dt : 0; this.T += (T - this.T) * .06; }
}

/* un arbre, pour le treuil avant : un point d'ancrage qui ne bouge pas */
export const ARBRE = { ancres: [], v: [0, 0, 0], point: l => [...l], K: () => 0, vit: () => 0, pousse() { } };
/* couple pur autour d'un axe : résistance et impulsion */
const tourne = (c, n) => { const J = c.J; return n[0] * (J[0] * n[0] + J[1] * n[1] + J[2] * n[2]) + n[1] * (J[3] * n[0] + J[4] * n[1] + J[5] * n[2]) + n[2] * (J[6] * n[0] + J[7] * n[1] + J[8] * n[2]); };
const vrille = (c, n, k) => { const J = c.J, w = c.w; w[0] += (J[0] * n[0] + J[1] * n[1] + J[2] * n[2]) * k; w[1] += (J[3] * n[0] + J[4] * n[1] + J[5] * n[2]) * k; w[2] += (J[6] * n[0] + J[7] * n[1] + J[8] * n[2]) * k; };
/* Le verrouillage du panier : un point du porteur suit un point de l'essieu, avec un effort vertical limité. */
export class Rotule {
  constructor(A, B, a, b) { Object.assign(this, { A, B, a, b }); this.l = [0, 0, 0]; this.pa = [0, 0, 0]; this.pb = [0, 0, 0]; this.F = 0; this.k = 5e6; this.doux = 0; }
  prepare(dt) {
    const { A, B } = this, p = A.point(this.a, this.pa), q = B.point(this.b, this.pb); this.doux = Math.min(1, this.doux + dt / 1.5); this.r = [0, 1, 2].map(i => {
      const n = [AX, UP, AZ][i], C = clamp(q[i] - p[i], -.25, .25), K = A.K(p, n) + B.K(q, n), k = this.k * (.05 + .95 * this.doux), c = 1.6 * Math.sqrt(k / K), g = mou(k, c, dt); A.pousse(p, n, this.l[i]); B.pousse(q, n, -this.l[i]); return { n, g, b: dt * k * g * C, K: 1 / (K + g) };
    });
    /* les deux fourches retiennent le roulis : un couple autour de l'axe long du camion pris, limité par la charge */
    const a = A.R, b = B.R, f = this.ax ||= [0, 0, 0], u = [a[1], a[4], a[7]], v = [b[1], b[4], b[7]]; f[0] = b[2]; f[1] = b[5]; f[2] = b[8]; const C = (u[1] * v[2] - u[2] * v[1]) * f[0] + (u[2] * v[0] - u[0] * v[2]) * f[1] + (u[0] * v[1] - u[1] * v[0]) * f[2], Kr = tourne(A, f) + tourne(B, f), kr = (this.kr0 || 3.5e5) * this.doux + 1, cr = 1.2 * Math.sqrt(kr / Kr); this.gr = mou(kr, cr, dt); this.br = dt * kr * this.gr * C; this.Kr = 1 / (Kr + this.gr); this.mr = (this.bras || .517) * Math.max(0, -this.l[1]) + (this.sangle || 0) * dt; this.lr = clamp((this.lr || 0), -this.mr, this.mr); vrille(A, f, this.lr); vrille(B, f, -this.lr);
  }
  resous() { const { A, B, pa, pb, r, l } = this; for (let i = 0; i < 3; i++) { const o = r[i], d = (B.vit(pb, o.n) - A.vit(pa, o.n) + o.b - o.g * l[i]) * o.K; l[i] += d; A.pousse(pa, o.n, d); B.pousse(pb, o.n, -d); }
    const f = this.ax, w = (B.w[0] - A.w[0]) * f[0] + (B.w[1] - A.w[1]) * f[1] + (B.w[2] - A.w[2]) * f[2], n = clamp(this.lr + (w + this.br - this.gr * this.lr) * this.Kr, -this.mr, this.mr), d = n - this.lr; this.lr = n; if (d) { vrille(A, f, d); vrille(B, f, -d); } }
  apres(dt) { this.F += (-this.l[1] / dt - this.F) * .05; }
}

export class Simulation {
  constructor() { this.w = new RAPIER.World({ x: 0, y: -G, z: 0 }); this.w.timestep = PAS; this.corps = []; this.liens = []; this.plans = []; this.temps = 0; this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.meteo = 'sec'; this.reste = 0; }
  /* qui touche qui : 1 décor, 2 dépanneuse, 4 autres camions et blocs, 8 crochets, 16 piéton */
  groupes(n) { const [a, b] = { decor: [1, 0xffff], camion: [2, 1 | 2 | 4 | 16], charge: [4, 1 | 2 | 4 | 8 | 16], crochet: [8, 1 | 4], pieton: [16, 1 | 2 | 4] }[n]; return (a << 16) | b; }
  /* Le relief est lu dans sa fonction, plus sûre qu'un lancer de rayon ; le reste du décor passe par Rapier. */
  rayon(o, d, max) {
    this.ray.origin.x = o[0]; this.ray.origin.y = o[1]; this.ray.origin.z = o[2]; this.ray.dir.x = d.x; this.ray.dir.y = d.y; this.ray.dir.z = d.z; let r = null;
    const h = this.w.castRayAndGetNormal(this.ray, max, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, this.sol ? this.terrain : undefined); if (h) { const n = h.normal; if (n.y < 0) { n.x = -n.x; n.y = -n.y; n.z = -n.z; } r = { d: h.timeOfImpact, n, fixe: true }; }
    if (this.sol && d.y < -.05) { let t = (o[1] - this.sol(o[0], o[2])) / -d.y; for (let i = 0; i < 3; i++) t += (o[1] + d.y * t - this.sol(o[0] + d.x * t, o[2] + d.z * t)) / -d.y; if (t >= 0 && t <= max && !(r && r.d <= t)) { const x = o[0] + d.x * t, z = o[2] + d.z * t, a = this.sol(x + .3, z) - this.sol(x - .3, z), b = this.sol(x, z + .3) - this.sol(x, z - .3), l = 1 / Math.hypot(a / .6, 1, b / .6); r = { d: t, n: { x: -a / .6 * l, y: l, z: -b / .6 * l }, fixe: false }; } }
    return r;
  }
  matiere() { return { mu: .78, crr: .006, mou: false }; }
  pas(avant) {
    const dt = PAS, L = this.corps.filter(c => !c.hors); for (const c of L) { c.charge(dt); c.memo(); } avant?.(dt); for (const p of this.plans) p.calc();
    for (const c of L) if (!c.hors) c.prepare?.(dt); for (const l of this.liens) l.prepare(dt);
    for (let i = 0; i < 12; i++) { for (const l of this.liens) l.resous(); for (const c of L) if (!c.hors) c.resous?.(); }
    for (const c of L) if (!c.hors) { c.apres?.(dt); c.rend(); } for (const l of this.liens) l.apres?.(dt);
    this.w.step(); this.temps += dt;
  }
  /* pour l'image, puis retour aux vraies positions avant le calcul suivant */ montre() { const k = this.reste / PAS; for (const c of this.corps) if (!c.hors) c.entre(k); }
  exact() { for (const c of this.corps) if (c.lisse) c.charge(0); }
  avance(t, avant) { this.reste = Math.min(this.reste + t, 5 * PAS); while (this.reste >= PAS) { this.pas(avant); this.reste -= PAS; } }
}
