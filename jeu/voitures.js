// Dépannage Poids Lourds : les véhicules des clients, d'après les packs de Comrade1280 (CC BY 4.0). Un fichier par véhicule.
import * as THREE from './three.module.min.js';
import { octets, texture } from './matieres.js';
import { LEGERS, LOURDS, inscrire } from './clients.js';
import { salir } from './modeles.js';
const PI = Math.PI, F = {};
export async function chargerVoitures(Q, avance = () => { }) {
  const l = [...Object.keys(LEGERS), ...Object.keys(LOURDS)], an = [2, 8, 16][Q]; let n = 0; await Promise.all(l.map(async nom => {
    const j = JSON.parse(new TextDecoder().decode(await octets(`v_${nom}.json`))), b = await octets(`v_${nom}.bin`), T = (k, o) => texture(`v_${nom}_${k}.jpg`, { an, ...o }), g = {}; inscrire(nom, j);
    for (const k in j.parts) { const [v, i, p, q, u, x] = j.parts[k], e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, p, v * 3), 3)); e.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, q, v * 4), 4, true)); e.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, u, v * 2), 2)); e.setIndex(new THREE.BufferAttribute(new Uint32Array(b, x, i), 1)); const h = new Float32Array(v), R = k.startsWith('roue') || k === 'disque' ? j.roues[0][2] : 0; for (let a = 0; a < v; a++) h[a] = e.attributes.position.getY(a) + R; e.setAttribute('haut', new THREE.BufferAttribute(h, 1)); g[k] = e; }
    const lourd = nom in LOURDS, [c, m, o, r] = await Promise.all([T('corps', { srgb: true }), T('corps_m', {}), T('optique', { srgb: true }), lourd ? null : T('roue', { srgb: true })]), deco = g.deco ? await texture(`v_${nom}_deco.png`, { srgb: true, an }) : null; for (const t of [c, m, o, r, deco]) if (t) { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
    F[nom] = { j, g, c, m, o, r, deco, lourd }; avance(++n / l.length);
  }));
}
const verre = new THREE.MeshPhysicalMaterial({ color: 0x0b1216, roughness: .04, metalness: 0, transparent: true, opacity: .82, envMapIntensity: 1.3, clearcoat: 1, depthWrite: true });
export function modeleVoiture(nom) {
  const { j, g, c, m, o, r, deco, lourd } = F[nom], G = new THREE.Group(), M = { corps: salir(new THREE.MeshPhysicalMaterial({ map: c, roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1, clearcoat: lourd ? .3 : .8, clearcoatRoughness: .08, envMapIntensity: .8 }), .6), optique: new THREE.MeshStandardMaterial({ map: o, roughness: .15, metalness: 0, emissive: 0xffffff, emissiveMap: o, emissiveIntensity: 0 }) }; if (r) M.roue = salir(new THREE.MeshStandardMaterial({ map: r, roughness: .7 }), 1.1); if (deco) M.deco = new THREE.MeshStandardMaterial({ map: deco, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -1 });
  const pose = (k, mat, p = G) => { const x = new THREE.Mesh(g[k], mat); x.castShadow = mat !== verre && k !== 'deco'; x.receiveShadow = true; p.add(x); return x; }; pose('corps', M.corps); pose('verre', verre); if (g.optique) pose('optique', M.optique); if (deco) pose('deco', M.deco);
  const za = Math.min(...j.roues.map(r => r[1])), W = j.roues.map(q => { const a = new THREE.Group(), s = new THREE.Group(), k = lourd && q[1] > za + .2 ? 'roue_ar' : 'roue', n = new THREE.Group(); pose(k, lourd ? M.corps : M.roue, n); if (g.disque) pose('disque', M.corps, a).rotation.y = Math.sign(q[0]) === Math.sign(j.c[0]) ? 0 : PI; if (Math.sign(q[0]) !== Math.sign(j.c[0])) n.rotation.y = PI; s.add(n); a.add(s); G.add(a); return { a, s }; });
  return { G, M, maj(v, dt, t) { v.roues.forEach((r, i) => { const q = W[i]; q.a.position.set(r.x, r.y, r.z); q.a.rotation.y = r.br; q.s.rotation.x = -r.rot; }); M.optique.emissiveIntensity = !v.tire && !v.arrime && t % .9 < .45 ? 1.6 : 0; } };
}
