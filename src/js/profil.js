// Profil du joueur : ce qui revient d'une partie à l'autre. Tout est calculé sur place.
import { MAUVAIS, CAUSES, phaseDe, precisionJoueur, sanFr } from './bilan.js';
import { plateau, numCase, enPrise, nomPiece, feminin } from './regles.js';
import { nomDe } from './ouvertures.js';
import { LEXIQUE } from './lexique.js';

const moy = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const PHASES = { ouverture: "l'ouverture", milieu: 'le milieu de partie', finale: 'la finale' };

// Condensé d'une partie analysée, du côté du joueur. C'est lui qui est gardé en mémoire.
export function resumer(p, fiches, c) {
  const { coups, notes, lignes, tetes } = p, evals = lignes.map((l) => l?.[0]);
  const r = {
    v: 2, mats: [0, 0], cadeaux: [0, 0],
    c, res: resultat(tetes.Result, c), prec: precisionJoueur(notes, evals, c, coups), precAdv: precisionJoueur(notes, evals, c === 'w' ? 'b' : 'w', coups),
    n: Math.ceil(coups.length / 2), phases: {}, erreurs: [], classes: {}, roque: null, max: 0, min: 100, livre: 0, ouv: null, echanges: 0, dameTot: false,
  };
  const ph = {};
  const [, base] = tetes.TimeControl?.match(/^(\d+)/) ?? [];
  coups.forEach((m, i) => {
    const o = nomDe(m.after); if (o) r.ouv = [o.eco, o.fr, o.en];
    const n = notes[i];
    if (n?.classe === 'livre') r.livre = Math.ceil((i + 1) / 2);
    if (m.color !== c || !n) return;
    const no = +m.before.split(' ')[5];
    r.classes[n.classe] = (r.classes[n.classe] ?? 0) + 1;
    // Mats en un coup et pièces adverses offertes : combien, et combien saisis
    if (n.evAvant.mat === (c === 'w' ? 1 : -1)) { r.mats[0]++; if (m.san.endsWith('#')) r.mats[1]++; }
    const vise = lignes[i][0].pv?.[0]?.slice(2, 4);
    if (vise && enPrise(plateau(m.before), c === 'w' ? 'b' : 'w').some((x) => x.gain >= 2 && x.s === numCase(vise))) { r.cadeaux[0]++; if (n.perte < 5) r.cadeaux[1]++; }
    r.max = Math.max(r.max, n.wAvant); r.min = Math.min(r.min, n.wApres);
    if (m.flags.match(/[kq]/)) r.roque = no;
    if (m.piece === 'q' && no <= 6 && !m.captured) r.dameTot = true;
    if (m.captured && ['n', 'b', 'r', 'q'].includes(m.captured) && m.piece !== 'p') r.echanges++;
    const f = phaseDe(m); (ph[f] ??= []).push(n.precision);
    if (!MAUVAIS.includes(n.classe)) return;
    const B = plateau(m.after), rep = lignes[i + 1]?.[0]?.pv?.[0];
    const perdue = fiches[i]?.cause === 'piece-en-prise' && rep ? enPrise(B, c).find((x) => x.s === numCase(rep.slice(2, 4)))?.t : null;
    const deja = !!perdue && enPrise(plateau(m.before), c).some((x) => x.gain >= 2 && x.s === numCase(rep.slice(2, 4)));
    r.erreurs.push({
      deja,
      i, classe: n.classe, cause: fiches[i]?.cause ?? 'positionnel', perte: Math.round(n.perte), phase: f, san: sanFr(m.san), no,
      tags: fiches[i]?.tags ?? [], piece: perdue ?? null, vite: m.temps !== null && m.temps < 5, zeitnot: m.pendule !== null && base ? m.pendule < Math.min(60, base * 0.15) : false,
      gagnant: n.wAvant >= 80, horloge: m.temps !== null,
    });
  });
  for (const k in ph) r.phases[k] = [moy(ph[k]), ph[k].length];
  return r;
}
export function resultat(res, c) {
  if (res === '1/2-1/2') return 0.5;
  if (res === '1-0') return c === 'w' ? 1 : 0;
  if (res === '0-1') return c === 'b' ? 1 : 0;
  return null;
}

