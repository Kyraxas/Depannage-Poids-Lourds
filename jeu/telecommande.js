// Dépannage Poids Lourds : les télécommandes. Chaque équipement a la sienne, d'après les vraies : boîtier à deux manches pour la grue rotative,
// boîtier à manettes en ligne pour les flèches fixes et la grue auxiliaire, boîtier à interrupteurs, boîtiers à touches pour les plateaux.
import * as THREE from './three.module.min.js';
import { clamp, DEG, G as GR } from './phys.js';
import { Atelier, std } from './modeles.js';
import { octets } from './matieres.js';
const PI = Math.PI, fr = (x, n = 1) => x.toFixed(n).replace('.', ',');
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f?.(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g, t }; };
const tour = (p, n = 32) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), n);
export const GANT = {}; const FA = new THREE.Vector3(.56, .12, .82).normalize(), FB = new THREE.Vector3(.513, .415, .75).normalize();
export async function lireGant(f) {
  const j = JSON.parse(new TextDecoder().decode(await octets(f + '.json'))), b = await octets(f + '.bin'), [p, n, c, i] = j.o, P = new Float32Array(b, p, j.n * 3), N = new Int8Array(b, n, j.n * 4), C = new Float32Array(j.n * 3), q = new Uint8Array(b, c, j.n * 4), I = new Uint32Array(b, i, j.k), uv = new Float32Array(j.n * 2);
  for (let k = 0; k < j.n; k++) { for (let a = 0; a < 3; a++) C[k * 3 + a] = (q[k * 4 + a] / 255) ** 2; uv[k * 2] = (P[k * 3] * .68 + P[k * 3 + 2] * .73) * 26; uv[k * 2 + 1] = (P[k * 3] * .73 - P[k * 3 + 2] * .68 + P[k * 3 + 1] * .8) * 26; }
  const faire = s => { const g = new THREE.BufferGeometry(), x = new Float32Array(P), m = new Int8Array(N), t = new Uint32Array(I); if (s < 0) { for (let k = 0; k < j.n; k++) { x[k * 3] *= -1; m[k * 4] *= -1; } for (let k = 0; k < j.k; k += 3) { const a = t[k]; t[k] = t[k + 1]; t[k + 1] = a; } } g.setAttribute('position', new THREE.BufferAttribute(x, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(t, 1)); return g; };
  return { d: faire(1), g: faire(-1) };
}
export async function chargerGants() {
  const [a, b, c] = await Promise.all(['gant', 'gant_palette', 'gant_boitier'].map(lireGant)); Object.assign(GANT, a, { pal: b, boi: c });
  // maille du tissu
  const t = toile(256, 256, (g, w) => { const d = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = Math.sin(x / w * 64 * PI) * Math.sin(y / w * 64 * PI + (x >> 3 & 1) * PI) * .5 + .5, v = 60 + a * 130 + Math.random() * 60, k = (y * w + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); }).t; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  GANT.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, bumpMap: t, bumpScale: .55 });
}
/* les matières, communes à tous les boîtiers */
let M0 = null; const MT = () => M0 ||= { rouge: new THREE.MeshPhysicalMaterial({ color: 0xc4140f, roughness: .42, clearcoat: .35, clearcoatRoughness: .35 }), noir: std(0x101113, .5), soufflet: std(0x0b0b0c, .82), caout: std(0x1b1c1e, .7), chrome: std(0xe4e6e8, .16, 1), stop: new THREE.MeshPhysicalMaterial({ color: 0xc81812, roughness: .3, clearcoat: .8 }), blanc: std(0xf2f2ee, .4), jaune: std(0xf0b400, .45), led: std(0x5a0a08, .3, 0, { emissive: 0xff2010, emissiveIntensity: 1.6 }), vert: std(0x0d5a2a, .35, 0, { emissive: 0x18c050, emissiveIntensity: .25 }), manche: std(0xc9d400, .82), plast: std(0x17191c, .55), gris: std(0x9aa0a4, .5), orange: std(0xe2560c, .45), bleu: std(0x1a4f9c, .45), coqueJ: new THREE.MeshPhysicalMaterial({ color: 0xf0b400, roughness: .42, clearcoat: .3, clearcoatRoughness: .4 }), coqueN: std(0x1c1f22, .48), coqueG: std(0x8d9498, .5), coqueO: new THREE.MeshPhysicalMaterial({ color: 0xd9480a, roughness: .42, clearcoat: .3 }), coqueB: new THREE.MeshPhysicalMaterial({ color: 0x174a94, roughness: .42, clearcoat: .3 }), coqueR: std(0x7d1212, .45), eteint: std(0x2a2d2b, .35), lV: std(0x0d5a2a, .3, 0, { emissive: 0x20e060, emissiveIntensity: 1.1 }), lJ: std(0x6a4a00, .3, 0, { emissive: 0xffb010, emissiveIntensity: 1.2 }), lR: std(0x5a0a08, .3, 0, { emissive: 0xff2010, emissiveIntensity: 1.8 }) };
/* les mains gantées. pommeau : pouce et index sur un manche ; manette : sur une manette plate ; boitier : doigts dessous, pouce sur les touches */
const PRISES = { pommeau: ['g', 'd', FA, [.186, .051, .088]], manette: ['g', 'd', FA, [.186, .051, .088], 'pal'], boitier: ['g', 'd', FB, [.117, .013, .077], 'boi'] };
function lesMains(G, prise, manche) {
  const [a, b, F, W, k] = PRISES[prise], E = k ? GANT[k] : GANT, M = MT(); return [-1, 1].map(s => { const g = new THREE.Group(), h = new THREE.Mesh(s < 0 ? E[a] : E[b], GANT.m); h.castShadow = h.receiveShadow = true; g.add(h); G.add(g); if (!manche) return g; const L = .34, pr = []; for (let k = 0; k <= 40; k++) { const t = k / 40; pr.push([(.0335 + .014 * Math.min(1, t * L / .05) + .03 * t * L) * (1 + .035 * Math.sin(t * L * 210) * Math.exp(-t * L * 7)) - (k ? 0 : .006), t * L]); } const T = new Atelier(); T.geo('manche', tour(pr, 26)); const v = T.fin(M); v.position.set(s * (W[0] + F.x * .028), W[1] + F.y * .028, W[2] + F.z * .028); v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(s * F.x, F.y, F.z)); v.scale.x = 1.08; g.add(v); return g; });
}
/* les mains nues d'un client, autour de son constat */
export const mainsCivil = G => lesMains(G, 'boitier', false);
/* l'écran : charge, capacité, limiteur */
function ecran(M, L, H) {
  const ec = toile(512, 300), G = new THREE.Group(), B = new Atelier(), k = L / .178; B.b('noir', L, H, .02, 0, 0, 0, .006); B.b('noir', .1 * k, .03, .03, 0, -.055 * k, -.004, .006); G.add(B.fin(M)); const v = new THREE.Mesh(new THREE.PlaneGeometry(.148 * k, .0867 * k), new THREE.MeshBasicMaterial({ map: ec.t, toneMapped: false, color: 0xd0d0d0 })); v.position.set(0, .002, .0106); G.add(v); let der = 1;
  const dessin = (d, p) => { const g = ec.g, w = 512, h = 300; g.fillStyle = '#04070c'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.fillStyle = '#9fb0bd'; for (let i = 0; i < 4; i++) g.fillRect(14 + i * 8, 30 - i * 5, 5, 6 + i * 5); g.font = '600 24px Condense'; g.textAlign = 'center'; g.fillStyle = d.pdf ? '#ffb020' : '#6a747c'; g.fillText(d.pdf ? 'PRISE DE FORCE' : 'PDF COUPÉE', w / 2, 25); g.strokeStyle = '#9fb0bd'; g.lineWidth = 2; g.strokeRect(452, 14, 42, 20); g.fillStyle = '#29d060'; g.fillRect(455, 17, 32, 14); g.fillStyle = '#9fb0bd'; g.fillRect(494, 20, 4, 8);
    const bg = d.bras && p === 3, lig = bg ? [['CHARGE', fr(d.crochets[1].cable.T / GR / 1000) + ' t'], ['CAPACITÉ', fr(d.capBras()) + ' t'], ['RAYON', fr(d.portee()) + ' m'], ['BRAS', Math.round(d.bras.el / DEG) + '°  ' + Math.round(d.bras.pl / DEG) + '°']] : d.plateau && p === 1 ? [['CHARGE', fr(d.charge_ || 0) + ' t'], ['TREUIL', fr(d.crochets[0].cable.T / GR / 1000) + ' t'], ...d.infos().slice(0, 2).map(([n, x, k, u]) => [n.toUpperCase(), x === null ? 'RANGÉ' : fr(x, k) + ' ' + u])] : p === 2 ? d.pieds.map((q, i) => [(d.pieds.length > 2 ? ['AVANT GAUCHE', 'AVANT DROIT', 'ARRIÈRE GAUCHE', 'ARRIÈRE DROIT'] : d.bras ? ['PIED GAUCHE', 'PIED DROIT'] : ['BÊCHE GAUCHE', 'BÊCHE DROITE'])[i], fr(q.kg / 1000) + ' t', q.kg > 800]) : p === 3 ? [['PANIER', d.rotule ? 'VERROUILLÉ' : 'LIBRE', !!d.rotule], ['CHARGE', fr(Math.max(0, d.rotule ? d.rotule.F / GR / 1000 : 0)) + ' t'], ['HAUTEUR', fr(Math.max(0, d.garde || 0), 2) + ' m'], ['ANGLE', Math.round(d.pan.phi / DEG) + '°']] : [['CHARGE', fr(d.charge_ || 0) + ' t'], ['CAPACITÉ', fr(d.cap || 0) + ' t'], ['RAYON', fr(d.rayonGrue()) + ' m'], ['FLÈCHE', fr(d.longueur) + ' m  ' + Math.round(d.g.el / DEG) + '°']];
    lig.forEach(([a, b, ok], i) => { const y = 48 + i * 47; g.fillStyle = i % 2 ? '#0c2a6e' : '#0f3488'; g.fillRect(10, y, 236, 43); g.fillStyle = ok ? '#0d6b34' : i % 2 ? '#7a1414' : '#8f1919'; if (ok === undefined) g.fillStyle = i % 2 ? '#14191f' : '#1b2129'; g.fillRect(250, y, 252, 43); g.fillStyle = '#fff'; g.font = '600 27px Condense'; g.textAlign = 'left'; g.fillText(a, 22, y + 23); g.textAlign = 'right'; g.font = '700 33px Condense'; g.fillText(b, 490, y + 23); });
    const q = clamp((bg ? d.pctB : d.pct) || 0, 0, 1.2); g.fillStyle = '#1b2129'; g.fillRect(10, 246, 492, 42); g.fillStyle = q > 1 ? '#ff3020' : q > .85 ? '#ffb020' : '#22b455'; g.fillRect(10, 246, 492 * Math.min(1, q), 42); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 30px Condense'; g.fillText('LIMITEUR  ' + Math.round(q * 100) + ' %', w / 2, 268); ec.t.needsUpdate = true; };
  return { G, maj(d, p, dt) { der += dt; if (d && der > .1) { der = 0; dessin(d, p); } } };
}
/* deux manches : la grue rotative. mains : avec les manches du blouson, pour la vue à la première personne */
function manches(mains, spec) {
  const M = MT(), G = new THREE.Group(), A = new Atelier();
  // façade imprimée
  const f = toile(1024, 640, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#e9ebeb'); l.addColorStop(.5, '#d4d7d8'); l.addColorStop(1, '#e4e6e6'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalAlpha = .05; g.fillStyle = '#000'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); g.globalAlpha = 1; g.strokeStyle = '#3c4144'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#16191b'; g.textAlign = 'center'; g.font = '600 27px Condense'; for (const [t, x, y] of [['ROTATION', 205, 372], ['LEVAGE', 205, 62], ['TÉLESCOPE', 819, 372], ['TREUIL', 819, 62], ['TREUIL 1', 100, 612], ['TREUIL 2', 215, 612], ['MOTEUR', 690, 612], ['PHARES', 805, 612], ['VITESSE', 920, 612], ['PDF', 455, 170], ['CALAGE', 570, 170], ['ARRÊT D\'URGENCE', 512, 372]]) g.fillText(t, x, y); g.lineWidth = 5; g.strokeStyle = '#16191b'; const fl = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.moveTo(4, -8); g.lineTo(13, 0); g.lineTo(4, 8); g.stroke(); g.restore(); }; for (const x of [205, 819]) { fl(x - 122, 215, PI); fl(x + 122, 215, 0); } });
  const M_ = { ...M, facade: std(0xffffff, .38, .35, { map: f.t }) };
  A.b('rouge', .31, .085, .2, 0, -.046, 0, .03); A.b('rouge', .25, .05, .15, 0, -.098, 0, .022); A.b('noir', .285, .006, .178, 0, -.0035, 0, .012);
  { const p = new THREE.PlaneGeometry(.274, .168); A.geo('facade', p, 0, .0008, 0, -PI / 2); for (const x of [-.13, .13]) for (const z of [-.077, .077]) A.c('chrome', .0035, .003, 'y', x, .0015, z, 10); }
  // les deux grandes poignées, avec leurs creux pour les doigts
  for (const s of [-1, 1]) { A.t('rouge', [[s * .1, -.035, -.078], [s * .145, -.012, -.092], [s * .185, .008, -.098], [s * .222, .014, -.07], [s * .232, .012, 0], [s * .222, .008, .07], [s * .185, .0, .098], [s * .145, -.018, .092], [s * .1, -.04, .078]], .0145, 14, 60); for (let i = 0; i < 4; i++) A.geo('rouge', new THREE.SphereGeometry(.0155, 14, 10), s * .2375, .012, -.045 + i * .03); }
  for (const s of [-1, 1]) A.b('caout', .05, .012, .05, s * .08, -.126, .0, .004);
  // embases carrées des manettes
  for (const s of [-1, 1]) { A.b('noir', .078, .014, .078, s * .083, .007, -.026, .005); for (const x of [-1, 1]) for (const z of [-1, 1]) A.c('chrome', .003, .003, 'y', s * .083 + x * .032, .015, -.026 + z * .032, 8); }
  // arrêt d'urgence
  A.c('jaune', .034, .004, 'y', 0, .003, .036, 36); A.c('noir', .018, .02, 'y', 0, .012, .036, 24); A.geo('stop', tour([[0, .0], [.024, .0], [.0275, .004], [.0278, .012], [.025, .019], [.018, .0225], [0, .0235]], 40), 0, .018, .036); for (let i = 0; i < 3; i++) A.geo('blanc', new THREE.TorusGeometry(.0165, .0014, 5, 14, 1.35), 0, .0412, .036, -PI / 2, 0, i * 2.094);
  // interrupteurs à levier, voyants, clé
  const inter = (x, z, s = 1) => { A.c('chrome', .0085, .004, 'y', x, .003, z, 6); A.c('chrome', .0058, .008, 'y', x, .008, z, 14); A.t('chrome', [[x, .01, z], [x, .02, z - .003 * s], [x, .031, z - .009 * s]], .0026, 8, 8); A.geo('chrome', new THREE.SphereGeometry(.0042, 12, 8), x, .032, z - .0095 * s); };
  for (const x of [-.110, -.079, .048, .079, .110]) inter(x, .062, x < 0 ? 1 : -1); for (const x of [-.0155, .0155]) inter(x, -.022); for (const [x, z, m] of [[-.035, -.044, 'led'], [-.035, -.030, 'led'], [-.035, -.016, 'led'], [.035, -.016, 'led'], [.028, .062, 'led'], [.035, -.044, 'vert']]) { A.c('chrome', .0045, .003, 'y', x, .0025, z, 12); A.geo(m, new THREE.SphereGeometry(.0032, 10, 6), x, .004, z); } A.c('chrome', .009, .006, 'y', -.0155, .004, -.056, 18); A.c('noir', .007, .008, 'y', -.0155, .005, -.056, 14); A.c('chrome', .009, .006, 'y', .0155, .004, -.056, 18); A.c('vert', .0065, .009, 'y', .0155, .005, -.056, 14);
  // boutons sur le flanc droit
  A.c('noir', .012, .012, 'x', .16, -.03, -.04, 20); A.c('vert', .0095, .018, 'x', .162, -.03, -.04, 20); A.c('noir', .012, .012, 'x', .16, -.03, .01, 20); A.c('noir', .0095, .018, 'x', .162, -.03, .01, 20);
  const ecr = ecran(M, .178, .102); ecr.G.position.set(0, .058, -.094); ecr.G.rotation.x = -.62; G.add(ecr.G);
  const mainsG = lesMains(G, 'pommeau', mains);
  G.add(A.fin(M_));
  // manettes : soufflet en caoutchouc et pommeau à gradins
  const J = [-1, 1].map(s => { const g = new THREE.Group(), T = new Atelier(); T.geo('soufflet', tour([[.033, 0], [.034, .004], [.026, .008], [.031, .013], [.0235, .017], [.028, .022], [.020, .026], [.024, .031], [.0165, .035], [.015, .04]], 30)); T.geo('caout', tour([[.0145, .036], [.0155, .046], [.0205, .054], [.0215, .066], [.0198, .068], [.0198, .0705], [.0205, .0715], [.0192, .078], [.0165, .079], [.0155, .0775], [.011, .0785], [.0095, .077], [.0055, .0782], [0, .0782]], 34)); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; T.b('caout', .003, .014, .0025, Math.cos(a) * .0208, .061, Math.sin(a) * .0208, .0008, 0, -a); } g.add(T.fin(M)); g.position.set(s * .083, .013, -.026); G.add(g); return g; });
  return { G, maj(v, d, p, dt) { const c = p === 1 ? [-v.rot, v.lever, 0, v.t0 || v.t1 || -v.tele] : p === 2 ? [0, v.p0 || v.p2 || 0, 0, v.p1 || v.p3 || 0] : [0, -v.ph, 0, -v.px || -v.pp], t = (g, x, z) => { g.rotation.x += (clamp(x, -1, 1) * .42 - g.rotation.x) * .28; g.rotation.z += (clamp(z, -1, 1) * -.42 - g.rotation.z) * .28; }; t(J[0], c[1] || 0, c[0] || 0); t(J[1], c[3] || 0, c[2] || 0); mainsG.forEach((g, i) => { const r = J[i].rotation; g.position.set(-Math.sin(r.z) * .066, 0, Math.sin(r.x) * .066); }); ecr.maj(d, p, dt); } };
}
/* une façade imprimée : dessine(g, X, Z, k) en mètres depuis le centre */
function facade(L, P, fond, dessine) {
  const k = 1240 / L, h = Math.round(P * k), f = toile(1240, h, (g, w) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.globalAlpha = .06; g.fillStyle = '#000'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; dessine(g, x => (x + L / 2) * k, z => (z + P / 2) * k, k); }); return std(0xffffff, .42, .2, { map: f.t });
}
const fleche = (g, x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .92, r * .15); g.lineTo(r * .36, r * .15); g.lineTo(r * .36, r); g.lineTo(-r * .36, r); g.lineTo(-r * .36, r * .15); g.lineTo(-r * .92, r * .15); g.closePath(); g.fill(); g.restore(); };
const ecrit = (g, t, x, y, px, max) => { g.font = `700 ${px}px Condense, "Arial Narrow", sans-serif`; const l = g.measureText(t).width; if (max && l > max) g.font = `700 ${px * max / l}px Condense, "Arial Narrow", sans-serif`; g.fillText(t, x, y); };
const urgence = (A, x, y, z, k = 1) => { A.c('jaune', .030 * k, .004, 'y', x, y + .002, z, 36); A.c('noir', .016 * k, .018, 'y', x, y + .010, z, 24); A.geo('stop', tour([[0, 0], [.0215 * k, 0], [.0245 * k, .004], [.0248 * k, .011], [.022 * k, .0175], [.016 * k, .0205], [0, .0215]], 36), x, y + .016, z); for (let i = 0; i < 3; i++) A.geo('blanc', new THREE.TorusGeometry(.0145 * k, .0013, 5, 14, 1.35), x, y + .0368, z, -PI / 2, 0, i * 2.094); };
const bascule = (A, x, z, y = 0) => { A.c('chrome', .0085, .004, 'y', x, y + .003, z, 6); A.c('chrome', .0058, .008, 'y', x, y + .008, z, 14); };
/* un petit interrupteur à levier qui bouge */
const petit = (G, M, x, z) => { const g = new THREE.Group(), T = new Atelier(); T.t('chrome', [[0, 0, 0], [0, .010, 0], [0, .022, 0]], .0027, 8, 8); T.geo('chrome', new THREE.SphereGeometry(.0044, 12, 8), 0, .0235, 0); g.add(T.fin(M)); g.position.set(x, .010, z); G.add(g); return g; };
const SENS = { lever: 1, tele: -1, t0: 1, t1: 1, pp: 1, ph: 1, px: -1, b0: 1, b1: 1, b2: 1, b3: -1, b4: 1, p0: -1, p1: -1 };
/* le voisin le plus proche : les mains glissent d'une manette à l'autre */
const glisse = (g, x, z, y, k) => { g.position.x += (x - g.position.x) * k; g.position.z += (z - g.position.z) * k; g.position.y += (y - g.position.y) * k; };

