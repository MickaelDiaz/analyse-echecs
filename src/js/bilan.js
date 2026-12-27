// Note chaque coup, calcule la précision et tire les leçons de la partie.
import { Chess } from './chess.js';
import { plateau, motifs, defauts, derouler, ecrireLigne, enPrise, gainPrise, bilanEchange, numCase, nomCase, VAL, autre, sanFr, le, un, leEn, feminin, finaleDe, liste } from './regles.js';
import { estLivre, nomDe } from './ouvertures.js';

export const CLASSES = {
  brillant: { nom: 'Brillant', signe: '!!', aide: 'Un sacrifice juste, et le meilleur coup.' },
  tresbon: { nom: 'Très bon', signe: '!', aide: 'Le seul coup qui tenait la position.' },
  meilleur: { nom: 'Meilleur coup', signe: '★', aide: 'Le premier choix du moteur.' },
  excellent: { nom: 'Excellent', signe: '✓', aide: 'Presque aussi fort que le meilleur coup.' },
  bon: { nom: 'Bon', signe: '✓', aide: 'Correct, il existait un peu mieux.' },
  livre: { nom: 'Théorie', signe: '≡', aide: "Un coup connu des livres d'ouvertures." },
  force: { nom: 'Forcé', signe: '□', aide: 'Le seul coup légal.' },
  imprecision: { nom: 'Imprécision', signe: '?!', aide: 'Il coûte entre 5 et 10 points de chances de gain.' },
  manque: { nom: 'Occasion manquée', signe: '×', aide: "Une erreur adverse, ou un mat en un coup, dont ce coup ne profite pas." },
  erreur: { nom: 'Erreur', signe: '?', aide: 'Il coûte entre 10 et 20 points de chances de gain.' },
  gaffe: { nom: 'Gaffe', signe: '??', aide: 'Il coûte au moins 20 points de chances de gain.' },
};
export const MAUVAIS = ['imprecision', 'manque', 'erreur', 'gaffe'];

// Chances de gain des Blancs (0 à 100), courbe publiée par Lichess.
export function chances(e) {
  if (!e) return 50;
  if (e.fin !== undefined) return e.fin;
  if (e.mat !== undefined) return e.mat > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, e.cp)))) - 1);
}
export const pour = (e, c) => (c === 'w' ? chances(e) : 100 - chances(e));

export function ecrireEval(e) {
  if (!e) return '';
  if (e.fin !== undefined) return e.fin === 100 ? '1-0' : e.fin === 0 ? '0-1' : '½-½';
  if (e.mat !== undefined) return `${e.mat < 0 ? '−' : ''}M${Math.abs(e.mat)}`;
  const v = Math.round(Math.abs(e.cp) / 10) / 10;
  return (v === 0 ? '' : e.cp > 0 ? '+' : '−') + v.toFixed(1).replace('.', ',');
}
export function direEval(e) {
  const x = chances(e);
  if (e?.mat !== undefined) return `mat forcé pour les ${e.mat > 0 ? 'Blancs' : 'Noirs'}`;
  const qui = x > 50 ? 'Blancs' : 'Noirs', d = Math.abs(x - 50);
  return d < 5 ? 'position égale' : d < 12 ? `petit avantage aux ${qui}` : d < 25 ? `avantage net aux ${qui}` : `position gagnante pour les ${qui}`;
}

const scoreDe = (r) => (r.mat !== undefined ? { mat: r.mat } : r.cp !== undefined ? { cp: r.cp } : { fin: r.fin });

/* ---------- lecture de la partie ---------- */

