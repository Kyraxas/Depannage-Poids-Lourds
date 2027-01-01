// Dépannage Poids Lourds : les consommables en vrai. Une livraison arrive, on range à la main dans les racks.
import * as THREE from './three.module.min.js'; import { RAPIER } from './phys.js';
import { Atelier, texte, poser } from './modeles.js'; import { prop } from './props.js'; import { roueOu } from './changepneu.js'; import { modelePlie } from './reservoir.js'; import { HANGAR as H, hauteur } from './monde.js';
import { ARTICLES, IDS, etagere, palettes, LRACK } from './tarifs.js';
const PI = Math.PI, N = Math.sin, C = Math.cos, V3 = THREE.Vector3, M4 = THREE.Matrix4, cl = (v, a, b) => Math.max(a, Math.min(b, v));
/* les étagères d'un rack, et la taille de la zone de livraison */
export const NIV = [.20, 1.50], PAS_P = [1.26, 1.24], ZONE = { x: 2.55, z: 1.9 };
/* une caisse : le modèle, debout sur son étagère, devant vers +z */
const etiq = (G, t, w, h, x, y, z, c = '#fff', fond = '#b3171c') => poser(G, texte(t, w, h, { c, fond }), x, y, z, 0);
const MOD = {
  pneu: () => { const G = new THREE.Group(), r = roueOu(false, false); r.position.y = .536; G.add(r); return G; },
  sac: () => { const G = new THREE.Group(), r = modelePlie(); r.rotation.y = -PI / 2; G.add(r); return G; },
  pneuV: M => pp(M, 'pneuB', PI / 2, 1.1), jerrican: M => pp(M, 'jerricanB', PI / 2, .95), liquide: M => pp(M, 'bidon5B', PI / 2, 1.1),
  huile: M => { const G = pp(M, 'bidonB', PI / 2, 1.08); etiq(G, 'HUILE 20 L', .20, .065, 0, .15, .1455); return G; },
  frein: M => { const G = pp(M, 'cartonB', 0, .88); etiq(G, 'FREINS', .24, .085, 0, .17, .2275); return G; },
};
const pp = (M, id, a, s) => { const A = new Atelier(), G = new THREE.Group(); prop(A, id, 0, 0, 0, a, s); G.add(A.fin(M)); return G; };
/* couché sur une palette : [demi-épaisseur ou hauteur, pas en x, pas en z] */
const PAL = { pneu: [.315, 0, 0], pneuV: [.178, 0, 0], huile: [.345, .36, .40], frein: [.302, .40, 0], jerrican: [.48, .24, .42], liquide: [.335, .18, .32], sac: [1.14, 0, .44] };
const PALETTE = M => { const A = new Atelier(); for (const z of [-.44, 0, .44]) { A.b('boisC', 1.2, .022, .1, 0, .011, z, .003); for (const x of [-.53, 0, .53]) A.b('boisC', .14, .09, .1, x, .067, z, .004); } for (let i = 0; i < 5; i++) A.b('boisC', .13, .022, 1.0, -.53 + i * .265, .123, 0, .003); return A.fin(M); };
/* les places d'une palette chargée, dans son repère : des matrices */
function charge(p) {
  const [nx, nz] = ARTICLES[p.id].pal, [h, px, pz] = PAL[p.id], r = []; for (let i = 0; i < p.n; i++) { const e = Math.floor(i / (nx * nz)), q = i % (nx * nz), x = (q % nx - (nx - 1) / 2) * px, z = (Math.floor(q / nx) - (nz - 1) / 2) * pz, m = new M4(); /* un pneu se livre à plat */ if (p.id === 'pneu') m.makeRotationZ(PI / 2).setPosition(.536, .135 + .158 + e * h, z); else if (p.id === 'pneuV') m.makeRotationZ(PI / 2).setPosition(.327, .135 + .09 + e * h, z); else m.makeRotationY((i * 37 % 5 - 2) * .012).setPosition(x, .135 + e * h, z); r.push(m); } return r;
}
const places = l => palettes(l).slice(0, 12).map((p, i, L) => { const c = Math.min(4, L.length), k = i % 4, r = Math.floor(i / 4); return { ...p, x: (k - (c - 1) / 2) * PAS_P[0], z: (r - Math.floor((L.length - 1) / 4) / 2) * PAS_P[1] }; });