/* une manette par mouvement, en ligne : flèches fixes de 8x4 et grue auxiliaire */
function manettes(mains, S) {
  const M = MT(), G = new THREE.Group(), A = new Atelier(), Z = -.0225, l = []; const n = S.L.reduce((a, q) => a + q[1].length, 0), trou = .010, large = (n - 1) * .029 + (S.L.length - 1) * trou; let x = -large / 2; const gr = S.L.map(([titre, f, c]) => { const x0 = x; for (const [nom, fn] of f) { l.push({ x, nom, fn, c }); x += .029; } x += trou; return { titre, x: (x0 + x - .029 - trou) / 2, l: f.length * .029 - .004, c }; });
  const C = S.coque, L = .30, P = .178;
  // coque : un bac large, ventre arrondi, bord en caoutchouc
  A.p(C, [[-.092, -.004], [-.096, -.030], [-.078, -.078], [-.040, -.096], [.040, -.096], [.076, -.070], [.094, -.024], [.090, -.004]], L + .012, 0, .010, 3); A.b('plast', L + .016, .012, P + .012, 0, -.006, 0, .005); A.b('caout', .11, .014, .06, 0, -.099, 0, .005); A.b('plast', .10, .030, .012, 0, -.052, .088, .004, -.32);
  for (const s of [-1, 1]) { A.t('caout', [[s * .140, -.040, .070], [s * .176, -.018, .092], [s * .208, .002, .088], [s * .226, .012, .050], [s * .230, .014, 0], [s * .226, .012, -.050], [s * .206, .004, -.092], [s * .174, -.012, -.098], [s * .140, -.036, -.080]], .0135, 14, 66); A.b(C, .040, .030, .020, s * .150, -.030, .074, .008, 0, s * .5); A.b(C, .040, .030, .020, s * .150, -.030, -.080, .008, 0, -s * .5); A.c('chrome', .006, .010, 'x', s * .160, -.052, 0, 12); }
  const mat = facade(L - .012, P - .010, S.fond, (g, X, Y, k) => {
    g.strokeStyle = S.encre; g.lineWidth = 3; g.strokeRect(12, 12, g.canvas.width - 24, g.canvas.height - 24); for (const q of gr) { g.fillStyle = q.c; g.fillRect(X(q.x) - q.l * k / 2, Y(-.0775), q.l * k, .0095 * k); g.fillStyle = q.c === '#f0b400' ? '#17191b' : '#fff'; ecrit(g, q.titre, X(q.x), Y(-.0727), 34, q.l * k - 14); }
    g.fillStyle = S.encre; for (const q of l) { ecrit(g, q.nom, X(q.x), Y(-.0605), 31, .027 * k); const a = { b0: [-PI / 2, PI / 2] }[q.fn] || [0, PI]; fleche(g, X(q.x) - 24, Y(-.0505), 15, a[0]); fleche(g, X(q.x) + 24, Y(-.0505), 15, a[1]); ecrit(g, q.nom, X(q.x), Y(.0115), 31, .0275 * k); }
    for (const [i, q] of S.I.entries()) ecrit(g, q[0], X(i ? .066 : -.066), Y(.0735), 30); ecrit(g, 'ARRÊT', X(0), Y(.0785), 26); ecrit(g, 'MARCHE', X(.118), Y(.0735), 27); ecrit(g, 'TROMPE', X(-.118), Y(.0735), 27);
  }); A.geo('facade', new THREE.PlaneGeometry(L - .012, P - .010), 0, .0008, 0, -PI / 2);
  for (const q of l) { A.b('noir', .0215, .006, .052, q.x, .002, Z, .0028); A.b('caout', .0165, .007, .040, q.x, .005, Z, .003); }
  urgence(A, 0, .001, .050, .88); for (const x of [-.066, .066]) bascule(A, x, .054); for (const [x, m] of [[.118, 'vert'], [-.118, 'jaune']]) { A.c('noir', .0115, .006, 'y', x, .003, .052, 22); A.c(m, .009, .012, 'y', x, .006, .052, 22); } for (const x of [-.140, .140]) for (const z of [-.080, .078]) A.c('chrome', .0033, .003, 'y', x, .0015, z, 10);
  G.add(A.fin({ ...M, facade: mat })); const ecr = ecran(M, .140, .082); ecr.G.position.set(0, .050, -.100); ecr.G.rotation.x = -.62; G.add(ecr.G);
  const lv = l.map(q => { const g = new THREE.Group(), T = new Atelier(); T.b('noir', .008, .050, .007, 0, .024, 0, .002); T.b('plast', .0205, .038, .0145, 0, .064, 0, .0055); T.b('caout', .0215, .013, .0155, 0, .073, 0, .005); T.b(q.c === '#f0b400' ? 'jaune' : q.c === '#c3161c' ? 'stop' : 'bleu', .012, .002, .007, 0, .0835, 0, .0008); g.add(T.fin(M)); g.position.set(q.x, .002, Z); G.add(g); return { ...q, g }; }), it = S.I.map((q, i) => ({ fn: q[1], g: petit(G, M, i ? .066 : -.066, .054) }));
  const mn = lesMains(G, 'manette', mains), mi = lv.length / 2, ici = [lv[Math.floor(mi / 2)], lv[Math.min(lv.length - 1, Math.ceil(mi + mi / 2 - .5))]];
  mn.forEach((g, i) => g.position.x = mains ? ici[i].x - (i ? .078 : -.078) : 0);
  return { G, lv, maj(v, d, p, dt) {
    for (const q of [...lv, ...it]) { const o = clamp(v[q.fn] || 0, -1, 1); q.g.rotation.x += (o * SENS[q.fn] * (q.nom ? .36 : .5) - q.g.rotation.x) * .28; }
    mn.forEach((g, i) => { const a = lv.filter((q, k) => (k < mi - .25) === !i && v[q.fn])[0]; if (a) ici[i] = a; const s = i ? .078 : -.078, dx = ici[i].x - s, r = ici[i].g.rotation.x; glisse(g, mains ? dx : clamp(dx, -.014, .014), Math.sin(r) * .066, Math.min(0, Math.cos(r) - 1) * .06, .3); }); ecr.maj(d, p, dt);
  } };
}

