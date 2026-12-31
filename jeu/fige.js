// Dépannage Poids Lourds : un camion garé devient un seul bloc. Ses centaines de pièces mobiles sont fondues par matière, un petit morceau par image, puis rendues au réveil.
import * as THREE from './three.module.min.js';
const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), M4 = new THREE.Matrix4();
function* fondre(v) {
  const G = v.G, l = new Map(), caches = [], I4 = new THREE.Matrix4(); /* propre à chaque camion : plusieurs se figent en même temps */ G.updateMatrixWorld(true); I4.copy(G.matrixWorld).invert();
  const va = o => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.geometry.attributes.position) { const k = o.material.uuid + o.castShadow + o.receiveShadow + o.renderOrder + (o.geometry.attributes.haut ? 1 : 0); (l.get(k) || l.set(k, []).get(k)).push(o); } for (const c of o.children) va(c); }; for (const c of G.children) if (!c.isLight) va(c);
  const S = new THREE.Group(); yield;
  for (const ms of l.values()) {
    let nv = 0, ni = 0; for (const m of ms) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
    const p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), u = new Float32Array(nv * 2), h = ms[0].geometry.attributes.haut ? new Float32Array(nv) : null, ix = new Uint32Array(ni); let a = 0, b = 0, fait = 0;
    for (const m of ms) { const g = m.geometry, P = g.attributes.position, Q = g.attributes.normal, W = g.attributes.uv, X = g.attributes.haut; M4.multiplyMatrices(I4, m.matrixWorld); N3.getNormalMatrix(M4); const inv = M4.determinant() < 0;
      for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(M4); const o = (a + i) * 3; p[o] = V.x; p[o + 1] = V.y; p[o + 2] = V.z; if (Q) { V.fromBufferAttribute(Q, i).applyMatrix3(N3).normalize(); const e = (a + i) * 4; n[e] = V.x * 127; n[e + 1] = V.y * 127; n[e + 2] = V.z * 127; } if (W) { u[(a + i) * 2] = W.getX(i); u[(a + i) * 2 + 1] = W.getY(i); } if (h) h[a + i] = X.getX(i); }
      const t = g.index?.array, c = g.index ? g.index.count : P.count; for (let i = 0; i < c; i++) ix[b + i] = (t ? t[i] : i) + a; if (inv) for (let i = 0; i < c; i += 3) { const x = ix[b + i]; ix[b + i] = ix[b + i + 1]; ix[b + i + 1] = x; } a += P.count; b += c; fait += P.count; if (fait > 15000) { fait = 0; yield; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); if (h) g.setAttribute('haut', new THREE.BufferAttribute(h, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const m = new THREE.Mesh(g, ms[0].material); m.castShadow = ms[0].castShadow; m.receiveShadow = ms[0].receiveShadow; m.renderOrder = ms[0].renderOrder; S.add(m); caches.push(...ms); yield;
  }
  for (const m of caches) m.visible = false; G.add(S); v.bloc = { S, caches };
}
/* fait avancer la fonte ; tout de suite au chargement, par petits bouts en jeu */
export function geler(v, dUnCoup) { if (v.bloc) return true; v.fonte ||= fondre(v); const t = performance.now(); do { if (v.fonte.next().done) { v.fonte = null; return true; } } while (dUnCoup || performance.now() - t < 2.5); return false; }
export function degeler(v) { v.fonte = null; if (!v.bloc) return; const { S, caches } = v.bloc; v.bloc = null; for (const m of caches) m.visible = true; S.removeFromParent(); for (const m of S.children) m.geometry.dispose(); }
