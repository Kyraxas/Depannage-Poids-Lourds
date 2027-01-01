// Dépannage Poids Lourds : la circulation. Des voitures et un autobus suivent les routes, freinent, laissent passer et doublent ce qui gêne.
import { RAPIER, clamp } from './phys.js';
import { ROUTES, hauteur, presDe, alea } from './monde.js';
import { convoi } from './voitures.js';
import { EFFET } from './balises.js';
const VOIE = 2.02, PAS_ = 1, PI = Math.PI;
/* ---------- Les parcours : des boucles faites de bouts de routes, une file par sens ---------- */
const bout = (i, a, b, d) => { const l = ROUTES[i].l, n = l.length, o = []; for (let k = a, c = 0; c <= n; c += 3, k = (k + d * 3 + n * 3) % n) { const r = l[k]; o.push({ x: r.x - r.tz * d * VOIE, z: r.z + r.tx * d * VOIE, tx: r.tx * d, tz: r.tz * d, i, k, d }); let e = (b - k) * d; if (ROUTES[i].boucle) e = (e % n + n) % n; if (e < 3) break; } return o; };
/* raccorde deux bouts : on coupe 10 m de chaque côté et on arrondit */
function relie(A, B) { const j = B[0], a = A[A.length - 1]; const J = { x: (a.x + j.x) / 2, z: (a.z + j.z) / 2 }, loin = p => Math.hypot(p.x - J.x, p.z - J.z) > 10; while (A.length > 5 && !loin(A[A.length - 1])) A.pop(); let k = 0; while (k < B.length - 5 && !loin(B[k])) k++; B.splice(0, k); const p = A[A.length - 1], q = B[0], D = p.tx * q.tz - p.tz * q.tx, c = Math.abs(D) > .2 ? (() => { const t = clamp(((q.x - p.x) * q.tz - (q.z - p.z) * q.tx) / D, 2, 16); return { x: p.x + p.tx * t, z: p.z + p.tz * t }; })() : { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }; for (let i = 1; i < 12; i++) { const t = i / 12, u = 1 - t; A.push({ x: u * u * p.x + 2 * u * t * c.x + t * t * q.x, z: u * u * p.z + 2 * u * t * c.z + t * t * q.z, i: -1 }); } }
function parcours(S) {
  // S : [route, départ, arrivée, sens, cède le passage à la fin]
  const M = S.map(s => bout(...s)), O = []; for (let i = 0; i < M.length; i++) if (M.length > 1) relie(M[i], M[(i + 1) % M.length]); const ced = []; let P = []; M.forEach((m, i) => { if (S[i][4]) ced.push(P.length + m.length - 13); P.push(...m); });
  // points tous les mètres
  const L = []; let r = 0; const pc = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], d = Math.hypot(b.x - a.x, b.z - a.z); if (ced.includes(i)) pc.push(L.length); while (r < d) { L.push({ x: a.x + (b.x - a.x) * r / d, z: a.z + (b.z - a.z) * r / d, i: a.i, k: a.k, d: a.d }); r += PAS_; } r -= d; }
  const n = L.length; for (let k = 0; k < 3; k++) { const c = L.map((_, i) => { const a = L[(i + n - 1) % n], b = L[i], d = L[(i + 1) % n]; return [(a.x + b.x * 2 + d.x) / 4, (a.z + b.z * 2 + d.z) / 4]; }); L.forEach((p, i) => { [p.x, p.z] = c[i]; }); }
  L.forEach((p, i) => { const a = L[(i + n - 2) % n], b = L[(i + 2) % n], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; p.y = hauteur(p.x, p.z); });
  for (let i = 0; i < n; i++) { const a = L[(i + n - 4) % n], b = L[(i + 4) % n], k = Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)) / 8, p = L[i]; const vl = p.x < -395 && p.x > -445 && p.z > -45 && p.z < 155 ? 12.5 : p.i === 0 ? 20.5 : p.i === 3 ? 12.5 : 17.5; p.v = Math.min(vl, Math.sqrt(2.3 / Math.max(k, 1e-4))); } for (let t = 0; t < 2; t++) for (let i = n - 1; i >= 0; i--) L[i].v = Math.min(L[i].v, Math.sqrt(L[(i + 1) % n].v ** 2 + 2 * 1.9 * PAS_));
  return { L, n, ced: pc };
}
const lieuJ = (i, e) => { const l = ROUTES[i].l, q = e ? l[l.length - 1] : l[0]; return presDe(q.x, q.z, i); };
export class Trafic {
  constructor(scene, S, nb) {
    this.S = S; const D = i => ROUTES[i].l.length - 1, d0 = lieuJ(1, 0).k, d1 = lieuJ(1, 1).k, l0 = lieuJ(2, 0).k, l1 = lieuJ(2, 1).k, m0 = lieuJ(3, 0).k, m1 = lieuJ(3, 1).k, n0 = 0;
    this.P = [parcours([[0, 0, D(0), 1]]), parcours([[0, D(0), 0, -1]]), parcours([[1, 0, D(1), 1, 1], [0, d1, d0, -1]]), parcours([[1, D(1), 0, -1, 1], [0, d0, d1, 1]]), parcours([[2, 0, D(2), 1, 1], [1, l1, 0, -1, 1], [0, d0, l0, 1]]), parcours([[1, 0, l1, 1], [2, D(2), 0, -1, 1], [0, l0, d0, -1]]), parcours([[3, 0, D(3), 1, 1], [1, m1, 0, -1, 1], [0, d0, m0, -1]]), parcours([[1, 0, m1, 1], [3, D(3), 0, -1, 1], [0, m0, d0, 1]])];
    const R = alea(21), T = ['berline', 'citadine', 'break', 'compact', 'suv', 'coupe', 'monospace', 'pickup', 'toutterrain', 'bus', 'citadine', 'berline', 'compact', 'break', 'monospace', 'suv', 'sport', 'benne'], ordre = [2, 3, 0, 1, 4, 5, 2, 3, 6, 2, 7, 3, 0, 1, 4, 5, 2, 3]; this.A = []; for (let i = 0; i < nb; i++) { const p = this.P[ordre[i % 18]], t = T[i % 18]; this.A.push({ t, p, ip: ordre[i % 18], s: (R() + i * .37) % 1 * p.n, v: 8, lat: 0, latT: 0, libre: 99, att: 0, scan: R() * .1, rot: 0, st: 0, br: 0 }); }
    this.vue = convoi(scene, this.A.map(a => a.t)); this.A.forEach((a, i) => { const f = this.vue.fiches[i]; Object.assign(a, f); a.rb = S.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -40, 0)); S.w.createCollider(RAPIER.ColliderDesc.cuboid(f.l / 2 - .05, f.h / 2 - .14, f.L / 2 - .05).setTranslation(0, f.h / 2 + .1, 0).setFriction(.4).setCollisionGroups(S.groupes('charge')), a.rb); a.X = [0, -40, 0]; }); this.t = 0; this.place();
  }
  pt(a, d, lat = a.lat) { const { L, n } = a.p, s = ((a.s + d) % n + n) % n, i = s | 0, f = s - i, p = L[i], q = L[(i + 1) % n], tx = p.tx + (q.tx - p.tx) * f, tz = p.tz + (q.tz - p.tz) * f; return [p.x + (q.x - p.x) * f + tz * lat, p.y + (q.y - p.y) * f, p.z + (q.z - p.z) * f - tx * lat, tx, tz]; }
  /* ce que le balisage et les gyrophares imposent ici : la vitesse à ne pas dépasser, et y a-t-il des cônes ? signaux : [x, z, sorte] */
  signal(a) { let v = 99; for (const [x, z, k] of this.signaux || []) { const e = x - a.X[0], f = z - a.X[2], av = e * a.D[0] + f * a.D[1], [vm, loin, der] = EFFET[k]; if (av > loin || av < -der || Math.abs(e * a.D[1] - f * a.D[0]) > 9) continue; v = Math.min(v, Math.sqrt(vm * vm + 2 * 1.5 * Math.max(0, av - 14))); } a.vs = v; }
  /* ---------- Une voie bouchée : chacun son tour, comme à un feu de chantier ---------- */
  /* où tombe ce point : route, rang, écart à l'axe */
  proj(x, z) { const c = this.cache ||= new Map(), n = Math.round(x * 3) + ',' + Math.round(z * 3); let q = c.get(n); if (!q) { const p = presDe(x, z); q = { i: p.i, k: p.k, e: p.d, c: (x - p.r.x) * -p.r.tz + (z - p.r.z) * p.r.tx }; if (c.size > 1500) c.clear(); c.set(n, q); } return q; }
  etrangle(obs) {
    const B = [], L = []; for (const o of obs) { if (o[5] || o[6] || Math.hypot(o[3], o[4]) > .6) continue; const q = this.proj(o[0], o[1]); if (q.e > 7.5) continue; const w = o[2] + 1.12, p = Math.abs(q.c - VOIE) < w, m = Math.abs(q.c + VOIE) < w; if (p || m) B.push({ i: q.i, k0: q.k, k1: q.k, p, m }); } B.sort((a, b) => a.i - b.i || a.k0 - b.k0); let c = null; for (const b of B) if (c && c.i === b.i && b.k0 - c.k1 < 26) { c.k1 = b.k1; c.p ||= b.p; c.m ||= b.m; } else L.push(c = b);
    const E = this.E || []; this.E = L.filter(c => c.p !== c.m).map(c => { const sens = c.p ? 1 : -1, v = E.find(e => e.i === c.i && e.sens === sens && e.k0 - 30 < c.k1 && e.k1 + 30 > c.k0); return Object.assign(v || { feu: -sens, but: -sens, t: 0 }, { i: c.i, k0: c.k0 - 5, k1: c.k1 + 5, sens }); });
  }
  /* la prochaine voie bouchée sur mon chemin : à combien, et dans quel sens je la prends */
  voit(a) { a.E = null; if (!this.E?.length) return; const { L, n } = a.p; for (let j = Math.floor(-a.L / 2) - 1; j < 75; j++) { const p = L[((a.s + j | 0) % n + n) % n]; if (p.i < 0) continue; const e = this.E.find(e => e.i === p.i && p.k >= e.k0 && p.k <= e.k1); if (e) { a.E = e; a.De = j - a.L / 2; a.Ed = p.d; return; } } }
  feux(dt) {
    for (const e of this.E || []) { const ici = { 1: 0, '-1': 0 }, file = { 1: 0, '-1': 0 }, b = e.sens, f = -b; for (const a of this.A) if (a.E === e) { if (a.De <= 0) { ici[a.Ed]++; a.sort = e; a.sens = a.Ed; } else if (a.De < 45) file[a.Ed]++; } else if (a.sort === e) { /* il finit de se rabattre */ if (a.lat > .7) ici[a.sens]++; else a.sort = null; } e.t += dt;
      if (!e.feu) { if (!ici[-e.but]) { e.feu = e.but; e.t = 0; } } else if (e.feu === f) { if (file[b] && (e.t > 7 || !file[f])) { e.but = b; e.feu = 0; } } else if (file[f] ? e.t > 11 || !file[b] : !file[b] && !ici[b]) { e.but = f; e.feu = 0; } }
  }
  /* quelqu'un arrive-t-il en face ? */
  enFace(a) { const p = a.p.L[a.s | 0]; for (const b of this.A) if (b !== a && b.v > .5) { const e = b.X[0] - a.X[0], f = b.X[2] - a.X[2], av = e * p.tx + f * p.tz; if (av > -6 && av < 95 && Math.abs(e * p.tz - f * p.tx) < 14 && b.D[0] * p.tx + b.D[1] * p.tz < 0) return true; } return false; }
  /* obs : [x, z, rayon, vitesse x, vitesse z] pour chaque chose sur la route */
  regarde(a, obs) {
    const w = a.l / 2 + .25, max = clamp(a.v * a.v / 5 + 14, 18, 62); let lib = 99, vo = 0, qui = null; const autres = [], prevu = d => a.lat + clamp(a.latT - a.lat, -.55 * (d - a.L * .3), .55 * (d - a.L * .3)); for (const o of obs) if (o[5] !== a && Math.abs(o[0] - a.X[0]) < max + 24 && Math.abs(o[1] - a.X[2]) < max + 24) autres.push(o); if (autres.length) for (let d = a.L / 2; d < max && lib > 98; d += 1.6) { const p = this.pt(a, d, prevu(Math.max(d, a.L * .3))); for (const o of autres) if (Math.hypot(o[0] - p[0], o[1] - p[2]) < o[2] + w) { lib = d - a.L / 2; vo = Math.max(0, o[3] * p[3] + o[4] * p[4]); qui = o[5]; break; } }
    a.libre = lib; a.vo = vo; a.marge = vo < .6 && !a.latT ? 9 : 4.2; const pris = (lat, d0, d1, m = .2) => { for (let d = d0; d < d1; d += 1.6) { const p = this.pt(a, d, lat); for (const o of autres) if (Math.hypot(o[0] - p[0], o[1] - p[2]) < o[2] + w - .25 + m) return true; } return false; };
    a.recule = !a.latT && lib < 7.6 && vo < .6 && a.att > 1.2 && !pris(a.lat, -a.L / 2 - 6, -a.L / 2 - .5);
    if (a.E) { a.att = 0; a.latT = a.Ed === a.E.sens && (a.De <= 0 || a.E.feu === a.Ed && a.De < 17) ? VOIE * 2 : 0; } else if (!a.latT) { if (lib < 16 && vo < .6 && a.v < 3) a.att += qui ? .02 : .1; else a.att = Math.max(0, a.att - .05); if (a.att > 2.4 + a.L * .1) { if (!this.enFace(a) && a.p.L[((a.s | 0) + 12) % a.p.n].i >= 0 && !pris(VOIE * 2, a.L * .4, 44)) { a.latT = VOIE * 2; a.att = 0; } else a.att = Math.min(a.att, 60); } }
    else if (!pris(0, -a.L / 2 - 1.5, a.L / 2 + 13, .5)) a.latT = 0;
    // au cédez-le-passage : on s'arrête s'il vient quelqu'un
    a.stop = 99; for (const c of a.p.ced) { const d = ((c - a.s - a.L / 2) % a.p.n + a.p.n) % a.p.n; if (d > 45) continue; const J = a.p.L[(c + 9) % a.p.n]; let gene = false; for (const o of obs) { if (o[5] === a) continue; const e = J.x - o[0], f = J.z - o[1], r = Math.hypot(e, f), v = Math.hypot(o[3], o[4]); if (r < 60 && v > 1.5 && (e * o[3] + f * o[4]) / (r * v || 1) > .42 && r / v < 5.8 && o[3] * a.D[0] + o[4] * a.D[1] < v * .75) { gene = true; break; } } if (gene && a.cede < 9) a.stop = d; }
  }
  maj(dt, obs, nuit, cam) {
    this.t += dt; const O = obs.slice(); for (const a of this.A) { const c = a.D; for (const e of a.L > 7 ? [-.36, -.12, .12, .36] : [-.25, .25]) O.push([a.X[0] + c[0] * a.L * e, a.X[2] + c[1] * a.L * e, a.l / 2 - .1, c[0] * a.v, c[1] * a.v, a]); }
    if (!this.suivi) { if ((this.tE = (this.tE || 0) - dt) <= 0) { this.tE = .5; this.etrangle(obs); } this.feux(dt); }
    for (const a of this.A) {
      if (!this.suivi) { if ((a.scan -= dt) <= 0) { a.scan = .1; this.signal(a); this.voit(a); this.regarde(a, O); } let vt = Math.min(a.p.L[a.s | 0].v, a.vs ?? 99); if (a.libre < 98) vt = Math.min(vt, a.libre < a.marge ? 0 : Math.sqrt(a.vo * a.vo + 2 * 2.6 * (a.libre - a.marge))); if (a.E && a.De > 0 && a.E.feu !== a.Ed) { /* en face, on laisse la place de se rabattre */ const r = a.De - (a.Ed === a.E.sens ? 4 : 17); vt = Math.min(vt, r < .2 ? 0 : Math.sqrt(2 * 2.2 * r)); } if (a.stop < 98) vt = Math.min(vt, a.stop < 1 ? 0 : Math.sqrt(2 * 2.2 * a.stop)); a.cede = a.stop < 3 && a.v < .5 ? (a.cede || 0) + dt : a.stop > 98 ? 0 : a.cede || 0; if (a.latT || a.lat > .3) vt = Math.min(vt, 8); if (a.recule) vt = -1.3; const u = vt - a.v; a.frein = u < -.4; a.v = Math.max(a.recule ? -1.3 : 0, a.v + clamp(u, -6.5 * dt, 2 * dt)); a.s = (a.s + a.v * dt + a.p.n) % a.p.n; const k = Math.min(2.2, Math.abs(a.v) * .55) * dt; a.lat += clamp(a.latT - a.lat, -k, k); }
      else { a.s = (a.s + a.v * dt + a.p.n) % a.p.n; if (a.ec) { const e = a.ec * Math.min(1, dt * 3); a.s = (a.s + e + a.p.n) % a.p.n; a.ec -= e; } a.lat += clamp(a.latT - a.lat, -1.5 * dt, 1.5 * dt); }
    }
    this.place(dt, nuit, cam);
  }
  place(dt = 0, nuit = false, cam) {
    this.A.forEach((a, i) => { const f = this.pt(a, -a.za), r = this.pt(a, -a.zb), dx = f[0] - r[0], dz = f[2] - r[2], l = Math.hypot(dx, dz) || 1, D = a.D ||= [0, -1], y = (f[1] + r[1]) / 2; D[0] = dx / l; D[1] = dz / l; const c = -(a.za + a.zb) / 2; a.X[0] = (f[0] + r[0]) / 2 - D[0] * c; a.X[2] = (f[2] + r[2]) / 2 - D[1] * c; a.X[1] = y; const cap = Math.atan2(-D[0], -D[1]), tang = Math.atan2(f[1] - r[1], l); a.cap = cap; a.tang = tang; a.rot += a.v * dt / a.R; const g = this.pt(a, -a.za + 1.2), br = Math.atan2(-(g[0] - f[0]), -(g[2] - f[2])) - cap; a.br += (clamp(Math.atan2(Math.sin(br), Math.cos(br)), -.6, .6) - a.br) * Math.min(1, dt * 8); const cy = Math.cos(cap / 2), sy = Math.sin(cap / 2), cx = Math.cos(tang / 2), sx = Math.sin(tang / 2); a.q = { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx }; a.rb.setNextKinematicTranslation({ x: a.X[0], y: a.X[1], z: a.X[2] }); a.rb.setNextKinematicRotation(a.q); if (!dt) { a.rb.setTranslation({ x: a.X[0], y: a.X[1], z: a.X[2] }, true); a.rb.setRotation(a.q, true); } this.vue.pose(i, a, this.t, nuit); }); this.vue.fini(nuit);
  }
  /* la voiture qu'on entend le plus : [distance, vitesse] */
  proche(p) { let m = 1e9, v = 0; for (const a of this.A) { const d = Math.hypot(a.X[0] - p[0], a.X[2] - p[2]); if (d < m) { m = d; v = a.v; } } return [m, v]; }
  etat() { return this.A.flatMap(a => [Math.round(a.s * 10) / 10, Math.round(a.v * 10) / 10, a.latT ? 1 : 0]); }
  recoit(e) { if (!Array.isArray(e) || e.length !== this.A.length * 3 || !e.every(x => typeof x === 'number')) return; this.suivi = true; this.A.forEach((a, i) => { const s = clamp(e[i * 3], 0, a.p.n - .01); let d = s - a.s; if (d > a.p.n / 2) d -= a.p.n; if (d < -a.p.n / 2) d += a.p.n; a.frein = e[i * 3 + 1] < a.v - .3; if (Math.abs(d) > 25) { a.s = s; a.ec = 0; } else a.ec = d; a.v = clamp(e[i * 3 + 1], -2, 40); a.latT = e[i * 3 + 2] ? VOIE * 2 : 0; }); }
  retire() { for (const a of this.A) this.S.w.removeRigidBody(a.rb); this.vue.retire(); }
}