/* six interrupteurs et un inverseur de fonction, porté au cou : la 6x4 */
function interrupteurs(mains, S) {
  const M = MT(), G = new THREE.Group(), A = new Atelier(), Z = -.0225, L = .262, P = .160, C = S.coque, X6 = [-.090, -.054, -.018, .018, .054, .090];
  A.p('plast', [[-.082, -.004], [-.084, -.052], [-.066, -.070], [.062, -.070], [.084, -.040], [.082, -.004]], L, 0, .008, 3); A.b(C, L + .010, .016, P + .010, 0, -.008, 0, .006); A.b(C, L - .05, .012, .05, 0, -.072, 0, .005);
  // arceau de protection tout autour
  A.t('caout', [[-.120, .000, .084], [-.150, .010, .070], [-.156, .012, 0], [-.150, .010, -.072], [-.118, .004, -.088], [0, .004, -.090], [.118, .004, -.088], [.150, .010, -.072], [.156, .012, 0], [.150, .010, .070], [.120, .000, .084], [0, -.004, .088], [-.118, .000, .0845]], .0105, 12, 120);
  const mat = facade(L - .010, P - .010, S.fond, (g, X, Y, k) => {
    g.fillStyle = S.encre; for (const [i, q] of S.L.entries()) { ecrit(g, q[0], X(X6[i]), Y(-.0665), 37, .034 * k); fleche(g, X(X6[i]) - 26, Y(-.0455), 15, 0); fleche(g, X(X6[i]) + 26, Y(-.0455), 15, PI); if (q[2]) { g.fillStyle = S.vif; g.fillRect(X(X6[i]) - .0165 * k, Y(-.0595), .033 * k, .0085 * k); g.fillStyle = S.surVif; ecrit(g, q[2], X(X6[i]), Y(-.0551), 33, .031 * k); g.fillStyle = S.encre; } }
    ecrit(g, 'FLÈCHE', X(-.098), Y(.0405), 34); g.fillStyle = S.vif; g.fillRect(X(-.028) - .015 * k, Y(.0355), .030 * k, .0095 * k); g.fillStyle = S.surVif; ecrit(g, 'PANIER', X(-.028), Y(.0405), 34); g.fillStyle = S.encre; ecrit(g, 'LIMITEUR', X(.0185), Y(.0400), 28); ecrit(g, 'ARRÊT', X(.070), Y(.0720), 26); ecrit(g, 'MOTEUR', X(.108), Y(.0720), 26, .028 * k);
  }); A.geo('facade', new THREE.PlaneGeometry(L - .010, P - .010), 0, .0008, 0, -PI / 2);
  for (const x of X6) { A.geo('soufflet', tour([[.0135, 0], [.0138, .004], [.0105, .008], [.0118, .012], [.0085, .017], [.0062, .023], [0, .0235]], 24), x, .001, Z); A.c('chrome', .0145, .002, 'y', x, .001, Z, 26); }
  urgence(A, .070, .001, .044, .80); A.c('noir', .0105, .006, 'y', .108, .003, .046, 20); A.c('vert', .0082, .011, 'y', .108, .006, .046, 20); A.c('noir', .0165, .006, 'y', -.063, .003, .054, 28);
  G.add(A.fin({ ...M, facade: mat }));
  // l'inverseur, et la rampe de voyants du limiteur
  const inv = new THREE.Group(); { const T = new Atelier(); T.c('noir', .0125, .013, 'y', 0, .0065, 0, 26); T.b('plast', .0075, .010, .030, 0, .016, -.003, .003); T.b('blanc', .0016, .0012, .012, 0, .0213, -.011, .0004); inv.add(T.fin(M)); inv.position.set(-.063, .006, .054); G.add(inv); }
  const led = [...Array(6)].map((_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0036, .0036, .003, 12), M.eteint); m.position.set(-.004 + i * .009, .002, .050); G.add(m); return m; });
  const lv = S.L.map((q, i) => { const g = new THREE.Group(), T = new Atelier(); T.c('chrome', .0036, .032, 'y', 0, .030, 0, 12); T.c('plast', .0088, .036, 'y', 0, .064, 0, 20, .0074); T.geo('plast', new THREE.SphereGeometry(.0075, 18, 10, 0, 2 * PI, 0, PI / 2), 0, .082, 0); T.c(C, .0091, .004, 'y', 0, .052, 0, 20); g.add(T.fin(M)); g.position.set(X6[i], .002, Z); G.add(g); return { g, x: X6[i], a: q[1], b: q[3] }; });
  const mn = lesMains(G, 'manette', mains), ici = [lv[1], lv[4]]; mn.forEach((g, i) => g.position.x = mains ? ici[i].x - (i ? .078 : -.078) : 0); let k0 = 0;
  return { G, lv, maj(v, d, p, dt) {
    const pan = p === 3, f = q => pan && q.b ? q.b : q.a; for (const q of lv) { const n = f(q), o = clamp(v[n] || 0, -1, 1); q.g.rotation.x += (o * SENS[n] * .34 - q.g.rotation.x) * .28; } inv.rotation.y += ((pan ? -.7 : .7) - inv.rotation.y) * .2;
    mn.forEach((g, i) => { const a = lv.filter((q, k) => (k < 3) === !i && v[f(q)])[0]; if (a) ici[i] = a; const dx = ici[i].x - (i ? .078 : -.078), r = ici[i].g.rotation.x; glisse(g, mains ? dx : clamp(dx, -.014, .014), Math.sin(r) * .066, Math.min(0, Math.cos(r) - 1) * .06, .3); });
    const n = d ? Math.ceil(clamp(d.pct || 0, 0, 1.2) * 5) : 0; if (n !== k0) { k0 = n; led.forEach((m, i) => m.material = i < n ? i > 4 ? M.lR : i > 2 ? M.lJ : M.lV : M.eteint); }
  } };
}

