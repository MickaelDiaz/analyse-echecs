// Lecture tactique d'une position : attaques, échanges, motifs.
// Cases numérotées 0 (a1) à 63 (h8). Une pièce : { t: 'p|n|b|r|q|k', c: 'w|b' }.
import { Chess } from './chess.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const autre = (c) => (c === 'w' ? 'b' : 'w');
export const nomCase = (s) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
export const numCase = (n) => n.charCodeAt(0) - 97 + 8 * (n.charCodeAt(1) - 49);

const DROITES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONALES = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const SAUTS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const RAYONS = { b: DIAGONALES, r: DROITES, q: [...DROITES, ...DIAGONALES] };

const decale = (s, [dx, dy]) => {
  const x = (s & 7) + dx, y = (s >> 3) + dy;
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
};

export function plateau(fen) {
  const b = Array(64).fill(null);
  fen.split(' ')[0].split('/').forEach((rang, i) => {
    let x = 0;
    for (const ch of rang) {
      if (ch > '0' && ch < '9') x += +ch;
      else b[(7 - i) * 8 + x++] = { t: ch.toLowerCase(), c: ch < 'a' ? 'w' : 'b' };
    }
  });
  return b;
}

export function attaquesDe(b, s) {
  const p = b[s], res = [];
  if (!p) return res;
  if (p.t === 'p') { for (const dx of [-1, 1]) { const v = decale(s, [dx, p.c === 'w' ? 1 : -1]); if (v >= 0) res.push(v); } return res; }
  if (p.t === 'n' || p.t === 'k') { for (const d of p.t === 'n' ? SAUTS : RAYONS.q) { const v = decale(s, d); if (v >= 0) res.push(v); } return res; }
  for (const d of RAYONS[p.t]) for (let v = decale(s, d); v >= 0; v = decale(v, d)) { res.push(v); if (b[v]) break; }
  return res;
}

export function attaquants(b, s, c) {
  const res = [];
  for (let i = 0; i < 64; i++) if (b[i]?.c === c && i !== s && attaquesDe(b, i).includes(s)) res.push(i);
  return res;
}

const roiDe = (b, c) => b.findIndex((p) => p && p.t === 'k' && p.c === c);
const roiAttaque = (b, c) => { const r = roiDe(b, c); return r >= 0 && attaquants(b, r, autre(c)).length > 0; };
const jouer = (b, de, vers) => { const n = b.slice(); n[vers] = n[de]; n[de] = null; return n; };

// Gain net pour le camp c s'il prend en s et que les reprises s'enchaînent au mieux (0 si rien à gagner).
export function gainPrise(b, s, c) {
  if (!b[s]) return 0;
  const cands = attaquants(b, s, c).sort((x, y) => VAL[b[x].t] - VAL[b[y].t]);
  for (const de of cands) {
    const n = jouer(b, de, s);
    if (roiAttaque(n, c)) continue; // pièce clouée, ou roi qui prendrait une pièce protégée
    return Math.max(0, VAL[b[s].t] - gainPrise(n, s, autre(c)));
  }
  return 0;
}

// Bilan de l'échange lancé par ce coup précis (négatif : sacrifice).
export function bilanEchange(b, de, vers, ep = false) {
  const n = jouer(b, de, vers);
  const pris = ep ? 1 : b[vers] ? VAL[b[vers].t] : 0;
  if (ep) n[(de >> 3) * 8 + (vers & 7)] = null;
  return pris - gainPrise(n, vers, autre(b[de].c));
}

// Pièces du camp c que l'adversaire peut gagner.
export function enPrise(b, c) {
  const res = [];
  for (let s = 0; s < 64; s++) if (b[s]?.c === c && b[s].t !== 'k') {
    const g = gainPrise(b, s, autre(c));
    if (g > 0) res.push({ s, t: b[s].t, gain: g });
  }
  return res.sort((x, y) => y.gain - x.gain);
}

export const materiel = (b, c) => b.reduce((n, p) => n + (p && p.t !== 'k' ? (p.c === c ? VAL[p.t] : -VAL[p.t]) : 0), 0);

/* ---------- noms ---------- */

const NOMS = { p: ['pion', 0], n: ['cavalier', 0], b: ['fou', 0], r: ['tour', 1], q: ['dame', 1], k: ['roi', 0] };
export const nomPiece = (t) => NOMS[t][0];
export const feminin = (t) => !!NOMS[t][1];
export const le = (t) => (feminin(t) ? 'la ' : 'le ') + nomPiece(t);
export const un = (t) => (feminin(t) ? 'une ' : 'un ') + nomPiece(t);
export const du = (t) => (feminin(t) ? 'de la ' : 'du ') + nomPiece(t);
export const au = (t) => (feminin(t) ? 'à la ' : 'au ') + nomPiece(t);
export const leEn = (b, s) => `${le(b[s].t)} ${nomCase(s)}`;
export const liste = (l) => (l.length < 2 ? l[0] ?? '' : l.slice(0, -1).join(', ') + ' et ' + l.at(-1));