const MIN = 3;
const pl = (n, m, ms = m + 's') => `${n} ${n > 1 ? ms : m}`;

/* parties : enregistrements { id, resume, exos }. Renvoie { n, manque } tant qu'il y en a trop peu,
   sinon { n, conseils[], style[], phases, ouvertures[], tendance }. */
export function profiler(parties) {
  const L = parties.filter((p) => p.resume);
  const n = L.length;
  if (n < MIN) return { n, manque: MIN - n };
  const toutes = L.flatMap((p) => p.resume.erreurs.map((e) => ({ ...e, id: p.id })));
  const conseils = [];
  const ajoute = (id, titre, preuve, conseil, erreurs, cout, theme) => conseils.push({ id, titre, preuve, conseil, cout, theme, erreurs: erreurs.sort((a, b) => b.perte - a.perte).slice(0, 4) });
  const dansCombien = (l) => new Set(l.map((e) => e.id)).size;

  const somme = (k) => L.reduce((s, p) => [s[0] + (p.resume[k]?.[0] ?? 0), s[1] + (p.resume[k]?.[1] ?? 0)], [0, 0]);
  const mats = somme('mats'), cadeaux = somme('cadeaux');

  // 1. Causes qui reviennent dans plusieurs parties
  for (const [id, c] of Object.entries(CAUSES)) {
    const l = toutes.filter((e) => e.cause === id), k = dansCombien(l);
    if (k < 2 || l.length < 3 && id !== 'mat-permis' && id !== 'mat-rate') continue;
    const cout = l.reduce((s, e) => s + e.perte, 0);
    let preuve = `${pl(l.length, 'fois')} dans ${pl(k, 'partie')} sur ${n}`.replace('foiss', 'fois');
    let conseil = c.conseil, theme;
    if (id === 'piece-en-prise') {
      const d = l.filter((e) => e.deja).length;
      const pieces = l.map((e) => e.piece).filter((x) => x && x !== 'p'), t = compter(pieces)[0]; // un pion ne vaut jamais les 2 points que « deja » demande
      if (t && t[1] >= 2) preuve += `, dont ${t[1]} fois ${feminin(t[0]) ? 'une' : 'un'} ${nomPiece(t[0])}`;
      if (d >= 3 && d >= pieces.length * 0.3) { preuve += `. ${d} fois, la pièce était déjà attaquée avant ton coup`; conseil = "Avant de chercher ton coup, regarde ce que le dernier coup adverse attaque. Ensuite seulement, vérifie la case où tu veux aller."; }
    }
    if (id === 'tactique-subie' || id === 'tactique-ratee') {
      const t = compter(l.flatMap((e) => e.tags).filter((x) => ['fourchette', 'clouage', 'enfilade', 'decouverte', 'echec-decouverte', 'defenseur', 'menace-mat'].includes(x)))[0];
      if (t && t[1] >= 2) { theme = t[0]; preuve += `, surtout : ${LEXIQUE[t[0]][0].toLowerCase()}`; conseil += ` Travaille d'abord ce thème : ${LEXIQUE[t[0]][0].toLowerCase()}.`; }
    }
    if (id === 'positionnel') {
      const t = compter(l.flatMap((e) => e.tags).filter((x) => ['affaiblit-roi', 'perd-roque', 'dame-tot', 'deux-fois', 'pion-bord'].includes(x)))[0];
      if (t && t[1] >= 2) { preuve += `, dont ${t[1]} : ${LEXIQUE[t[0]][0].toLowerCase()}`; conseil = LEXIQUE[t[0]][1] + ' ' + conseil; }
    }
    if (id === 'mat-rate' && mats[0] - mats[1] >= 2) continue; // compté juste après
    ajoute(id, c.nom, preuve, conseil, l, id === 'positionnel' ? cout * 0.25 : cout, theme);
  }
  if (mats[0] - mats[1] >= 2) {
    const l = toutes.filter((e) => e.cause === 'mat-rate');
    ajoute('mat-rate', 'Mats en un coup ratés', `${mats[1]} ${mats[1] > 1 ? 'joués' : 'joué'} sur ${mats[0]}`, "Quand le roi adverse a peu de cases, essaie chacun de tes échecs dans ta tête avant tout autre coup. L'un d'eux finit peut-être la partie.", l, l.reduce((s, e) => s + e.perte, 0) + 60 * (mats[0] - mats[1]));
  }

  // 2. Le temps
  const graves = toutes.filter((e) => e.perte >= 10 && e.horloge);
  const vite = graves.filter((e) => e.vite && !e.zeitnot);
  if (vite.length >= 3 && vite.length >= graves.length * 0.35) ajoute('vite', 'Coups joués trop vite', `${vite.length} de tes ${graves.length} erreurs graves ont été jouées en moins de 5 secondes, alors qu'il te restait du temps`, "Quand l'adversaire vient de créer une menace ou de prendre une pièce, oblige-toi à regarder tout l'échiquier avant de répondre.", vite, vite.reduce((s, e) => s + e.perte, 0) * 0.9);
  const zeit = graves.filter((e) => e.zeitnot);
  if (zeit.length >= 3 && zeit.length >= graves.length * 0.35) ajoute('zeitnot', 'Manque de temps en fin de partie', `${zeit.length} de tes ${graves.length} erreurs graves sont venues pendule presque vide`, "Joue l'ouverture plus vite et garde du temps pour les positions tendues, ou choisis une cadence avec incrément.", zeit, zeit.reduce((s, e) => s + e.perte, 0) * 0.9);

  // 3. Conversion
  const finies = L.filter((p) => p.resume.res !== null);
  const gagnantes = finies.filter((p) => p.resume.max >= 85), ratees = gagnantes.filter((p) => p.resume.res < 1);
  if (ratees.length >= 2) {
    const l = toutes.filter((e) => e.gagnant && ratees.some((p) => p.id === e.id));
    ajoute('conversion', 'Positions gagnantes non gagnées', `${ratees.length} parties sur ${gagnantes.length} où tu avais une position gagnante`, "Avec du matériel de plus, échange les pièces (pas les pions) et cherche d'abord ce que l'adversaire menace. Le coup simple suffit.", l, Math.max(40 * ratees.length, l.reduce((s, e) => s + e.perte, 0) * 0.8));
  }

  // 4. Phase la plus faible
  const phases = {};
  for (const k of Object.keys(PHASES)) {
    const l = L.map((p) => p.resume.phases[k]).filter((x) => x && x[1] >= 3);
    if (l.length) phases[k] = { moy: l.reduce((s, [m, c]) => s + m * c, 0) / l.reduce((s, [, c]) => s + c, 0), parties: l.length };
  }
  const rang = Object.entries(phases).filter(([, v]) => v.parties >= 2).sort((a, b) => a[1].moy - b[1].moy);
  if (rang.length >= 2 && rang.at(-1)[1].moy - rang[0][1].moy >= 6) {
    const k = rang[0][0], l = toutes.filter((e) => e.phase === k);
    const conseil = { ouverture: "Reste sur une ouverture par couleur et apprends-en les idées plutôt que les coups : centre, développement, roque.", milieu: "Avant chaque coup, demande-toi ce que l'adversaire veut faire, puis cherche les échecs et les prises des deux camps.", finale: "Travaille les bases : opposition des rois, roi et pion contre roi, tour derrière le pion passé. Et sors ton roi tôt." }[k];
    ajoute('phase-' + k, `Ta phase la plus fragile : ${PHASES[k]}`, `${rang[0][1].moy.toFixed(0)} % de précision, contre ${rang.at(-1)[1].moy.toFixed(0)} % dans ${PHASES[rang.at(-1)[0]]}`, conseil, l, l.reduce((s, e) => s + e.perte, 0) * 0.15); // conseil général : après les conseils précis
  }

  // 5. Style : des constats, pas des reproches
  const style = [], R = L.map((p) => p.resume);
  const roques = R.filter((r) => r.roque), mr = moy(roques.map((r) => r.roque));
  if (roques.length < n * 0.6) style.push(`Tu ne roques que dans ${pl(roques.length, 'partie')} sur ${n} : ton roi reste souvent au centre.`);
  else style.push(`Tu roques dans ${roques.length} parties sur ${n}, en moyenne au coup ${Math.round(mr)}${mr > 12 ? ", c'est un peu tard" : ''}.`);
  const tot = R.filter((r) => r.dameTot).length;
  if (tot >= Math.max(2, n * 0.4)) style.push(`Ta dame sort avant le coup 7 dans ${tot} parties sur ${n}.`);
  const ech = moy(R.map((r) => r.echanges / Math.max(1, r.n) * 40));
  style.push(ech >= 6.5 ? 'Tu simplifies volontiers : beaucoup de pièces échangées. Ce style demande de bonnes finales.' : ech <= 4 ? 'Tu gardes la tension : peu de pièces échangées. Ce style demande une tactique solide.' : "Tu échanges les pièces ni plus ni moins qu'il ne faut pour en faire un trait de style.");
  if (cadeaux[0] >= 5) style.push(`Quand l'adversaire laisse une pièce en prise, tu en profites ${cadeaux[1]} fois sur ${cadeaux[0]}.`);
  const sac = R.reduce((s, r) => s + (r.classes.brillant ?? 0), 0);
  if (sac) style.push(`Tu as trouvé ${pl(sac, 'sacrifice juste', 'sacrifices justes')}.`);
  const sauvees = finies.filter((p) => p.resume.min <= 12 && p.resume.res > 0).length, perdantes = finies.filter((p) => p.resume.min <= 12).length;
  if (perdantes >= 2 && sauvees) style.push(`Tu t'accroches : ${pl(sauvees, 'partie sauvée', 'parties sauvées')} sur ${perdantes} où ta position était perdante.`);
  const [bl, no] = ['w', 'b'].map((c) => R.filter((r) => r.c === c && r.prec !== null).map((r) => r.prec));
  if (bl.length >= 3 && no.length >= 3 && Math.abs(moy(bl) - moy(no)) >= 4) style.push(`Tu joues mieux avec les ${moy(bl) > moy(no) ? 'Blancs' : 'Noirs'} : ${Math.max(moy(bl), moy(no)).toFixed(0)} % de précision contre ${Math.min(moy(bl), moy(no)).toFixed(0)} %.`);

  // 6. Ouvertures, regroupées par famille et par couleur
  const ouv = new Map();
  for (const r of R) if (r.ouv) {
    const k = r.c + r.ouv[2].split(':')[0];
    const o = ouv.get(k) ?? ouv.set(k, { nom: r.ouv[1].split(' : ')[0], c: r.c, n: 0, pts: 0, joues: 0, prec: [] }).get(k);
    o.n++; if (r.res !== null) { o.pts += r.res; o.joues++; } if (r.prec !== null) o.prec.push(r.prec);
  }
  const ouvertures = [...ouv.values()].map((o) => ({ ...o, prec: moy(o.prec) })).sort((a, b) => b.n - a.n).slice(0, 6);

  // 7. Tendance
  let tendance = null;
  if (n >= 6) {
    const t = [...L].sort((a, b) => (a.date ?? '') < (b.date ?? '') ? -1 : 1).map((p) => p.resume.prec).filter((x) => x !== null), m = Math.floor(t.length / 2);
    tendance = { avant: moy(t.slice(0, m)), apres: moy(t.slice(m)) };
  }
  return { n, conseils: conseils.sort((a, b) => b.cout - a.cout).slice(0, 4), style, phases, ouvertures, tendance };
}

const compter = (l) => Object.entries(l.reduce((o, x) => ((o[x] = (o[x] ?? 0) + 1), o), {})).sort((a, b) => b[1] - a[1]);
