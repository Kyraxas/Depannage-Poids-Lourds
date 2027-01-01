// Dépannage Poids Lourds : la tôle froissée. Repousse les sommets de l'avant ou de l'arrière d'un modèle, avec du relief, sans toucher aux roues ni au reste.
import * as THREE from './three.module.min.js';
import { bruit } from './monde.js';
const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* z0, z1 : les deux bouts du véhicule. prof : sur quelle longueur ça plie. fort : de combien. g : la graine */
export function froisser(G, { z0, z1, avant, arriere, prof = .9, fort = .42, g = 1 }) {
  G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), v = new THREE.Vector3(), cote = (g * 7.3) % 1 < .5 ? -1 : 1;
  const plie = (x, y, z, d) => { /* d : enfoncement depuis le bout, de 1 au bout à 0 */ const n = bruit(x * 2.3 + g * 3.1, y * 2.1 + g), m = bruit(x * 6.1 + g, y * 5.3 + 9), k = d * (.45 + .55 * lis(-1.3, 1.3, x * cote)) * (1 - .35 * lis(1.3, 3.2, y)); return [x + (n - .5) * .16 * d - x * .05 * d, y - .07 * d * n + (m - .5) * .05 * d, k * fort * (.55 + .75 * n + .22 * m)]; };
  const l = []; G.traverse(m => { if (m.isMesh && !m.userData.porte) l.push(m); });
  for (const m of l) {
    const p0 = m.geometry.attributes.position; if (!p0) continue; M.copy(inv).multiply(m.matrixWorld); I.copy(M).invert(); const T = []; for (let i = 0; i < p0.count; i++) { v.fromBufferAttribute(p0, i).applyMatrix4(M); const a = avant ? 1 - (v.z - z0) / prof : 0, b = arriere ? 1 - (z1 - v.z) / prof : 0; if (a > 0 || b > 0) T.push(i, a > b ? Math.min(1, a) : -Math.min(1, b)); }
    if (!T.length || T.length > p0.count * 2.1) continue; const q = m.geometry.clone(), P = new Float32Array(p0.count * 3); for (let i = 0; i < p0.count; i++) { P[i * 3] = p0.getX(i); P[i * 3 + 1] = p0.getY(i); P[i * 3 + 2] = p0.getZ(i); }
    for (let t = 0; t < T.length; t += 2) { const i = T[t], d = Math.abs(T[t + 1]), s = Math.sign(T[t + 1]), e = lis(0, 1, d); v.fromBufferAttribute(p0, i).applyMatrix4(M); const [x, y, k] = plie(v.x, v.y, v.z, e); v.set(x, y, v.z + s * k).applyMatrix4(I); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    q.setAttribute('position', new THREE.BufferAttribute(P, 3)); /* de nouvelles normales, seulement là où ça a bougé */ const c = new THREE.BufferGeometry(); c.setAttribute('position', q.attributes.position); if (q.index) c.setIndex(q.index); c.computeVertexNormals(); const n0 = m.geometry.attributes.normal, n1 = c.attributes.normal, N = new Float32Array(p0.count * 3), bouge = new Set(); for (let t = 0; t < T.length; t += 2) bouge.add(T[t]); for (let i = 0; i < p0.count; i++) { const o = bouge.has(i) ? n1 : n0; N[i * 3] = o.getX(i); N[i * 3 + 1] = o.getY(i); N[i * 3 + 2] = o.getZ(i); } q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.boundingSphere = q.boundingBox = null; m.geometry = q;
  }
}