export function lirePartie(pgn) {
  const g = new Chess();
  g.loadPgn(pgn);
  const tetes = g.getHeaders();
  const coups = g.history({ verbose: true });
  const horloges = new Map(g.getComments().map(({ fen, comment }) => {
    const m = comment?.match(/%clk\s+(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/);
    return [fen, m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : null];
  }));
  const [, base, inc] = tetes.TimeControl?.match(/^(\d+)(?:\+(\d+))?$/) ?? [];
  const restant = { w: base ? +base : null, b: base ? +base : null };
  coups.forEach((m) => {
    m.pendule = horloges.get(m.after) ?? null;
    m.temps = m.pendule !== null && restant[m.color] !== null ? Math.max(0, restant[m.color] - m.pendule + (+inc || 0)) : null;
    if (m.pendule !== null) restant[m.color] = m.pendule;
  });
  return { tetes, coups, depart: coups[0]?.before ?? g.fen() };
}

export function decouperPgn(txt) {
  const t = txt.replace(/\r/g, '').trim();
  const morceaux = t.split(/\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean);
  return morceaux.length ? morceaux : [t];
}

// Position terminée : pas besoin du moteur.
export function fin(fen) {
  const g = new Chess(fen);
  if (g.isCheckmate()) return { fin: g.turn() === 'w' ? 0 : 100, pv: [] };
  if (g.isStalemate() || g.isInsufficientMaterial()) return { fin: 50, pv: [] };
  return null;
}

/* ---------- note d'un coup ---------- */

// lignes[i] : analyse de la position avant le coup i (tableau de variantes), lignes[n] : position finale.
export function noter(coups, lignes, i) {
  const m = coups[i], avant = lignes[i], apres = lignes[i + 1];
  if (!avant?.length || !apres?.length) return null;
  const c = m.color, best = avant[0];
  const joueBest = best.pv?.[0] === m.lan;
  const evBest = scoreDe(best), evApres = joueBest ? scoreDe(best) : scoreDe(apres[0]);
  const wAvant = pour(evBest, c), wApres = Math.min(wAvant, pour(evApres, c));
  const perte = joueBest ? 0 : wAvant - wApres;
  const legaux = new Chess(m.before).moves().length;
  const livre = estLivre(m.after) && (i === 0 || coups.slice(0, i).every((x) => estLivre(x.after)));

  let classe;
  const prec = i > 0 && lignes[i - 1]?.length ? pour(scoreDe(lignes[i - 1][0]), autre(c)) - pour(evBest, autre(c)) : 0;
  if (m.san.endsWith('#')) classe = 'meilleur';
  else if (legaux === 1) classe = 'force';
  else if (perte < 20 && best.mat === (c === 'w' ? 1 : -1)) classe = 'manque'; // mat en un coup, pas joué
  else if (livre && perte < 10) classe = 'livre';
  else if (perte >= 10 && prec >= 10 && wApres >= 40) classe = 'manque';
  else if (perte >= 20) classe = 'gaffe';
  else if (perte >= 10) classe = 'erreur';
  else if (perte >= 5) classe = 'imprecision';
  else if (perte < 2) {
    const deux = avant[1] ? pour(scoreDe(avant[1]), c) : wAvant;
    if (estSacrifice(m) && wApres >= 50 && deux < 97) classe = 'brillant';
    else if (joueBest && wAvant - deux >= 10 && wApres >= 40 && !(i > 0 && coups[i - 1].captured && coups[i - 1].to === m.to) && !gainSimple(m)) classe = 'tresbon';
    else classe = joueBest ? 'meilleur' : 'excellent';
  } else classe = 'bon';
  const precision = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * (wAvant - wApres)) - 3.1669));
  return { classe, perte, precision, wAvant, wApres, evAvant: evBest, evApres: scoreDe(apres[0]), joueBest };
}

const gainSimple = (m) => m.captured && !m.flags.includes('e') && bilanEchange(plateau(m.before), numCase(m.from), numCase(m.to)) >= 1;

function estSacrifice(m) {
  if (m.promotion) return false;
  const A = plateau(m.before), B = plateau(m.after), a = autre(m.color), v = numCase(m.to);
  if (m.piece !== 'p' && bilanEchange(A, numCase(m.from), v, m.flags.includes('e')) <= (m.captured === 'p' && (m.piece === 'n' || m.piece === 'b') ? -1 : -2)) return true;
  if (m.captured) return false;
  const deja = new Set(enPrise(A, m.color).map((x) => x.s));
  return enPrise(B, m.color).some((x) => x.s !== v && VAL[x.t] >= 3 && x.gain >= 3 && !deja.has(x.s) && gainPrise(B, x.s, a) >= 3);
}

