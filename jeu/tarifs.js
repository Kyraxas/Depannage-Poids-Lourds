// Dépannage Poids Lourds : les consommables, leurs prix, et ce que chaque chose peut en contenir.
export const PRIXPNEU = 390, PLACESP = 4, PORT = 45, PLACEZ = 24, MAXBORD = 4, DELAI = 45, LRACK = 2.66;
/* w : place prise sur une étagère, deux : on en met deux l'un derrière l'autre, pal : rangement sur une palette [en x, en z, en hauteur] */
export const ARTICLES = {
  pneu: { nom: 'Pneu de camion 315/80 R 22,5', un: 'le pneu de camion', pl: 'pneus de camion', prix: PRIXPNEU, w: .37, pal: [1, 1, 4], texte: 'Pour changer les pneus de tes camions, et pour le fourgon pneus.' },
  pneuV: { nom: 'Pneu de voiture', un: 'le pneu de voiture', pl: 'pneus de voiture', prix: 105, w: .21, pal: [1, 1, 5], texte: 'Pour les voitures de ton garage.' },
  huile: { nom: 'Huile moteur et filtres, 20 L', un: 'le bidon d\'huile', pl: 'bidons d\'huile', prix: 185, w: .33, deux: true, pal: [3, 2, 2], texte: 'Trois pour la vidange d\'un camion, un pour une voiture.' },
  frein: { nom: 'Plaquettes et disques, un essieu', un: 'le carton de freins', pl: 'cartons de freins', prix: 370, w: .44, deux: true, pal: [2, 1, 3], texte: 'Un carton par essieu pour un camion, un seul pour une voiture.' },
  jerrican: { nom: 'Jerrican de gazole, 20 L', un: 'le jerrican de gazole', pl: 'jerricans de gazole', prix: 38, w: .21, deux: true, pal: [4, 2, 1], texte: 'À mettre dans le coffre : il en faut un pour dépanner une panne sèche.' },
  liquide: { nom: 'Liquide de refroidissement, 5 L', un: 'le bidon de liquide', pl: 'bidons de liquide', prix: 24, w: .15, deux: true, pal: [5, 2, 2], texte: 'À mettre dans le coffre : il en faut un pour un moteur qui chauffe.' },
  sac: { nom: 'Réservoir pliable 8 000 L', un: 'le réservoir pliable', pl: 'réservoirs pliables', prix: 1900, w: 1.80, pal: [1, 2, 1], texte: 'Pour vider une citerne avec le fourgon d\'assistance. Il ne sert qu\'une fois.' },
};
export const IDS = Object.keys(ARTICLES), COFFRE = ['jerrican', 'liquide'];
const nb = l => { const n = {}; for (const i of l) n[i] = (n[i] || 0) + 1; return n; };
/* une étagère se remplit de gauche à droite, le même article ensemble */
export const largeur = l => Object.entries(nb(l)).reduce((a, [i, n]) => a + ARTICLES[i].w * Math.ceil(n / (ARTICLES[i].deux ? 2 : 1)), 0);
export const loge = (l, id) => largeur([...l, id]) <= LRACK + 1e-6;
export function etagere(l) { const n = nb(l), r = []; let x = -LRACK / 2; for (const id of IDS) { const A = ARTICLES[id], k = A.deux ? 2 : 1; for (let i = 0; i < (n[id] || 0); i++) { const c = Math.floor(i / k), e = i % k; r.push({ id, x: x + A.w * (c + .5), z: k > 1 ? (e ? .25 : -.25) : 0 }); } x += A.w * Math.ceil((n[id] || 0) / k); } return r; }
/* la livraison : des palettes, un article par palette */
export function palettes(l) { const n = nb(l), r = []; for (const id of IDS) { const [a, b, c] = ARTICLES[id].pal; for (let q = n[id] || 0; q > 0; q -= a * b * c) r.push({ id, n: Math.min(q, a * b * c) }); } return r; }
/* un stock venu d'une sauvegarde ou d'un ami : on ne garde que ce qui tient debout */
export const STOCK = () => ({ z: [], r: {}, c: [] }), BORD = () => ({ jerrican: 2, liquide: 2 });
const liste = (l, m) => Array.isArray(l) ? l.filter(i => Object.hasOwn(ARTICLES, i)).slice(0, m) : [];
export function stockSain(s) { const q = STOCK(); if (!s || typeof s !== 'object') return q; q.z = liste(s.z, 80); for (const k of Object.keys(s.r || {}).slice(0, 60)) if (/^\d+$/.test(k) && Array.isArray(s.r[k])) q.r[k] = [liste(s.r[k][0], 40), liste(s.r[k][1], 40)]; if (Array.isArray(s.c)) q.c = s.c.slice(0, 12).map(c => ({ l: liste(c?.l, 40), t: +c?.t || 0, e: c?.e ? 1 : 0 })).filter(c => c.l.length); return q; }
/* applique un mouvement de stock ; racks : les numéros des racks posés */
export function mouvement(s, o, racks) {
  const A = o && Object.hasOwn(ARTICLES, o.id || '') && o.id, R = () => racks.includes(+o.ou) && (o.lv === 0 || o.lv === 1) ? (s.r[o.ou] ||= [[], []])[o.lv] : null;
  if (o?.a === 'c') { const l = liste(o.l, PLACEZ); if (!l.length || l.length > libreZ(s)) return false; s.c.push({ l, t: s.c.length ? 12 : DELAI, e: 0 }); return true; } if (!A) return false;
  if (o.a === '+') { if (o.ou === 'z') { s.z.push(A); return true; } const l = R(); if (!l || !loge(l, A)) return false; l.push(A); return true; }
  if (o.a === '-') { const l = o.ou === 'z' ? s.z : R(), i = l ? l.lastIndexOf(A) : -1; if (i < 0) return false; l.splice(i, 1); return true; }
  if (o.a === 'u') { let n = Math.min(40, o.n | 0); if (n < 1 || enRack(s, A) < n) return false; for (const k in s.r) for (const l of s.r[k]) for (let i; n > 0 && (i = l.lastIndexOf(A)) >= 0; n--) l.splice(i, 1); return true; } return false;
}
export const enRack = (s, id) => Object.values(s.r).reduce((a, r) => a + r.flat().filter(i => i === id).length, 0), libreZ = s => PLACEZ - s.z.length - s.c.reduce((a, c) => a + c.l.length, 0);
