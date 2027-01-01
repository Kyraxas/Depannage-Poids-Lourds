// Dépannage Poids Lourds : jouer à plusieurs, jusqu'à quatre. Chacun calcule son camion et ce qu'il manipule ; chez les autres, tout cela suit avec un léger retard.
import * as THREE from './three.module.min.js';
import { RAPIER, clamp, lerp } from './phys.js';
import { Reseau, PROTO, MAX } from './reseau.js';
import { FICHES } from './vehicules.js';
import { idT } from './telecommande.js';
import { chargerAuto, autoPrete } from './autosvue.js';
import { CLIENTS } from './depanneuse.js';
import { modeleHomme } from './homme.js';
import { ALU, finition } from './roues.js';
import { asseoir } from './passagers.js';
import { compose, placeColle } from './sangles.js';
import { ETATS, code as etats, decode } from './attirail.js';
export const TEINTES = ['#ffc400', '#4fc3f7', '#8bd450', '#ff8ac6'];
const RETARD = .13, CADENCE = 1 / 15, V3 = THREE.Vector3, maint = () => performance.now() / 1000, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1e3) / 1e3, r4 = v => Math.round(v * 1e4) / 1e4, hd = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const T_ = RAPIER.RigidBodyType;
/* un corps : place, tournure, vitesses */
const corps = c => { const { p, q, v, w } = c; return [r3(p[0]), r3(p[1]), r3(p[2]), r4(q.x), r4(q.y), r4(q.z), r4(q.w), r2(v[0]), r2(v[1]), r2(v[2]), r2(w[0]), r2(w[1]), r2(w[2])]; };
const sain = (a, n = 13) => Array.isArray(a) && a.length >= n && a.every(x => typeof x === 'number');
/* entre deux états reçus : a, b, la part de b et le temps écoulé après le dernier */
const entre = (T, t) => { let i = T.length - 1; while (i > 0 && T[i].t > t) i--; const a = T[i], b = T[i + 1]; if (!b) return [a, a, 0, clamp(t - a.t, 0, .22)]; const e = b.t - a.t; return [a, b, e > .3 ? clamp((t - b.t + .08) / .08, 0, 1) : clamp((t - a.t) / Math.max(e, .001), 0, 1), 0]; };
const pose = (a, b, k, x) => { const s = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1, q = [3, 4, 5, 6].map(i => a[i] + (b[i] * s - a[i]) * k), l = Math.hypot(...q) || 1; return { p: [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k + a[i + 7] * x), q: { x: q[0] / l, y: q[1] / l, z: q[2] / l, w: q[3] / l } }; };
const mener = (rb, P, saut) => { const v = { x: P.p[0], y: P.p[1], z: P.p[2] }, t = rb.translation(); if (saut || Math.abs(t.x - v.x) + Math.abs(t.y - v.y) + Math.abs(t.z - v.z) > 3) { rb.setTranslation(v, true); rb.setRotation(P.q, true); } rb.setNextKinematicTranslation(v); rb.setNextKinematicRotation(P.q); };
const BITS = [['marche', 1], ['parc', 2], ['pdf', 4], ['gyro', 8], ['klaxon', 16], ['travail', 32], ['clign', 64], ['plaques', 128], ['portes', 1024], ['sac', 2048], ['latP', 4096], ['mach', 8192]];