const LETTRES = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
export const sanFr = (san) => san.replace(/[NBRQK]/g, (m) => LETTRES[m]);

/* ---------- motifs ---------- */

// Première et deuxième pièces rencontrées depuis s dans chaque direction.
function alignements(b, s) {
  const p = b[s], res = [];
  for (const d of RAYONS[p.t] ?? []) {
    let premier = -1;
    for (let v = decale(s, d); v >= 0; v = decale(v, d)) {
      if (!b[v]) continue;
      if (premier < 0) { if (b[v].c === p.c) break; premier = v; }
      else { if (b[v].c !== p.c) res.push([premier, v]); break; }
    }
  }
  return res;
}

const entre = (a, m, z) => { // m est-elle sur le segment a-z ?
  const dx = Math.sign((z & 7) - (a & 7)), dy = Math.sign((z >> 3) - (a >> 3));
  for (let v = decale(a, [dx, dy]); v >= 0 && v !== z; v = decale(v, [dx, dy])) if (v === m) return true;
  return false;
};

const estPasse = (b, s) => {
  const p = b[s], pas = p.c === 'w' ? 1 : -1;
  for (let r = (s >> 3) + pas; r >= 0 && r < 8; r += pas) for (const dx of [-1, 0, 1]) {
    const x = (s & 7) + dx; if (x < 0 || x > 7) continue;
    const q = b[r * 8 + x]; if (q && q.t === 'p' && q.c !== p.c) return false;
  }
  return true;
};

export const finaleDe = (b) => b.filter((p) => p && p.t !== 'k' && p.t !== 'p').length <= 6;

function typeDeMat(b, roi, a, coup) {
  const c = autre(a), rang = roi >> 3, m = b[numCase(coup.to)];
  const voisins = RAYONS.q.map((d) => decale(roi, d)).filter((v) => v >= 0);
  const donneurs = attaquants(b, roi, c);
  if (m.t === 'n' && donneurs.length === 1 && voisins.every((v) => b[v]?.c === a)) return 'mat-etouffe';
  const fond = a === 'w' ? 0 : 7, devant = a === 'w' ? 1 : 6;
  if (rang === fond && donneurs.some((d) => (b[d].t === 'r' || b[d].t === 'q') && d >> 3 === fond)
    && voisins.filter((v) => v >> 3 === devant).every((v) => b[v]?.c === a)) return 'mat-couloir';
  const cible = a === 'b' ? numCase('f7') : numCase('f2');
  if (m.t === 'q' && numCase(coup.to) === cible && attaquants(b, cible, c).some((s) => b[s].t === 'b') && !finaleDe(b)
    && roi === (a === 'b' ? numCase('e8') : numCase('e1'))) return 'mat-berger';
  return 'mat';
}

/* Décrit ce que fait un coup. Renvoie une liste ordonnée du plus fort au plus discret :
   { id, txt, poids, cases } ; txt se lit après « ce coup ». */