export class Stock {
  constructor({ scene, S, Dep }) {
    this.S = S; this.Dep = Dep; this.G = new THREE.Group(); scene.add(this.G); this.I = {}; this.cle = ''; this.l = []; this.murs = []; this.main = {}; const M = this.M = Dep.M; this.nb = {}; this.src = { palette: PALETTE(M) }; for (const id of IDS) this.src[id] = MOD[id](M);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 760; const g = c.getContext('2d'); g.strokeStyle = '#f2b705'; g.lineWidth = 22; g.setLineDash([74, 40]); g.strokeRect(14, 14, 996, 732); g.setLineDash([]); g.fillStyle = '#f2b705'; g.textAlign = 'center'; g.font = '700 92px Archivo, sans-serif'; g.fillText('LIVRAISON', 512, 722); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.sol = new THREE.Mesh(new THREE.PlaneGeometry(ZONE.x * 2, ZONE.z * 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.sol.rotation.x = -PI / 2; this.sol.receiveShadow = true; this.zG = new THREE.Group(); this.zG.add(this.sol); this.sol.position.y = .022; scene.add(this.zG);
  }
  /* la zone de livraison : dans l'entrepôt s'il y en a un, sinon au milieu du hangar */
  zone() { const q = this.Dep.un('entrepot'); if (!q) return { x: 0, z: -29.9, a: 0 }; const [x, z] = this.Dep.versO(q.o, -2.95, 1.9); return { x, z, a: q.o.a, q }; }
  racks() { return this.Dep.objets.filter(q => q.o.id === 'rack'); }
  /* dessine tout ce qui est rangé : une seule fournée par modèle */
  maj(st, corps) {
    const Z = this.zone(), R = this.racks(), k = JSON.stringify([st.z, st.r, Z.x, Z.z, Z.a, R.map(q => [q.o.n, q.o.x, q.o.z, q.o.a])]); if (k === this.cle) return; this.cle = k; const L = this.l = [], P = [], base = new M4(), m = new M4(); this.zG.position.set(Z.x, 0, Z.z); this.zG.rotation.y = Z.a;
    for (const c of this.murs) this.S.w.removeCollider(c, false); this.murs = []; base.makeRotationY(Z.a).setPosition(Z.x, 0, Z.z); for (const p of places(st.z)) { m.makeTranslation(p.x, 0, p.z).premultiply(base); P.push(m.clone()); const l = charge(p), h = (ARTICLES[p.id].pal[2] > 1 ? Math.ceil(p.n / (ARTICLES[p.id].pal[0] * ARTICLES[p.id].pal[1])) : 1) * PAL[p.id][0] / 2 + .07, [x, , z] = new V3(p.x, 0, p.z).applyMatrix4(base).toArray(); l.forEach((q, i) => L.push({ id: p.id, ou: 'z', lv: 0, m: q.premultiply(m), p: [x, Math.max(.3, h * 2 * (i + .5) / l.length), z] })); if (!corps.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .9)) this.murs.push(this.Dep.mur(.56, h, .48, x, h, z, Z.a)); }
    for (const q of R) { base.makeRotationY(q.o.a).setPosition(q.o.x, 0, q.o.z); (st.r[q.o.n] || []).forEach((l, lv) => { for (const e of etagere(l)) { const w = new M4().makeTranslation(e.x, NIV[lv], e.z).premultiply(base), c = new V3(0, .28, 0).applyMatrix4(w); L.push({ id: e.id, ou: q.o.n, lv, m: w, p: [c.x, c.y, c.z] }); } }); }
    const t = { palette: P }; for (const e of L) (t[e.id] ||= []).push(e.m); for (const id in this.src) this.pose(id, t[id] || []);
  }
  pose(id, l) {
    let I = this.I[id]; if (!I || I.max < l.length) { if (I) for (const o of I.l) o.removeFromParent(), o.dispose(); if (!l.length) return; I = this.I[id] = { max: Math.max(16, l.length * 2), l: [] }; const g = this.src[id]; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const q = new THREE.InstancedMesh(o.geometry, o.material, I.max); q.userData.m = o.matrixWorld.clone(); q.castShadow = !o.material.transparent; q.receiveShadow = true; this.G.add(q); I.l.push(q); }); }
    const m = new M4(); for (const o of I.l) { o.count = l.length; o.visible = l.length > 0; l.forEach((w, i) => o.setMatrixAt(i, m.multiplyMatrices(w, o.userData.m))); o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; if (l.length) o.computeBoundingSphere(); }
  }
  /* ce qu'on regarde, parmi ce qui est à portée de main */
  vise(o, d, p) { let r = null, b = .62; for (const e of this.l) { if (Math.hypot(e.p[0] - p[0], e.p[2] - p[2]) > 1.95) continue; const x = e.p[0] - o.x, y = e.p[1] - o.y, z = e.p[2] - o.z, t = x * d.x + y * d.y + z * d.z; if (t < .15 || t > 3.4) continue; const k = Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) + t * .02; if (k < b) { b = k; r = e; } } return r; }
  /* le rack devant soi, et l'étagère regardée */
  devant(o, d, p) { let r = null, b = 1.15; for (const q of this.racks()) { const c = C(q.o.a), s = N(q.o.a), x = p[0] - q.o.x, z = p[2] - q.o.z, u = x * c - z * s, v = x * s + z * c, l = Math.hypot(Math.max(0, Math.abs(u) - LRACK / 2), Math.max(0, Math.abs(v) - .55)), dx = d.x * c - d.z * s, dz = d.x * s + d.z * c; if (l > b || dz * v > .1 && Math.abs(v) > .55) continue; b = l; const t = Math.max(.3, Math.abs(v) - .2) / Math.max(.25, Math.abs(dz)), y = o.y + d.y * t; r = { q, lv: y > 1.34 ? 1 : 0, d: l, dx }; } return r; }
  dansZone(p, m = .7) { const Z = this.zone(), c = C(Z.a), s = N(Z.a), x = p[0] - Z.x, z = p[2] - Z.z; return Math.abs(x * c - z * s) < ZONE.x + m && Math.abs(x * s + z * c) < ZONE.z + m; }
  /* ce qu'on porte dans les bras */
  tient(id, p, yaw, oeil, m = this.main) { for (const k in m) m[k].visible = k === id; if (!id || !MOD[id]) return; const G = m[id] ||= (() => { const g = MOD[id](this.M); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.G.add(g); return g; })(), r = id === 'pneuV' ? .66 : .56; G.position.set(p[0] - N(yaw) * r, oeil - (id === 'pneuV' ? .98 : .82), p[2] - C(yaw) * r); G.rotation.set(0, yaw + (id === 'pneuV' ? 0 : PI), 0); }
}

