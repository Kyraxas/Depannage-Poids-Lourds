// Dépannage Poids Lourds : enregistrer et retrouver une partie. Tout est dans un objet simple, écrit par le launcher et gardé aussi dans la fenêtre.
export const FORMAT = 1, PLACES = ['auto', '1', '2', '3', '4'];
const local = location.hostname === '127.0.0.1' && location.port !== '', r3 = v => Math.round(v * 1e4) / 1e4, l3 = a => Array.from(a, r3), cle = n => 'dplS' + n; let cache = {};
/* Lit toutes les parties, au démarrage */
export async function lire() { cache = {}; for (const n of PLACES) try { const s = localStorage.getItem(cle(n)); if (s) cache[n] = JSON.parse(s); } catch { } if (local) try { const r = await fetch('/_/parties', { cache: 'no-store' }); if (r.ok) { const t = await r.json(); for (const n in t) if (t[n]?.format && !(cache[n]?.quand > t[n].quand)) cache[n] = t[n]; } } catch { } return cache; }
export const parties = () => cache;
export async function ecrire(n, e) { cache[n] = e; const s = JSON.stringify(e); let ok = false; try { localStorage.setItem(cle(n), s); ok = true; } catch { } if (local) try { const r = await fetch('/_/parties?n=' + n, { method: 'POST', body: s, keepalive: s.length < 6e4 }); ok = ok || r.ok; } catch { } return ok; }
export async function effacer(n) { delete cache[n]; try { localStorage.removeItem(cle(n)); } catch { } if (local) try { await fetch('/_/parties?n=' + n, { method: 'DELETE' }); } catch { } }

const corps = c => ({ p: l3([...c.p]), q: l3([c.q.x, c.q.y, c.q.z, c.q.w]) });
const poser = (c, s) => { c.rb.setTranslation({ x: s.p[0], y: s.p[1] + .004, z: s.p[2] }, true); c.rb.setRotation({ x: s.q[0], y: s.q[1], z: s.q[2], w: s.q[3] }, true); c.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); c.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); c.charge(0); };
const SIMPLES = ['marche', 'air1', 'air2', 'parc', 'blocage', 'pdf', 'feux', 'gyro', 'plaques', 'km', 'travail', 'clign', 'ralenti', 'boue', 'gasoil'];
/* cibles : tout ce qu'on peut accrocher, toujours dans le même ordre */
export function photo({ flotte, cibles, monde }) {
  return { format: FORMAT, quand: Date.now(), ...monde, cibles: cibles.map(c => ({ ...corps(c), tire: !!c.tire, airOK: !!c.airOK })),
    flotte: flotte.map(d => { const s = { id: d.f.id, ...corps(d), g: { yaw: r3(d.g.yaw), el: r3(d.g.el), ext: r3(d.g.ext) }, pieds: d.pieds.map(p => [r3(p.sort), r3(p.verin)]), pan: { h: r3(d.pan.h), phi: r3(d.pan.phi), ext: r3(d.pan.ext), ang: r3(d.pan.ang || 0) }, vol: r3(d.volant), plat: d.plat ? { av: r3(d.plat.av), inc: r3(d.plat.inc) } : undefined, remorque: d.remorque ? cibles.indexOf(d.remorque) : -1, porte: d.porte ? cibles.indexOf(d.porte) : -1 }; for (const k of SIMPLES) if (d[k] !== undefined) s[k] = typeof d[k] === 'number' ? r3(d[k]) : d[k];
      if (d.bras) s.bras = [d.bras.yaw, d.bras.el, d.bras.pl, d.bras.ext].map(r3); if (d.semi) s.semi = { ...corps(d.semi), a: r3(d.semi.rampe.a) }; s.crochets = d.crochets.map(h => h.etat === 'pris' ? { e: 'pris', c: cibles.indexOf(h.cible.v), a: h.cible.nom, L: r3(h.cable.L) } : h.etat === 'range' ? { e: 'range' } : { e: 'libre', L: r3(h.cable.L), p: l3(h.etat === 'main' ? h.main : h.p) }); return s; }) };
}
export function rendre(e, { flotte, cibles }) {
  for (const d of flotte) { if (d.rotule) d.deverrouille(); d.desangle?.(); for (const h of d.crochets) if (h.etat !== 'range') h.remise?.(); d.dormir(false); }
  e.cibles.forEach((s, i) => { const c = cibles[i]; if (!c) return; poser(c, s); c.airOK = s.airOK; });
  for (const s of e.flotte) { const d = flotte.find(d => d.f.id === s.id); if (!d) continue; Object.assign(d, { vz: 0, demarre: 0, auto: null, rangement: false, frein: 0, gaz: 0, volant: s.vol || 0 }); for (const k of SIMPLES) if (s[k] !== undefined) d[k] = s[k]; d.regime = d.marche ? 600 : 0; Object.assign(d.g, s.g, { vy: 0, ve: 0, vx: 0 }); s.pieds.forEach(([a, b], i) => { if (d.pieds[i]) { d.pieds[i].sort = a; d.pieds[i].verin = b; } }); Object.assign(d.pan, s.pan, { vh: 0, vp: 0, vx: 0 }); if (d.plat && s.plat && !d.semi) Object.assign(d.plat, s.plat); if (d.bras) { d.bras = d.repos_(); if (s.bras?.length === 4) [d.bras.yaw, d.bras.el, d.bras.pl, d.bras.ext] = s.bras; } for (const r of d.roues) { r.om = 0; } poser(d, s); if (d.semi) { if (s.semi) { poser(d.semi, s.semi); d.semi.rampe.a = s.semi.a; d.semi.rampe.va = 0; d.semi.poseRampes(); for (const r of d.semi.roues) r.om = 0; } else d.placer(); d.joint.l = [0, 0, 0]; d.joint.lr = 0; } d.equilibre?.();
    s.crochets.forEach((q, i) => { const h = d.crochets[i]; if (!h || q.e === 'range') return; if (q.e === 'pris') { const v = cibles[q.c], a = v?.ancres.find(a => a.nom === q.a); if (a) { h.accroche(v, a); h.cable.L = q.L; return; } } h.libere(); if (q.p) h.place(q.p); h.cable.L = q.L || h.cable.L; });
    if (s.remorque >= 0 && cibles[s.remorque]) { const v = cibles[s.remorque]; d.verrouille(v); v.airOK = !!e.cibles[s.remorque].airOK; } if (s.porte >= 0 && cibles[s.porte] && d.plateau) { d.plan.calc(); cibles[s.porte].charge(0); d.sangle(cibles[s.porte]); } }
}
