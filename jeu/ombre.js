// Dépannage Poids Lourds : deux niveaux d'ombre. Une carte fine suit la caméra ; au-delà, une carte de tout le terrain, dessinée une seule fois par éclairage, prend le relais.
import * as THREE from './three.module.min.js';
export const U = { carteLoin: { value: null }, loinA: { value: new THREE.Vector3(1, 1, 1) }, loinB: { value: new THREE.Vector3() }, loinOn: { value: 0 }, carteLampes: { value: null }, nuitOn: { value: 0 }, dedansOn: { value: 1.2 } };
const C = THREE.ShaderChunk, F = 'return mix( 1.0, shadow, shadowIntensity );', i = C.shadowmap_pars_fragment.indexOf(F);
if (i > 0) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('float getShadow(', `uniform sampler2D carteLoin;uniform vec3 loinA,loinB;uniform float loinOn;
float ombreLoin(vec3 c){vec3 q=c*loinA+loinB;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float s=0.;const float t=1./4096.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=step(q.z-.0009,unpackRGBAToDepth(texture2D(carteLoin,q.xy+vec2(x,y)*t*.8)));return s/9.;}
float getShadow(`).replace(F, 'if(loinOn>.5){float bo=smoothstep(.43,.49,max(abs(shadowCoord.x-.5),abs(shadowCoord.y-.5)));if(bo>0.)shadow=mix(shadow,ombreLoin(shadowCoord.xyz),bo);}\n\t\t' + F);
/* Les lampadaires : une carte de la lumière qui tombe au sol, lue par toutes les matières. r : force, g : hauteur du sol, b : l'éclairage des bâtiments, allumé jour et nuit. */
C.lights_pars_begin += '\nuniform sampler2D carteLampes;uniform float nuitOn,dedansOn;\n';
C.lights_fragment_end += `
#ifdef STANDARD
{vec3 pL=cameraPosition-vViewPosition*mat3(viewMatrix);vec4 cL=texture2D(carteLampes,pL.xz/1200.+.5);if(cL.r>.004){float hL=pL.y-(cL.g*100.-20.),nL=dot(normal*mat3(viewMatrix),vec3(0.,1.,0.));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.70,.40)*(cL.r*cL.r*nuitOn*smoothstep(7.2,4.6,hL)*(1.+max(hL,0.)*.12)*(.42+.58*max(nL,0.)));}if(cL.b>.01){float hL=pL.y-(cL.g*100.-20.),nL=dot(normal*mat3(viewMatrix),vec3(0.,1.,0.));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.97,.92)*(cL.b*dedansOn*smoothstep(7.6,6.4,hL)*(.62+hL*.05)*(.62+.38*nL));}}
#endif
`;
/* À appeler dans chaque onBeforeCompile : donne les réglages à la matière. */
export const LOIN = s => { Object.assign(s.uniforms, U); };
THREE.Material.prototype.onBeforeCompile = LOIN;
