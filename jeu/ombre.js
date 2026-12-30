// Dépannage Poids Lourds : deux niveaux d'ombre. Une carte fine suit la caméra ; au-delà, une carte de tout le terrain, dessinée une seule fois par éclairage, prend le relais.
import * as THREE from './three.module.min.js';
export const U = { carteLoin: { value: null }, loinA: { value: new THREE.Vector3(1, 1, 1) }, loinB: { value: new THREE.Vector3() }, loinOn: { value: 0 } };
const C = THREE.ShaderChunk, F = 'return mix( 1.0, shadow, shadowIntensity );', i = C.shadowmap_pars_fragment.indexOf(F);
if (i > 0) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('float getShadow(', `uniform sampler2D carteLoin;uniform vec3 loinA,loinB;uniform float loinOn;
float ombreLoin(vec3 c){vec3 q=c*loinA+loinB;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float s=0.;const float t=1./4096.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=step(q.z-.0016,unpackRGBAToDepth(texture2D(carteLoin,q.xy+vec2(x,y)*t*.8)));return s/9.;}
float getShadow(`).replace(F, 'if(loinOn>.5){float bo=smoothstep(.43,.49,max(abs(shadowCoord.x-.5),abs(shadowCoord.y-.5)));if(bo>0.)shadow=mix(shadow,ombreLoin(shadowCoord.xyz),bo);}\n\t\t' + F);
/* À appeler dans chaque onBeforeCompile : donne les réglages à la matière. */
export const LOIN = s => { Object.assign(s.uniforms, U); };
THREE.Material.prototype.onBeforeCompile = LOIN;