export function motifs(fenAvant, coup, fenApres, { profond = true, reprise = false } = {}) {
  const A = plateau(fenAvant), B = plateau(fenApres), c = coup.color, a = autre(c);
  const de = numCase(coup.from), vers = numCase(coup.to), p = B[vers], L = [];
  const no = +fenAvant.split(' ')[5];
  const ep = coup.flags.includes('e');
  const met = (id, poids, txt, cases = []) => L.push({ id, poids, txt, cases });
  const apres = new Chess(fenApres);
  const roi = roiDe(B, a);
  const echec = attaquants(B, roi, c);
  const sur = gainPrise(B, vers, a) === 0;

  if (apres.isCheckmate()) {
    const type = typeDeMat(B, roi, a, coup);
    met(type, 100, { 'mat-couloir': 'donne un mat du couloir', 'mat-etouffe': "donne un mat à l'étouffée", 'mat-berger': 'donne le mat du berger', mat: 'donne mat' }[type], [roi]);
    return L;
  }
  if (apres.isStalemate()) met('pat', 90, 'provoque le pat : partie nulle');

  // Prises et sacrifices
  if (coup.captured) {
    const g = bilanEchange(A, de, vers, ep), t = coup.captured, ou = coup.to;
    if (ep) met('en-passant', 30, 'prend le pion en passant');
    if (coup.promotion) { /* dit plus bas */ }
    else if (reprise && g >= 0) met('reprise', 32, `reprend en ${ou} avec ${le(A[de].t)}`, [vers]);
    else if (g >= 1 && !ep && !attaquants(A, vers, a).length) met('gain', 40 + 4 * VAL[t], `gagne ${le(t)} ${ou} non ${feminin(t) ? 'défendue' : 'défendu'}`, [vers]);
    else if (g >= 1 && !ep) met('gain', 38 + 4 * g, g >= VAL[t] ? `gagne ${le(t)} ${ou}` : `gagne du matériel en prenant ${le(t)} ${ou}`, [vers]);
    else if (g === 0 && !ep) met('echange', 14, `échange ${VAL[A[de].t] === VAL[t] ? 'les ' + { p: 'pions', n: 'pièces', b: 'pièces', r: 'tours', q: 'dames' }[t] : le(A[de].t) + ' contre ' + le(t)} en ${ou}`, [vers]);
    else if (g <= -2 || (g === -1 && VAL[A[de].t] >= 3 && t === 'p')) met('sacrifice', 45, A[de].t === 'r' && VAL[t] === 3 && g === -2 ? `sacrifie la qualité en ${ou}` : `sacrifie ${le(A[de].t)} en ${ou}`, [vers]);
  } else if (!sur && p.t !== 'p' && gainPrise(B, vers, a) >= 2) met('sacrifice', 45, `offre ${le(p.t)} en ${coup.to}`, [vers]);

  // Échecs
  if (echec.length > 1) met('echec-double', 60, 'donne un échec double', [roi]);
  else if (echec.length === 1 && echec[0] !== vers) met('echec-decouverte', 58, `donne un échec à la découverte avec ${leEn(B, echec[0])}`, [echec[0], roi]);

  // Fourchette
  const interessante = (s) => B[s] && B[s].c === a && (B[s].t === 'k' || (VAL[B[s].t] >= 3 && (VAL[B[s].t] > VAL[p.t] || bilanEchange(B, vers, s) > 0)));
  const cibles = attaquesDe(B, vers).filter(interessante);
  const dejaVues = new Set(attaquesDe(A, de));
  const nouvelles = cibles.filter((s) => !dejaVues.has(s) || !A[s]);
  if (cibles.length >= 2 && nouvelles.length && sur && p.t !== 'k') {
    cibles.sort((x, y) => VAL[B[y].t] - VAL[B[x].t]);
    met('fourchette', 62, `fait une fourchette sur ${liste(cibles.slice(0, 3).map((s) => leEn(B, s)))}`, [vers, ...cibles]);
  }

  // Découvertes : une autre pièce à longue portée s'ouvre derrière
  for (let s = 0; s < 64; s++) if (B[s]?.c === c && s !== vers && RAYONS[B[s].t] && A[s]) {
    const avant = new Set(attaquesDe(A, s));
    for (const v of attaquesDe(B, s)) if (!avant.has(v) && B[v]?.c === a && B[v].t !== 'k' && B[v].t !== 'p' && entre(s, de, v)
      && (VAL[B[v].t] > VAL[B[s].t] || bilanEchange(B, s, v) > 0)) met('decouverte', 48, `découvre une attaque ${du(B[s].t)} ${nomCase(s)} sur ${leEn(B, v)}`, [s, v]);
  }

  // Clouages et enfilades par la pièce jouée
  if (sur) for (const [x, y] of alignements(B, vers)) {
    const P = B[x], Q = B[y];
    if (A[de] && alignements(A, de).some(([i, j]) => i === x && j === y)) continue;
    if (P.t !== 'k' && P.t !== 'p' && Q.t === 'k') met('clouage', 34, `cloue ${leEn(B, x)} contre le roi`, [vers, x, y]);
    else if (P.t !== 'k' && P.t !== 'p' && VAL[Q.t] > VAL[P.t] && VAL[Q.t] > VAL[p.t]) met('clouage', 26, `cloue ${leEn(B, x)} sur ${leEn(B, y)}`, [vers, x, y]);
    else if ((P.t === 'k' || (VAL[P.t] > VAL[p.t] && VAL[P.t] > VAL[Q.t])) && VAL[Q.t] >= 3 && (VAL[Q.t] > VAL[p.t] || !attaquants(B, y, a).length)) met('enfilade', 56, `prend en enfilade ${le(P.t)} et ${leEn(B, y)}`, [vers, x, y]);
  }

  // Pièces adverses nouvellement en prise
  const prisesAvant = new Set(enPrise(A, a).map((x) => x.s));
  const menaces = enPrise(B, a).filter((x) => !prisesAvant.has(x.s) && !L.some((m) => m.cases.includes(x.s)));
  if (coup.captured) {
    const defendues = new Set(attaquesDe(A, vers));
    const lachee = menaces.find((x) => defendues.has(x.s) && VAL[x.t] >= 3);
    if (lachee) met('defenseur', 46, `élimine le défenseur ${du(lachee.t)} ${nomCase(lachee.s)}`, [lachee.s]);
  }
  const m = menaces.find((x) => VAL[x.t] >= 3) ?? (p.t !== 'k' ? menaces[0] : null);
  if (m && !L.some((x) => x.id === 'fourchette' || x.id === 'defenseur')) {
    met('menace', 20 + VAL[m.t], `attaque ${leEn(B, m.s)}`, [m.s]);
  }

  // Menace de mat au coup suivant
  if (profond && !echec.length) {
    const f = fenApres.split(' '); f[1] = c; f[3] = '-';
    try {
      const g = new Chess(f.join(' '));
      const mat = g.moves().find((s) => s.endsWith('#'));
      if (mat) met('menace-mat', 54, `menace ${sanFr(mat)}`, [roi]);
    } catch { /* position impossible une fois le trait inversé */ }
  }

  // Défense
  const mesPrises = enPrise(A, c), restent = new Set(enPrise(B, c).map((x) => x.s));
  const sauvee = mesPrises.find((x) => x.s === de && VAL[x.t] >= 3);
  if (sauvee && sur && !reprise) met('retrait', 24, `met ${le(sauvee.t)} à l'abri`, [vers]);
  const defendue = mesPrises.find((x) => (!reprise || VAL[x.t] >= 3) && x.s !== de && x.s !== vers && !restent.has(x.s) && B[x.s]);
  if (defendue) met('defend', 18 + VAL[defendue.t], coup.captured && attaquants(A, defendue.s, a).includes(vers) ? `élimine la pièce qui attaquait ${leEn(B, defendue.s)}` : `protège ${leEn(B, defendue.s)}`, [defendue.s]);

  // Coups particuliers
  if (coup.promotion) met('promotion', 64, `promeut le pion en ${nomPiece(coup.promotion)}`, [vers]);
  if (coup.flags.includes('k')) met('roque', 25, 'met le roi en sécurité avec le petit roque et active la tour');
  if (coup.flags.includes('q')) met('roque', 25, 'met le roi en sécurité avec le grand roque et active la tour');
  const debut = no <= 15 && !finaleDe(B);
  const base = c === 'w' ? 0 : 7;
  if (debut && (p.t === 'n' || p.t === 'b') && de >> 3 === base) {
    const centre = p.t === 'n' && [2, 5].includes(vers & 7);
    met('developpement', 12, `développe ${le(p.t)}${centre ? ' vers le centre' : ''}`);
  }
  if (p.t === 'p' && !coup.captured) {
    if (debut && ['d4', 'e4', 'd5', 'e5'].includes(coup.to)) met('centre', 13, 'occupe le centre');
    else if (debut && no <= 12 && ['c4', 'c5'].includes(coup.to)) met('centre', 11, 'conteste le centre');
    if (!debut && estPasse(B, vers)) met('pion-passe', 17, 'avance un pion passé', [vers]);
  }
  if (p.t === 'r' && !coup.captured) {
    const col = [...Array(8)].map((_, r) => B[r * 8 + (vers & 7)]).filter((q) => q?.t === 'p');
    if (!col.length) met('colonne', 15, `occupe la colonne ${coup.to[0]}, ouverte`);
    else if (!col.some((q) => q.c === c)) met('colonne', 12, `occupe la colonne ${coup.to[0]}, semi-ouverte`);
    if (vers >> 3 === (c === 'w' ? 6 : 1)) met('septieme', 19, 'installe une tour sur la septième rangée');
  }
  if (p.t === 'n' && !debut) {
    const r = c === 'w' ? vers >> 3 : 7 - (vers >> 3), sens = c === 'w' ? 1 : -1;
    const soutenu = attaquants(B, vers, c).some((s) => B[s].t === 'p');
    const chassable = [-1, 1].some((dx) => { const x = (vers & 7) + dx; if (x < 0 || x > 7) return false; for (let y = (vers >> 3) + sens; y >= 0 && y < 8; y += sens) { const q = B[y * 8 + x]; if (q?.t === 'p' && q.c === a) return true; } return false; });
    if (r >= 3 && r <= 5 && soutenu && !chassable) met('avant-poste', 18, `installe le cavalier sur un avant-poste en ${coup.to}`, [vers]);
  }
  if (p.t === 'k' && finaleDe(B) && !coup.flags.match(/[kq]/)) {
    const d = (s) => Math.max(Math.abs((s & 7) - 3.5), Math.abs((s >> 3) - 3.5));
    if (d(vers) < d(de)) met('roi-actif', 12, 'active le roi, une pièce forte en finale');
  }
  if (echec.length === 1 && echec[0] === vers && !L.some((x) => x.poids > 30)) met('echec', 16, 'donne échec', [roi]);

  return L.sort((x, y) => y.poids - x.poids);
}

