// Dépannage Poids Lourds : le camion-citerne. Sa cuve, ses vannes, et son poids qui suit le niveau.
import * as THREE from './three.module.min.js';
import { Atelier, std, salir, texte, poser } from './modeles.js';
const PI = Math.PI;
/* la cuve : centre, demi-largeur, demi-hauteur, avant et arrière */
export const CUVE = { y: 1.99, a: 1.215, b: .765, z0: -1.56, z1: 4.36 }, TEMPS = 45;
/* pleine ou vide : masse, centre de gravité, inerties */
const PLEIN = [16200, 1.517, .359, 8.6e4, 8.4e4, 1.7e4], VIDE = [9400, 1.25, -.35, 5.6e4, 5.5e4, 1.05e4];
const pese = (v, n) => { const q = PLEIN.map((x, i) => VIDE[i] + (x - VIDE[i]) * n); v.masse(q[0], [0, q[1], q[2]], q.slice(3)); };
/* le niveau descend quand la pompe tourne, et reste là si on l'arrête. Renvoie vrai à la dernière goutte */
export function coule(v, dt, tourne) {
  const n = v.niveau ?? 1, k = v.vide ? Math.max(0, n - dt * 2) : tourne ? Math.max(0, n - dt / TEMPS) : n; v.niveau = k; if (Math.abs(k - (v.pese_ ?? 1)) > .01 || (k === 0 || k === 1) && v.pese_ !== k) { v.pese_ = k; pese(v, k); } return !k && !v.vide;
}
/* la vanne de sortie, dans le monde */
export const sortie = v => v.point([-.46, 1.16, CUVE.z1 + .30]);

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
  const dm = (x, yy, z, ry) => { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.BoxGeometry(.42, .30, .008), [0, 0, 0, 0, 0, 0].map((_, i) => i === 4 ? std(0xffffff, .45, 0, { map: panneauADR() }) : M.noir)); g.add(q); g.position.set(x, yy, z); g.rotation.y = ry; G.add(g); }; dm(-.02, 1.16, z1 + .13, 0); const lo = (x, yy, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), std(0xffffff, .45, 0, { map: losange(), transparent: true, alphaTest: .4 })); q.position.set(x, yy, z); q.rotation.y = ry; G.add(q); }; lo(0, 1.80, z1 + .012, 0); for (const s of [-1, 1]) { const [x, yy] = sec(s > 0 ? -.10 : PI + .10, .014); lo(x, yy, 3.55, s * PI / 2); A.c('rougeD', .085, .44, 'y', s * .98, 1.05, -1.42, 22); A.c('noir', .03, .07, 'y', s * .98, 1.30, -1.42, 12); A.b('noir', .20, .03, .05, s * .98, 1.05, -1.52, .005); }
  const nom = ['CARBURANTS DU CAUSSE', 'GAZOLE DES HAUTS', 'FIOUL DES MONTS', 'CITERNES MORELLE'][Math.abs(couleur || 0) % 4]; for (const s of [-1, 1]) { const m = texte(nom, 3.5, .52, { c: '#1d2226' }), g = m.geometry; g.dispose(); m.geometry = new THREE.PlaneGeometry(3.5, .52, 1, 10); const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i); let u = 0, e = 9; for (let k = -40; k <= 40; k++) { const t = k * .02, q = sec(s > 0 ? t : PI - t, .006); if (Math.abs(q[1] - CUVE.y - v - .05) < e) { e = Math.abs(q[1] - CUVE.y - v - .05); u = q[0]; } } P.setZ(i, s * u); P.setY(i, v + .05); } m.geometry.computeVertexNormals(); m.position.set(0, CUVE.y, 1.55); m.rotation.y = s * PI / 2; G.add(m); }
}
let pa_ = null, lo_ = null; const feuille = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const panneauADR = () => pa_ ||= feuille(420, 300, g => { g.fillStyle = '#111'; g.fillRect(0, 0, 420, 300); g.fillStyle = '#ff7300'; g.fillRect(12, 12, 396, 126); g.fillRect(12, 162, 396, 126); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px Condense, Arial'; g.fillText('30', 210, 82); g.fillText('1202', 210, 232); });
export const losange = () => lo_ ||= feuille(256, 256, g => { g.translate(128, 128); g.rotate(PI / 4); g.fillStyle = '#d3181f'; g.fillRect(-86, -86, 172, 172); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(-77, -77, 154, 154); g.rotate(-PI / 4); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -74); g.bezierCurveTo(10, -40, 42, -28, 30, 6); g.bezierCurveTo(26, 20, 12, 24, 0, 24); g.bezierCurveTo(-16, 24, -32, 14, -30, -8); g.bezierCurveTo(-28, -22, -16, -24, -14, -40); g.bezierCurveTo(-6, -34, -6, -28, -4, -22); g.bezierCurveTo(6, -36, 6, -54, 0, -74); g.fill(); g.fillRect(-30, 30, 60, 5); g.font = '700 48px Condense, Arial'; g.textAlign = 'center'; g.fillText('3', 0, 82); });