/* ---------- Le livreur : un porteur recule dans l'entrée, le chauffeur amène les palettes au transpalette ---------- */
const ZV = 46.2, RAY = 11, XF = -15, QUAI = 19.5, ARR = 2.2, QUEUE = 4.66, LA = RAY * PI / 2, LB = 4 + LA + (ZV - RAY - QUAI), HY = 1.14;
/* en marche arrière : du bord de la route jusque dans l'entrée ; renvoie l'essieu arrière et le sens de marche */
const recule = s => { if (s < 4) return [XF + s, ZV, 1, 0]; s -= 4; if (s < LA) { const a = s / RAY; return [-RAY + RAY * N(a), ZV - RAY + RAY * C(a), C(a), -N(a)]; } return [0, ZV - RAY - (s - LA), 0, -1]; };
const TRANSP = M => { const A = new Atelier(), G = new THREE.Group(), T = new THREE.Group(), B = new Atelier(); for (const s of [-1, 1]) { A.b('jaune', .16, .05, 1.15, s * .19, .085, 0, .01); A.c('noir', .035, .1, 'x', s * .19, .038, -.45, 14); } A.b('jaune', .5, .3, .16, 0, .24, .66, .02); A.c('acier', .035, .34, 'y', 0, .34, .72, 14); for (const s of [-1, 1]) A.c('noir', .09, .05, 'x', s * .07, .09, .72, 18); B.c('noir', .018, 1.0, 'y', 0, .5, 0, 12); B.t('noir', [[-.12, 1.0, 0], [-.13, 1.13, 0], [.13, 1.13, 0], [.12, 1.0, 0], [-.12, 1.0, 0]], .016, 8, 30); T.add(B.fin(M)); T.position.set(0, .22, .74); T.rotation.x = .42; G.add(A.fin(M), T); return G; };
export class Livreur {
  constructor(j) { this.j = j; this.a = null; }
  vider() { const a = this.a; if (!a) return; this.a = null; a.v.G.removeFromParent(); for (const o of [a.h?.G, a.T, a.hay]) o?.removeFromParent(); this.j.S.w.removeRigidBody(a.rb); }
  depart(l) {
    this.vider(); const { scene, S, modele, M } = this.j, v = modele('porteur', 0x2c5d8f), a = this.a = { v, l: palettes(l), ph: 'route', x: 128, s: 0, vit: 12, att: 0, t: 0, tour: 0, y: PI / 2, cam: [0, 0, 0], ov: 0, hh: HY }; scene.add(v.G); v.G.visible = true;
    a.rb = S.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -40, 0)); S.w.createCollider(RAPIER.ColliderDesc.cuboid(1.2, 1.55, 4.3).setTranslation(0, 1.95, .35).setFriction(.4).setCollisionGroups(S.groupes('charge')), a.rb);
    const A = new Atelier(); A.b('galva', 2.3, .05, 2.05, 0, 0, 1.02, .01); A.b('chev', 2.3, .09, .03, 0, 0, 2.05, .006); a.hay = new THREE.Group(); a.hay.add(A.fin(M)); a.hay.position.set(0, HY, QUEUE); v.G.add(a.hay); this.pose(a, 0); a.rb.setTranslation({ x: a.p[0], y: a.p[1], z: a.p[2] }, true);
  }
  /* les cercles que le trafic évite */
  gene() { const a = this.a; if (!a) return []; return [-3.2, -.6, 2, 4.2].map(z => [a.p[0] + a.f[0] * -z, a.p[2] + a.f[1] * -z, 1.25, a.f[0] * a.vit, a.f[1] * a.vit]); }
  get corps() { const a = this.a; return a && a.ph !== 'route' && a.ph !== 'loin' ? [{ p: a.p, v: [a.f[0] * a.vit, 0, a.f[1] * a.vit], R: [0, 0, 0, 0, 1, 0, 0, 0, 0] }] : []; }
  pose(a, ds) {
    let e, h; if (a.ph === 'route' || a.ph === 'loin') { e = [a.x, ZV]; h = [-1, 0]; } else { const q = recule(a.s); e = q; h = [-q[2], -q[3]]; } a.f = h; const x = e[0] + h[0] * ARR, z = e[1] + h[1] * ARR; a.p = [x, hauteur(x, z), z]; a.y = Math.atan2(-h[0], -h[1]); const G = a.v.G; G.position.set(...a.p); G.rotation.set(0, a.y, 0); for (const r of a.v.roues || []) r.spin.rotation.x -= ds / .5; a.rb.setNextKinematicTranslation({ x, y: a.p[1], z }); a.rb.setNextKinematicRotation({ x: 0, y: N(a.y / 2), z: 0, w: C(a.y / 2) });
  }
  /* avance de dt vers le bout b ; sens : +1 ou -1 le long du tracé. Renvoie vrai si arrivé */
  roule(a, dt, reste, vmax, acc, obs, arriere) {
    const q = arriere ? QUEUE : 4.4, dx = a.f[0] * (arriere ? -1 : 1), dz = a.f[1] * (arriere ? -1 : 1), L = arriere ? 4 : 7 + a.vit * a.vit / 5; let lib = 99; for (const o of obs) { const x = o[0] - a.p[0], z = o[1] - a.p[2], t = x * dx + z * dz - q, k = Math.abs(x * dz - z * dx); if (t > -1 && t < L && k < o[2] + 1.15) lib = Math.min(lib, t - o[2] - 1.2); } const v = Math.min(vmax, Math.sqrt(2 * 1.5 * Math.max(0, reste)) + .12, lib < 99 ? Math.sqrt(2 * 3 * Math.max(0, lib)) : 99); a.vit += cl(v - a.vit, -5 * dt, acc * dt); if (lib < .3) a.vit = 0; a.att = a.vit < .05 ? a.att + dt : 0; return Math.min(reste, a.vit * dt);
  }
  maj(dt, obs, t) {
    const a = this.a; if (!a || !dt) return; const { j } = this; a.t += dt; let ds = 0; if (a.att > 14 && !a.dit && a.ph !== 'loin') { a.dit = true; j.dire('Le livreur est bloqué : dégage l\'entrée du dépôt.', 4, 'non'); j.son('klaxon', a.p); }
    if (a.att > 50 && a.ph !== 'loin') { j.livre(a.l.splice(0), true); a.att = 0; if (a.ph === 'route') return this.vider(); a.ph = 'part'; }
    if (a.ph === 'route') { ds = this.roule(a, dt, a.x - XF, 13, 1.6, obs); a.x -= ds; if (a.x - XF < .03 && (a.pause = (a.pause || 0) + dt) > .9) { a.ph = 'recule'; a.s = 0; a.vit = 0; } }
    else if (a.ph === 'recule') { const d = this.roule(a, dt, LB - a.s, 2.5, 1, obs, true); a.s += d; ds = -d; if ((a.bip = (a.bip || 0) - dt) < 0) { a.bip = .9; j.son('bip', a.p); } if (LB - a.s < .03) { a.ph = 'hayon'; a.t = 0; a.vit = 0; a.h = null; } }
    else if (a.ph === 'part') { a.ov = Math.max(0, a.ov - dt / 1.6); a.hh = Math.min(HY, a.hh + dt * .6); if (a.ov <= 0 && a.hh >= HY) { const d = this.roule(a, dt, 99, a.s > LB - 14 ? 3 : 4.5, 1.1, obs); a.s -= d; ds = d; if (a.s <= 0) { a.ph = 'loin'; a.x = XF; } } }
    else if (a.ph === 'loin') { ds = this.roule(a, dt, 999, 14, 1.4, obs); a.x -= ds; if (a.x < -150 || a.att > 60) return this.vider(); }
    else this.manut(a, dt, t);
    this.pose(a, ds); a.hay.rotation.x = -PI / 2 * (1 - a.ov); a.hay.position.y = a.ov < 1 ? HY : a.hh; for (const k of ['clignG', 'clignD']) { const m = a.v.M?.[k]; if (m) m.emissiveIntensity = a.ph !== 'route' && a.ph !== 'loin' && t % .9 < .45 ? 5 : 0; }
  }
  /* le hayon descend avec la palette, le chauffeur la pousse jusqu'à la zone, puis il revient la chercher */
  manut(a, dt, t) {
    const { j } = this, zq = QUAI - (QUEUE - ARR), J0 = [0, zq - 1.5], L = 1.32; if (!a.h) { a.h = j.homme(); j.scene.add(a.h.G); a.T = TRANSP(j.M); j.scene.add(a.T); a.J = [...J0]; a.H = [0, zq - .18]; a.ya = PI; a.pal = []; a.etat = 'ouvre'; a.v0 = 0; a.h.G.visible = a.T.visible = false; }
    const sol = () => a.etat === 'ouvre' ? HY : a.etat === 'descend' || a.etat === 'monte' ? a.hh : 0, suit = (A, B) => { const x = A[0] - B[0], z = A[1] - B[1], d = Math.hypot(x, z) || 1; A[0] = B[0] + x / d * L; A[1] = B[1] + z / d * L; }, va = (A, ch, v) => { let r = v * dt; while (r > 0 && a.i < ch.length) { const q = ch[a.i], x = q[0] - A[0], z = q[1] - A[1], d = Math.hypot(x, z); if (d <= r) { A[0] = q[0]; A[1] = q[1]; r -= d; a.i++; } else { A[0] += x / d * r; A[1] += z / d * r; r = 0; } } return a.i >= ch.length; }; let marche = 0;
    const charger_ = () => { a.pal = a.l.splice(0, a.l.length > 2 ? Math.ceil(a.l.length / 2) : 1); if (a.tour++ >= 1) a.pal.push(...a.l.splice(0)); this.fardeau(a, a.pal[0]); };
    if (a.etat === 'ouvre') { a.ov = Math.min(1, a.ov + dt / 1.8); if (a.ov >= 1) { charger_(); a.h.G.visible = a.T.visible = true; a.etat = 'descend'; j.son('hayon', a.p); } }
    else if (a.etat === 'descend') { a.hh = Math.max(.04, a.hh - dt * .42); if (a.hh <= .04) { a.etat = 'pousse'; a.i = 0; const Z = j.zone(), n = j.stock().z.concat(a.pal.flatMap(p => Array(p.n).fill(p.id))), q = places(n).find(p => p.id === a.pal[0].id) || { x: 0, z: 0 }, c = C(Z.a), s = N(Z.a), bout = [Z.x + q.x * c + q.z * s, Z.z - q.x * s + q.z * c]; a.ch = [...this.chemin([0, zq - 3.2], bout, Z, j.obs()), bout]; } }
    else if (a.etat === 'pousse') { marche = 2.1; const f = va(a.J, a.ch, marche); suit(a.H, a.J); if (f) { j.livre(a.pal, false); this.fardeau(a, null); a.pal = []; a.i = 0; a.ch = [...a.ch.slice(0, -1).reverse(), [J0[0], J0[1] + L]]; a.etat = 'revient'; j.son('pose', [a.J[0], 0, a.J[1]]); } }
    else if (a.etat === 'revient') { marche = 2.5; const f = va(a.H, a.ch, marche); suit(a.J, a.H); if (f) { a.J = [...J0]; a.etat = 'monte'; j.son('hayon', a.p); } }
    else if (a.etat === 'monte') { a.hh = Math.min(HY, a.hh + dt * .5); if (a.hh >= HY) { if (a.l.length) { charger_(); a.etat = 'descend'; } else { a.h.G.visible = a.T.visible = false; a.ph = 'part'; a.vit = 0; j.fini?.(); return; } } }
    const pousse = a.etat !== 'revient', dx = a.J[0] - a.H[0], dz = a.J[1] - a.H[1], but = pousse ? Math.atan2(-dx, -dz) : (q => q ? Math.atan2(a.H[0] - q[0], a.H[1] - q[1]) : a.ya)(a.ch[a.i]); let e = but - a.ya; e = Math.atan2(N(e), C(e)); a.ya += cl(e, -6 * dt, 6 * dt); const y = sol(); a.h.G.position.set(a.H[0], y + (y ? 0 : hauteur(a.H[0], a.H[1])), a.H[1]); a.h.G.rotation.y = a.ya; a.h.maj(marche, t, 0, 0); a.T.position.set(a.J[0], y, a.J[1]); a.T.rotation.y = Math.atan2(-dx, -dz);
  }
  fardeau(a, p) { a.fard?.removeFromParent(); a.fard = null; if (!p) return; const G = a.fard = new THREE.Group(), { src } = this.j.stockVue(); G.add(src.palette.clone()); for (const m of charge(p)) { const o = src[p.id].clone(); o.applyMatrix4(m); G.add(o); } G.position.y = .05; G.rotation.y = PI / 2; a.T.add(G); }
  /* un chemin qui contourne camions et bâtiments : au plus un détour avant la porte */
  chemin(A, B, Z, obs) {
    const D = this.j.Dep, q = Z.q, c = C(Z.a), s = N(Z.a), dv = (x, z) => q ? [q.o.x + x * c + z * s, q.o.z - x * s + z * c] : [x, z]; /* la porte */ let P; if (q) { P = [dv(-2.95, 7.6), dv(-2.95, 4.9)]; } else { const k = D.portes.find(p => p.c === 'h-1')?.but ? -1 : D.portes.find(p => p.c === 'h1')?.but ? 1 : -1; P = [[k * 3.1, H.z1 + 2.4], [k * 3.1, H.z1 - 1.6]]; this.j.ouvre('h' + k); } if (q) this.j.ouvre('o' + q.o.n);
    const libre = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .8); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (D.objets.some(o => o !== q && !['rack', 'bascule'].includes(o.o.id) && D.dans(o, x, z, .8)) || q && D.dans(q, x, z, .6) && Math.hypot(x - P[0][0], z - P[0][1]) > 1.5 || x > H.x0 - .8 && x < H.x1 + .8 && z < H.z1 + .6 || obs.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + .7)) return false; } return l; };
    let best = [], m = libre(A, P[0]) || 1e9; for (let x = -36; x <= 92; x += 4) for (let z = 12; z >= -36; z -= 4) { if (Math.abs(x) > m) continue; const u = libre(A, [x, z]), v = u && u < m && libre([x, z], P[0]); if (v && u + v < m) { m = u + v; best = [[x, z]]; } } return [A, ...best, ...P];
  }
}
