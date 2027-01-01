// Dépannage Poids Lourds : la vie de l'entreprise. Fourrière, réparations, employés et journées. Aucune image ici.
import { CLIENTS } from './depanneuse.js';
import { TYPES, VEHICULE, facture, porteLourd } from './carriere.js';
import { PLACES_F } from './batiments.js';
const pick = l => l[Math.random() * l.length | 0], a = (E, id) => E.objets.some(o => o.id === id);
/* une journée d'entreprise dure cinq minutes de jeu */
export const JOUR = 300, GARDE = { vl: 45, pl: 130 }, SOLAIRE = 90, SALAIRE = { mecano: 140, chauffeur: 180 };
export const PRENOMS = ['Karim', 'Bruno', 'Sonia', 'Lucas', 'Inès', 'Thierry', 'Mehdi', 'Claire', 'Yann', 'Fatou'];
export const cat = t => CLIENTS[t]?.leger ? 'vl' : 'pl';
/* les réparations : [où, secondes, le geste, ce que dit la liste]. haut : 0 au sol, 1 en l'air */
export const PANNES = {
  freins: { c: 'vl', nom: 'Freins avant', devis: 460, haut: .5, l: [['roue', 5, 'démonter la roue et l\'étrier'], ['roue', 6, 'monter disques et plaquettes neufs'], ['roue', 5, 'remonter et serrer la roue']] },
  embrayage: { c: 'vl', nom: 'Embrayage', devis: 980, haut: 1, l: [['dessous', 7, 'déposer la boîte de vitesses'], ['dessous', 7, 'changer le disque et la butée'], ['dessous', 6, 'remonter la boîte']] },
  distribution: { c: 'vl', nom: 'Courroie de distribution', devis: 720, haut: 0, l: [['nez', 6, 'déposer le carter'], ['nez', 8, 'caler et changer la courroie'], ['nez', 5, 'refermer et remettre du liquide']] },
  alternateur: { c: 'vl', nom: 'Alternateur', devis: 410, haut: 0, l: [['nez', 6, 'débrancher et déposer l\'ancien'], ['nez', 7, 'poser le neuf et tendre la courroie']] },
  echappement: { c: 'vl', nom: 'Ligne d\'échappement', devis: 350, haut: 1, l: [['arriere', 6, 'couper l\'ancienne ligne'], ['arriere', 7, 'poser la neuve et ses colliers']] },
  choc: { c: 'vl', acc: 1, nom: 'Pare-chocs, optiques et radiateur', devis: 1680, haut: 0, l: [['nez', 7, 'déposer ce qui est cassé'], ['nez', 8, 'redresser la traverse et changer le radiateur'], ['nez', 7, 'poser optiques et pare-chocs'], ['flanc', 4, 'essayer les feux']] },
  demarreur: { c: 'pl', nom: 'Démarreur', devis: 890, haut: 0, l: [['flanc', 7, 'débrancher et déposer l\'ancien'], ['flanc', 7, 'poser le démarreur neuf']] },
  embrayagePL: { c: 'pl', nom: 'Embrayage poids lourd', devis: 2650, haut: 1, l: [['dessous', 9, 'désaccoupler l\'arbre et la boîte'], ['dessous', 9, 'changer mécanisme et disque'], ['dessous', 8, 'remonter la boîte et l\'arbre']] },
  compresseur: { c: 'pl', nom: 'Compresseur d\'air', devis: 1180, haut: 0, l: [['nez', 7, 'vider le circuit et déposer'], ['nez', 8, 'poser le compresseur neuf'], ['flanc', 4, 'contrôler la pression']] },
  coussins: { c: 'pl', nom: 'Suspension pneumatique', devis: 1420, haut: 1, l: [['roueAr', 7, 'démonter les coussins percés'], ['roueAr', 8, 'monter les coussins neufs'], ['roueAr', 4, 'remettre en pression']] },
  freinsPL: { c: 'pl', nom: 'Garnitures de frein', devis: 1560, haut: .5, l: [['roueAr', 8, 'déposer les roues jumelées'], ['roueAr', 8, 'changer tambour et garnitures'], ['roueAr', 7, 'remonter au couple']] },
  cabine: { c: 'pl', acc: 1, nom: 'Cabine et carrosserie', devis: 5400, haut: 0, l: [['nez', 9, 'déposer calandre et pare-chocs'], ['flanc', 9, 'redresser la cabine au vérin'], ['nez', 9, 'poser les pièces neuves'], ['flanc', 5, 'essayer feux et portes']] },
};
export const etapesDe = g => PANNES[g.f].l, pieces = (E, g) => Math.round(PANNES[g.f].devis * .35 * (a(E, 'pieces') ? .5 : 1) / 5) * 5;
const ACCIDENT = { sortie: 1, fosse: 1, couche: 1, accident: 1, ravin: 1, citerne: 1 }, GARDES = { panne: 1, voiture: 1, sortie: 1, fosse: 1, couche: 1, accident: 1, ravin: 1, citerne: 1 };
/* une place libre dans la fourrière, ou -1 */
export const placeLibre = (E, c) => { if (!a(E, 'fourriere')) return -1; const pris = new Set((E.garde || []).filter(g => cat(g.t) === c).map(g => g.sl)); return PLACES_F[c].findIndex((_, i) => !pris.has(i)); };
/* un véhicule livré au dépôt entre en fourrière */
export function entre(E, m) { if (!GARDES[m.type] || m.dest !== 'depot') return null; const q = m.corps[0]; if (!CLIENTS[q.t]) return null; const c = cat(q.t), sl = placeLibre(E, c); if (sl < 0) return null; const l = Object.keys(PANNES).filter(k => PANNES[k].c === c && !!PANNES[k].acc === !!ACCIDENT[m.type]), g = { id: 'g' + E.num++, cle: q.cle, t: q.t, c: q.c || 0, boite: m.boite, f: pick(l), et: 0, pas: 0, av: 0, j: 0, max: 5 + (Math.random() * 5 | 0), sl }; (E.garde ||= []).push(g); return g; }
export const nomV = g => VEHICULE[g.t] || g.t;
/* le poste de levage voulu est-il libre ? */
export const posteLibre = (E, c) => a(E, 'reparation') && !(E.garde || []).some(g => g.et && cat(g.t) === c);
/* pourquoi on ne peut pas lancer cette réparation, ou rien */
export const refusR = (E, g) => !a(E, 'reparation') ? 'Il te faut l\'atelier de réparation.' : g.et ? 'Déjà à l\'atelier.' : !posteLibre(E, cat(g.t)) ? 'Le poste est occupé.' : E.argent < pieces(E, g) ? `Il manque ${pieces(E, g) - Math.floor(E.argent)} € pour les pièces.` : '';
export function lance(E, g, qui) { if (refusR(E, g)) return false; const p = pieces(E, g); E.argent -= p; Object.assign(g, { et: 1, pas: 0, av: 0, pp: p, qui: qui || '' }); return true; }
/* fait avancer une réparation ; renvoie 'pas', 'fin' ou rien */
export function avance(g, s) { const l = etapesDe(g), e = l[g.pas]; if (!e || g.et !== 1) return ''; g.av += s / e[1]; if (g.av < 1) return ''; g.av = 0; g.pas++; if (g.pas < l.length) return 'pas'; g.et = 2; g.tf = 0; return 'fin'; }
export const factureR = g => ({ quand: Date.now(), nom: `Réparation : ${PANNES[g.f].nom.toLowerCase()}`, boite: g.boite, lignes: [[PANNES[g.f].nom, PANNES[g.f].devis]], total: PANNES[g.f].devis, rep: Math.round(3 + PANNES[g.f].devis / 700), atelier: true });
/* la fin d'une journée : ce qui rentre, ce qui sort, qui repart */
export function jour(E) {
  const l = [], partis = [], G = E.garde || []; let f = 0; for (const g of G) { f += GARDE[cat(g.t)]; g.j++; if (g.j >= g.max && g.et === 0) partis.push(g); } if (f) l.push([`Fourrière, ${G.length} véhicule${G.length > 1 ? 's' : ''}`, f]); const s = E.objets.filter(o => o.id === 'ombriere').length; if (s) l.push(['Ombrière solaire', s * SOLAIRE]); const q = E.equipe || {}; if (q.mecano) l.push([`Salaire de ${q.mecano}`, -SALAIRE.mecano]); if (q.chauffeur) l.push([`Salaire de ${q.chauffeur}`, -SALAIRE.chauffeur]);
  E.garde = G.filter(g => !partis.includes(g)); const total = l.reduce((x, y) => x + y[1], 0); E.argent += total; E.jours = (E.jours || 0) + 1; E.bilan = { n: E.jours, lignes: l, total }; return { ...E.bilan, partis };
}
/* ---------- Le chauffeur ---------- */
/* ce camion peut-il faire cette intervention ? d : le camion, avec sa fiche */
export const capable = (o, d) => { const T = TYPES[o.type]; if (!T || !d || T.equipe || o.type === 'citerne' || o.type === 'eclat') return false; if (T.place) return true; if (T.engins) return !!d.porteEngins || porteLourd(d); if (o.type === 'charge' && d.geo.bras?.max > 10) return true; if (T.plateau) return !!d.voiture || !!d.plateau && !d.porteEngins; if (d.plateau || !d.geo.panier) return false; const lourd = ['bus', 'benne', 'pompiers'].includes(o.corps[0].t); return !(lourd || o.type === 'couche') || d.f.capPan(.4) > 11; };
export function envoie(E, o, id) { E.offres = E.offres.filter(x => x !== o); const t = Math.round(o.but * 60 * .5 * (a(E, 'pause') ? .9 : 1)); E.sortie = { c: id, t, tt: t, o: { id: o.id, type: o.type, nom: o.nom, boite: o.boite, paie: o.paie, rep: o.rep, dest: o.dest, dist: o.dist, corps: o.corps.map(c => ({ t: c.t, c: c.c })) } }; }
/* il est rentré : la facture, sans prime de rapidité */
export function retour(E) { const { o, tt } = E.sortie; E.sortie = null; const f = facture(E, { ...o, duree: 1e9, but: 0, degats: 0 }); f.rep = Math.max(1, Math.round(f.rep * .7)); f.duree = tt; const g = entre(E, o); return { f, g, o }; }
/* remet au propre ce qu'une sauvegarde ou un autre joueur nous donne */
export const gardeSaine = l => (Array.isArray(l) ? l : []).filter(g => g && typeof g.id === 'string' && Object.hasOwn(CLIENTS, g.t) && Object.hasOwn(PANNES, g.f) && Number.isInteger(g.sl) && PLACES_F[cat(g.t)][g.sl]).slice(0, 9).map(g => ({ id: g.id, cle: String(g.cle || ''), t: g.t, c: +g.c || 0, boite: String(g.boite || ''), f: g.f, et: [0, 1, 2].includes(g.et) ? g.et : 0, pas: Math.max(0, Math.min(PANNES[g.f].l.length, g.pas | 0)), av: Math.max(0, Math.min(1, +g.av || 0)), j: g.j | 0, max: g.max | 0 || 6, sl: g.sl, pp: +g.pp || 0, qui: String(g.qui || ''), tf: +g.tf || 0 }));
