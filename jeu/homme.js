// Dépannage Poids Lourds : l'opérateur. Corps MakeHuman (CC0), tenue taillée pour le jeu ; les matières (bandes réfléchissantes, peau, coutures) sont calculées à l'écran.
import * as THREE from './three.module.min.js';
import { clamp, lerp } from './phys.js';
import { LOIN } from './ombre.js';
import { octets } from './matieres.js';
import { Atelier, std, toile, lisser, NEIGE } from './modeles.js';
import { lireGant, GANT, telecommande, mainsCivil } from './telecommande.js';
const V3 = THREE.Vector3, PI = Math.PI, P = {}; let D, D3, VOL, POSE;
const BR = 'float hH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nH(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hH(i),hH(i+vec3(1,0,0)),f.x),mix(hH(i+vec3(0,1,0)),hH(i+vec3(1,1,0)),f.x),f.y),mix(mix(hH(i+vec3(0,0,1)),hH(i+vec3(1,0,1)),f.x),mix(hH(i+vec3(0,1,1)),hH(i+vec3(1,1,1)),f.x),f.y),f.z);}float bd(float x,float a,float b){float w=fwidth(x)*.7+1e-5;return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}';
/* code : fixe C (couleur), R (rugosité), Mt (métal), E (lueur) selon la position au repos vP, vO.x (creux) et vO.y (repère du vêtement) */
function tissu(code, o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => { LOIN(s); s.uniforms.uNg = o.abri ? { value: 0 } : NEIGE; if (o.t) s.uniforms.tT = { value: o.t }; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 oc;${o.plie ? 'attribute vec3 repos;' : ''}varying vec3 vP;varying vec2 vO;varying vec3 vNr;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=${o.plie ? 'repos' : 'position'};vO=oc;vNr=normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec2 vO;varying vec3 vNr;uniform float uNg;${o.t ? 'uniform sampler2D tT;' : ''}${BR}`).replace('#include <map_fragment>', `vec3 C=vec3(.5);float R=.86,Mt=0.,E=0.,n1=nH(vP*9.),n2=nH(vP*46.),n3=nH(vP*210.);${code}
C*=mix(1.,.42,clamp(vO.x,0.,1.));float sw=uNg*smoothstep(.55,.9,inverseTransformDirection(normalize(vNormal),viewMatrix).y+(n2-.5)*.7)*.8;C=mix(C,vec3(.8,.84,.9),sw);Mt*=1.-sw;diffuseColor.rgb=C;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=R;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=Mt;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=C*E;'); };
  m.customProgramCacheKey = () => 'tissu' + (o.plie ? 'p' : '') + code.length + code.slice(0, 40); return m;
}
const BANDE = (c, t) => `{float b=${c};C=mix(C,vec3(.62,.65,.67)*(.9+.2*n3),b);R=mix(R,.34,b);Mt=mix(Mt,.55,b);${t || ''}}`;
const MA = []; let dos = null; function matieresHomme(abri) {
  if (MA[+!!abri]) return MA[+!!abri]; dos ||= toile(1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 178px Condense'; g.fillText('DÉPANNAGE', w / 2, h / 2 + 8, w - 40); });
  return MA[+!!abri] = {
    gilet: tissu(`C=vec3(.86,.215,.012)*(.93+.10*n1+.05*n3);E=.05;float ax=abs(vP.x),av=step(vP.z,-.01);float h=bd(vP.y,.945,.995)+bd(vP.y,1.105,1.155);h=max(h,bd(ax,.088,.134)*step(1.13,vP.y));C=mix(C,vec3(.66,.72,.02),max(bd(vP.y,.937,1.003),max(bd(vP.y,1.097,1.163),bd(ax,.080,.142)*step(1.13,vP.y)))*(1.-h));${BANDE('h')}float z=av*bd(vP.x,-.006,.006)*step(vP.y,1.32);C=mix(C,vec3(.02),z);R=mix(R,.5,z);if(vNr.z>.2){vec2 u=vec2((vP.x+.155)/.31,(vP.y-1.0145)/.0775);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float a=texture2D(tT,u).a;C=mix(C,vec3(.03,.03,.035),a);}}float ou=smoothstep(.852,.847,vP.y);C=mix(C,vec3(.03),ou);C*=1.-.35*smoothstep(.62,.9,nH(vP*7.+3.))*smoothstep(1.2,.85,vP.y);`, { t: dos.t || dos, abri }),
    blouson: tissu(`C=vec3(.60,.70,.012)*(.93+.10*n1+.05*n3);E=.05;float m=step(-.5,vO.y);C=mix(C,vec3(.020,.026,.045),bd(vO.y,-.85,-.75)*0.);${BANDE('m*bd(vO.y,.56,.74)')}C*=1.-.30*smoothstep(.55,.9,nH(vP*8.+9.));`, { abri }),
    pantalon: tissu(`C=vec3(.018,.026,.050)*(.85+.4*n1)*(.9+.25*n3);float l=abs(vP.x),fr=step(vP.z,.0);${BANDE('bd(vP.y,.285,.335)')}float g=bd(vP.y,.435,.600)*smoothstep(.02,-.02,vP.z)*bd(l,.075,.195);C=mix(C,vec3(.010,.011,.014)*(1.+.8*n3),g);C+=vec3(.16,.13,.09)*.55*smoothstep(.45,.95,nH(vP*11.)*.7+nH(vP*31.)*.4)*(smoothstep(.45,.10,vP.y)+.55*g);`, { abri, plie: abri }),
    bottes: tissu(`float s=smoothstep(.034,.030,vP.y);C=mix(vec3(.105,.055,.028)*(.7+.6*n1),vec3(.012),s);R=mix(.62,.9,s);C=mix(C,vec3(.17,.14,.10),.7*smoothstep(.42,.8,nH(vP*23.)*.6+nH(vP*70.)*.45)*smoothstep(.13,.01,vP.y));`, { abri, plie: abri }),
    peau: tissu(`float ax=abs(vP.x);C=vec3(.50,.265,.175)*(.93+.12*n2+.06*n3);float av=smoothstep(-.06,-.11,vP.z);
float jo=exp(-pow(length(vec2(ax-.042,vP.y-1.635)/vec2(.024,.022)),2.))*av;float ne=exp(-pow(length(vec2(ax,vP.y-1.640)/vec2(.017,.020)),2.))*smoothstep(-.135,-.155,vP.z);float or=smoothstep(.074,.084,ax)*step(1.62,vP.y);C=mix(C,vec3(.52,.20,.135),clamp(jo*.42+ne*.45+or*.45,0.,.7));
float bw=.0045+.0018*sin((1.-clamp(ax/.024,0.,1.))*3.1);float le=smoothstep(1.,.55,length(vec2(ax/.0265,(vP.y-1.6045)/(vP.y>1.6045?.0072:.0098))))*av;C=mix(C,vec3(.40,.145,.115),le*.75);R=mix(.52,.40,le);
float ba=smoothstep(1.625,1.608,vP.y+.016*smoothstep(.03,.07,ax)-.030*smoothstep(.055,.072,ax))*smoothstep(-.035,-.055,vP.z)*smoothstep(1.535,1.560,vP.y-(vP.z+.12)*.35);float mo=exp(-pow(length(vec2(ax/.026,(vP.y-1.619)/.0065)),4.))*av;float gr=nH(vP*vec3(900.,520.,900.));C=mix(C,vec3(.105,.070,.050),clamp((ba+mo)*(1.-le),0.,1.)*(.42+.42*gr));
float sy=1.6925+.004*sin(ax*95.)-.22*max(0.,ax-.042);float so=smoothstep(.0052,.0030,abs(vP.y-sy))*smoothstep(.010,.016,ax)*smoothstep(.056,.044,ax)*av;C=mix(C,vec3(.075,.045,.030),so*(.55+.45*gr));
C=mix(C,vec3(.09,.06,.045),smoothstep(.0,.015,vP.z+.02)*smoothstep(1.60,1.63,vP.y)*smoothstep(.086,.074,ax)*(.7+.3*gr));C*=1.-.35*exp(-pow(length(vec2((ax-.030)/.019,(vP.y-1.678)/.011)),2.))*av;`, { abri }),
    oeil: tissu('float a=vO.y;vO;C=mix(vec3(.62,.58,.55),vec3(.10,.14,.13),smoothstep(.930,.940,a));C=mix(C,vec3(.004),smoothstep(.9880,.9905,a));R=.08;C*=1./mix(1.,.42,clamp(vO.x,0.,1.));', { abri }),
    casque: new THREE.MeshPhysicalMaterial({ color: 0xf2f2ee, roughness: .34, clearcoat: .3 }), casquette: std(0x1b2126, .88), noir: std(0x15171a, .6), stop: std(0xc31414, .4), sangle: std(0x17191c, .85) };
}
/* les clients en panne : doudoune sans manches, veste et jean, quatre tenues */
const TENUES = [['.030,.050,.120', '.012,.016,.030', 0x1b2a44], ['.170,.022,.030', '.030,.030,.034', 0x2a2c30], ['.085,.110,.060', '.050,.038,.024', 0x4a4a3a], ['.330,.235,.140', '.022,.045,.060', 0x5b2320]], CIV = []; let peauM = null;
function matieresCivil(abri, n) {
  const k = n * 2 + abri; if (CIV[k]) return CIV[k]; const [v, g, c] = TENUES[(n - 1) % 4], b = matieresHomme(abri);
  return CIV[k] = { ...b, casquette: std(c, .9),
    gilet: tissu(`C=vec3(${g})*(.9+.25*n1+.08*n3);R=.62;float q=abs(fract(vP.y*17.)-.5)*2.;C*=.62+.38*smoothstep(.0,.22,1.-q);float z=step(vP.z,-.01)*bd(vP.x,-.006,.006);C=mix(C,vec3(.30),z);Mt=.6*z;C*=1.-.0*vO.y;`, { abri }),
    blouson: tissu(`C=vec3(${v})*(.88+.24*n1+.06*n3);R=.9;C*=1.-.22*smoothstep(.55,.9,nH(vP*8.+9.));`, { abri }),
    pantalon: tissu('C=vec3(.050,.082,.160)*(.8+.3*n1)*(.86+.28*n3);C=mix(C,vec3(.16,.21,.31),.35*exp(-pow((abs(vP.x)-.105)/.045,2.))*smoothstep(.95,.62,vP.y)*smoothstep(.1,.3,vP.y));R=.95;', { abri, plie: abri }),
    bottes: tissu('float s=smoothstep(.030,.026,vP.y);C=mix(vec3(.045,.028,.018)*(.8+.4*n1),vec3(.35,.34,.32),s);R=mix(.5,.8,s);', { abri, plie: abri }) };
}
export async function chargerHomme() {
  D = JSON.parse(new TextDecoder().decode(await octets('homme.json'))); const b0 = await octets('homme.bin'); [VOL, POSE] = await Promise.all(['gant_volant', 'gant_pose'].map(lireGant)); const D2 = JSON.parse(new TextDecoder().decode(await octets('homme2.json'))), b2 = await octets('homme2.bin'); D3 = JSON.parse(new TextDecoder().decode(await octets('homme3.json'))); const b3 = await octets('homme3.bin');
  for (const [T, b, k] of [...Object.keys(D).map(k => [D, b0, k]), [D2, b2, 'blouson_main'], [D3, b3, 'blouson_pass'], [D3, b3, 'blouson_vol']]) { if (!Array.isArray(T[k]) || T[k].length !== 6) continue; const [n, m, p, q, o, i] = T[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, p, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, q, n * 4), 4, true)); g.setAttribute('oc', new THREE.BufferAttribute(new Float32Array(b, o, n * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, i, m), 1)); P[k] = g; }
  // poids des jambes : hanche puis genou, d'après la hauteur au repos
  const [hx, hy, hz] = D.jambes.upperleg01, [, ky] = D.jambes.lowerleg01, lis = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (const k of ['pantalon', 'bottes']) { const p = P[k].attributes.position, n = p.count, I = new Uint8Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), d = x > 0 ? 1 : 0, h = lis(hy + .02, hy - .11, y), c = lis(ky + .055, ky - .055, y), e = y > hy - .16 ? lis(-.035, .035, Math.abs(x)) * .5 + .5 : 1; I.set([0, 1 + d * 2, 2 + d * 2, 1 + (1 - d) * 2], i * 4); W.set([1 - h, h * (1 - c) * e, h * c, h * (1 - c) * (1 - e)], i * 4); } P[k].setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); P[k].setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
}
/* Jambes assises : la jambe suit une ligne courbe à la hanche, au genou et à la cheville, sans écraser le tissu.
   th : cuisse, ti : tibia vers l'avant, ec : genoux écartés. La semelle finit à la hauteur rendue. */
