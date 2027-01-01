// Dépannage Poids Lourds : le balisage. Un triangle et huit cônes dans le coffre du camion ; on les pose à pied, on les reprend, une voiture peut les renverser.
import * as THREE from './three.module.min.js';
import { RAPIER } from './phys.js';
import { hauteur, distRoute } from './monde.js';
import { Atelier, modeleCone, std } from './modeles.js';
export const LOT = { c: 8, t: 1 };
/* ce que chaque signal impose aux voitures : vitesse en m/s, distance avant, distance après */
export const EFFET = { c: [7.5, 52, 7], t: [12.5, 75, 42], g: [10.5, 42, 9] };
const r2 = v => Math.round(v * 100) / 100, PI = Math.PI;
function modeleTriangle() {
  const A = new Atelier(), M = { rouge: std(0xe01a1a, .32, .05, { emissive: 0x5a0505 }), orange: std(0xff6a13, .55), noir: std(0x17191b, .6), fer: std(0xa4abaf, .35, .9) }, p = [0, 1, 2].map(i => [Math.sin(i * 2 * PI / 3) * .30, .36 + Math.cos(i * 2 * PI / 3) * .30]);
  p.forEach((a, i) => { const b = p[(i + 1) % 3], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const s of [-1, 1]) { A.b('rouge', l + .03, .046, .006, x, y, s * .006, .002, 0, 0, r); const k = .80; A.b('orange', l * k - .04, .020, .004, x * k, .36 + (y - .36) * k, s * .006, .001, 0, 0, r); } A.b('noir', l + .05, .054, .008, x, y, 0, .002, 0, 0, r); });
  for (const s of [-1, 1]) { A.b('fer', .46, .010, .022, 0, .030, s * .10, .003, 0, s * .55); A.b('noir', .03, .016, .03, .19 * s, .018, .20, .004); A.b('noir', .03, .016, .03, .19 * s, .018, -.20, .004); } A.b('fer', .05, .11, .012, 0, .085, 0, .003); return A.fin(M);
}
const COR = { c: [.18, .03, .18], t: [.24, .02, .22] };
export class Balisage {
  constructor(S, scene) { this.S = S; this.scene = scene; this.l = []; this.main = null; this.autres = new Map(); this.remise = { c: [], t: [] }; this.cle = ''; }
  modele(t) { const m = this.remise[t].pop() || (t === 'c' ? modeleCone() : modeleTriangle()); m.traverse?.(o => { o.castShadow = true; }); m.visible = true; this.scene.add(m); return m; }
  rend(t, m) { m.removeFromParent(); this.remise[t].push(m); }
  reste(t) { return LOT[t] - this.l.filter(q => q.t === t).length - (this.main?.[t] || 0); }
  /* ce qu'il y a dans le coffre, en mots */
  coffre(auto) { const c = auto ? 0 : this.reste('c'), t = this.reste('t'); return [c ? `${c > 1 ? `les ${c} cônes` : 'le cône'}` : '', t ? 'le triangle' : ''].filter(Boolean).join(' et '); }
  prendre(auto) { const m = this.main ||= { c: 0, t: 0 }, c = auto ? 0 : this.reste('c'), t = this.reste('t'); m.c += c; m.t += t; }
  ranger() { this.main = null; }
  get suivant() { return !this.main ? '' : this.main.t ? 't' : this.main.c ? 'c' : ''; }
  ajoute(t, p, q) {
    const W = this.S.w, rb = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...p).setRotation(q).setLinearDamping(.3).setAngularDamping(t === 'c' ? .6 : 1.2)), g = this.S.groupes('charge'), col = d => W.createCollider(d.setCollisionGroups(g), rb), [x, y, z] = COR[t];
    if (t === 'c') { col(RAPIER.ColliderDesc.cylinder(.03, .2).setTranslation(0, .03, 0).setMass(4).setFriction(.8)); col(RAPIER.ColliderDesc.cone(.34, .14).setTranslation(0, .4, 0).setMass(1.2).setFriction(.5)); } else { col(RAPIER.ColliderDesc.cuboid(x, y, z).setTranslation(0, .02, 0).setMass(5).setFriction(.9)); col(RAPIER.ColliderDesc.cuboid(.26, .24, .012).setTranslation(0, .36, 0).setMass(.5).setFriction(.5)); }
    const e = { t, rb, m: this.modele(t), p: [...p], haut: 1 }; this.l.push(e); this.suit(e); return e;
  }
  suit(e) { const p = e.rb.translation(), q = e.rb.rotation(); e.p = [p.x, p.y, p.z]; e.q = q; e.haut = 1 - 2 * (q.x * q.x + q.z * q.z); e.m.position.set(p.x, p.y, p.z); e.m.quaternion.set(q.x, q.y, q.z, q.w); }
  /* devant celui qui le pose, tourné comme lui */
  poser(p, yaw) { const t = this.suivant; if (!t) return ''; this.main[t]--; const x = p[0] - Math.sin(yaw) * .85, z = p[2] - Math.cos(yaw) * .85; this.ajoute(t, [x, hauteur(x, z) + .02, z], { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }); if (!this.main.c && !this.main.t) this.main = null; return t; }
  oter(e) { this.S.w.removeRigidBody(e.rb); this.rend(e.t, e.m); this.l.splice(this.l.indexOf(e), 1); }
  ramasser(e) { this.oter(e); (this.main ||= { c: 0, t: 0 })[e.t]++; }
  /* tout revient au coffre */
  vider() { for (const e of [...this.l]) this.oter(e); this.main = null; }
  maj() { for (const e of this.l) { if (e.rb.isSleeping() && e.ok) continue; this.suit(e); e.ok = true; if (e.p[1] < -40) { this.oter(e); return; } } }
  /* ---------- Les autres joueurs, la sauvegarde ---------- */
  etat() { return this.l.map(e => [e.t === 't' ? 1 : 0, r2(e.p[0]), r2(e.p[1]), r2(e.p[2]), ...[e.q.x, e.q.y, e.q.z, e.q.w].map(v => Math.round(v * 1e3) / 1e3)]); }
  rendre(l) { this.vider(); for (const [t, x, y, z, a, b, c, d] of this.sain(l)) this.ajoute(t ? 't' : 'c', [x, y + .01, z], { x: a, y: b, z: c, w: d }); }
  sain(l) { return (Array.isArray(l) ? l : []).filter(e => Array.isArray(e) && e.length === 8 && e.every(v => typeof v === 'number')).slice(0, 9); }
  /* du nouveau à envoyer ? */
  neuf() { const e = this.etat(), c = JSON.stringify(e); if (c === this.cle) return null; this.cle = c; return e; }
  recoit(n, l) { this.part(n); this.autres.set(n, this.sain(l).map(([t, x, y, z, a, b, c, d]) => { const m = this.modele(t ? 't' : 'c'); m.position.set(x, y, z); m.quaternion.set(a, b, c, d); return { t: t ? 't' : 'c', p: [x, y, z], haut: 1 - 2 * (a * a + c * c), m }; })); }
  part(n) { for (const e of this.autres.get(n) || []) this.rend(e.t, e.m); this.autres.delete(n); }
  seul() { for (const n of [...this.autres.keys()]) this.part(n); }
  tous() { return [...this.l, ...[...this.autres.values()].flat()]; }
  /* le chantier est-il bien signalé autour du point p ? quatre cônes près de lui, et le triangle plus loin */
  signale(p) { let c = 0, t = 0; for (const e of this.tous()) { if (e.haut < .7) continue; const d = Math.hypot(e.p[0] - p[0], e.p[2] - p[2]); if (Math.abs(distRoute(e.p[0], e.p[2])) > 7) continue; if (e.t === 'c') { if (d < 45) c++; } else if (d > 14 && d < 140) t++; } return { c, t, ok: c >= 4 && t > 0 }; }
}