/* ---------- précision d'un joueur (méthode Lichess) ---------- */

export function precisionJoueur(notes, evals, c, coups) {
  const w = evals.map((e) => chances(e));
  const taille = Math.max(2, Math.min(8, Math.floor(coups.length / 10)));
  const poids = [], ac = [];
  coups.forEach((m, i) => {
    if (m.color !== c || !notes[i]) return;
    const f = w.slice(Math.max(0, Math.min(i, w.length - taille)), Math.max(0, Math.min(i, w.length - taille)) + taille);
    const moy = f.reduce((a, b) => a + b, 0) / f.length;
    poids.push(Math.max(0.5, Math.min(12, Math.sqrt(f.reduce((a, b) => a + (b - moy) ** 2, 0) / f.length))));
    ac.push(notes[i].precision);
  });
  if (!ac.length) return null;
  const pond = ac.reduce((s, a, i) => s + a * poids[i], 0) / poids.reduce((a, b) => a + b, 0);
  const harm = ac.length / ac.reduce((s, a) => s + 1 / Math.max(a, 1), 0);
  return (pond + harm) / 2;
}

export function phaseDe(m) {
  const b = plateau(m.before);
  if (finaleDe(b)) return 'finale';
  return +m.before.split(' ')[5] <= 10 ? 'ouverture' : 'milieu';
}

/* ---------- explications ---------- */

const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const points = (n) => `${n} point${n > 1 ? 's' : ''}`;
const valeur = (g) => ({ 1: 'un pion', 2: 'deux pions', 3: 'une pièce légère', 4: 'une pièce légère et un pion', 5: 'une tour', 6: 'deux pièces légères', 9: 'une dame' }[g] ?? `${points(g)} de matériel`);

export function decrire(ms, max = 2) {
  const forts = ms.filter((x) => x.poids >= 11 && x.poids >= ms[0].poids / 2).slice(0, max);
  return forts.length ? liste(forts.map((x) => x.txt)) : '';
}

/* Tout ce qu'il faut pour expliquer le coup i :
   { titre, paras[], tags[], suite, mieux, alternatives, cause } */