/* un boîtier à touches, tenu à deux mains : une ligne par mouvement, une touche par sens */
function touches(mains, S) {
  const M = MT(), G = new THREE.Group(), A = new Atelier(), n = S.L.length, pas = S.ronde ? .0225 : .0215, tete = S.urgence ? .050 : .036, L = tete + n * pas + (S.urgence ? .034 : .044), z0 = -L / 2, W = .078, H = .034, C = S.coque, zl = i => z0 + tete + (i + .5) * pas, KX = .0195, kl = S.ronde ? .0145 : .0235, kh = S.ronde ? .0145 : .0135;
  const arr = (w, l, r) => { const s = new THREE.Shape(), a = w / 2, b = l / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; }, dalle = (w, l, h, r, bv) => { const g = new THREE.ExtrudeGeometry(arr(w - bv * 2, l - bv * 2, r), { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, bv, 0); return g; };
  A.geo(C, dalle(W, L, H, .012, .005), 0, -H, 0); A.geo(S.garde || 'caout', dalle(W + .005, L + .005, .011, .013, .004), 0, -H * .5 - .0055, 0); if (S.garde) for (const s of [-1, 1]) A.geo(S.garde, dalle(W + .006, .016, H + .003, .008, .004), 0, -H - .0015, s * (L / 2 - .010));
  // la dragonne
  A.b('plast', .020, .010, .010, 0, -H / 2, L / 2 + .005, .003); A.t('sangleT', [[0, -H / 2, L / 2 + .010], [.012, -H / 2 - .006, L / 2 + .030], [.004, -H / 2 - .020, L / 2 + .058], [-.014, -H / 2 - .016, L / 2 + .036], [0, -H / 2, L / 2 + .010]], .0022, 6, 40);
  const FL = W - .010, FP = L - .010, dess = (g, X, Y, k) => {
    g.strokeStyle = S.encre; g.lineWidth = 6; if (S.cadre) g.strokeRect(14, 14, g.canvas.width - 28, g.canvas.height - 28); g.fillStyle = S.encre; const zt = z0 + tete;
    if (!S.urgence) { for (const [x, c, t] of [[-KX, '#1f9d47', 'MARCHE'], [KX, '#c3161c', 'ARRÊT']]) { g.fillStyle = c; g.beginPath(); g.roundRect(X(x) - kl * k / 2, Y(z0 + .0175) - kh * k / 2, kl * k, kh * k, S.ronde ? kh * k / 2 : 30); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); if (t === 'MARCHE') { g.moveTo(X(x), Y(z0 + .0175) - 52); g.lineTo(X(x), Y(z0 + .0175) + 52); } else g.arc(X(x), Y(z0 + .0175), 44, 0, 7); g.stroke(); } }
    g.fillStyle = S.encre; { const yt = Y(z0 + tete + n * pas + (S.urgence ? .0150 : .0195)); g.fillRect(X(-.026), yt - 62, .052 * k, 5); ecrit(g, S.titre, X(0), yt, 104, FL * k - 220); g.fillRect(X(-.026), yt + 58, .052 * k, 5); }
    S.L.forEach((q, i) => { const y = Y(zl(i) + .0032), yn = Y(zl(i) - .0070); g.fillStyle = S.encre; if (!q[4]) ecrit(g, q[0], X(0), yn, 80, (FL - .010) * k); else { g.font = '700 74px Condense, "Arial Narrow", sans-serif'; const a = g.measureText(q[0]).width, b = g.measureText(q[4]).width, x = X(0) - (a + b + 60) / 2; g.fillText(q[0], x + a / 2, yn); g.fillStyle = S.vif; g.fillText(q[4], x + a + 60 + b / 2, yn); }
      for (const s of [-1, 1]) { g.fillStyle = S.touche; g.beginPath(); g.roundRect(X(s * KX) - kl * k / 2, y - kh * k / 2, kl * k, kh * k, S.ronde ? kh * k / 2 : 34); g.fill(); g.fillStyle = S.signe; const t = q[s < 0 ? 2 : 3]; if (typeof t === 'number') fleche(g, X(s * KX), y, 62, t); else ecrit(g, t, X(s * KX), y + 4, 58, kl * k - 40); } });
    if (S.urgence) { g.fillStyle = S.encre; ecrit(g, 'I', X(-.0285), Y(z0 + .0135), 90); g.fillStyle = S.vif; ecrit(g, 'II', X(-.0285), Y(z0 + .0315), 90); }
  };
  const mat = facade(FL, FP, S.fond, dess); A.geo('facade', new THREE.PlaneGeometry(FL, FP), 0, .0008, 0, -PI / 2); if (S.urgence) urgence(A, .010, .001, z0 + .0255, .68);
  G.add(A.fin({ ...M, facade: mat, sangleT: M.caout }));
  // les touches en relief, imprimées comme la façade ; enfoncées, elles s'éclairent
  const lum = mat.clone(); lum.color = new THREE.Color(1, .62, .2); lum.emissive = new THREE.Color(1, .5, .08); lum.emissiveMap = mat.map; lum.emissiveIntensity = .8; const bord = S.ronde ? M.noir : M.caout, touche_ = (s, z) => { const g = new THREE.Group(), b = new THREE.Mesh(dalle(kl + .0016, kh + .0016, .0032, S.ronde ? kh / 2 - .001 : .003, .0008), bord), t = new THREE.PlaneGeometry(kl - .001, kh - .001), u = t.attributes.uv, x = s * KX; for (let k = 0; k < 4; k++) u.setXY(k, (x + t.attributes.position.getX(k) + FL / 2) / FL, 1 - (z - t.attributes.position.getY(k) + FP / 2) / FP); t.rotateX(-PI / 2); const h = new THREE.Mesh(t, mat); h.position.y = .00335; g.add(b, h); g.position.set(x, .0006, z); G.add(g); return { g, h, on: false }; }, KT = S.L.map((q, i) => [-1, 1].map(s => touche_(s, zl(i) + .0032))); if (!S.urgence) for (const s of [-1, 1]) touche_(s, z0 + .0215 - .004);
  const vo = [M.lV, M.eteint].map((m, i) => { const q = new THREE.Mesh(new THREE.SphereGeometry(.0030, 12, 8), m); q.position.set(S.urgence ? -.0185 : 0, .0012, S.urgence ? z0 + .0135 + i * .018 : z0 + .0115 + i * .012); G.add(q); return q; });
  const mn = lesMains(G, 'boitier', mains), ici = [Math.floor(n / 2), Math.floor(n / 2)]; const zm = i => zl(i) + .0032 + .0105, borne = z => clamp(z, z0 + .060, L / 2 - .036); mn.forEach(g => { g.position.z = borne(zm(ici[0])); });
  return { G, KT, L, maj(v, d, p, dt) {
    const pg = S.urgence && p !== 1 ? 1 : 0; S.L.forEach((q, i) => { const w = q[1][pg] ?? q[1][0], x = Array.isArray(q[1]) ? (pg === 1 && !q[1][1] ? 0 : v[w]) : v[q[1]], a = (x || 0) * (S.sens?.[Array.isArray(q[1]) ? w : q[1]] || 1); KT[i].forEach((k, s) => { const on = q[5] ? !!v[q[5][s]] : s ? a < -.02 : a > .02; if (on !== k.on) { k.on = on; k.h.material = on ? lum : mat; } k.g.position.y += ((on && !q[5] ? -.0011 : .0006) - k.g.position.y) * .5; if (on && !q[5]) ici[s] = i; }); });
    if (S.urgence) { vo[0].material = pg ? M.eteint : M.lV; vo[1].material = pg ? M.lJ : M.eteint; } else { vo[0].material = d?.pdf ? M.lV : M.lR; vo[1].material = (d?.pct || 0) > .85 ? M.lJ : M.eteint; }
    mn.forEach((g, i) => { const on = KT[ici[i]][i].on, z = borne(zm(ici[i])); glisse(g, 0, mains ? z : borne(0) + clamp(z - borne(0), -.02, .02), on ? -.0012 : .0012, .3); });
  } };
}