/* Défauts de principe d'un coup : ce qu'il abîme sans perdre de matériel tout de suite. */
export function defauts(fenAvant, coup, fenApres, historique = []) {
  const A = plateau(fenAvant), B = plateau(fenApres), c = coup.color, L = [], no = +fenAvant.split(' ')[5];
  const debut = no <= 12 && !finaleDe(B), base = c === 'w' ? 0 : 7;
  const droits = (f) => [...f.split(' ')[2]].filter((x) => (c === 'w' ? x < 'a' : x > 'Z')).length;
  if ((coup.piece === 'k' || coup.piece === 'r') && !coup.flags.match(/[kq]/) && droits(fenAvant) > droits(fenApres) && !finaleDe(B)) {
    L.push({ id: 'perd-roque', txt: droits(fenApres) ? 'Il perd un des deux droits au roque.' : 'Il perd le droit de roquer : le roi risque de rester au centre.' });
  }
  const dev = [1, 2, 5, 6].filter((x) => { const q = A[base * 8 + x]; return !q || q.c !== c || (q.t !== 'n' && q.t !== 'b'); }).length;
  if (debut && coup.piece === 'q' && dev < 2 && !coup.captured) L.push({ id: 'dame-tot', txt: 'La dame sort avant les pièces légères : elle deviendra une cible et fera perdre des temps.' });
  if (debut && !coup.captured && (coup.piece === 'n' || coup.piece === 'b') && historique.some((h) => h.color === c && h.to === coup.from && h.piece === coup.piece)
    && enPrise(A, c).every((x) => x.s !== numCase(coup.from)) && dev < 4) L.push({ id: 'deux-fois', txt: `C'est la même pièce rejouée alors que d'autres attendent d'être développées.` });
  const roi = roiDe(A, c);
  if (coup.piece === 'p' && roi >= 0 && roi >> 3 === base && ((roi & 7) >= 6 || (roi & 7) <= 2) && !finaleDe(B)) {
    const d = numCase(coup.from);
    if (Math.abs((d & 7) - (roi & 7)) <= 1 && Math.abs((d >> 3) - base) <= 2) L.push({ id: 'affaiblit-roi', txt: 'Il avance un pion qui protégeait le roi et laisse des cases faibles autour de lui.' });
  }
  if (debut && coup.piece === 'p' && ['a', 'h'].includes(coup.from[0]) && dev < 3) L.push({ id: 'pion-bord', txt: "Un pion du bord n'aide ni le centre ni le développement." });
  return L;
}

