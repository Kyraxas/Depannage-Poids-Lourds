// Dépannage Poids Lourds : l'outillage et le mobilier du dépôt. Modèles de Poly Haven (CC0), allégés, une seule image pour tous.
import * as THREE from './three.module.min.js';
import { octets, texture } from './matieres.js';
const D = {}; let F = null, M = null;
export async function chargerProps(Q) {
  const [j, b, d, a, n, f] = await Promise.all([octets('props.json'), octets('props.bin'), texture('props_d.jpg', { srgb: true, t: Q ? 0 : 2048 }), texture('props_a.jpg', { t: Q ? 0 : 1024 }), texture('props_n.jpg', { t: Q ? 0 : 1024 }), texture('props_f.png', { srgb: true })]); Object.assign(D, JSON.parse(new TextDecoder().decode(j))); F = b;
  M = { props: new THREE.MeshStandardMaterial({ map: d, normalMap: n, roughnessMap: a, metalnessMap: a, aoMap: a, roughness: 1, metalness: 1 }), propsF: new THREE.MeshStandardMaterial({ map: f, alphaTest: .42, side: THREE.DoubleSide, roughness: .85 }) };
}
export const matieresProps = () => M || {};
export const taille = id => D[id]?.t || [1, 1, 1];
/* ajoute un modèle, posé au sol en y et tourné de a ; ses morceaux rejoignent le grand maillage du bâtiment */
export function prop(A, id, x, y, z, a = 0, s = 1, rx = 0, rz = 0) {
  const q = D[id]; if (!q || !F) return; for (const k of ['o', 'f']) { const e = q[k]; if (!e) continue; const [nv, ni, p, n, u, i] = e, g = new THREE.BufferGeometry(), N = new Int8Array(F, n, nv * 4), no = new Float32Array(nv * 3), U = new Uint16Array(F, u, nv * 2), uv = new Float32Array(nv * 2); for (let v = 0; v < nv; v++) { for (let c = 0; c < 3; c++) no[v * 3 + c] = N[v * 4 + c] / 127; uv[v * 2] = U[v * 2] / 65535; uv[v * 2 + 1] = U[v * 2 + 1] / 65535; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(F, p, nv * 3).slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(nv < 65536 ? new Uint16Array(F, i, ni) : new Uint32Array(F, i, ni)), 1)); if (s !== 1) g.scale(s, s, s); A.geo(k === 'o' ? 'props' : 'propsF', g, x, y, z, rx, a, rz); }
}
export const PROPS = D;