const lisse = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, YH = 1.02, PASY = .002;
function ligne(th, ti) {
  const { upperleg01: h, lowerleg01: k, foot: f } = D.jambes, ax = y => y > k[1] ? lerp(h[2], k[2], (h[1] - y) / (h[1] - k[1])) : lerp(k[2], f[2], clamp((k[1] - y) / (k[1] - f[1]), 0, 1)), ph = y => th * lisse(h[1] + .06, h[1] - .12, y) - (th - ti) * lisse(k[1] + .07, k[1] - .07, y) - ti * lisse(.165, .07, y);
  const L = [[YH, ax(YH), 0]]; for (let i = 1; i <= YH / PASY; i++) { const y = YH - i * PASY, [cy, cz] = L[i - 1], a = ph(y + PASY / 2), dz = ax(y) - ax(y + PASY); L.push([cy - PASY * Math.cos(a) - dz * Math.sin(a), cz - PASY * Math.sin(a) + dz * Math.cos(a), ph(y)]); } return { L, ax, sol: L[L.length - 1][0] };
}
const assis_ = new Map();
function assoir(th, sol, ec) {
  const cle = [th, sol, ec].map(x => x.toFixed(3)).join(); if (assis_.has(cle)) return assis_.get(cle); let a = -.5, b = 1.35; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (ligne(th, Math.max(m, 0)).sol < sol) a = m; else b = m; } const { L, ax } = ligne(th, Math.max(a, 0)), hz = D.jambes.upperleg01[2], te = Math.tan(ec), r = {};
  for (const k of ['pantalon', 'bottes']) {
    const g = P[k], p = g.attributes.position, n = g.attributes.normal, N = p.count, X = new Float32Array(N * 3), M = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = clamp((YH - y) / PASY, 0, L.length - 1.001), j = e | 0, u = e - j, A = L[j], B = L[j + 1], a = lerp(A[2], B[2], u), o = z - ax(Math.min(y, YH)), s = Math.sin(a), c = Math.cos(a), Y = y > YH ? y : lerp(A[0], B[0], u) - o * s, Z = y > YH ? z : lerp(A[1], B[1], u) + o * c, w = Math.sign(x) * lisse(0, .07, Math.abs(x)); X.set([x + w * te * Math.max(0, hz - Z), Y, Z], i * 3); const ny = n.getY(i), nz = n.getZ(i); M.set([n.getX(i), ny * c - nz * s, ny * s + nz * c], i * 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(X, 3)); q.setAttribute('normal', new THREE.BufferAttribute(M, 3)); q.setAttribute('oc', g.attributes.oc); q.setAttribute('repos', p); q.setIndex(g.index); r[k] = q;
  }
  assis_.set(cle, r); return r;
}
/* la casquette : calotte ajustée au crâne, visière bombée */
let CASQ = null; function casquette() {
  const X = [], I = [], N = 40, pose = (F, f) => { const b = X.length / 3; for (const p of F) X.push(...p); for (const t of f) I.push(b + t[0], b + t[1], b + t[2]); };
  { const R = [[1.699, .0835, .1130], [1.703, .0865, .1160], [1.720, .0862, .1155], [1.740, .0845, .1120], [1.758, .0790, .1030], [1.774, .0690, .0880], [1.788, .0520, .0650], [1.797, .0300, .0370], [1.8005, .0010, .0010]], P = [], T = []; R.forEach(([y, a, b], r) => { for (let i = 0; i < N; i++) { const t = i / N * PI * 2, s = Math.sin(t), c = Math.cos(t); P.push([a * s, y + .007 * -c * (1 - r / 8), -.048 - b * c]); } }); for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; T.push([a, a + N, b], [b, a + N, b + N]); } pose(P, T); }
  for (const e of [0, 1]) { const P = [], T = [], n = 18, m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const s = i / n * 2 - 1, t = s * 1.12, r = j / m; P.push([(.0855 + r * .004) * Math.sin(t), 1.7065 - r * .010 - .012 * s * s * (1 + r * .5) - e * .0038 * (1 - r * .6), -.048 - .1145 * Math.cos(t) - r * .070 * Math.pow(Math.max(0, 1 - s * s), .55)]); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; T.push(...(e ? [[a, c, b], [b, c, d]] : [[a, b, c], [b, d, c]])); } pose(P, T); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(X.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const maille = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
/* assis : true pour le chauffeur, mains sur le volant (avec vol, il règle aussi ses jambes) ; { sol, th, ec } pour un passager. Sinon debout, télécommande en main. */
export function modeleHomme(assis, civil = 0) {
  const M = civil ? matieresCivil(!!assis, civil) : matieresHomme(assis), G = new THREE.Group(), H = new THREE.Group(), T = new THREE.Group(), A = new Atelier(), nu = D.nuque; G.add(H);
  const blouson = maille(!assis ? P.blouson : assis === true || assis.vol ? P.blouson_vol : P.blouson_pass, M.blouson); H.add(maille(P.gilet, M.gilet), blouson); T.position.set(...nu); H.add(T); const tete = new THREE.Group(); tete.position.set(-nu[0], -nu[1], -nu[2]); T.add(tete); tete.add(maille(P.tete, M.peau), maille(P.yeux, M.oeil));
  /* casque de chantier : calotte nervurée, visière, jugulaire */
  if (!assis && !civil) { const y = -.017, z = -.052, c = [[.1265, 1.735], [.128, 1.739], [.1255, 1.76], [.112, 1.812], [.082, 1.848], [.042, 1.866], [.001, 1.870]], k = lisser(new THREE.LatheGeometry(c.map(a => new THREE.Vector2(...a)), 48), 60); k.scale(.90, 1, 1.10); A.geo('casque', k, 0, y, z); const v = new THREE.CylinderGeometry(.1375, .1425, .010, 48); v.scale(.90, 1, 1.10); A.geo('casque', v, 0, 1.735 + y, z); const vi = new THREE.CylinderGeometry(.112, .118, .007, 36, 1, false, PI * .62, PI * .76); vi.scale(.90, 1, 1.0); A.geo('casque', vi, 0, 1.729 + y, z - .062, -.13); for (const x of [-.036, 0, .036]) A.t('casque', [[x, 1.800 + y, z - .115], [x * .95, 1.848 + y, z - .07], [x * .9, 1.868 - Math.abs(x) * .16 + y, z], [x * .95, 1.846 + y, z + .07], [x, 1.800 + y, z + .112]], .0065, 8, 28); A.b('stop', .058, .030, .004, 0, 1.783 + y, z - .137, .0015, .30); for (const s of [-1, 1]) A.t('sangle', [[s * .083, 1.722, z - .045], [s * .074, 1.66, z - .035], [s * .058, 1.59, z - .038], [s * .022, 1.553, z - .052], [0, 1.549, z - .056]], .0032, 6, 26); tete.add(A.fin(M)); }
  /* en cabine, le casque reste sur la couchette : une casquette */
  else { A.geo('casquette', CASQ ||= casquette(), 0, 0, 0); A.c('casquette', .0075, .006, 'y', 0, 1.802, -.048, 12); tete.add(A.fin(M)); }
  if (civil) { peauM ||= std(0xffffff, .62); peauM.color.setRGB(.47, .25, .165); } const main = (g, s) => { const x = maille(g, civil ? peauM : GANT.m); H.add(x); return x; }; let tc = null, os = null, bas = 0;
  if (assis) {
    const v = assis === true || !!assis.vol, q = assis === true ? {} : assis, m = v ? VOL : POSE, J = assoir(q.th ?? 1.5, q.sol ?? .33, q.ec ?? .14); H.add(maille(J.pantalon, M.pantalon), maille(J.bottes, M.bottes)); if (v) { H.position.set(...D3.dec); for (const g of [m.d, m.g]) G.add(maille(g, GANT.m)); } else { main(m.d); main(m.g); }
  }
  else {
    if (civil) { const Q = new THREE.Group(), B = new Atelier(); for (const m of mainsCivil(Q)) m.traverse(o => { if (o.isMesh) o.material = peauM; }); B.b('noir', .235, .010, .315, 0, -.004, -.020, .003); B.b('papier', .210, .003, .275, 0, .003, -.012, .001); B.b('papier', .200, .002, .262, .004, .0055, -.008, .001, 0, .04, 0); B.b('fer', .085, .010, .022, 0, .008, .125, .003); for (let i = 0; i < 9; i++) B.b('encre', i % 3 ? .15 : .09, .0006, .004, i % 3 ? 0 : -.03, .0068, -.115 + i * .024, .0002, 0, .04, 0); Q.add(B.fin({ ...M, papier: std(0xe9e7df, .9), encre: std(0x6a7078, .9), fer: std(0xb9bec2, .25, .9) })); Q.position.set(0, 1.150, -.356); Q.rotation.x = .55; H.add(Q); blouson.geometry = P.blouson_main; }
    else { tc = telecommande(false); H.add(tc.G); }
    if (tc) { let sangle; { const B = new Atelier(); for (const s of [-1, 1]) { B.t('sangle', [[s * .150, 1.115, -.262], [s * .150, 1.20, -.205], [s * .128, 1.32, -.168], [s * .100, 1.44, -.112], [s * .088, 1.502, -.045], [s * .075, 1.515, .035], [s * .02, 1.47, .125], [0, 1.45, .134]], .0075, 6, 44); } H.add(sangle = B.fin(M)); }
    /* boîtier au ventre, ou petit boîtier à touches tenu devant soi : les bras ne sont pas au même endroit */
    tc.quand = main => { blouson.geometry = main ? P.blouson_main : P.blouson; sangle.visible = !main; tc.G.position.set(0, main ? 1.150 : 1.13, main ? -.356 : -.3); tc.G.rotation.x = main ? .3 : .35; }; tc.choisir('rotator', 1); }
    const [hx, hy, hz] = D.jambes.upperleg01, [kx, ky, kz] = D.jambes.lowerleg01, b = Array.from({ length: 5 }, () => new THREE.Bone()); for (const d of [0, 1]) { const s = d ? 1 : -1; b[1 + d * 2].position.set(s * hx, hy, hz); b[2 + d * 2].position.set(s * (kx - hx), ky - hy, kz - hz); b[0].add(b[1 + d * 2]); b[1 + d * 2].add(b[2 + d * 2]); } G.add(b[0]); G.updateMatrixWorld(true); const sk = new THREE.Skeleton(b); for (const k of ['pantalon', 'bottes']) { const x = new THREE.SkinnedMesh(P[k], M[k]); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; G.add(x); x.bind(sk, new THREE.Matrix4()); } os = b;
  }
  let ry = 0, rx = 0, k = 0;
  /* v : vitesse de marche ; cy, cx : où il regarde, dans son repère */
  const R = { G, H, tc, tete: T, maj(v, t, cy = 0, cx = 0) {
    if (os) { bas += ((R.pst === 1 ? 1 : 0) - bas) * .2; k += (clamp(v / 2, 0, 1) - k) * .2; const w = t * 8.5; for (const d of [0, 1]) { const s = d ? -1 : 1, p = Math.sin(w) * s; os[1 + d * 2].rotation.x = p * .48 * k; os[2 + d * 2].rotation.x = -Math.max(0, Math.cos(w) * s) * .85 * k - .06 * k; if (bas > .01) { os[1 + d * 2].rotation.x += (1.72 - d * .25) * bas; os[2 + d * 2].rotation.x -= (2.35 - d * .1) * bas; } } os[0].position.y = -.50 * bas; H.position.y = -.018 * k * (1 - Math.cos(w * 2)) + Math.sin(t * 1.6) * .0025; H.rotation.y = Math.sin(w) * .05 * k; H.position.y -= .50 * bas; }
    ry += (clamp(cy, -1.05, 1.05) - ry) * .08; rx += (clamp(cx, -.55, .6) - rx) * .08; T.rotation.set(rx, ry, 0, 'YXZ'); }, teinte(c) { for (const o of tete.children) o.traverse(q => { if (q.isMesh && q.material === M.casquette) { q.material = M.casquette.clone(); q.material.color.set(c); } }); } }; G.userData.homme = R; return R;
}
