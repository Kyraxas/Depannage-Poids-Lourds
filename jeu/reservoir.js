// Dépannage Poids Lourds : le réservoir pliable. Un cadre galvanisé qui se déplie, une poche en toile enduite qui se remplit, quatre chaînes pour la grue.
import * as THREE from './three.module.min.js';
import { RAPIER, Corps } from './phys.js';
import { Atelier, std, salir, toile, texte, poser } from './modeles.js';
import { panneauADR, losange } from './citerne.js';
const PI = Math.PI, V3 = THREE.Vector3, lim = (x, a, b) => Math.max(a, Math.min(b, x));
/* demi-largeur, hauteur, demi-longueur ; poids à vide, et du gazole quand il est plein */
export const SAC = { x: 1.10, h: 1.26, z: 1.70, vide: 350, plein: 6800, litres: 8000 };
const I = m => [m * ((2 * SAC.z) ** 2 + SAC.h ** 2) / 12, m * ((2 * SAC.z) ** 2 + (2 * SAC.x) ** 2) / 12, m * ((2 * SAC.x) ** 2 + SAC.h ** 2) / 12];
export class Reservoir extends Corps {
  constructor(S, pos, q) {
    const rb = S.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...pos).setRotation(q || { x: 0, y: 0, z: 0, w: 1 }).setCanSleep(false).setAngularDamping(.25).setAdditionalSolverIterations(4)), m = SAC.vide;
    S.w.createCollider(RAPIER.ColliderDesc.cuboid(SAC.x, SAC.h / 2, SAC.z).setTranslation(0, SAC.h / 2, 0).setDensity(0).setFriction(.7).setRestitution(0).setCollisionGroups(S.groupes('charge')), rb);
    super(S, rb, m, [0, .5, 0], I(m)); this.sac = true; this.nom = 'Réservoir pliable'; this.niveau = 0; this.deplie = false; this.anim = 0;
    this.ancres = [{ nom: 'chaînes du réservoir', p: [0, SAC.h + 1.30, 0] }]; /* quatre coins, comme des roues : pour savoir s'il est bien posé sur un plateau, et pour le sangler */ this.coins = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ x: a * (SAC.x - .08), y: 0, z: b * (SAC.z - .10), R: 0 })); rb.setEnabled(false);
  }
  pese(n) { this.niveau = n; if (Math.abs(n - (this.n_ ?? -1)) < .01 && n !== 1 && n !== 0) return; this.n_ = n; const m = SAC.vide + SAC.plein * n; this.masse(m, [0, .5 * (1 - n) + .56 * n, 0], I(m)); }
  /* dans le fourgon, il n'existe pas ; déplié, il pèse */
  etale(p, a) { this.deplie = true; this.rb.setEnabled(true); if (p) { this.rb.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); this.rb.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, true); } this.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); this.charge(0); }
  range_() { this.deplie = false; this.anim = 0; this.pese(0); this.rb.setEnabled(false); this.rb.setTranslation({ x: 0, y: -50, z: 0 }, true); this.charge(0); }
  /* son état en un nombre, pour la sauvegarde et les autres joueurs */
  code() { return (this.deplie ? 1 : 0) | Math.round(this.niveau * 100) << 1; }
  lit(n) { const d = !!(n & 1); if (d !== this.deplie) { if (d) { this.etale(); this.anim = 1; } else this.range_(); } const k = (n >> 1 & 127) / 100; if (Math.abs(k - this.niveau) > .011) this.pese(k); }
  debout() { return this.R[4]; }
}
/* où brancher le tuyau, sur le réservoir */
export const VANNE = [-.42, .34, SAC.z + .16];

