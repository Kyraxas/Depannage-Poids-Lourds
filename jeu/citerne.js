// Dépannage Poids Lourds : le camion-citerne. Sa cuve, son niveau, la pompe et la bâche souple posée au bord de la route.
import * as THREE from './three.module.min.js';
import { Atelier, std, salir, texte, poser } from './modeles.js';
import { hauteur, distRoute } from './monde.js';
const PI = Math.PI, V3 = THREE.Vector3, lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* la cuve : centre, demi-largeur, demi-hauteur, avant et arrière */
export const CUVE = { y: 1.99, a: 1.215, b: .765, z0: -1.56, z1: 4.36 }, TEMPS = 45;
/* pleine ou vide : masse, centre de gravité, inerties */
const PLEIN = [17800, 1.55, .447, 8.6e4, 8.4e4, 1.7e4], VIDE = [9400, 1.25, -.35, 5.6e4, 5.5e4, 1.05e4];
const pese = (v, n) => { const q = PLEIN.map((x, i) => VIDE[i] + (x - VIDE[i]) * n); v.masse(q[0], [0, q[1], q[2]], q.slice(3)); };
/* le niveau suit l'état : plein, pompe branchée, puis vide. Renvoie vrai à la dernière goutte */
export function coule(v, dt) {
  const n = v.niveau ?? 1; let k = v.vide ? Math.max(0, n - dt * 2) : v.pompe ? Math.max(0, n - dt / TEMPS) : 1; if (k !== n) { v.niveau = k; if (k === 0 || k === 1 || Math.abs(k - (v.pese_ ?? 1)) > .01) { v.pese_ = k; pese(v, k); } } else v.niveau = k; return !k && !v.vide;
}

