// Dépannage Poids Lourds : le déroulé d'une intervention, étape par étape, et le petit plan qui guide jusqu'au client.
import { ROUTES, DALLES, LIEUX_M, HANGAR, N, rect, distRoute, hauteur } from './monde.js';
import * as Ca from './carriere.js';
import { touche } from './commandes.js';
import { aFaire, camionV, OU } from './attirail.js';
export const ZONE = LIEUX_M.depot.zone, lieuDe = m => LIEUX_M[m.dest] || LIEUX_M.depot;
const vl = v => Math.hypot(...v), hd = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), centre = r => [(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2];
/* Le bloc est-il posé sur le plateau de la semi, sans crochet et sans bouger ? */
const surPlateau = (b, s) => { const d = [b.p[0] - s.p[0], b.p[1] - s.p[1], b.p[2] - s.p[2]], R = s.R, x = R[0] * d[0] + R[3] * d[1] + R[6] * d[2], y = R[1] * d[0] + R[4] * d[1] + R[7] * d[2], z = R[2] * d[0] + R[5] * d[1] + R[8] * d[2]; return Math.abs(x) < 1.05 && z > -5.6 && z < 6.1 && y > .9 && y < b.h[1] + 1.75; };
const tousV = (m, j) => m.corps.map((_, i) => j.corps(m, i)).filter(v => v?.roues), NOMS = { tracteur: 'Le tracteur', bachee: 'La semi', semi: 'La semi', porteur: 'Le porteur', bus: 'Le bus', benne: 'La benne', pompiers: 'Le camion de pompiers', citerne: 'La citerne' };
const livre = (m, v, j) => !v.tire && !v.arrime && !v.rampe && !v.avec?.tire && rect(lieuDe(m).zone, v.p[0], v.p[2]) < 3.5 && v.R[4] > .9 && vl(v.v) < .2 && !j.accroche(v);
const arrive = (m, c) => rect(lieuDe(m).zone, c.p[0], c.p[2]) < 1.5;
/* Chaque étape : ce qu'il faut faire, le conseil, la cible et le test. c : le véhicule du client, j : le jeu, m : la mission */
export const ETAPES = {
  aller: { t: 'Va sur place', a: () => 'Suis la flèche du plan.', ou: (m, c) => c.p, ok: (m, c, j) => j.tous().some(p => hd(p, c.p) < 30) },
  prendre: { t: (m, c) => c?.avCasse ? 'Prends-le au panier par l\'arrière' : 'Prends-le au panier par l\'essieu avant', a: (m, c) => `${c?.avCasse ? 'L\'avant est enfoncé : recule dos à lui' : 'Recule face à lui'}, télécommande (${touche('tele')}), panneau 3, puis ${touche('verrou')} pour verrouiller. Avec une grue rotative, lève-la d'abord.`, ou: (m, c) => c.p, ok: (m, c) => c.tire },
  /* l'arbre, la direction et la rampe peuvent se faire dans n'importe quel ordre ; arrivé à destination, c'est trop tard */
  arbre: { t: (m, c) => c?.arr ? 'Bloque sa direction' : 'Démonte l\'arbre de transmission', a: (m, c) => c?.arr ? `À pied, à la portière du conducteur : tiens ${touche('agir')}.` : `À pied, sur le côté, entre les roues : tiens ${touche('agir')}. Sinon la boîte casse en roulant.`, ou: (m, c) => c.arr ? OU.dirB(c) : OU.arbre(c, 1), ok: (m, c) => !camionV(c) || !aFaire(c).some(k => k !== 'rampe') || arrive(m, c), retour: (m, c) => !c.tire && 'prendre' },
  rampe: { t: 'Pose la rampe de feux à l\'arrière', a: () => `À pied, derrière lui : tiens ${touche('agir')}. Lève ensuite le panier pour rouler.`, ou: (m, c) => OU.rampe(c), ok: (m, c) => c.rampe || arrive(m, c), retour: (m, c) => !c.tire && 'prendre' },
  air: { t: 'Branche l\'air', a: () => `À pied près du panier : ${touche('agir')}.`, ou: (m, c) => c.p, ok: (m, c) => c.airOK, retour: (m, c) => !c.tire && 'prendre' },
  sortir: { t: 'Sors-le du fossé jusqu\'à la route', a: () => `Accroche un crochet au châssis et treuille doucement.`, ou: (m, c) => c.p, ok: (m, c) => c.tire || Math.abs(distRoute(c.p[0], c.p[2])) < 5.8 && c.R[4] > .97 },
  relever: { t: 'Remets-le sur ses roues', a: () => 'Accroche les élingues du haut, sors les bêches ou les pieds, puis lève en douceur.', ou: (m, c) => c.p, ok: (m, c, j) => c.R[4] > .965 && vl(c.v) < .15 && !j.accroche(c) },
  /* un ensemble articulé, ou plusieurs véhicules : chacun suit son chemin */
  redresser: { t: 'Redresse l\'ensemble sur ses roues', a: () => 'Place-toi du côté des roues, accroche les élingues du haut, une devant et une derrière, puis lève en douceur. À deux dépanneuses, c\'est plus sûr.', ou: (m, c, j) => (j.corps(m, 1) || c).p, ok: (m, c, j) => tousV(m, j).every(v => v.R[4] > .965 && vl(v.v) < .15 && !j.accroche(v)) },
  deteler: { t: 'Dételle la semi', a: () => `À pied, à côté des béquilles : tiens ${touche('agir')}. Ou tire l'ensemble complet si ton camion est assez fort.`, ou: (m, c, j) => { const r = j.corps(m, 1); return r ? OU.delie(r, 1) : c.p; }, ok: (m, c, j) => !j.corps(m, 1)?.avec || c.tire || arrive(m, c) },
  evacuer: { t: m => `Ramène tout ${lieuDe(m).de}`, a: (m, c, j) => tousV(m, j).map(v => `${NOMS[v.type] || 'La voiture'} : ${livre(m, v, j) ? 'livré' + (NOMS[v.type]?.startsWith('Le') && !NOMS[v.type].startsWith('La') ? '' : 'e') : v.tire || v.arrime || v.avec?.tire ? arrive(m, v) ? v.rampe ? 'libère, puis reprends la rampe' : 'à poser' : 'en route' : arrive(m, v) && v.rampe ? 'reprends la rampe de feux' : 'à prendre'}.`).join(' '), ou: (m, c, j) => { const z = centre(lieuDe(m).zone), t = j.tire(), L = tousV(m, j); if (t && L.includes(t)) return z; const r = L.filter(v => !livre(m, v, j) && !v.tire && !v.arrime && !v.avec?.tire), p = j.moi(); return r.length ? r.reduce((a, b) => hd(a.p, p) < hd(b.p, p) ? a : b).p : z; }, ok: (m, c, j) => tousV(m, j).every(v => livre(m, v, j)) },
  ramener: { t: m => `Amène-le ${lieuDe(m).de}`, a: m => m.dest && m.dest !== 'depot' ? 'Cadre jaune au sol. Suis la flèche du plan.' : 'Cadre jaune au sol, à gauche du hangar.', ou: m => centre(lieuDe(m).zone), ok: (m, c) => rect(lieuDe(m).zone, c.p[0], c.p[2]) < 1.5, retour: (m, c) => !c.tire && rect(lieuDe(m).zone, c.p[0], c.p[2]) > 1.5 && 'prendre' },
  poser: { t: (m, c) => c && !c.tire && c.rampe ? 'Reprends ta rampe de feux' : 'Pose-le et libère-le', a: (m, c) => c && !c.tire && c.rampe ? `À pied, derrière lui : ${touche('agir')}.` : `Baisse le panier, puis ${touche('verrou')} pour libérer. Reprends ensuite la rampe de feux.`, ou: m => centre(lieuDe(m).zone), ok: (m, c, j) => !c.tire && !c.rampe && rect(lieuDe(m).zone, c.p[0], c.p[2]) < 2 && vl(c.v) < .15 && !j.accroche(c), retour: (m, c) => rect(lieuDe(m).zone, c.p[0], c.p[2]) > 4 && (c.tire ? 'ramener' : 'prendre') },
  monter: { t: 'Monte-le dessus avec le treuil', a: () => `Recule face à lui, télécommande (${touche('tele')}), ${touche('ranger')} pour descendre le plateau ou les rampes, puis accroche le treuil à l'anneau.`, ou: (m, c) => c.p, ok: (m, c) => c.roues.every(r => r.plan) },
  sangler: { t: 'Sangle, puis range le plateau ou les rampes', a: () => `${touche('sangler')} pour sangler, ${touche('ranger')} pour ranger.`, ou: (m, c) => c.p, ok: (m, c) => c.arrime && c.arrime.range(), retour: (m, c) => !c.arrime && !c.roues.every(r => r.plan) && 'monter' },
  rapporter: { t: m => `Amène-le ${lieuDe(m).de}`, a: m => m.dest && m.dest !== 'depot' ? 'Cadre jaune au sol. Suis la flèche du plan.' : 'Cadre jaune au sol, à gauche du hangar.', ou: m => centre(lieuDe(m).zone), ok: (m, c) => rect(lieuDe(m).zone, c.p[0], c.p[2]) < 4, retour: (m, c) => !c.arrime && rect(lieuDe(m).zone, c.p[0], c.p[2]) > 4 && 'monter' },
  descendre: { t: 'Descends-le doucement dans la zone', a: () => `${touche('ranger')} pour tout sortir, enlève les sangles et déroule le treuil.`, ou: m => centre(lieuDe(m).zone), ok: (m, c, j) => !c.arrime && c.roues.every(r => !r.plan) && rect(lieuDe(m).zone, c.p[0], c.p[2]) < 3 && vl(c.v) < .2 && !j.accroche(c), retour: (m, c) => rect(lieuDe(m).zone, c.p[0], c.p[2]) > 14 && 'rapporter' },
  lever: { t: 'Lève le bloc', a: () => 'Cale le camion, accroche l\'anneau et lève.', ou: (m, c, j) => j.corps(m, 1).p, ok: (m, c, j) => { const b = j.corps(m, 1); return j.accroche(b) && b.p[1] - b.h[1] - hauteur(b.p[0], b.p[2]) > .5; } },
  charger: { t: 'Pose-le sur le plateau, puis décroche', a: () => 'Bien au milieu, et sans choc.', ou: (m, c) => c.p, ok: (m, c, j) => { const b = j.corps(m, 1); return surPlateau(b, c) && !j.accroche(b) && vl(b.v) < .12; }, retour: (m, c, j) => { const b = j.corps(m, 1); return !j.accroche(b) && !surPlateau(b, c) && vl(b.v) < .1 && 'lever'; } },
};
/* ---------- Réparer sur place : on tient la touche près du bon endroit ---------- */
const nez = c => Math.min(...c.s.boites.map(b => b[5] - b[2])), capot = (m, c) => c.point([0, .9, nez(c) - .25]), roue = (m, c) => { const r = c.roues[m.roue % c.roues.length]; return c.point([r.x + Math.sign(r.x) * .45, r.R, r.z]); }, trappe = (m, c) => c.point([1.25, .8, c.leger ? 1.2 : .6]), portiere = (m, c) => c.point([c.leger ? -1.15 : -1.5, .9, c.leger ? -.3 : nez(c) + 1.3]);
const REPARE = {
  cric: [roue, 6, 'desserrer les écrous et lever au cric', 'Desserre et lève au cric'], roue: [roue, 8, 'changer la roue', 'Change la roue'], boulons: [roue, 5, 'redescendre et serrer les écrous', 'Redescends et serre les écrous'],
  capot: [capot, 2.5, 'ouvrir et regarder', 'Ouvre et regarde'], booster: [capot, 5, 'brancher le booster', 'Branche le booster'], lancer: [portiere, 3, 'essayer de démarrer', 'Essaie de démarrer'],
  refroidir: [capot, 9, 'arroser le radiateur', 'Fais refroidir le moteur'], liquide: [capot, 5, 'remplir le liquide de refroidissement', 'Refais le niveau du liquide'], bidon: [trappe, 7, 'verser le bidon', 'Verse le bidon dans le réservoir'],
};
for (const k in REPARE) { const [ou, s, geste, t] = REPARE[k]; ETAPES[k] = { t, a: () => `À pied, près du repère : tiens ${touche('agir')}. Le camion doit rester à moins de 30 m.`, ou, tenir: s, geste, ok: m => m.avance >= 1 }; }
/* fait avancer la mission ; renvoie 'pas' si une étape est franchie, 'fin' si tout est fait */
export function suivre(m, j) {
  const c = j.corps(m, 0); if (!c) return ''; const e = ETAPES[m.etapes[m.etape]]; if (!e) return 'fin'; const r = e.retour?.(m, c, j); if (r) { const i = m.etapes.indexOf(r); if (i >= 0 && i < m.etape) { m.etape = i; return 'retour'; } }
  if (!e.ok(m, c, j)) return ''; m.etape++; m.avance = 0; return m.etape >= m.etapes.length ? 'fin' : 'pas';
}
export const cible = (m, j) => { const c = j.corps(m, 0), e = ETAPES[m.etapes[Math.min(m.etape, m.etapes.length - 1)]]; return c && e ? e.ou(m, c, j) : null; };

/* ---------- Le plan ---------- */
export class Plan {
  constructor(cv) { this.c = cv; this.g = cv.getContext('2d'); this.K = 1.6; this.fond = null; this.zoom = 1; }
  peint() { const k = document.createElement('canvas'), K = this.K, D = N / 2; k.width = k.height = N * K; const g = k.getContext('2d'); g.scale(K, K); g.translate(D, D); g.lineJoin = g.lineCap = 'round'; const tr = (w, c) => { g.lineWidth = w; g.strokeStyle = c; for (const R of ROUTES) { g.beginPath(); R.l.forEach((r, i) => i ? g.lineTo(r.x, r.z) : g.moveTo(r.x, r.z)); if (R.boucle) g.closePath(); g.stroke(); } }, re = (r, c) => { g.fillStyle = c; g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); };
    for (const f of Plan.avant) f(g); tr(12, '#0e1112'); for (const q of DALLES) re(q, '#0e1112'); tr(8.5, '#e9ecea'); for (const q of DALLES) re({ x0: q.x0 + 1.5, x1: q.x1 - 1.5, z0: q.z0 + 1.5, z1: q.z1 - 1.5 }, '#9aa3a5'); re(HANGAR, '#d11f25'); g.strokeStyle = '#f2c230'; g.lineWidth = 1.2; for (const l of Object.values(LIEUX_M)) g.strokeRect(l.zone.x0, l.zone.z0, l.zone.x1 - l.zone.x0, l.zone.z1 - l.zone.z0); for (const f of Plan.apres) f(g); this.fond = k; }
  /* p : où je suis, y : mon cap, pts : [{p, c, t}] */
  maj(p, y, but, pts) {
    if (!this.fond) this.peint(); const { g, c } = this, W = c.width, R = W / 2, z = this.zoom * W / 190, D = N / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.clip(); g.fillStyle = '#2b3331'; g.fillRect(0, 0, W, W); g.translate(R, R * 1.15); g.rotate(y); g.scale(z, z); g.translate(-p[0], -p[2]); g.drawImage(this.fond, -D, -D, N, N);
    for (const q of pts) { g.fillStyle = q.c; g.beginPath(); g.arc(q.p[0], q.p[2], q.r || 3, 0, 7); g.fill(); } g.restore(); const cs = Math.cos(y), sn = Math.sin(y);
    if (but) { let dx = (but[0] - p[0]) * z, dz = (but[2] - p[2]) * z, u = dx * cs - dz * sn, v = dx * sn + dz * cs + R * .15; const l = Math.hypot(u, v), m = R - 13; if (l > m) { u *= m / l; v *= m / l; } g.save(); g.translate(R + u, R + v); if (l > m) { g.rotate(Math.atan2(u, -v)); g.fillStyle = '#ffc400'; g.beginPath(); g.moveTo(0, -11); g.lineTo(9, 8); g.lineTo(-9, 8); g.fill(); } else { g.fillStyle = '#17191a'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.fillStyle = '#ffc400'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); } g.restore(); }
    g.save(); g.translate(R, R * 1.15); g.fillStyle = '#d11f25'; g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
}
Plan.avant = []; Plan.apres = [];