/* Déroule une variante UCI. Renvoie les coups joués et le gain matériel du camp au trait,
   mesuré à un moment calme (pas en plein échange). */
export function derouler(fen, uci, max = 8) {
  const g = new Chess(fen), c = g.turn(), coups = [];
  const depart = materiel(plateau(fen), c);
  let gain = 0;
  for (let i = 0; i < Math.min(uci.length, max); i++) {
    let m;
    try { m = g.move({ from: uci[i].slice(0, 2), to: uci[i].slice(2, 4), promotion: uci[i][4] }); } catch { break; }
    coups.push(m);
    const b = plateau(m.after);
    const suivant = uci[i + 1], prise = suivant && b[numCase(suivant.slice(2, 4))];
    // Moment calme : le prochain coup ne prend rien, et le camp au trait n'a pas de prise gagnante immédiate.
    if (!prise && !g.isCheck() && enPrise(b, autre(g.turn())).every((x) => x.gain < 2)) gain = materiel(b, c) - depart;
    if (g.isCheckmate()) gain = m.color === c ? 100 : -100;
  }
  return { coups, gain };
}

// Numérote une suite de coups : « 12. Cxe5 dxe5 13. Dxd8 »
export function ecrireLigne(fen, coups) {
  let [, trait, , , , n] = fen.split(' ');
  n = +n;
  return coups.map((m, i) => {
    const blanc = m.color === 'w';
    const t = (blanc ? `${n}. ` : i === 0 ? `${n}... ` : '') + sanFr(m.san);
    if (!blanc) n++;
    return t;
  }).join(' ');
}