export function expliquer(coups, lignes, notes, i) {
  const m = coups[i], n = notes[i], avant = lignes[i], apres = lignes[i + 1];
  if (!n) return null;
  const mauvais = MAUVAIS.includes(n.classe), moyen = n.classe === 'bon';
  const c = m.color, B = plateau(m.after);
  const siens = motifs(m.before, m, m.after, { reprise: i > 0 && !!coups[i - 1].captured && coups[i - 1].to === m.to });
  const paras = [], tags = new Set();
  let cause = null, suite = null, mieux = null;

  // Le meilleur coup et ses raisons
  const best = avant[0], ligneBest = best.pv?.length ? derouler(m.before, best.pv) : null;
  const mBest = ligneBest?.coups[0];
  const motifsBest = mBest && !n.joueBest ? motifs(mBest.before, mBest, mBest.after) : [];

  // La réponse adverse après le coup joué
  const rep = apres[0]?.pv?.length ? derouler(m.after, apres[0].pv) : null;
  const riposte = rep?.coups[0];
  if (rep) suite = { fen: m.after, uci: rep.coups.map((x) => x.lan), txt: ecrireLigne(m.after, rep.coups.slice(0, 6)) };

  if (mauvais) {
    const eB = best, eA = apres[0], sens = c === 'w' ? 1 : -1;
    const matContre = eA.mat !== undefined && eA.mat * sens < 0, matRate = eB.mat !== undefined && eB.mat * sens > 0;
    const vises = riposte ? motifs(riposte.before, riposte, riposte.after, { reprise: !!m.captured && riposte.to === m.to }) : [];
    const fortes = vises.filter((x) => x.poids >= 26 && x.id !== 'reprise');
    const perdues = enPrise(B, c), dejaA = enPrise(plateau(m.before), c);
    // Une prise suivie d'une reprise est un échange, pas une pièce perdue.
    const echange = !!m.captured && riposte?.to === m.to;
    const solde = echange ? bilanEchange(plateau(m.before), numCase(m.from), numCase(m.to), m.flags.includes('e')) : -1;
    const prise = riposte?.captured && solde <= -1 ? perdues.find((x) => x.s === numCase(riposte.to)) : null;
    // Ce que l'adversaire gagne au bout de la suite, une fois retiré ce que le coup a pris.
    const perteLigne = rep ? rep.gain - (rep.gain < 100 && m.captured ? VAL[m.captured] : 0) : 0;
    const gainBest = ligneBest ? ligneBest.gain : 0;

    if (matContre && !(eB.mat !== undefined && eB.mat * sens < 0)) {
      cause = 'mat-permis';
      const k = Math.abs(eA.mat);
      paras.push(k === 1 && riposte ? `Ce coup permet le mat immédiat : ${sanFr(riposte.san)}.` : `Ce coup permet un mat forcé en ${k}, qui commence par ${sanFr(riposte.san)}.`);
      vises.filter((x) => x.id.startsWith('mat')).forEach((x) => tags.add(x.id));
    } else if (matRate) {
      cause = 'mat-rate';
      paras.push(eB.mat * sens === 1 ? `Il y avait mat en un coup : ${sanFr(mBest.san)}.` : `Il y avait un mat forcé en ${Math.abs(eB.mat)}, à partir de ${sanFr(mBest.san)}.`);
    } else if (prise && prise.gain >= 1 && perteLigne >= 1) {
      cause = 'piece-en-prise';
      const s = prise.s, nom = leEn(B, s), f = feminin(B[s].t);
      const avantPrise = dejaA.some((x) => x.s === s);
      const defendue = plateau(m.before)[s] && gainPrise(plateau(m.before), s, autre(c)) === 0;
      if (s === numCase(m.to)) paras.push(`${maj(le(B[s].t))} arrive sur une case où ${sanFr(riposte.san)} ${f ? 'la' : 'le'} prend${prise.gain >= VAL[B[s].t] ? ' sans contrepartie' : ' et gagne du matériel'}.`);
      else if (avantPrise) paras.push(`${maj(nom)} était déjà ${f ? 'attaquée' : 'attaqué'}, et ce coup n'y répond pas. ${sanFr(riposte.san)} ${f ? 'la' : 'le'} prend.`);
      else if (defendue) paras.push(`Après ce coup, ${nom} n'est plus assez ${f ? 'défendue' : 'défendu'}. ${sanFr(riposte.san)} en profite.`);
      else paras.push(`${maj(nom)} reste en prise : ${sanFr(riposte.san)} ${f ? 'la' : 'le'} gagne.`);
      tags.add('en-prise');
    } else if (perteLigne >= 1 && fortes.length) {
      cause = 'tactique-subie';
      const v = fortes.slice(0, 2);
      paras.push(`Ce coup permet ${sanFr(riposte.san)}, qui ${liste(v.map((x) => x.txt))}. Au bout de la suite, l'adversaire gagne ${valeur(perteLigne)}.`);
      v.forEach((x) => tags.add(x.id));
    } else if (gainBest > -perteLigne && (gainBest >= 2 || (gainBest >= 1 && motifsBest[0]?.poids >= 26))) {
      cause = 'tactique-ratee';
      paras.push(`Une occasion de gagner ${valeur(gainBest)} est passée : ${sanFr(mBest.san)}${motifsBest.length ? ' ' + decrire(motifsBest, 2) : ''}.`);
    } else if (perteLigne >= 1 && !echange) {
      cause = 'tactique-subie';
      paras.push(`Après ${sanFr(riposte.san)}, la suite critique coûte ${valeur(perteLigne)}.`);
    } else {
      cause = 'positionnel';
      const d = defauts(m.before, m, m.after, coups.slice(0, i));
      if (d.length) { paras.push(d[0].txt); tags.add(d[0].id); }
      else if (echange) paras.push(riposte.piece === 'p' ? `Cet échange en ${m.to} arrange l'adversaire, qui reprend par ${sanFr(riposte.san)}.` : `Cet échange en ${m.to} arrange l'adversaire : ${sanFr(riposte.san)} reprend en plaçant ${le(riposte.piece)} sur une meilleure case.`);
      const v = vises.filter((x) => x.poids >= 18 && !['echange', 'reprise', 'defend', 'retrait'].includes(x.id) && !echange)[0];
      if (v) { paras.push(`L'adversaire répond ${sanFr(riposte.san)}, qui ${v.txt}.`); tags.add(v.id); }
      if (!d.length && !v && !echange) paras.push(`Rien ne tombe tout de suite : la perte est positionnelle. On passe de « ${direEval(n.evAvant)} » à « ${direEval(n.evApres)} ».`);
    }
    if (n.classe === 'manque' && cause !== 'mat-rate') paras.unshift("L'adversaire venait de se tromper, ce coup le laisse s'en sortir.");
  } else {
    if (n.wApres < 40) for (let k = siens.length; k--;) if (siens[k].id === 'sacrifice') siens.splice(k, 1);
    const d = decrire(siens, 3);
    if (n.classe === 'force') paras.push("C'était le seul coup légal.");
    else if (n.classe === 'brillant') paras.push(`${d ? maj('ce coup ' + d) : 'Ce coup offre du matériel'}. Le moteur confirme : le sacrifice est juste.`);
    else if (n.classe === 'tresbon') paras.push(`${d ? maj('ce coup ' + d) + '.' : ''} Les autres coups lâchaient l'avantage ou perdaient l'équilibre.`.trim());
    else if (d) paras.push(maj(`ce coup ${d}.`));
    else paras.push(n.classe === 'livre' ? "Coup de théorie : il fait partie d'une ouverture connue." : 'Coup calme, qui garde la position en ordre.');
    const sensC = c === 'w' ? 1 : -1;
    if (n.evApres.mat !== undefined && n.evApres.mat * sensC > 0) paras.push(`Il mène à un mat forcé en ${Math.abs(n.evApres.mat)}.`);
    if (!n.joueBest && mBest && n.evAvant.mat * sensC > 0 && n.evAvant.mat * sensC < Math.abs(n.evApres.mat ?? 99)) paras.push(`Il y avait plus rapide : ${sanFr(mBest.san)}, mat en ${Math.abs(n.evAvant.mat)}.`);
    if (n.classe === 'livre') {
      const o = nomDe(m.after), d0 = n.perte >= 3 && defauts(m.before, m, m.after, coups.slice(0, i))[0];
      if (o) paras.push(`Il mène à : ${o.fr}.`);
      if (d0) paras.push(`Connu des livres, mais discutable. ${d0.txt}`);
    }
    if (n.classe !== 'force') siens.filter((x) => x.poids >= 11).slice(0, 3).forEach((x) => tags.add(x.id));
  }

  if (mBest && !n.joueBest && (mauvais || (n.perte >= 2 && n.classe !== 'livre'))) {
    const raisons = decrire(motifsBest, 2), g = ligneBest.gain, suiteTxt = ecrireLigne(m.before, ligneBest.coups.slice(0, 6));
    let pourquoi = raisons ? maj(`ce coup ${raisons}.`) : '';
    if (mauvais && g >= 2 && g < 100 && n.wAvant >= 50 && cause !== 'tactique-ratee') pourquoi += ` Il gagne ${valeur(g)} à terme.`;
    if (!pourquoi) {
      const x = direEval(n.evAvant), y = direEval(n.evApres);
      pourquoi = !mauvais ? 'Un peu plus précis, sans raison tactique visible.'
        : x === y ? `Plus précis selon le moteur : ${ecrireEval(n.evAvant)} au lieu de ${ecrireEval(n.evApres)}.` : `Avec lui : ${x}, au lieu de : ${y}.`;
    }
    if (mauvais) motifsBest.filter((x) => x.poids >= 18).slice(0, 2).forEach((x) => tags.add(x.id));
    mieux = { san: sanFr(mBest.san), lan: mBest.lan, pourquoi: pourquoi.trim(), fen: m.before, uci: ligneBest.coups.map((x) => x.lan), txt: suiteTxt };
  }

  const alternatives = avant.map((l) => {
    const r = derouler(m.before, l.pv, 5);
    return r.coups[0] && { san: sanFr(r.coups[0].san), lan: r.coups[0].lan, ev: scoreDe(l), uci: r.coups.map((x) => x.lan), txt: ecrireLigne(m.before, r.coups) };
  }).filter(Boolean);

  return { paras, tags: [...tags], suite: mauvais || moyen ? suite : null, mieux, alternatives, cause, motifs: siens };
}

