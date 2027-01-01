// Dépannage Poids Lourds : la liaison entre les joueurs. PeerJS met en relation, puis les ordinateurs se parlent directement.
export const PROTO = 20, MAX = 4;
const PRE = 'depannage-pl-', ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', TAILLE = 5; let P = null;
const charger = () => P ? Promise.resolve(P) : new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = () => ok(P = window.Peer || window.peerjs.Peer); s.onerror = () => non(new Error('Le module réseau ne se charge pas.')); document.head.append(s); });
const hasard = () => { const a = crypto.getRandomValues(new Uint8Array(TAILLE)); return Array.from(a, x => ALPHA[x % ALPHA.length]).join(''); };
export const propre = c => String(c || '').toUpperCase().replace(/O/g, 'Q').replace(/[^A-Z0-9]/g, '').slice(0, TAILLE), complet = c => c.length === TAILLE;
/* pour les essais : ?pair=hote:port parle à un serveur local */
const options = () => { const h = /[?&]pair=([\w.]+):(\d+)/.exec(location.search); return h ? { host: h[1], port: +h[2], path: '/', secure: false, debug: 0, config: { iceServers: [] } } : { debug: 0 }; };
const MOTS = { 'peer-unavailable': 'Aucune partie ouverte avec ce code.', network: 'Pas de réponse du serveur de mise en relation. Vérifie ta connexion Internet.', 'server-error': 'Le serveur de mise en relation ne répond pas. Réessaie dans un moment.', 'socket-error': 'Pas de réponse du serveur de mise en relation.', 'socket-closed': 'La liaison a été coupée.', 'browser-incompatible': 'Cette fenêtre ne permet pas le jeu en ligne.' };
/* ce qui vient des autres est nettoyé : pas de balises, pas de textes sans fin, des nombres finis */
const net = (k, v) => k === '__proto__' || k === 'constructor' ? undefined : typeof v === 'string' ? v.replace(/[<>&"`]/g, '').slice(0, 400) : typeof v === 'number' && !Number.isFinite(v) ? 0 : v;
/* Un fil vers un joueur : les événements arrivent tous et dans l'ordre, les positions trop vieilles sont oubliées */
class Fil {
  constructor(c, r) { this.c = c; this.r = r; this.n = 0; this.att = 0; this.file = new Map(); this.vu = performance.now(); this.num = -1; this.ouvert = c.open; c.on('data', d => { this.vu = performance.now(); this.lit(d); }); c.on('close', () => r.perdu(this)); c.on('error', () => r.perdu(this)); }
  lit(d) { if (typeof d !== 'string' || d.length > 6e5) return; let o; try { const i = d.indexOf('|'); if (d[0] === 'S') { o = JSON.parse(d.slice(i + 1), net); return this.r.etat(+d.slice(1, i), o, this, d); } if (d[0] !== 'E') return; const [n, j] = d.slice(1, i).split('.').map(Number); o = JSON.parse(d.slice(i + 1), net); if (n < this.att || this.file.size > 4000) return; this.file.set(n, [j, o]); } catch { return; } while (this.file.has(this.att)) { const [j, m] = this.file.get(this.att); this.file.delete(this.att++); this.r.message(j, m, this); } }
  /* j : le joueur d'où vient le message */
  dit(j, m) { try { this.c.send(`E${this.n++}.${j}|${typeof m === 'string' ? m : JSON.stringify(m)}`); } catch { } }
  montre(s) { try { if ((this.c.dataChannel?.bufferedAmount || 0) < 60000) this.c.send(s); } catch { } }
  coupe() { try { this.c.close(); } catch { } }
}
/* f : { message(num, m, fil), etat(num, m), depart(num), coupure(texte) } */
export class Reseau {
  constructor(f) { this.f = f; this.fils = []; this.pair = null; this.hote = false; this.num = 0; this.fini = false; }
  pairage(id) { return new Promise((ok, non) => { const p = this.pair = id ? new P(id, options()) : new P(options()); let fait = false; const t = setTimeout(() => { if (!fait) { fait = true; non(new Error(MOTS.network)); } }, 15000); p.on('open', () => { if (!fait) { fait = true; clearTimeout(t); ok(p); } }); p.on('error', e => { if (!fait) { fait = true; clearTimeout(t); non(Object.assign(new Error(MOTS[e.type] || 'La liaison a échoué.'), { type: e.type })); } else this.erreur?.(e); }); p.on('disconnected', () => { if (!this.fini && !p.destroyed) setTimeout(() => { try { if (!this.fini && !p.destroyed && p.disconnected) p.reconnect(); } catch { } }, 2500); }); }); }
  async heberger() { await charger(); this.hote = true; for (let i = 0; ; i++) { const c = hasard(); try { await this.pairage(PRE + c); this.code = c; break; } catch (e) { this.pair?.destroy(); if (e.type !== 'unavailable-id' || i > 4) throw e; } } this.pair.on('connection', c => { const f = new Fil(c, this); c.on('open', () => { f.ouvert = true; }); this.fils.push(f); setTimeout(() => { if (f.num < 0) { f.coupe(); this.enleve(f); } }, 20000); }); this.veille(); return this.code; }
  async rejoindre(code) { await charger(); await this.pairage(); await new Promise((ok, non) => { const c = this.pair.connect(PRE + code, { reliable: false, serialization: 'raw' }), t = setTimeout(() => non(new Error('Partie trouvée, mais la liaison directe ne passe pas. Un pare-feu ou une box la bloque.')), 20000); this.erreur = e => { clearTimeout(t); non(new Error(MOTS[e.type] || 'La liaison a échoué.')); }; const f = new Fil(c, this); c.on('open', () => { clearTimeout(t); this.erreur = null; f.ouvert = true; f.num = 0; this.fils.push(f); ok(); }); }); this.code = code; this.veille(); }
  /* un joueur muet depuis 12 s est considéré comme parti */
  veille() { this.tic = setInterval(() => { const n = performance.now(); if (this.derT && n - this.derT > 6000) for (const f of this.fils) f.vu = n; this.derT = n; for (const f of [...this.fils]) if (f.num >= 0 && n - f.vu > 12000) this.perdu(f); }, 1000); }
  enleve(f) { const i = this.fils.indexOf(f); if (i >= 0) this.fils.splice(i, 1); return i >= 0; }
  perdu(f) { if (this.fini || !this.enleve(f)) return; f.coupe(); if (this.hote) { if (f.num > 0) this.f.depart(f.num); } else this.f.coupure('La liaison avec l\'hôte est coupée.'); }
  /* arrivée d'un message : l'hôte le passe aux autres, sauf si c'est pour lui */
  message(j, m, fil) { if (!m || typeof m !== 'object') return; if (this.hote) { j = fil.num; if (j > 0 && !m.h) this.dit(m, null, j, j); } this.f.message(j, m, fil); }
  etat(j, m, fil, brut) { if (!m || typeof m !== 'object') return; if (this.hote) { j = fil.num; if (j < 1) return; const s = `S${j}|${brut.slice(brut.indexOf('|') + 1)}`; for (const f of this.fils) if (f !== fil && f.num > 0) f.montre(s); } this.f.etat(j, m); }
  /* événement : à un seul fil, ou à tous sauf un */
  dit(m, fil = null, sauf = -9, de = this.num) { const s = JSON.stringify(m); if (fil) return fil.dit(de, s); for (const f of [...this.fils]) if (f.num >= 0 && f.num !== sauf) f.dit(de, s); }
  montre(m) { const s = `S${this.num}|${JSON.stringify(m)}`; for (const f of this.fils) if (f.num >= 0) f.montre(s); }
  fermer() { this.fini = true; clearInterval(this.tic); for (const f of [...this.fils]) f.coupe(); this.fils.length = 0; const p = this.pair; this.pair = null; setTimeout(() => { try { p?.destroy(); } catch { } }, 300); }
}