/* ---------- Quelle télécommande pour quel équipement ---------- */
const H_ = 0, B_ = PI, G_ = -PI / 2, D_ = PI / 2;
const PANIER = ['PANIER', [['PLIAGE', 'pp'], ['HAUTEUR', 'ph'], ['SORTIE', 'px']], '#c3161c'], FL = c => ['FLÈCHE ET TREUILS', [['FLÈCHE', 'lever'], ['SORTIE', 'tele'], ['TREUIL 1', 't0'], ['TREUIL 2', 't1']], c];
export const TELES = {
  manches: { fait: manches, nom: 'Boîtier à deux manches', court: 'deux manches' },
  sept: { fait: manettes, nom: 'Boîtier à sept manettes', court: 'sept manettes', coque: 'coqueJ', fond: '#e4e7e7', encre: '#16191b', L: [FL('#1a4f9c'), PANIER], I: [['BÊCHE G', 'p0'], ['BÊCHE D', 'p1']] },
  septN: { fait: manettes, nom: 'Boîtier noir à sept manettes', court: 'sept manettes', coque: 'coqueN', fond: '#1b1e21', encre: '#f2f3f1', L: [FL('#f0b400'), PANIER], I: [['BÊCHE G', 'p0'], ['BÊCHE D', 'p1']] },
  six: { fait: interrupteurs, nom: 'Boîtier à six interrupteurs', court: 'six interrupteurs', coque: 'coqueB', fond: '#e4e7e7', encre: '#16191b', vif: '#1a4f9c', surVif: '#fff', L: [['FLÈCHE', 'lever', 'PLIAGE', 'pp'], ['SORTIE', 'tele', 'HAUTEUR', 'ph'], ['TREUIL 1', 't0', 'SORTIE', 'px'], ['TREUIL 2', 't1'], ['BÊCHE G', 'p0'], ['BÊCHE D', 'p1']] },
  dix: { fait: touches, tor: true, nom: 'Boîtier à dix touches', court: 'dix touches', titre: 'DÉPANNEUSE', coque: 'coqueO', fond: '#17191b', encre: '#f2f3f1', vif: '#ffc400', touche: '#e9ebea', signe: '#17191b', urgence: true, sens: { p0: -1, p1: -1 }, L: [['FLÈCHE', ['lever', 'p0'], H_, B_, 'BÊCHE G'], ['SORTIE', ['tele', 'p1'], H_, B_, 'BÊCHE D'], ['TREUIL 1', ['t0', 'pp'], H_, B_, 'PLIAGE'], ['TREUIL 2', ['t1', 'ph'], H_, B_, 'HAUTEUR'], ['LES DEUX', ['tt', 'px'], H_, B_, 'SORTIE']] },
  trois: { fait: touches, tor: true, nom: 'Boîtier à six touches', court: 'six touches', titre: 'PLATEAU', coque: 'coqueG', fond: '#2b2f32', encre: '#f2f3f1', touche: '#f0c400', signe: '#17191b', L: [['PLANCHER', 'tele', B_, H_], ['BASCULE', 'lever', H_, B_], ['TREUIL', 't0', H_, B_]] },
  quatre: { fait: touches, tor: true, nom: 'Boîtier à huit touches', court: 'huit touches', titre: 'PLATEAU ALU', coque: 'coqueR', fond: '#141618', encre: '#f2f3f1', touche: '#2c3034', signe: '#fff', ronde: true, cadre: true, L: [['PLANCHER', 'tele', B_, H_], ['BASCULE', 'lever', H_, B_], ['TREUIL', 't0', H_, B_], ['LUMIÈRES', 'gyro', 'GYRO', 'PHARE', null, ['gyro', 'travail']]] },
  grue: { fait: manettes, nom: 'Boîtier de grue à cinq manettes', court: 'cinq manettes', coque: 'coqueB', fond: '#e4e7e7', encre: '#16191b', L: [['GRUE', [['ROTATION', 'b0'], ['BRAS', 'b1'], ['FLÉCHETTE', 'b2'], ['SORTIE', 'b3'], ['CÂBLE', 'b4']], '#1a4f9c']], I: [['PIED G', 'p0'], ['PIED D', 'p1']] },
  auto: { fait: touches, tor: true, nom: 'Boîtier de remorque', court: 'six touches', titre: 'REMORQUE', coque: 'coqueB', garde: 'coqueO', fond: '#0f1214', encre: '#f2f3f1', touche: '#e8590c', signe: '#fff', ronde: true, L: [['BASCULE', 'lever', H_, B_], ['RAMPES', 'tele', B_, H_], ['TREUIL', 't0', H_, B_]] },
  rampes: { fait: touches, tor: true, nom: 'Boîtier de porte-engins', court: 'six touches', titre: 'PORTE-ENGINS', coque: 'coqueN', garde: 'coqueJ', fond: '#f0c400', encre: '#17191b', touche: '#17191b', signe: '#ffd21a', cadre: true, L: [['RAMPES', 'lever', H_, B_], ['TREUIL', 't0', H_, B_], ['LUMIÈRES', 'gyro', 'GYRO', 'PHARE', null, ['gyro', 'travail']]] },
};
const POUR = { rotator: ['manches'], fixe: ['sept'], secours: ['septN'], fixe6: ['six'], court: ['dix'], plateau: ['trois'], alu: ['quatre'], bras: ['trois', 'grue', 'grue'], porte: ['rampes'], torpedo: ['rampes'], titan: ['manches'], auto: ['auto'] };
/* la télécommande d'un camion, sur ce panneau */
/* le porte-voiture a son boîtier à lui, quelle que soit la voiture */
export const idT = d => d.porteAuto ? 'auto' : d.f.id;
export const quelleTele = (id, p = 1) => { const l = POUR[id] || POUR.rotator; return l[p - 1] || l[0]; };
export const nomsTele = id => [...new Set(POUR[id] || [])].map(k => TELES[k].court).join(' et ');
export function telecommande(mains) {
  const G = new THREE.Group(), T = {}; let k = null; const o = { G, vue: { d: .40, b: .335, r: .62 }, quand: null, get cle() { return k; }, get spec() { return TELES[k]; }, get la() { return T[k]; },
    choisir(id, p) { const n = quelleTele(id, p); if (n === k) return; if (k) T[k].G.visible = false; k = n; if (!T[k]) { T[k] = TELES[k].fait(mains, TELES[k]); G.add(T[k].G); } T[k].G.visible = true; o.tenue = TELES[k].fait === touches; o.vue = o.tenue ? { d: .315, b: .245, r: .74 } : { d: .40, b: .335, r: .62 }; o.quand?.(o.tenue); },
    maj(d, p, dt) { o.choisir(idT(d), p); const c = d.cmd, b = c.bras || [], q = d.porteEngins ? c.lever || -c.tele : c.lever, deux = c.t[0] && c.t[0] === c.t[1]; T[k].maj({ rot: c.rot, lever: q, tele: c.tele, t0: k === 'dix' && deux ? 0 : c.t[0], t1: k === 'dix' && deux ? 0 : c.t[1], tt: deux ? c.t[0] : 0, ph: c.ph, pp: c.pp, px: c.px, p0: c.pieds[0], p1: c.pieds[1], p2: c.pieds[2], p3: c.pieds[3], b0: b[0], b1: b[1], b2: b[2], b3: b[3], b4: b[4], gyro: d.gyro, travail: d.travail }, d, p, dt); } }; return o;
}