export const nomCoup = (m) => {
  if (m.flags.includes('k')) return 'petit roque';
  if (m.flags.includes('q')) return 'grand roque';
  const p = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' }[m.piece];
  const pr = m.captured ? ` prend ${m.captured === 'p' ? 'le pion' : le(m.captured)} en ${m.to}` : ` en ${m.to}`;
  return p + pr + (m.flags.includes('e') ? ' en passant' : '') + (m.promotion ? `, promotion en ${{ q: 'dame', r: 'tour', b: 'fou', n: 'cavalier' }[m.promotion]}` : '');
};

/* ---------- leçons ---------- */

export const CAUSES = {
  'piece-en-prise': { nom: 'Pièces laissées en prise', conseil: "Avant de lâcher ta pièce, regarde chaque prise possible de l'adversaire sur la case d'arrivée, puis sur ce que tu cesses de défendre." },
  'tactique-subie': { nom: 'Tactiques adverses non vues', conseil: "Après avoir choisi ton coup, cherche les échecs, les prises et les attaques de l'adversaire, dans cet ordre." },
  'tactique-ratee': { nom: 'Gains de matériel ratés', conseil: "À chaque coup, liste d'abord tes propres échecs et tes prises, même celles qui semblent absurdes." },
  'mat-permis': { nom: 'Mats laissés à l’adversaire', conseil: 'Quand des pièces adverses approchent de ton roi, compte ses cases de fuite avant tout autre plan.' },
  'mat-rate': { nom: 'Mats ratés', conseil: 'Dès que le roi adverse a peu de cases, calcule tous les échecs jusqu’au bout.' },
  positionnel: { nom: 'Choix de plan', conseil: "Sans tactique, améliore ta pièce la moins active plutôt que d'avancer un pion au hasard." },
};

