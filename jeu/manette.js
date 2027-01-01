// Dépannage Poids Lourds : la manette. Les deux sticks servent de leviers proportionnels, comme sur la vraie télécommande ; les boutons changent selon le poste.
import { manette } from './commandes.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), POSTES = {
  volant: { 0: 'agir', 1: 'parc', 2: 'moteur', 3: 'vue', 4: 'ralenti', 5: 'trompe', 8: 'tele', 10: 'blocage', 11: 'pdf', 12: 'gyro', 13: 'feux', 14: 'detresse', 15: 'projecteurs' },
  pied: { 0: 'agir', 1: 'sauter', 2: 'porteP', 3: 'appelsP', 8: 'tele', 10: 'vite', 11: 'pdf', 12: 'gyroP', 13: 'accroupir', 14: 'coucher', 15: 'projecteursP' },
  passager: { 0: 'agir', 3: 'vue', 8: 'tele', 11: 'pdf' },
  1: { 0: 'vite', 1: 'sangler', 2: 'ranger', 3: 'vue', 8: 'tele', 11: 'pdf', 12: 't2h', 13: 't2b', 14: 't3b', 15: 't3h' },
  2: { 1: 'decaler', 2: 'caler', 3: 'vue', 8: 'tele', 11: 'pdf', 12: 'plaques', 14: 'poutreR', 15: 'poutreS' },
  3: { 0: 'vite', 2: 'verrou', 3: 'vue', 8: 'tele', 11: 'pdf' },
};
const G = 'Stick G', D = 'Stick D', STICKS = { avancer: 'RT', reculer: 'LT', gauche: G, droite: G, avancerP: G, reculerP: G, gaucheP: G, droiteP: G, rotG: G + ' ←', rotD: G + ' →', lever: G + ' ↑', baisser: G + ' ↓', sortir: D + ' →', rentrer: D + ' ←', t1h: D + ' ↑', t1b: D + ' ↓', p0b: G + ' ↓', p0h: G + ' ↑', p2b: G + ' ↓', p2h: G + ' ↑', p1b: D + ' ↓', p1h: D + ' ↑', p3b: D + ' ↓', p3h: D + ' ↑', panH: G + ' ↑', panB: G + ' ↓', panR: D + ' ↑', panD: D + ' ↓', panS: D + ' →', panI: D + ' ←' };
const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Vue', 'Menu', 'Clic stick G', 'Clic stick D', 'Croix ↑', 'Croix ↓', 'Croix ←', 'Croix →'], PS = ['Croix', 'Rond', 'Carré', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'Clic stick G', 'Clic stick D', 'Flèche ↑', 'Flèche ↓', 'Flèche ←', 'Flèche →'];
/* j : ce que le jeu prête : T, poste(), presse(ids, n), panneau(sens), regarde(dx, dy), enPause(), menu(), bas(), dire() */
export function creerManette(j) {
  const P = { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0, vu: false, actif: false }, tenus = {}, avant = []; let noms = XB, annonce = false, repete = 0, pad = null;
  const poste = () => String(j.poste()), libre = v => { const u = Math.abs(v); return u < .16 ? 0 : Math.sign(v) * Math.pow((u - .16) / .84, 1.6); };
  manette.nom = id => { if (!P.vu) return ''; const B = POSTES[poste()] || {}; for (const b in B) if (B[b] === id) return noms[b]; for (const q of poste() === 'pied' || poste() === 'volant' || poste() === 'passager' ? [] : ['1', '3']) for (const b in POSTES[q]) if (POSTES[q][b] === id) return noms[b]; if (id === 'appels') return ''; const s = STICKS[id]; return s === 'RT' ? noms[7] : s === 'LT' ? noms[6] : s || (id === 'pdf' ? noms[11] : id === 'tele' ? noms[8] : ''); };
  const lache = () => { for (const b in tenus) { j.T[tenus[b]] = 0; if (tenus[b] === 'trompe') j.trompe(false); delete tenus[b]; } };
  /* se déplacer dans le menu : le bouton le plus proche dans la direction poussée */
  function naviguer(dx, dy) {
    const c = document.querySelector('dialog[open]') || document.getElementById('menu'), l = [...c.querySelectorAll('button:not(:disabled),input,a[href]')].filter(e => e.offsetParent && e.type !== 'color'), a = l.includes(document.activeElement) ? document.activeElement : null; let q = null;
    if (a?.type === 'range' && dx) { a.value = +a.value + dx * +a.step * 2; a.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (!a) q = l[0]; else { const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let m = 1e9; for (const e of l) if (e !== a) { const s = e.getBoundingClientRect(), u = dx ? (s.left + s.width / 2 - x) * dx : dy > 0 ? s.top - r.bottom + 3 : r.top - s.bottom + 3, v = dx ? Math.abs(s.top + s.height / 2 - y) : Math.max(0, s.left - r.right, r.left - s.right) + Math.abs(s.left - r.left) * .05; if (u < 2) continue; const n = u + v * 3; if (n < m) { m = n; q = e; } } }
    if (q) { q.focus(); q.classList.add('vise'); q.addEventListener('blur', () => q.classList.remove('vise'), { once: true }); q.scrollIntoView({ block: 'nearest' }); }
  }
  P.maj = dt => {
    pad = [...navigator.getGamepads?.() || []].find(g => g?.connected && g.mapping === 'standard') || null; if (!pad) { if (P.vu || P.actif) { P.vu = P.actif = false; P.lx = P.ly = P.rx = P.ry = P.lt = P.rt = 0; lache(); avant.length = 0; j.change(); } return; }
    const a = pad.axes.map(libre), b = pad.buttons.map(x => x.pressed || x.value > .5); noms = /054c|dualshock|dualsense|playstation|wireless controller/i.test(pad.id) ? PS : XB;
    P.lx = a[0] || 0; P.ly = a[1] || 0; P.rx = a[2] || 0; P.ry = a[3] || 0; P.lt = pad.buttons[6]?.value || 0; P.rt = pad.buttons[7]?.value || 0; if (P.lt < .04) P.lt = 0; if (P.rt < .04) P.rt = 0;
    P.actif = !!(P.lx || P.ly || P.rx || P.ry); if (!P.vu && (P.actif || P.lt || P.rt || b.some(x => x))) { P.vu = true; j.change(); if (!annonce) { annonce = true; j.dire(`Manette branchée. Le bouton « ${noms[9]} » ouvre le menu, et la page Commandes montre le reste.`, 5); } }
    const neuf = i => b[i] && !avant[i];
    if (j.enPause()) {
      lache(); const dx = b[15] || a[0] > .5 ? 1 : b[14] || a[0] < -.5 ? -1 : 0, dy = b[13] || a[1] > .5 ? 1 : b[12] || a[1] < -.5 ? -1 : 0; if (dx || dy) { if ((repete -= dt) <= 0) { naviguer(dy ? 0 : dx, dy); repete = P.tenait ? .13 : .34; P.tenait = true; } } else { repete = 0; P.tenait = false; }
      if (a[3]) document.querySelector('#menu .corps, #menuC')?.scrollBy(0, a[3] * 900 * dt); if (neuf(0)) { const e = document.activeElement; if (e && e !== document.body && e.closest('#menu,dialog')) e.click(); else naviguer(0, 1); } if (neuf(1)) j.retour(); if (neuf(9)) j.reprendre();
    } else {
      const B = POSTES[poste()] || {}; for (let i = 0; i < b.length; i++) if (!b[i] && tenus[i]) { j.T[tenus[i]] = 0; if (tenus[i] === 'trompe') j.trompe(false); delete tenus[i]; }
      for (let i = 0; i < b.length; i++) if (neuf(i)) { if (i === 9) { avant.splice(0, avant.length, ...b); lache(); j.menu(); return; } if (j.pose()) { if (i === 4 || i === 5) j.tourne(i === 4 ? -1 : 1); else if (i === 0) j.valide(); else if (i === 1) j.annule(); continue; } if (/^[123]$/.test(poste()) && (i === 4 || i === 5)) { j.panneau(i === 4 ? -1 : 1); continue; } const id = B[i]; if (!id) continue; tenus[i] = id; j.T[id] = 1; j.presse(new Set([id]), 0); if (j.enPause()) break; }
      if ((P.rx || P.ry) && (!/^[123]$/.test(poste()) || P.lt > .3)) j.regarde(P.rx * dt * 2.6, P.ry * dt * 1.7);
    }
    avant.splice(0, avant.length, ...b);
  };
  /* sur la télécommande, la gâchette gauche tenue rend le stick droit à la caméra */
  P.levier = k => k[0] === 'r' && P.lt > .3 ? 0 : P[k];
  P.nom = i => noms[i];
  P.vibre = (f, ms) => { if (P.vu) pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(f, 0, 1), weakMagnitude: clamp(f * .6, 0, 1) }).catch?.(() => { }); };
  for (const e of ['keydown', 'mousedown']) addEventListener(e, q => { if (P.vu && q.isTrusted) { P.vu = false; j.change(); } });
  return P;
}
/* pour la page Commandes */
export const TABLEAU = [
  ['Manette : au volant', [['Tourner', 'Stick gauche'], ['Regarder autour', 'Stick droit'], ['Accélérer, freiner', 'RT, LT'], ['Descendre', 'A'], ['Frein de parc', 'B'], ['Moteur', 'X'], ['Changer de vue', 'Y'], ['Ralentisseur', 'LB'], ['Trompe', 'RB'], ['Télécommande', 'Vue'], ['Gyrophares, feux', 'Croix haut, bas'], ['Détresse, projecteurs', 'Croix gauche, droite'], ['Différentiels, prise de force', 'Clic stick gauche, droit']]],
  ['Manette : à pied', [['Marcher, courir', 'Stick gauche, le cliquer'], ['Agir', 'A'], ['Sauter', 'B'], ['S\'accroupir, se coucher', 'Croix bas, croix gauche'], ['Portes du hangar', 'X'], ['Appels', 'Y'], ['Construction : tourner, poser, annuler', 'LB et RB, A, B']]],
  ['Manette : télécommande', [['Changer de panneau', 'LB, RB'], ['Tourner et lever la flèche', 'Stick gauche'], ['Sortir la flèche, treuil 1', 'Stick droit'], ['Treuil 2, les deux treuils', 'Croix haut et bas, gauche et droite'], ['Treuils rapides', 'A'], ['Ranger, caler ou verrouiller', 'X'], ['Sangler, tout rentrer', 'B'], ['Regarder autour', 'LT tenue et stick droit']]],
];