/* section de la cuve, un peu plus carrée qu'une ellipse ; d : surépaisseur */
const sec = (u, d = 0, k = 1) => { const c = Math.cos(u), s = Math.sin(u), e = 2 / 2.5; return [Math.sign(c) * Math.abs(c) ** e * (CUVE.a * k + d), CUVE.y + Math.sign(s) * Math.abs(s) ** e * (CUVE.b * k + d)]; };
/* une surface le long de z : profil [[z, échelle, surépaisseur]...] */
function peau(pr, n = 72) {
  const p = [], uv = [], ix = [], m = n + 1; pr.forEach(([z, k, d = 0], j) => { for (let i = 0; i <= n; i++) { const [x, y] = sec(i / n * 2 * PI + 1e-4, d, k); p.push(x, y, z); uv.push(i / n * 5, z); if (j && i < n) { const a = (j - 1) * m + i, b = a + 1, c = a + m, e = c + 1; ix.push(a, b, c, b, e, c); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const q = g.attributes.normal, w = g.attributes.position; /* la couture, et l'endroit */
  for (let j = 0; j < pr.length; j++) { const a = j * m, b = a + n, x = q.getX(a) + q.getX(b), y = q.getY(a) + q.getY(b), z = q.getZ(a) + q.getZ(b), l = Math.hypot(x, y, z) || 1; q.setXYZ(a, x / l, y / l, z / l); q.setXYZ(b, x / l, y / l, z / l); }
  const o = (pr.length >> 1) * m + 3; if (q.getX(o) * w.getX(o) + q.getY(o) * (w.getY(o) - CUVE.y) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.setIndex(ix); for (let i = 0; i < q.count; i++) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i)); } return g;
}
const anneau = (z, l, d) => peau([[z - l / 2, 1, 0], [z - l / 2 + .006, 1, d], [z, 1, d], [z + l / 2 - .006, 1, d], [z + l / 2, 1, 0]]);
/* l'élingue passée autour de la cuve */
export const sangleCuve = z => { const g = anneau(z, .15, .022); g.setAttribute('haut', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(2), 1)); return g; };

/* tout ce qui se pose sur le châssis, en mètres dans le repère du camion */
export function carrosse(A, G, M, couleur, fin) {
  Object.assign(M, { cuve: salir(std(0xe4e7e9, .20, .92), .22), orangeD: std(0xff6a00, .5), rougeD: std(0xc4161c, .5) }); const { a, b, y, z0, z1 } = CUVE, N = 'chassis', L = z1 - z0, h = y + b;
  /* la cuve et ses deux fonds bombés */
  const bout = []; for (let i = 0; i <= 9; i++) { const t = i / 9 * PI / 2; bout.push([1 - Math.cos(t), Math.sin(t)]); } const av = bout.map(([u, k]) => [z0 + u * .24, Math.max(.001, k ** .55)]), ar = [...bout].reverse().map(([u, k]) => [z1 - u * .24, Math.max(.001, k ** .55)]);
  A.geo('cuve', peau([...av, [z0 + 1.2, 1], [0, 1], [1.4, 1], [2.8, 1], [z1 - 1.2, 1], ...ar])); for (const z of [z0 + .26, z0 + 1.62, 1.40, z1 - 1.62, z1 - .26]) A.geo('alu', anneau(z, .07, .012)); A.geo('caisse', anneau(z0 + .94, 1.04, .004)); for (const z of [z0 + .40, z0 + 1.48]) A.geo('alu', anneau(z, .03, .008));
  /* berceaux boulonnés au châssis */
  for (const s of [-1, 1]) A.b(N, .08, .10, 5.7, s * .42, .97, (z0 + z1) / 2, .008); for (const z of [-1.15, .25, 1.65, 3.05, 4.0]) { A.p(N, [[z - .05, 1.0], [z + .05, 1.0], [z + .05, 1.30], [z - .05, 1.30]], 1.36, 0, .004, 1); for (const s of [-1, 1]) { A.b(N, .05, .24, .22, s * .60, 1.14, z, .006, 0, 0, s * .5); for (const q of [-.06, .06]) A.c('galva', .014, .014, 'x', s * .468, .97, z + q, 6); } }
  /* la passerelle, ses rebords qui protègent les couvercles, les trous d'homme */
  A.b('larmes', .74, .018, 5.3, 0, h + .035, 1.40, .004); for (const s of [-1, 1]) { A.p('alu', [[z0 + .30, h - .05], [z0 + .46, h + .20], [z1 - .46, h + .20], [z1 - .30, h - .05]], .035, s * .47, .010, 2); A.c('alu', .017, 5.0, 'z', s * .47, h + .215, 1.40, 12); for (let i = 0; i < 9; i++) A.b('alu', .05, .20, .03, s * .445, h + .08, z0 + .62 + i * .59, .004); }
  for (const s of [-1, 1]) A.b('alu', .96, .17, .03, 0, h + .09, s < 0 ? z0 + .44 : z1 - .44, .008); for (const z of [-.55, .72, 2.06, 3.32]) { A.c('alu', .255, .07, 'y', 0, h + .070, z, 36); A.c('inox', .235, .028, 'y', 0, h + .118, z, 36); A.c('noir', .060, .05, 'y', .08, h + .150, z + .06, 20); A.b('galva', .05, .035, .30, -.06, h + .140, z, .006); for (let k = 0; k < 6; k++) { const t = k / 6 * 2 * PI; A.c('galva', .016, .05, 'y', Math.cos(t) * .245, h + .125, z + Math.sin(t) * .245, 8); } A.c('inox', .035, .10, 'y', -.28, h + .10, z + .30, 14); }
  A.t('inox', [[-.34, h + .07, -.9], [-.34, h + .07, 1.0], [-.34, h + .07, 3.6]], .022, 8, 30);
  /* l'échelle, derrière à droite */
  for (const s of [-1, 1]) A.t('alu', [[.72 + s * .19, .78, z1 + .13], [.72 + s * .19, 1.9, z1 + .15], [.72 + s * .19, h + .02, z1 + .10], [.72 + s * .19, h + .16, z1 - .10], [.72 + s * .19, h + .14, z1 - .34]], .019, 10, 40); for (let i = 0; i < 7; i++) { A.c('alu', .014, .38, 'x', .72, .92 + i * .275, z1 + .145, 12); } for (const q of [1.15, 2.2]) for (const s of [-1, 1]) A.b(N, .03, .03, .16, .72 + s * .19, q, z1 + .06, .004);
  /* l'armoire des vannes à droite, les tubes à flexibles, les ailes */
  A.b('alu', .44, .56, 1.15, .98, .93, .62, .025); A.b('noir', .012, .44, .98, 1.204, .94, .62, .004); for (let i = 0; i < 9; i++) A.b('alu', .010, .030, .97, 1.210, .755 + i * .046, .62, .003); A.c('chrome', .014, .30, 'z', 1.235, .735, .62, 12); A.b('alu', .44, .56, .90, -.98, .93, .52, .025); A.b('noir', .010, .42, .74, -1.204, .94, .52, .012); A.b('inox', .014, .06, .10, -1.212, .95, .82, .006);
  for (const [x, yy] of [[1.02, 1.290], [-1.02, 1.290]]) { A.c('alu', .070, 3.3, 'z', x, yy - .06, 2.55, 24); A.c('noir', .074, .05, 'z', x, yy - .06, 4.21, 24); for (const z of [1.2, 2.5, 3.8]) A.b(N, .06, .12, .04, x * .97, yy - .01, z, .006); }
  for (const s of [-1, 1]) { const zr = 2.2, r = .615, f = (t, u) => [s * (.66 + u * .58), .507 + Math.sin(t) * (r + .02 * Math.sin(u * PI)), zr + Math.cos(t) * r]; A.n('plast', f, -.12, PI + .12, 0, 1, 30, 4, 0, [s * .95, .5, zr]); A.n('plast', (t, u) => { const q = f(t, u); return [q[0], .507 + (q[1] - .507) * .975, zr + (q[2] - zr) * .975]; }, -.12, PI + .12, 0, 1, 30, 4, 0, [s * .95, 9, zr]); for (const t of [.25, PI - .25]) A.b(N, .50, .04, .04, s * .70, .507 + Math.sin(t) * .60, zr + Math.cos(t) * .60, .006); A.b('gomme', .56, .36, .014, s * .95, .36, zr + .64, .006); }
  /* la sortie : une vanne rouge, un raccord à cames, tout en bas derrière */
  A.c('inox', .065, .62, 'z', -.46, 1.16, z1 - .10, 24); A.c('inox', .085, .05, 'z', -.46, 1.16, z1 + .21, 24); A.c('fer_', .075, .07, 'z', -.46, 1.16, z1 + .26, 24); A.b('rougeD', .03, .20, .03, -.46, 1.28, z1 + .10, .008); A.c('rougeD', .05, .05, 'y', -.46, 1.23, z1 + .10, 16); M.fer_ ||= M.galva;
  /* panneaux orange du transport de matières dangereuses, losanges, extincteurs */
  const dm = (x, yy, z, ry) => { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.BoxGeometry(.42, .30, .008), [0, 0, 0, 0, 0, 0].map((_, i) => i === 4 ? std(0xffffff, .45, 0, { map: panneau() }) : M.noir)); g.add(q); g.position.set(x, yy, z); g.rotation.y = ry; G.add(g); }; dm(-.02, 1.16, z1 + .13, 0); const lo = (x, yy, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), std(0xffffff, .45, 0, { map: losange(), transparent: true, alphaTest: .4 })); q.position.set(x, yy, z); q.rotation.y = ry; G.add(q); }; lo(0, 1.80, z1 + .012, 0); for (const s of [-1, 1]) { const [x, yy] = sec(s > 0 ? -.10 : PI + .10, .014); lo(x, yy, 3.55, s * PI / 2); A.c('rougeD', .085, .44, 'y', s * .98, 1.05, -1.42, 22); A.c('noir', .03, .07, 'y', s * .98, 1.30, -1.42, 12); A.b('noir', .20, .03, .05, s * .98, 1.05, -1.52, .005); }
  const nom = ['CARBURANTS DU CAUSSE', 'GAZOLE DES HAUTS', 'FIOUL DES MONTS', 'CITERNES MORELLE'][Math.abs(couleur || 0) % 4]; for (const s of [-1, 1]) { const m = texte(nom, 3.5, .52, { c: '#1d2226' }), g = m.geometry; g.dispose(); m.geometry = new THREE.PlaneGeometry(3.5, .52, 1, 10); const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i); let u = 0, e = 9; for (let k = -40; k <= 40; k++) { const t = k * .02, q = sec(s > 0 ? t : PI - t, .006); if (Math.abs(q[1] - CUVE.y - v - .05) < e) { e = Math.abs(q[1] - CUVE.y - v - .05); u = q[0]; } } P.setZ(i, s * u); P.setY(i, v + .05); } m.geometry.computeVertexNormals(); m.position.set(0, CUVE.y, 1.55); m.rotation.y = s * PI / 2; G.add(m); }
}
let pa_ = null, lo_ = null; const feuille = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const panneau = () => pa_ ||= feuille(420, 300, g => { g.fillStyle = '#111'; g.fillRect(0, 0, 420, 300); g.fillStyle = '#ff7300'; g.fillRect(12, 12, 396, 126); g.fillRect(12, 162, 396, 126); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px Condense, Arial'; g.fillText('30', 210, 82); g.fillText('1202', 210, 232); });
const losange = () => lo_ ||= feuille(256, 256, g => { g.translate(128, 128); g.rotate(PI / 4); g.fillStyle = '#d3181f'; g.fillRect(-86, -86, 172, 172); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(-77, -77, 154, 154); g.rotate(-PI / 4); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -74); g.bezierCurveTo(10, -40, 42, -28, 30, 6); g.bezierCurveTo(26, 20, 12, 24, 0, 24); g.bezierCurveTo(-16, 24, -32, 14, -30, -8); g.bezierCurveTo(-28, -22, -16, -24, -14, -40); g.bezierCurveTo(-6, -34, -6, -28, -4, -22); g.bezierCurveTo(6, -36, 6, -54, 0, -74); g.fill(); g.fillRect(-30, 30, 60, 5); g.font = '700 48px Condense, Arial'; g.textAlign = 'center'; g.fillText('3', 0, 82); });

/* ---------- Le dépotage : une motopompe rouge, deux flexibles, une bâche jaune qui se gonfle ---------- */
let MB = null; const mats = () => MB ||= { jaune: salir(std(0xe7b416, .62), .35), coutures: std(0x9c7608, .7), rouge: salir(std(0xb81a1a, .35, .1), .4), noir: std(0x17191b, .55, .2), gris: salir(std(0x7d8388, .4, .7), .5), tuyau: std(0x1f2326, .6), fil: std(0x9aa0a4, .4, .6) };
export class Depotage {
  constructor(scene) { this.scene = scene; this.l = new Map(); }
  /* la sortie de cuve, dans le monde */
  sortie(v) { return v.point([-.46, 1.16, CUVE.z1 + .30]); }
  monte(v) {
    const M = mats(), G = new THREE.Group(), q = this.sortie(v), f = [v.R[2], v.R[8]], n = Math.hypot(...f) || 1, ar = [f[0] / n, f[1] / n], c = [[ar[1], -ar[0]], [-ar[1], ar[0]]].map(d => ({ d, e: Math.abs(distRoute(q[0] + d[0] * 5, q[2] + d[1] * 5)) })).sort((a, b) => b.e - a.e)[0].d;
    const sol = (a, b) => { const x = q[0] + ar[0] * a + c[0] * b, z = q[2] + ar[1] * a + c[1] * b; return new V3(x, hauteur(x, z), z); };
    /* la bâche : posée à l'écart, côté accotement */
    const B = sol(1.2, 7.6), cap = Math.atan2(ar[0], ar[1]); const geo = new THREE.BufferGeometry(), nx = 36, nz = 44, p = [], ix = [], uv = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { p.push(0, 0, 0); uv.push(i / nx, j / nz); if (i < nx && j < nz) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } } geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.setAttribute('haut', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3).fill(.3), 1));
    const b = new THREE.Mesh(geo, M.jaune); b.castShadow = b.receiveShadow = true; b.position.copy(B); b.rotation.y = cap; G.add(b); const co = Math.cos(cap), si = Math.sin(cap), pente = (x, z) => hauteur(B.x + x * co + z * si, B.z - x * si + z * co) - B.y;
    const gonfle = k => { const P = geo.attributes.position, W = 1.55, D = 2.1; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, w = j / nz * 2 - 1, r = (1 - Math.abs(u) ** 5) * (1 - Math.abs(w) ** 6), h = Math.max(0, r) ** .5 * (.03 + .80 * k ** .8) * (1 - .10 * (u * u + w * w)) + .012 * Math.sin(u * 23 + w * 9) * (1 - k) * r, x = u * W * (1 - .05 * k * Math.abs(w) ** 4), z = w * D * (1 - .05 * k * Math.abs(u) ** 4); P.setXYZ(j * (nx + 1) + i, x, pente(x, z) + .015 + h, z); } P.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); }; gonfle(0);
    /* la motopompe sur son cadre à deux roues */
    const A = new Atelier(), Q = sol(1.3, 2.9); for (const s of [-1, 1]) { A.t('noir', [[s * .26, .06, -.40], [s * .26, .06, .40], [s * .26, .30, .46], [s * .26, .62, .40], [s * .26, .66, 0], [s * .26, .62, -.40], [s * .26, .30, -.46], [s * .26, .06, -.40]], .017, 10, 60); A.c('noir', .12, .05, 'x', s * .32, .12, .30, 24); A.c('gris', .06, .055, 'x', s * .32, .12, .30, 18); } for (const z of [-.38, .38]) for (const y of [.07, .62]) A.c('noir', .015, .52, 'x', 0, y, z, 12);
    A.b('rouge', .34, .26, .34, 0, .28, -.15, .03); A.b('noir', .30, .10, .28, 0, .47, -.15, .03); A.c('rouge', .13, .10, 'z', 0, .30, .06, 30); A.c('gris', .15, .16, 'z', 0, .30, .22, 34); A.c('gris', .05, .16, 'x', .14, .30, .24, 20); A.c('gris', .05, .14, 'y', 0, .48, .22, 20); A.c('noir', .065, .03, 'x', .23, .30, .24, 20); A.c('noir', .065, .03, 'y', 0, .55, .22, 20); A.c('gris', .045, .20, 'x', -.16, .42, -.22, 18); A.b('noir', .03, .09, .18, -.20, .30, -.15, .01); const pompe = A.fin(M, { h: .3 }); pompe.position.copy(Q); pompe.rotation.y = cap; G.add(pompe);
    /* flexibles : de la vanne à la pompe, de la pompe à la bâche */
    const C2 = Math.cos(cap), S2 = Math.sin(cap), lo = (x, y, z) => new V3(Q.x + x * C2 + z * S2, Q.y + y, Q.z - x * S2 + z * C2), e = lo(.28, .30, .24), r = lo(0, .62, .22), m = new V3(...q).lerp(Q, .5); m.y = hauteur(m.x, m.z) + .07; const k0 = new V3(...v.point([-.46, 1.16, CUVE.z1 + .55])); k0.y = Math.max(k0.y - .12, hauteur(k0.x, k0.z) + .08);
    const sens = (B.x - Q.x) * C2 - (B.z - Q.z) * S2 > 0 ? 1 : -1, bord = new V3(B.x + co * -sens * 1.5, B.y + .12, B.z - si * -sens * 1.5), T = (l, s) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, false, 'catmullrom', .5), 60, s, 12), h = new THREE.Mesh(g, M.tuyau); h.castShadow = h.receiveShadow = true; G.add(h); const pts = new THREE.CatmullRomCurve3(l, false, 'catmullrom', .5); for (let i = 1; i < 90; i++) { const t = pts.getPointAt(i / 90), o = new THREE.Mesh(ANN ||= new THREE.TorusGeometry(1, .07, 5, 14), M.noir); o.scale.setScalar(s * 1.03); o.position.copy(t); o.lookAt(t.clone().add(pts.getTangentAt(i / 90))); G.add(o); } };
    const w = m.clone().add(new V3(ar[0] * .5, 0, ar[1] * .5)); w.y = hauteur(w.x, w.z) + .07; T([new V3(...q), k0, w, e.clone().add(new V3(C2 * .35, -.16, -S2 * .35)), e], .055); const s1 = lo(sens * .5, .5, .5), s2 = Q.clone().lerp(bord, .6); s2.y = hauteur(s2.x, s2.z) + .07; T([r, s1, s2, bord.clone().add(new V3(co * -sens * .4, -.03, -si * -sens * .4)), bord], .055);
    this.scene.add(G); return { G, gonfle, pompe, k: 0, Q };
  }
  /* chaque image ; renvoie la pompe qui tourne la plus proche de p, pour le bruit */
  maj(l, t, p) {
    let d = 1e9; for (const v of l) { if (v.type !== 'citerne') continue; let e = this.l.get(v); if (!v.pompe && !v.vide) { if (e) { this.scene.remove(e.G); this.l.delete(v); } continue; } if (!e) { if (!v.pompe) continue; e = this.monte(v); this.l.set(v, e); } const k = 1 - (v.niveau ?? 1); if (Math.abs(k - e.k) > .004) { e.k = k; e.gonfle(k); } if (v.pompe && !v.vide) { e.pompe.position.y = e.Q.y + .004 * Math.sin(t * 90); d = Math.min(d, Math.hypot(e.Q.x - p[0], e.Q.z - p[2])); } }
    for (const [v, e] of this.l) if (!l.includes(v)) { this.scene.remove(e.G); this.l.delete(v); } return d;
  }
}
let ANN = null;