function etiquette(nom, c) {
  const k = document.createElement('canvas'); k.width = 384; k.height = 80; const g = k.getContext('2d'); g.font = '700 48px Condense,sans-serif'; const l = Math.min(368, g.measureText(nom).width + 34); g.fillStyle = '#17191ae0'; g.beginPath(); g.roundRect((384 - l) / 2, 6, l, 64, 8); g.fill(); g.fillStyle = c; g.fillRect((384 - l) / 2, 62, l, 8); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nom, 192, 36, 350);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, fog: false })); s.scale.set(.17, .17 * 80 / 384, 1); s.renderOrder = 60; return s;
}
/* j : ce que le jeu met à disposition */
export function creerEquipe(j) {
  const { S, scene } = j, J = new Map(), attente = []; let R = null, prete = false, ido = 0, tE = 0, tP = 0, th = 0, clef = '', ouvrier = null;
  const Eq = { on: false, hote: false, num: 0, code: '', nom: '', etat: '', get invite() { return this.on && !this.hote; }, get vif() { return this.on && prete; },
    joueurs: () => [{ num: Eq.num, nom: Eq.nom, moi: true }, ...[...J.values()].map(q => ({ num: q.num, nom: q.nom, camion: q.c?.id }))].sort((a, b) => a.num - b.num),
    camions: () => [...J.values()].filter(q => q.d).map(q => q.d), visus: () => [...J.values()].filter(q => q.d), places: () => [...J.values()].filter(q => q.h).map(q => q.mode ? q.h : q.d ? q.d.p : q.h), nomDe: n => n === Eq.num ? Eq.nom : J.get(n)?.nom || '', qui: n => J.get(n) || null,
    /* qui a la télécommande de mon camion en main, et ce qu'il demande */ aideur: () => { const n = maint(); for (const q of J.values()) if (q.mode === 2 && q.a === Eq.num && q.k && n - q.kt < .6) return q; return null; } };

  /* ---------- Ce que je montre ---------- */
  const crochet = h => h.etat === 'pris' ? [1, h.cible.v.ido || 0, Math.max(0, h.cible.v.ancres.findIndex(a => a.nom === h.cible.nom)), r2(h.cable.L), r2(h.cable.T / 1000 || 0)] : h.etat === 'libre' ? [2, r2(h.cable.L), ...corps(h).slice(0, 7)] : h.etat === 'main' ? [3, r2(h.cable.L), ...h.main.map(r3), h.par ?? -1] : [0];
  /* les compteurs, et les jauges de la télécommande quand un autre la tient */
  const AUTO = [null, 'sortir', 'rentrer'], cadrans = d => [r2(d.air1), r2(d.air2), d.rapport, Math.round(d.gasoil), AUTO.indexOf(d.auto || null), d.rangement === true ? 2 : d.rangement || 0], jauges = d => [d.pct, d.charge_, d.cap, d.garde, d.crochets[0]?.cable.T / 1000 || 0, d.crochets[1]?.cable.T / 1000 || 0, d.pieds.reduce((a, q, i) => a | (q.mou ? 1 << i : 0), 0), ...d.pieds.map(q => q.kg)].map(v => r2(v || 0));
  /* ma remorque, attelée ou non : place, rampes, béquilles, air, attelée, ce qu'elle porte, boue */
  /* ce qui est sanglé dessus : un véhicule du dépôt, ou la voiture d'un joueur (négatif) */
  const code = v => !v ? 0 : v.ido || (v.loin ? -1 - ([...J.values()].find(q => q.d === v)?.num ?? -1) : 0), veh = n => n > 0 ? par(n) || null : n < 0 ? (-n - 1 === Eq.num ? j.dep() : J.get(-n - 1)?.d) || null : null, colle = () => { const A = [j.rem(), j.dep()].find(a => a?.colle && a.porte), n = A ? -code(A.porte) - 1 : -1; return n >= 0 ? { A, n } : null; };
  const remorque = r => r ? [...corps(r), r3(r.rampe.a), r3(r.beq), r.air ? 1 : 0, r.tracteur ? 1 : 0, code(r.porte), r3(r.boue), ...(r.auto ? [r3(r.ram)] : [])] : 0;
  const camion = d => { let f = (d.feux || 0) << 8; for (const [k, b] of BITS) if (d[k]) f |= b; f |= (d.nbP || 0) << 14; const g = d.g, p = d.pan, a = d.plat; return { i: d.f.id, b: corps(d), f, n: [d.volant, d.sens, d.regime, d.puissance || 0, d.frein, d.hyd, d.boue, g.yaw, g.el, g.ext, p.h, p.phi, p.ext, p.ang || 0, a ? a.av : 0, a ? a.inc : 0, d.retenue || 0].map(r3), p: d.pieds.flatMap(q => [r3(q.sort), r3(q.verin)]), r: d.roues.map(r => r3(r.y)), h: d.crochets.map(crochet), m: d.remorque?.ido || 0, o: code(d.porte), l: (c => c ? [c.n, ...placeColle(c.A).map(r4)] : 0)(colle()), s: remorque(j.rem()), g: d.bras ? [d.bras.yaw, d.bras.el, d.bras.pl, d.bras.ext].map(r3) : 0, e: cadrans(d), z: d.rotule ? r2(d.rotule.F / 1000) : 0, ...(Eq.aideur() ? { j: jauges(d) } : null) }; };
  const objet = v => [v.ido, ...corps(v), (v.tire ? 1 : 0) | (v.airOK ? 2 : 0) | (v.roues?.length && v.roues.every(r => r.plan) ? 4 : 0) | (v.arrime ? 8 : 0) | (v.arrime?.range?.() ? 16 : 0) | (v.roues ? etats(v) : v.sac ? v.code() : 0) << 5];
  const calme = v => Math.abs(v.v[0]) + Math.abs(v.v[1]) + Math.abs(v.v[2]) + Math.abs(v.w[0]) + Math.abs(v.w[1]) + Math.abs(v.w[2]) < .06;
  let nT = 0; function montrer() {
    const t = maint(), m = j.moi(), o = []; for (const v of j.cibles) { if (v.maitre !== Eq.num) continue; const e = objet(v), bouge = !calme(v) || v.drap !== e[14]; if (bouge || !(t - v.tE < 1) || v.queue > 0) { v.queue = bouge ? 3 : Math.max(0, (v.queue || 0) - 1); v.tE = t; v.drap = e[14]; o.push(e); } }
    const x = Eq.hote && (nT = (nT + 1) % 4) === 0 ? { tr: j.trafic() } : null; R.montre({ ...x, t: r4(t), h: [r3(m.p[0]), r3(m.p[1]), r3(m.p[2]), r3(m.y), r2(m.v), m.mode, m.a ?? -1, m.b ?? -1, r3(m.x || 0)], c: camion(j.dep()), o, ...(m.k ? { k: m.k.map(r2) } : null), ...(y => y.length ? { y } : null)([...J.values()].flatMap(q => q.d ? q.d.crochets.flatMap((h, i) => h.cable.fixe && h.cable.actif ? [[q.num, i, Math.round(h.cable.T)]] : []) : [])) });
  }

  /* ---------- Ce que je reçois ---------- */
  const par = i => j.cibles.find(v => v.ido === i);
  function recoit(num, m) {
    const q = J.get(num); if (!q || typeof m.t !== 'number') return; const e = maint() - m.t; q.off = q.off === undefined || Math.abs(e - q.off) > 3 ? e : e < q.off ? e : q.off + (e - q.off) * .012; if (q.T.length && m.t <= q.T[q.T.length - 1].t) { if (q.T[q.T.length - 1].t - m.t < 3) return; q.T.length = 0; }
    if (num === 0 && Eq.invite && Array.isArray(m.tr)) j.traficRecu(m.tr); if (sain(m.k, 14) && m.k[0] === Eq.num) { q.k = m.k; q.kt = maint(); } if (Array.isArray(m.y)) for (const y of m.y) if (sain(y, 3) && y[0] === Eq.num) { const h = j.dep().crochets[y[1]]; if (h) { h.net = y[2]; h.netT = maint(); } } if (!sain(m.h, 9) || !m.c || !sain(m.c.b) || !sain(m.c.n, 17)) return; q.T.push(m); if (q.T.length > 14) q.T.shift(); if (Array.isArray(m.o)) for (const o of m.o) { if (!sain(o, 15)) continue; const v = par(o[0]); if (!v || v.maitre !== num) continue; (v.T ||= []).push({ t: m.t, e: o }); if (v.T.length > 14) v.T.shift(); }
  }
  /* une image fixe d'un camion d'ailleurs : tout ce qui se voit */
  const montreR = (r, o) => { r.v.G.visible = r.v.cabl.visible = o; for (const m of r.v.cro) m.visible = o; r.v.frais = 4; };
  function pose1(q, dt) {
    const [a, b, k, x] = entre(q.T, th - q.off - RETARD), A = a.c, B = b.c, d = q.d, u = B.n.map((v, i) => lerp(A.n[i], v, k)), g = d.g, p = d.pan; q.mode = b.h[5] % 10; q.pst = Math.floor(b.h[5] / 10); q.a = b.h[6]; q.b = b.h[7]; q.x = lerp(a.h[8], b.h[8], k); q.h = [0, 1, 2].map(i => lerp(a.h[i], b.h[i], k)); q.vit = b.h[4]; { let e = b.h[3] - a.h[3]; e = Math.atan2(Math.sin(e), Math.cos(e)); q.y = a.h[3] + e * k; }
    if (sain(B.s, 19)) { const au = B.s.length > 19; /* la semi ou le porte-voiture : chacun garde son modèle */ if (q.r && !!q.r.d.auto !== au) { q.r.d.tracteur?.deteler(); montreR(q.r, false); q.r.place = false; q.r.d.rb.setTranslation({ x: 0, y: -60 - q.num * 8, z: 40 }, true); (q.rs ||= {})[+!au] = q.r; q.r = q.rs[+au] || null; if (q.r) q.r.v.peindre(Number.isInteger(q.c?.r) ? q.c.r : 0xb3141a); } if (!q.r) { q.r = j.fabriqueR(Number.isInteger(q.c?.r) ? q.c.r : 0xb3141a, q.num, au); q.r.d.loin = true; q.r.d.dormir(true); q.r.d.rb.setBodyType(T_.KinematicPositionBased, true); q.r.place = false; q.r.v.G.visible = false; } const s = B.s, r = q.r.d, lie = !!s[16] && !!d?.sellette && d.f.id === B.i; if (lie && d.semi !== r) d.atteler(r, true); else if (!lie && r.tracteur) r.tracteur.deteler();
      r.charge(0); const a = sain(A.s, 19) ? lerp(A.s[13], s[13], k) : s[13]; const e_ = au ? sain(A.s, 20) ? lerp(A.s[19], s[19], k) : s[19] : 0; if (r.rampe.a !== a || au && r.ram !== e_) { r.rampe.a = a; if (au) r.ram = e_; r.poseRampes(); } if (au && e_ > .7) r.mesure(); r.beq = s[14]; r.air = !!s[15]; r.boue = s[18]; r.porte = veh(s[17]); const vr = -(s[7] * r.R[2] + s[8] * r.R[5] + s[9] * r.R[8]); for (const w of r.roues) { w.y = w.R; w.rot += vr / w.R * dt; } if (q.r.place && !q.r.v.G.visible) montreR(q.r, true); }
    else if (q.r?.place) { q.r.d.tracteur?.deteler(); montreR(q.r, false); q.r.place = false; q.r.d.rb.setTranslation({ x: 0, y: -60 - q.num * 8, z: 40 }, true); }
    if (!d || A.i !== d.f.id || B.i !== d.f.id) return; d.charge(0);
    [d.volant, , d.regime, d.puissance, d.frein, d.hyd, d.boue, g.yaw, g.el, g.ext, p.h, p.phi, p.ext, p.ang] = u; d.sens = B.n[1]; d.retenue = u[16]; if (sain(B.e, 6)) { [d.air1, d.air2, d.rapport, d.gasoil] = B.e; d.auto = AUTO[B.e[4]] || null; d.rangement = B.e[5] === 2 ? true : B.e[5]; } if (sain(B.j, 7)) { let ca, cb, mou; [d.pct, d.charge_, d.cap, d.garde, ca, cb, mou] = B.j; if (d.crochets[0]) d.crochets[0].cable.T = ca * 1000; if (d.crochets[1]) d.crochets[1].cable.T = cb * 1000; d.pieds.forEach((q, i) => { q.kg = B.j[7 + i] || 0; q.mou = !!(mou >> i & 1); }); } for (const [n, bit] of BITS) d[n] = !!(B.f & bit); d.nbP = B.f >> 14 & 7; d.feux = B.f >> 8 & 3; if (d.clign) d.clign = 3;
    if (d.sellette) { /* les rampes sont avec la remorque */ } else if (d.plat && (d.plat.av !== u[14] || d.plat.inc !== u[15])) { d.plat.av = u[14]; d.plat.inc = u[15]; d.equilibre(); } else if (d.fl && (d.cle_ !== g.yaw + g.el * 7 + g.ext * 50)) { d.cle_ = g.yaw + g.el * 7 + g.ext * 50; d.equilibre(); }
    if (d.bras && sain(A.g, 4) && sain(B.g, 4)) { const e = d.bras, u = B.g.map((v, i) => lerp(A.g[i], v, k)); if (u.some((v, i) => Math.abs(v - [e.yaw, e.el, e.pl, e.ext][i]) > 1e-4)) { [e.yaw, e.el, e.pl, e.ext] = u; d.equilibre(); } }
    d.pieds.forEach((s, i) => { if (B.p[i * 2] === undefined) return; s.sort = lerp(A.p[i * 2], B.p[i * 2], k); s.verin = lerp(A.p[i * 2 + 1], B.p[i * 2 + 1], k); }); const vz = d.vz = -(B.b[7] * d.R[2] + B.b[8] * d.R[5] + B.b[9] * d.R[8]), c = Math.tan(d.volant) / (d.f.piv - d.f.e1);
    d.roues.forEach((r, i) => { r.y = lerp(A.r[i] ?? r.R, B.r[i] ?? r.R, k); r.rot += vz / r.R * dt; if (r.dir) r.br = Math.abs(c) < 1e-5 ? 0 : Math.atan((d.f.piv - r.z) / (1 / c + r.x)); });
    d.crochets.forEach((h, i) => { const e = B.h?.[i], f = A.h?.[i]; if (!Array.isArray(e)) return; let v; if (h.cable.fixe && e[0] !== 1) { h.cable.fixe = h.cable.actif = false; h.cable.lam = 0; } if (e[0] === 1 && (v = par(e[1])) && v.ancres[e[2]]) { const n = v.ancres[e[2]]; h.etat = 'pris'; h.cible = { v, l: n.p, nom: n.nom }; const c = h.cable; c.L = e[3]; /* la charge est calculée chez moi : son câble tire pour de bon */ if (v.maitre === Eq.num) { if (!c.fixe || c.B !== v) { c.lam = 0; c.T = 0; } c.fixe = c.actif = true; c.A = d; c.B = v; c.a = d.tete(i); c.b = n.p; } else { c.fixe = c.actif = false; c.T = (e[4] || 0) * 1000; } return; } else if (e[0] === 2 && e.length > 8) { const w = f?.[0] === 2 ? f : e, P = pose([...w.slice(2, 9), 0, 0, 0], [...e.slice(2, 9), 0, 0, 0], k, 0); h.etat = 'libre'; h.cible = null; h.cable.L = e[1]; h.rb.setTranslation({ x: P.p[0], y: P.p[1], z: P.p[2] }, false); h.rb.setRotation(P.q, false); h.charge(0); } else if (e[0] === 3) { const w = f?.[0] === 3 ? f : e; h.etat = 'main'; h.par = e[5] ?? -1; h.cible = null; h.cable.L = e[1]; h.main = [2, 3, 4].map(n => lerp(w[n], e[n], k)); } else { h.etat = 'range'; h.cible = null; h.cable.L = d.plateau ? .4 : .75; } });
    d.remorque = B.m ? par(B.m) || null : null; d.rotule = d.remorque ? { F: (B.z || 0) * 1000, faux: true } : null; if (!d.sellette) d.porte = veh(B.o || 0);
  }
  let colle_ = null; /* ma voiture, sanglée sur le plateau d'un autre */
  /* pendant le calcul : les corps d'ailleurs avancent à la vitesse des nôtres */
  Eq.pas = dt => { if (!Eq.on || !prete) return; th += dt; const portes = new Map(); { const c = colle(); if (c) { const { A } = c; portes.set(c.n, compose({ p: [0, 1, 2].map(i => A.p[i] + A.v[i] * dt), q: A.q }, placeColle(A))); } }
    for (const q of J.values()) { q.but = null; if (!q.d || !q.T.length) continue; const [a, b, k, x] = entre(q.T, th - q.off - RETARD); let P = null; if (q.r && sain(b.c.s, 19) && b.c.s.length > 19 === !!q.r.d.auto) { P = pose(sain(a.c.s, 19) ? a.c.s : b.c.s, b.c.s, k, x); mener(q.r.d.rb, P, !q.r.place); q.r.place = true; } if (a.c.i !== q.d.f.id || b.c.i !== q.d.f.id) continue; q.but = pose(a.c.b, b.c.b, k, x); /* il porte la voiture d'un joueur : elle suit son plateau, sans décalage */ if (sain(b.c.l, 8)) { const F = q.d.sellette ? P : q.but; if (F) portes.set(b.c.l[0], compose(F, b.c.l.slice(1))); } }
    for (const q of J.values()) if (q.but) { mener(q.d.rb, portes.get(q.num) || q.but, !q.place); q.place = true; }
    { const m = j.dep(), P = portes.get(Eq.num); if (colle_ && (colle_ !== m || !P)) { const c = colle_; colle_ = null; c.hors = false; c.arrime = null; c.rb.setBodyType(T_.Dynamic, true); if (c === m) j.dire('Ta voiture n\'est plus sanglée.', 2.4); } if (P && m) { if (!colle_) { colle_ = m; m.dormir(false); m.hors = true; m.parc = true; m.arrime = { range: () => true }; m.rb.setBodyType(T_.KinematicPositionBased, true); j.dire('Ta voiture est sanglée par les roues : on t\'emmène.', 3, 'bien'); } mener(m.rb, P, false); } }
    for (const v of j.cibles) { if (v.maitre === Eq.num || !v.T?.length) continue; const q = J.get(v.maitre); if (!q || q.off === undefined) continue; const t = th - q.off - RETARD, der = v.T[v.T.length - 1]; if (v.fige === der && t > der.t + .3) continue; const [a, b, k, x] = entre(v.T, t); mener(v.rb, pose(a.e.slice(1), b.e.slice(1), k, x), false); v.fige = der; } };
  /* avant le calcul de l'image */
  Eq.avant = (dt, reste, pas) => { for (const h of j.dep()?.crochets || []) { const c = h.cable; if (Eq.on && prete && h.etat === 'pris' && h.cible.v.maitre !== undefined && h.cible.v.maitre !== Eq.num) { const but = maint() - (h.netT || 0) < .6 ? h.net : 0; c.subi = (c.subi || 0) + (but - (c.subi || 0)) * Math.min(1, dt * 12); } else if (c.subi !== undefined) { c.subi = undefined; h.net = 0; } } if (!Eq.on || !prete) return; th = maint() - Math.floor((Math.min(reste + dt, 5 * pas)) / pas) * pas; };
  /* après : ce qui se voit, ce qui s'envoie */
  Eq.apres = (dt, t, cam) => {
    if (!Eq.on || !prete) return; const n = maint(); if (colle_) { colle_.charge(0); colle_.vz = colle_.vitesse(); }
    for (const q of J.values()) { if (!q.T.length || q.off === undefined) continue; if (!q.d) { const c = q.T[q.T.length - 1].h; q.h = c.slice(0, 3); q.mode = c[5]; q.a = c[6]; q.b = c[7]; q.y = c[3]; q.x = c[8]; continue; } pose1(q, dt);
      const pied = q.mode === 1 || q.mode === 2; q.v.conducteur.visible = !q.mode; if (!q.mode) q.v.conducteur.userData.homme?.maj(0, t, q.y, q.x); q.homme.G.visible = pied; if (pied) { { const c = q.mode === 1 && q.pst === 2; q.homme.pst = q.mode === 1 ? q.pst : 0; q.homme.G.position.set(q.h[0] + (c ? Math.sin(q.y) * 1.55 : 0), q.h[1] - .84 + (c ? .13 : 0), q.h[2] + (c ? Math.cos(q.y) * 1.55 : 0)); q.homme.G.rotation.set(c ? -Math.PI / 2 : 0, q.y, 0, 'YXZ'); } { const w = q.mode === 2 && q.a >= 0 ? q.a === Eq.num ? j.dep() : J.get(q.a)?.d : q.d; if (w) q.homme.tc.choisir(idT(w), 1); } q.homme.tc.G.visible = q.mode === 2; q.homme.maj(q.mode === 1 ? q.vit : 0, t); } const e = q.tag, w = q.mode === 3 && (q.a === Eq.num ? j.dep() : J.get(q.a)?.d), o = pied ? [q.h[0], q.h[1] + 1.35, q.h[2]] : (w || q.d).point([0, w ? 5.45 + q.b * .75 : 4.7, -2]); e.position.set(...o); const di = e.position.distanceTo(cam.position); e.visible = di < 420; e.material.opacity = di < 25 ? .75 : 1; q.dist = di; }
    /* chacun à sa place, dans mon camion et dans les autres */
    { const m = j.moi(), v = j.vue(), gens = n => { const l = []; for (const q of J.values()) if (q.mode === 3 && q.a === n) l.push({ s: q.b, c: TEINTES[q.num], y: q.y, x: q.x }); if (m.mode === 3 && m.a === n) l.push({ s: m.b, c: TEINTES[Eq.num], y: m.y, x: m.x, moi: m.dedans }); const c = j.clientBord(n, l.map(g => g.s)); if (c) l.push(c); return l; }; if (dernV && dernV !== v) asseoir(dernV, []); dernV = v; asseoir(v, gens(Eq.num), t); for (const q of J.values()) if (q.d) asseoir(q.v, gens(q.num), t); if (m.mode === 3) for (const q of J.values()) if (q.mode === 3 && q.a === m.a && q.b === m.b && q.num < Eq.num) { j.tasser(); break; } }
    for (const v of j.cibles) { if (v.maitre === Eq.num || v.maitre === undefined) continue; v.charge(0); const e = v.T?.[v.T.length - 1]?.e; if (!e) continue; const f = e[14]; v.tire = !!(f & 1); v.airOK = !!(f & 2); if (v.roues) decode(v, f >> 5); else if (v.sac) v.lit(f >> 5); v.arrime = f & 8 ? { range: () => !!(f & 16), porte: v } : null; if (v.roues) { const z = v.vitesse(); for (const r of v.roues) { r.plan = f & 4 ? AILLEURS : null; r.y = r.R; r.rot += z / r.R * dt; } } }
    if (n - tE >= CADENCE) { tE = n - tE > .3 ? n : tE + CADENCE; montrer(); } if (n - tP > .3) { tP = n; proches(); if (Eq.hote) partage(); }
  };
  const AILLEURS = { ailleurs: true }; let dernV = null;
  /* aider un autre joueur : une touche de sa télécommande, un geste autour de son camion, le crochet qu'on tient, et la réponse */
  Eq.ordre = (n, a, p) => R.dit({ k: 'or', n, a, p }); Eq.geste = (n, t) => R.dit({ k: 'ge', n, t }); Eq.accroche = (n, v, a = 0) => R.dit({ k: 'ac', n, v, a }); Eq.dis = (n, t, d, c) => R.dit({ k: 'rt', n, t, d, c });

  /* ---------- Qui s'occupe de quoi ---------- */
  const tient = (d, v) => d.remorque === v || d.porte === v || d.crochets.some(h => h.etat === 'pris' && h.cible.v === v);
  /* un tracteur et sa semi sont calculés par le même joueur */
  const duo = v => v.avec || v.derriere || null, tientD = (d, v) => tient(d, v) || !!duo(v) && tient(d, duo(v));
  const occupe = (v, sauf) => { if (sauf !== Eq.num && (tientD(j.dep(), v) || j.rem()?.porte === v)) return Eq.nom; for (const q of J.values()) if (q.num !== sauf && (q.d && tientD(q.d, v) || q.r?.d.porte === v)) return q.nom; return ''; };
  function devenir(v, num) { devenir1(v, num); const w = duo(v); if (w && w.ido) devenir1(w, num); }
  function devenir1(v, num) { if (v.maitre === num) return; const avant = v.maitre; v.maitre = num; if (num === Eq.num) { const e = v.T?.[v.T.length - 1]?.e; v.T = null; v.fige = null; v.hors = false; v.rb.setBodyType(T_.Dynamic, true); v.rb.setLinvel(e ? { x: e[8], y: e[9], z: e[10] } : { x: 0, y: 0, z: 0 }, true); v.rb.setAngvel(e ? { x: e[11], y: e[12], z: e[13] } : { x: 0, y: 0, z: 0 }, true); if (v.roues) for (const r of v.roues) { r.plan = r.A = null; r.ap.n = r.ap.a = r.ap.b = 0; r.om = 0; } if (v.arrime?.porte === v) v.arrime = null; v.charge(0); v.tE = 0; if (e && v.roues) { decode(v, e[14] >> 5); v.arr = false; } if (e && v.sac) v.lit(e[14] >> 5); } else { if (avant === Eq.num) j.lacher(v); v.T = []; v.fige = null; v.hors = true; v.rb.setBodyType(T_.KinematicPositionBased, true); } }
  /* je veux l'accrocher, le verrouiller, le sangler */
  Eq.prendre = (v, muet) => { if (!Eq.on || v.maitre === Eq.num) return true; const q = occupe(v, Eq.num); if (q) { if (!muet) j.dire(`${q} s'en occupe déjà.`, 2.4, 'non'); return false; } devenir(v, Eq.num); if (Eq.hote) R.dit({ k: 'pr', i: v.ido, n: 0 }); else R.dit({ k: 'pr', i: v.ido, h: 1 }); return true; };
  /* je veux y accrocher un câble : on peut être plusieurs à lever la même charge */
  Eq.accrocher = v => { if (!Eq.on || v.maitre === Eq.num) return true; const q = occupe(v, Eq.num); if (!q) return Eq.prendre(v); for (const x of J.values()) if (x.d && (x.d.remorque === v || x.d.porte === v || x.r?.d.porte === v)) { j.dire(`${x.nom} l'a déjà chargé.`, 2.4, 'non'); return false; } j.dire(`${q} tient l'autre câble : levez ensemble, doucement.`, 3.5, 'bien'); return true; };
  Eq.occupe = v => Eq.on ? occupe(v, Eq.num) : '';
  /* ce qui est tout près de moi et loin de celui qui le calcule passe chez moi */
  function proches() { const m = j.moi(), d = j.dep(); for (const v of j.cibles) { if (v.maitre === Eq.num || !v.ido) continue; if (tient(d, v)) { if (!occupe(v, Eq.num)) Eq.prendre(v, true); continue; } const e = Math.min(hd(m.p, v.p), hd(d.p, v.p)); if (e > 24) continue; const q = J.get(v.maitre), a = q?.d ? Math.min(hd(q.d.p, v.p), q.mode && q.h ? hd(q.h, v.p) : 1e9) : 1e9; if (a > e + 8 && !occupe(v, Eq.num)) Eq.prendre(v, true); } }

  /* ---------- Le monde partagé ---------- */
  const entP = () => { const E = j.ent(); return { mode: E.mode, nom: E.nom, mission: E.mission, offres: E.offres, objets: E.objets, agrandi: !!E.agrandi, terrain: !!E.terrain, portail: !!E.portail, cones: E.cones, fixes: E.fixes, garde: E.garde || [], equipe: E.equipe || {}, stock: E.stock, heure: j.O.heure, temps: j.O.temps }; }, resume = e => JSON.stringify([e.mode, e.mission?.id, e.mission?.etape, e.mission?.cl, e.offres.map(o => o.id), e.objets, e.agrandi, e.terrain, e.portail, e.cones, e.fixes, e.garde.map(g => [g.id, g.et, g.pas, g.sl]), e.equipe, e.heure, e.temps, e.stock.z, e.stock.r, e.stock.c.map(c => [c.l.length, c.e])]);
  function partage(force) { const e = entP(), c = resume(e); if (c === clef && !force) return; clef = c; R.dit({ k: 'ent', e }); }
  Eq.ajoute = v => { if (!Eq.on || !Eq.hote) return; v.ido = ++ido; v.maitre = 0; v.def.ido = v.ido; R.dit({ k: 'aj', d: defi(v) }); };
  Eq.retire = v => { if (Eq.on && Eq.hote && v.ido) R.dit({ k: 're', i: v.ido }); for (const q of J.values()) if (q.r?.d.porte === v) q.r.d.porte = null; for (const q of J.values()) if (q.d) { if (q.d.remorque === v) q.d.remorque = q.d.rotule = null; if (q.d.porte === v) q.d.porte = null; for (const h of q.d.crochets) if (h.cible?.v === v) { h.etat = 'range'; h.cible = null; } } };
  const defi = v => ({ k: v.def.k, t: v.def.t, c: v.def.c || 0, cle: v.def.cle || '', lie: v.def.lie || '', o: v.def.o || 0, i: v.ido, m: v.maitre, e: objet(v) });
  Eq.valide = d => d && (d.k === 'b' || d.k === 'r' ? typeof d.t === 'number' && d.t > 0 && d.t < 40 : d.k === 'c' && Object.hasOwn(CLIENTS, d.t)) && typeof d.i === 'number' && sain(d.e, 15);
  Eq.poser = (v, d) => { v.ido = d.i; v.maitre = undefined; const e = d.e; v.rb.setTranslation({ x: e[1], y: e[2], z: e[3] }, true); v.rb.setRotation({ x: e[4], y: e[5], z: e[6], w: e[7] }, true); devenir(v, d.m); v.T = [{ t: -1e9, e }]; v.charge(0); };
  Eq.prep = (v, k, x) => { if (Eq.on && v.ido) R.dit({ k: 'et', i: v.ido, e: k, x: k === 'pn' ? x : x ? 1 : 0 }); };
  Eq.balises = l => { if (Eq.on) R.dit({ k: 'bal', l }); };
  Eq.porte = P => { if (Eq.on) R.dit({ k: 'po', c: P.c, b: P.but }); };
  Eq.facture = f => { if (Eq.on && Eq.hote) R.dit({ k: 'fac', f }); };
  Eq.degats = v => { if (Eq.invite) R.dit({ k: 'deg', v, h: 1 }); };
  Eq.client = s => R.dit({ k: 'cli', s, h: 1 });
  Eq.stock = o => R.dit({ k: 'stk', o, h: 1 }); Eq.repare = v => { avR += v; if (avR > .04) { R.dit({ k: 'rep', v: avR, h: 1 }); avR = 0; } }; let avR = 0;
  Eq.accepter = i => R.dit({ k: 'acc', i, h: 1 });
  Eq.parle = t => { t = String(t).trim().slice(0, 160); if (!t || !Eq.on) return; R.dit({ k: 'dit', t }); j.salon(Eq.nom, t, TEINTES[Eq.num]); };
  Eq.camion = () => { if (Eq.on) R.dit({ k: 'cam', c: j.carte() }); };

  /* ---------- Les joueurs ---------- */
  const carteSaine = c => c && typeof c.id === 'string' && Object.hasOwn(FICHES, c.id) && Array.isArray(c.t) && c.t.length === 3 && c.t.every((x, i) => Number.isInteger(x) && x >= 0 && x <= (i === 2 ? ALU : 0xffffff)) && (c.r === undefined || Number.isInteger(c.r) && c.r >= 0 && c.r <= 0xffffff) && (c.n === undefined || typeof c.n === 'string');
  function habille(q, c) { if (!carteSaine(c)) return; if (FICHES[c.id].voiture && !autoPrete(c.id)) { q.veut = c; chargerAuto(c.id).then(() => { if (J.get(q.num) === q && q.veut === c) habille(q, c); }).catch(() => { }); return; } q.veut = null; if (q.r && c.r !== undefined) q.r.v.peindre(c.r); if (q.d && q.c?.id === c.id) { q.c = c; q.v.peindre(...c.t); finition(q.v.M, c.t[2]); j.nomme(q.v, c.n, c.t[0]); return; } if (q.d) j.demonte(q); q.c = c; const { d, v } = j.fabrique(c.id, c.t, q.num); j.nomme(v, c.n, c.t[0]); q.d = d; q.v = v; q.place = false; d.loin = true; d.dormir(true); d.rb.setBodyType(T_.KinematicPositionBased, true); d.rb.setTranslation({ x: 0, y: -60 - q.num * 8, z: 0 }, true); d.charge(0); q.T = q.T.filter(m => m.c.i === c.id); }
  function entreJ(num, nom, c) { if (J.has(num)) sort(num, true); const q = { num, nom: String(nom || 'Joueur').slice(0, 18), T: [], off: undefined, homme: modeleHomme(), mode: 0 }; q.homme.G.visible = false; scene.add(q.homme.G); q.tag = etiquette(q.nom, TEINTES[num]); q.tag.visible = false; scene.add(q.tag); J.set(num, q); j.balisesEncore(); habille(q, c); return q; }
  function sort(num, muet) { const q = J.get(num); if (!q) return; J.delete(num); j.balisesRecues(num, null); if (q.d) j.demonte(q); if (q.r) { j.demonte(q.r); q.r = null; } scene.remove(q.homme.G, q.tag); if (!muet) { j.salon('', `${q.nom} est parti.`); if (Eq.hote) for (const v of j.cibles) if (v.maitre === num) { devenir(v, 0); R.dit({ k: 'pr', i: v.ido, n: 0 }); } } }

  function message(num, m, fil) {
    if (Eq.hote && fil.num < 0) { // quelqu'un frappe à la porte
      if (m.k !== 'salut') return; const refus = t => { fil.dit(0, { k: 'non', t }); setTimeout(() => fil.coupe(), 800); }; if (m.v !== PROTO) return refus('Vos deux jeux n\'ont pas la même version. Fermez et relancez tous les deux.'); if (J.size >= MAX - 1) return refus('La partie est complète.'); if (!carteSaine(m.c)) return refus('Demande illisible.');
      let n = 1; while (J.has(n)) n++; fil.num = n; const pris = Eq.joueurs().map(q => q.nom); let nom = String(m.nom || 'Joueur').slice(0, 18); if (pris.includes(nom)) nom = `${nom} ${n + 1}`.slice(0, 18);
      fil.dit(0, { k: 'oui', num: n, nom, ent: entP(), portes: j.portes(), objets: j.cibles.filter(v => v.ido).map(defi), joueurs: [{ num: 0, nom: Eq.nom, c: j.carte() }, ...[...J.values()].map(q => ({ num: q.num, nom: q.nom, c: q.c }))], places: [j.dep().p, ...Eq.places()].map(p => p.map(r2)) });
      R.dit({ k: 'arr', num: n, nom, c: m.c }, null, n); entreJ(n, nom, m.c); j.salon('', `${nom} rejoint la partie.`); j.sonne(); Eq.change?.(); return;
    }
    if (Eq.invite && !prete && m.k !== 'oui' && m.k !== 'non') { if (attente.length < 500) attente.push([num, m]); return; }
    const deHote = num === 0, q = J.get(num); switch (m.k) {
      case 'oui': if (Eq.invite && deHote && !prete) accueil(m); break; case 'non': if (deHote) coupure(String(m.t)); break;
      case 'arr': if (deHote && Number.isInteger(m.num) && m.num > 0 && m.num < MAX && m.num !== Eq.num) { entreJ(m.num, m.nom, m.c); j.salon('', `${m.nom} rejoint la partie.`); Eq.change?.(); } break;
      case 'par': if (deHote) { sort(m.num); Eq.change?.(); } break; case 'fin': if (deHote) coupure('L\'hôte a fermé la partie.'); break; case 'ciao': if (Eq.hote) depart(num); break;
      case 'ent': if (deHote && Eq.invite && m.e && Array.isArray(m.e.offres) && Array.isArray(m.e.objets)) j.recoitEnt(m.e); break;
      case 'aj': if (deHote && Eq.valide(m.d)) { const v = j.ajoute({ ...m.d, p: [0, -40, 0], q: { x: 0, y: 0, z: 0, w: 1 } }); Eq.poser(v, m.d); } break; case 're': if (deHote) { const v = par(m.i); if (v) j.retire(v); } break;
      case 'pr': { const v = par(m.i); if (!v) break; if (Eq.hote) { if (!occupe(v, num)) devenir(v, num); R.dit({ k: 'pr', i: v.ido, n: v.maitre }); } else if (deHote && Number.isInteger(m.n) && m.n >= 0 && m.n < MAX) devenir(v, m.n); break; }
      case 'et': { const v = par(m.i); if (v?.roues && m.e === 'pn' && Number.isInteger(m.x) && m.x >= 0 && m.x < 13) v.pn = m.x; else if (v?.roues && Object.hasOwn(ETATS, m.e) && m.e !== 'arr') v[m.e] = !!m.x; break; } case 'bal': if (q) j.balisesRecues(num, m.l); break;
      case 'po': j.porteRecue(String(m.c), m.b ? 1 : 0); break; case 'fac': if (deHote && Eq.invite) j.factureRecue(m.f); break; case 'deg': if (Eq.hote && m.v > 0 && m.v < 1e5) j.degatsRecus(m.v); break;
      case 'cli': if (Eq.hote) j.clientRecu(num, m.s); break;
      case 'stk': if (Eq.hote && m.o && typeof m.o === 'object') j.stockRecu(m.o); break;
      case 'rep': if (Eq.hote && m.v > 0 && m.v < .5) j.repareRecu(m.v); break;
      case 'acc': if (Eq.hote) { const r = j.accepter(m.i); if (r) fil.dit(0, { k: 'mot', t: r }); } break; case 'mot': if (deHote) j.dire(String(m.t), 3.5, 'non'); break;
      case 'or': if (q && m.n === Eq.num && Array.isArray(m.a)) j.ordre(q, m.a.filter(x => typeof x === 'string').slice(0, 8), +m.p || 0); break; case 'ge': if (q && m.n === Eq.num) j.geste(q, String(m.t)); break; case 'ac': if (q && m.n === Eq.num) j.accroche(q, +m.v, m.a | 0); break; case 'rt': if (q && m.n === Eq.num) j.dire(String(m.t).slice(0, 160), clamp(+m.d || 2, .5, 6), m.c === 'non' || m.c === 'bien' ? m.c : ''); break;
      case 'dit': if (q && typeof m.t === 'string') { j.salon(q.nom, m.t.slice(0, 160), TEINTES[q.num]); j.sonne(1); } break; case 'cam': if (q) habille(q, m.c); break;
    }
  }
  const depart = num => { const f = R.fils.find(f => f.num === num); if (f) { R.enleve(f); setTimeout(() => f.coupe(), 200); } R.dit({ k: 'par', num }, null, num); sort(num); Eq.change?.(); };
  async function accueil(m) { try { Eq.num = m.num; R.num = m.num; Eq.nom = m.nom; await j.entrerChez(m, Eq); for (const q of m.joueurs) if (q && q.num !== Eq.num && Number.isInteger(q.num) && q.num >= 0 && q.num < MAX) entreJ(q.num, q.nom, q.c); prete = true; for (const [n, x] of attente.splice(0)) message(n, x, null); Eq.camion(); Eq.etat = ''; Eq.reussi?.(); } catch (e) { console.error(e); coupure('L\'arrivée dans la partie a échoué.'); } }
  const demarre = () => { Eq.on = true; tE = tP = 0; clef = ''; /* fenêtre réduite : le jeu continue à calculer sans dessiner */ if (!ouvrier) try { ouvrier = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); let d = 0; ouvrier.onmessage = () => { const n = maint(); if (document.hidden && Eq.on) j.fond(Math.min(.05, n - d)); d = n; }; } catch { } };
  function arret() { if (colle_) { const c = colle_; colle_ = null; c.hors = false; c.arrime = null; c.rb.setBodyType(T_.Dynamic, true); } Eq.on = false; prete = false; if (dernV) { asseoir(dernV, []); dernV = null; } attente.length = 0; for (const n of [...J.keys()]) sort(n, true); { const n = Eq.num; Eq.num = 0; for (const v of j.cibles) { if (v.maitre !== undefined && v.maitre !== n) { v.maitre = undefined; devenir(v, 0); } v.maitre = undefined; v.ido = 0; } } ouvrier?.terminate(); ouvrier = null; R?.fermer(); R = null; }
  async function coupure(t) { if (!Eq.on && !R) return; const inv = Eq.invite, entre = prete; if (Eq.refus) { const f = Eq.refus; arret(); Eq.hote = false; f(new Error(t)); return; } arret(); Eq.hote = false; if (inv && entre) await j.rentrer(t); Eq.change?.(); }

  /* Ouvrir sa partie : renvoie le code */
  Eq.heberger = async nom => { if (Eq.on) return Eq.code; Eq.nom = nom; R = new Reseau({ message, etat: recoit, depart: n => { R.dit({ k: 'par', num: n }, null, n); sort(n); Eq.change?.(); }, coupure }); try { Eq.code = await R.heberger(); } catch (e) { R.fermer(); R = null; throw e; } Eq.hote = true; Eq.num = 0; ido = 0; for (const v of j.cibles) { v.ido = ++ido; v.maitre = 0; } demarre(); prete = true; return Eq.code; };
  Eq.rejoindre = async (code, nom) => { if (Eq.on) await Eq.quitter(); Eq.hote = false; Eq.nom = nom; R = new Reseau({ message, etat: (n, m) => prete && recoit(n, m), depart: () => { }, coupure }); try { await R.rejoindre(code); } catch (e) { R.fermer(); R = null; throw e; } Eq.code = code; demarre(); await new Promise((ok, non) => { const t = setTimeout(() => { Eq.refus?.(new Error('L\'hôte ne répond pas.')); arret(); }, 90000), fini = f => x => { clearTimeout(t); Eq.reussi = Eq.refus = null; f(x); }; Eq.reussi = fini(ok); Eq.refus = fini(non); R.dit({ k: 'salut', v: PROTO, nom, c: j.carte(), h: 1 }); }); };
  Eq.quitter = async muet => { if (!Eq.on) return; const inv = Eq.invite, entre = prete; R.dit(inv ? { k: 'ciao', h: 1 } : { k: 'fin' }); await new Promise(f => setTimeout(f, 120)); arret(); Eq.hote = false; if (inv && entre) await j.rentrer('', muet); else await j.ferme?.(muet); Eq.change?.(); };
  Eq.adieu = () => { if (Eq.on) try { R.dit(Eq.invite ? { k: 'ciao', h: 1 } : { k: 'fin' }); } catch { } };
  return Eq;
}