export function lecons(partie, c) {
  const { coups, notes, causes } = partie;
  const res = {}, phases = { ouverture: [], milieu: [], finale: [] };
  let vite = 0, nbMauvais = 0;
  coups.forEach((m, i) => {
    const n = notes[i];
    if (m.color !== c || !n) return;
    phases[phaseDe(m)].push(n.precision);
    if (!MAUVAIS.includes(n.classe)) return;
    nbMauvais++;
    if (m.temps !== null && m.temps < 5 && n.perte >= 10) vite++;
    const k = causes[i] ?? 'positionnel';
    (res[k] ??= { n: 0, perte: 0, plys: [] }).n++;
    res[k].perte += n.perte; res[k].plys.push(i);
  });
  const moy = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
  return {
    causes: Object.entries(res).sort((x, y) => y[1].perte - x[1].perte).map(([id, v]) => ({ id, ...v })),
    phases: Object.fromEntries(Object.entries(phases).map(([k, l]) => [k, { moy: moy(l), n: l.length }])), vite, nbMauvais,
  };
}

// Moments à revoir : les coups qui ont vraiment changé la partie.
export const momentsCles = (notes, coups, c) => coups.map((m, i) => i).filter((i) => notes[i] && (!c || coups[i].color === c) && (['gaffe', 'erreur', 'manque', 'brillant', 'tresbon'].includes(notes[i].classe)));

export { sanFr, un, nomCase };