let M = null; const mats = () => M ||= {
  galva: salir(std(0xb4bbbf, .42, .8), .5), noir: std(0x17191b, .6, .2), fer: salir(std(0x8b9196, .4, .8), .5), rouge: std(0xc4161c, .45), bleu: std(0x1c5aa8, .45), sangle: std(0x1b1d1f, .85), jauneS: std(0xe9ac08, .8), chaine: std(0xb9a13a, .35, .75),
  toile: salir(std(0xffffff, .62, 0, { side: THREE.DoubleSide, map: toile(256, 256, (g, w) => { g.fillStyle = '#e2ab12'; g.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 3) { g.fillStyle = y % 6 ? 'rgba(130,86,0,.10)' : 'rgba(255,232,140,.12)'; g.fillRect(0, y, w, 1); g.fillRect(y, 0, 1, w); } }) }), .35),
};
const tube = (A, m, a, b, r = .03) => A.b(m, Math.max(r * 2, Math.abs(b[0] - a[0])), Math.max(r * 2, Math.abs(b[1] - a[1])), Math.max(r * 2, Math.abs(b[2] - a[2])), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, .008);
/* la poche : parois accrochées au cadre du haut, couvercle qui suit le liquide */
function poche() {
  const nu = 88, P = [], U = [], ix = [], R = [['p', 0], ['p', .12], ['p', .3], ['p', .5], ['p', .7], ['p', .88], ['p', 1], ['c', .97], ['c', .90], ['c', .78], ['c', .60], ['c', .38], ['c', .16], ['c', .001]], g = new THREE.BufferGeometry(), w = nu + 1;
  for (let j = 0; j < R.length; j++) for (let i = 0; i <= nu; i++) { P.push(0, 0, 0); U.push(i / nu * 11, j < 7 ? R[j][1] * 1.2 : 1.2 + (1 - R[j][1]) * 1.2); if (j && i < nu) { const a = (j - 1) * w + i; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('haut', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(.6), 1)); g.setIndex(ix); const pos = g.attributes.position, ax = SAC.x - .075, az = SAC.z - .075, e = .34, y0 = .15, y1 = SAC.h - .05;
  const rond = (c, k) => Math.sign(c) * Math.abs(c) ** k;
  return { g, forme(n, hou = 0) { for (let j = 0; j < R.length; j++) { const [t, k] = R[j]; for (let i = 0; i <= nu; i++) { const a = i / nu * 2 * PI, c = rond(Math.cos(a), e), s = rond(Math.sin(a), e); let x, y, z;
    if (t === 'p') { y = y0 + (y1 - y0) * k; const pl = (1 - n) * (.022 * Math.sin(i * 1.9 + k * 3) + .014 * Math.sin(i * 4.3 - k * 7)) * Math.sin(k * PI), q = Math.min(1, Math.max(0, n * 1.08 - k * .96) * 3.2), v = .058 * q * Math.sin(Math.min(1, k * 1.05) * PI) * (.55 + .45 * Math.abs(Math.sin(a * 2 + .4))); x = c * (ax + pl + v); z = s * (az + pl + v); }
    else { const f = 1 - k ** 5, cr = (1 - n) * (y1 - y0 - .05); x = c * ax * k; z = s * az * k; y = y1 - cr * f + .05 * n * (1 - k * k) + (1 - n) * .018 * Math.sin(i * .8 + k * 9) * (k > .1 ? 1 : 0) + hou * .006 * Math.sin(i * .35 + k * 6 + hou * 9); }
    pos.setXYZ(j * w + i, x, y, z); } } pos.needsUpdate = true; g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < R.length; j++) { const a = j * w, b = a + nu, v = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...v) || 1; N.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } g.computeBoundingSphere(); } };
}
/* ---------- Déplié ---------- */
export function modeleReservoir() {
  const M = mats(), G = new THREE.Group(), bas = new THREE.Group(), haut = new THREE.Group(), { x, h, z } = SAC; G.add(bas, haut);
  { const A = new Atelier(); for (const s of [-1, 1]) { tube(A, 'galva', [s * (x - .03), .11, -z], [s * (x - .03), .11, z], .035); tube(A, 'galva', [-x, .11, s * (z - .03)], [x, .11, s * (z - .03)], .035); for (const q of [-.62, .62]) A.b('noir', .18, .09, 2 * z - .04, s * .001 + q, .045, 0, .01); } for (let i = 0; i < 9; i++) A.b('fer', 2 * x - .1, .018, .16, 0, .125, -z + .24 + i * (2 * z - .48) / 8, .004); for (const s of [-1, 1]) for (const q of [-1, 1]) { A.b('galva', .12, .012, .12, s * (x - .06), .006, q * (z - .06), .003); A.c('fer', .018, .14, 'x', s * (x - .03), .165, q * (z - .03), 12); }
    /* la vanne, son coude et son bouchon */ const [vx, vy] = VANNE; A.c('fer', .055, .22, 'z', vx, vy, z + .03, 24); A.c('fer', .085, .025, 'z', vx, vy, z - .02, 24); A.c('fer', .075, .05, 'z', vx, vy, z + .125, 26); A.b('rouge', .022, .15, .022, vx, vy + .10, z + .04, .006); A.c('rouge', .035, .04, 'y', vx, vy + .05, z + .04, 14); for (const s of [-1, 1]) A.b('fer', .012, .05, .03, vx + s * .085, vy, z + .115, .004); bas.add(A.fin(M)); }
  { const A = new Atelier(); for (const s of [-1, 1]) { tube(A, 'galva', [s * (x - .03), h - .03, -z], [s * (x - .03), h - .03, z], .028); tube(A, 'galva', [-x, h - .03, s * (z - .03)], [x, h - .03, s * (z - .03)], .028); for (const q of [-1, -.34, .34, 1]) { tube(A, 'galva', [s * (x - .03), .14, q * (z - .03)], [s * (x - .03), h - .03, q * (z - .03)], .026); A.c('noir', .022, .07, 'x', s * (x - .03), h * .52, q * (z - .03), 12); } for (const q of [-.36, .36]) tube(A, 'galva', [q, .14, s * (z - .03)], [q, h - .03, s * (z - .03)], .024);
      for (const y of [.42, .74, 1.02]) { A.b('sangle', .005, .05, 2 * z - .10, s * (x - .006), y, 0, .001); A.b('sangle', 2 * x - .10, .05, .005, 0, y, s * (z - .006), .001); }
      for (const q of [-1, 1]) { A.geo('fer', new THREE.TorusGeometry(.045, .013, 10, 22), s * (x - .05), h + .035, q * (z - .05), 0, PI / 4 * s * q, 0); } } haut.add(A.fin(M)); }
  const T = poche(), po = new THREE.Mesh(T.g, M.toile); po.castShadow = po.receiveShadow = true; haut.add(po); T.forme(0);
  /* ce qui flotte sur le couvercle : trou d'homme, évent */ const cap = new THREE.Group(); { const A = new Atelier(); A.c('noir', .20, .03, 'y', 0, .01, 0, 36); A.c('fer', .17, .03, 'y', 0, .032, 0, 36); for (let i = 0; i < 8; i++) A.c('fer', .012, .05, 'y', Math.cos(i * PI / 4) * .145, .045, Math.sin(i * PI / 4) * .145, 8); A.c('bleu', .035, .09, 'y', .34, .04, .2, 16); cap.add(A.fin(M)); } haut.add(cap);
  for (const s of [-1, 1]) { poser(haut, texte('RÉSERVOIR PLIABLE 8 000 L', 1.9, .20, { c: '#17191b' }), s * (x + .012), .60, 0, s * PI / 2); const p = new THREE.Mesh(new THREE.BoxGeometry(.40, .28, .008), [0, 0, 0, 0, 0, 0].map((_, i) => i === 4 ? std(0xffffff, .45, 0, { map: panneauADR() }) : M.noir)); p.position.set(.52, .62, s * (z + .008)); p.rotation.y = s > 0 ? 0 : PI; haut.add(p); const l = new THREE.Mesh(new THREE.PlaneGeometry(.30, .30), std(0xffffff, .45, 0, { map: losange(), transparent: true, alphaTest: .4 })); l.position.set(0, .88, s * (z + .006)); l.rotation.y = s > 0 ? 0 : PI; haut.add(l); }
  /* chaînes : tendues vers l'anneau quand la grue le tient, posées dessus sinon */
  const anneau = new THREE.Group(), tendu = new THREE.Group(), pose = new THREE.Group(); G.add(tendu); haut.add(pose);
  const maille = (g, a, b, courbe = 0) => { const A_ = new V3(...a), B = new V3(...b), L = A_.distanceTo(B), n = Math.round(L / .062), geo = new THREE.TorusGeometry(.026, .0075, 6, 12); geo.scale(.72, 1.25, 1); const I_ = new THREE.InstancedMesh(geo, M.chaine, n), d = B.clone().sub(A_).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d), q1 = new THREE.Quaternion(), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = A_.clone().lerp(B, t); p.y -= courbe * Math.sin(t * PI); q1.setFromAxisAngle(d, i % 2 ? PI / 2 : 0).multiply(Q); I_.setMatrixAt(i, m.compose(p, q1, new V3(1, 1, 1))); } I_.castShadow = true; I_.computeBoundingSphere(); g.add(I_); };
  { const A = new Atelier(); A.geo('fer', new THREE.TorusGeometry(.085, .017, 12, 30), 0, 0, 0, 0, PI / 2, 0); anneau.add(A.fin(M)); const top = h + 1.30 - .085; anneau.position.y = top; tendu.add(anneau); for (const s of [-1, 1]) for (const q of [-1, 1]) { maille(tendu, [s * (x - .05), h + .05, q * (z - .05)], [s * .03, top - .06, q * .03]); maille(pose, [s * (x - .05), h + .06, q * (z - .05)], [s * .05, h + .035, q * .08], .02); } const b = anneau.clone(); b.position.set(0, h + .03, 0); b.rotation.z = PI / 2 - .1; pose.add(b); }
  /* deux sangles à cliquet quand il est arrimé sur un plateau */
  const arr = new THREE.Group(); { const A = new Atelier(); for (const q of [-.95, .95]) { A.t('jauneS', [[-1.235, .02, q], [-1.13, h * .55, q], [-x - .004, h + .004, q], [-x * .5, h + .012, q], [x * .5, h + .012, q], [x + .004, h + .004, q], [1.13, h * .55, q], [1.235, .02, q]], .012, 6, 60); for (const s of [-1, 1]) { A.b('fer', .03, .06, .07, s * 1.235, .03, q, .006); } A.b('fer', .05, .15, .075, 1.165, .52, q, .008, 0, 0, .12); A.b('noir', .03, .16, .07, 1.20, .60, q, .01, 0, 0, -.2); } arr.add(A.fin(M)); arr.scale.y = 1; } G.add(arr);
  let n_ = -1, a_ = -1; return { G, tendu, maj(v, dt, t, pris) {
    G.visible = v.deplie; if (!v.deplie) { a_ = -1; return; } v.anim = Math.min(1, v.anim + dt / 2.6); const e = v.anim, k = lim(e * 2, 0, 1), y = lim(e * 2 - 1, 0, 1), s = y * y * (3 - 2 * y); if (e !== a_) { a_ = e; bas.scale.set(.5 + .5 * k, 1, .52 + .48 * k); haut.scale.set(.5 + .5 * k, Math.max(.10, s), .52 + .48 * k); haut.visible = true; }
    const b = v.coule ? 1 + Math.sin(t * 9) * .5 : 0; if (Math.abs(v.niveau - n_) > .004 || b) { n_ = v.niveau; T.forme(n_, b); const cy = (h - .05) - (1 - n_) * (h - .05 - .15 - .05) + .05 * n_; cap.position.y = cy; } tendu.visible = !!pris; pose.visible = !pris; arr.visible = !!v.arrime;
  } };
}
/* ---------- Plié : le paquet qu'on roule, et qui voyage dans le fourgon ---------- */
export function modelePlie() {
  const M = mats(), A = new Atelier(), G = new THREE.Group(); for (const e of [-1, 1]) { tube(A, 'galva', [e * .15, .12, -.84], [e * .15, .12, .84], .03); tube(A, 'galva', [e * .15, 1.06, -.84], [e * .15, 1.06, .84], .03); for (const q of [-.84, -.28, .28, .84]) tube(A, 'galva', [e * .15, .12, q], [e * .15, 1.06, q], .026); } for (const q of [-.84, .84]) for (const y of [.12, 1.06]) tube(A, 'galva', [-.15, y, q], [.15, y, q], .026);
  for (let i = 0; i < 5; i++) A.b('toile', .20, .165, 1.56 - (i % 2) * .06, (i % 2 ? .008 : -.008), .24 + i * .175, 0, .075); for (const q of [-.45, .45]) { for (const e of [-1, 1]) A.b('sangle', .006, .98, .05, e * .186, .60, q, .002); A.b('sangle', .37, .006, .05, 0, 1.095, q, .002); A.b('fer', .012, .06, .07, .192, .78, q, .004); } for (const q of [-.62, .62]) for (const e of [-1, 1]) { A.c('noir', .085, .035, 'x', e * .125, .085, q, 26); A.c('fer', .035, .04, 'x', e * .125, .085, q, 16); } A.t('noir', [[-.15, 1.06, .84], [-.15, 1.13, .95], [.15, 1.13, .95], [.15, 1.06, .84]], .016, 8, 30); G.add(A.fin(M));
  for (const s of [-1, 1]) { const p = texte('RÉSERVOIR PLIABLE', .95, .13, { c: '#17191b' }); poser(G, p, s * .118, .62, 0, s * PI / 2); } return G;
}
/* le gabarit au sol, avant de déplier */
export function modeleGabarit() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x35d06a, transparent: true, opacity: .26, depthWrite: false }), l = new THREE.LineBasicMaterial({ color: 0x35d06a }), b = new THREE.BoxGeometry(SAC.x * 2, SAC.h, SAC.z * 2); b.translate(0, SAC.h / 2, 0); g.add(new THREE.Mesh(b, m), new THREE.LineSegments(new THREE.EdgesGeometry(b), l)); return { G: g, ok(o) { const c = o ? 0x35d06a : 0xe0322a; m.color.set(c); l.color.set(c); } }; }
