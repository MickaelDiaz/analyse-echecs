// Programme de quatre semaines : ce qu'il y a à faire chaque jour, et les objectifs mesurés sur les parties.
export const DEBUT = '2026-12-31';
export const PUZZLES = 'https://www.chess.com/puzzles/learning', JOUER = 'https://www.chess.com/play/online/new';

const FINALE = (k, nom) => ({ id: 'finale', nom: `Finale : ${nom}`, note: "5 min. Jusqu'à la réussir sans indice, plusieurs fois de suite.", ecole: `finale:${k}` });
const OUVERTURE = (k, nom, id = 'ouverture') => ({ id, nom: `Ouverture : ${nom}`, note: '5 min. Lis la ligne, puis rejoue-la de mémoire.', ecole: `ouverture:${k}` });
const SEMAINES = [
  { puzzles: 'mat en un et mat en deux, mélangés', page: [FINALE('tour', 'mater avec une tour'), OUVERTURE('dame-h5', 'contre la dame en\u00a0h5')] },
  { puzzles: 'pièce non défendue', page: [FINALE('dame', 'mater avec la dame'), OUVERTURE('italienne', "l'italienne")] },
  { puzzles: 'fourchette et clouage', page: [OUVERTURE('reponse-cf3', 'défendre e5 avec Cc6'), OUVERTURE('noirs-d4', 'répondre à 1.d4', 'ouverture2')] },
  { puzzles: 'tous mélangés', page: [FINALE('pion', 'promouvoir un pion'), OUVERTURE('e4-autres', 'si les Noirs ne jouent pas e5')] },
];
export const QUESTIONS = ["Qu'est-ce que son dernier coup attaque ?", 'Ma pièce peut-elle être prise là où je la pose ?', 'Est-ce que j’ai un échec qui mate ?'];

const taches = (s) => [
  { id: 'puzzles', nom: 'Puzzles sur chess.com', note: `15 min, sans chrono, zéro faute. Thème : ${SEMAINES[s].puzzles}.`, lien: PUZZLES, action: 'Ouvrir' },
  ...SEMAINES[s].page.map((t) => ({ ...t, action: 'Ouvrir' })),
  { id: 'partie', nom: 'Une partie de 10 min', note: 'Deux au maximum. Quand tu gagnes, prends au moins 5 s par coup et refuse la nulle.', lien: JOUER, action: 'Jouer' },
  { id: 'erreurs', nom: 'Mes erreurs', note: '5 min. Retrouve le bon coup dans tes propres parties.', a: 'exos', action: 'Ouvrir' },
];

const num = (j) => { const [a, m, d] = j.split('-').map(Number); return Date.UTC(a, m - 1, d) / 864e5; };
export const jourDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* prog : ce qui est gardé, { debut, faits: { jour: [ids] } } */
export function etat(prog, jour = jourDe()) {
  const debut = prog?.debut ?? DEBUT, n = num(jour) - num(debut), s = Math.min(3, Math.max(0, Math.floor(n / 7)));
  const l = taches(s), faits = prog?.faits ?? {}, complet = (k) => l.every((t) => faits[k]?.includes(t.id));
  const semaine = Object.keys(faits).filter((k) => { const d = num(k) - num(debut); return d >= 0 && Math.floor(d / 7) === s && complet(k); }).length;
  return { debut, jour, semaine: s, avant: n < 0, fini: n >= 28, taches: l, faits: faits[jour] ?? [], complets: semaine, fin: new Date((num(debut) + 27) * 864e5).toISOString().slice(0, 10) };
}

// Les trois objectifs, avant et depuis le début du programme.
export const OBJECTIFS = [
  { nom: 'Gaffes pour 100 coups', but: 'moins de 3', de: (L) => { const c = L.reduce((s, r) => s + r.n, 0); return c ? (L.reduce((s, r) => s + (r.classes.gaffe ?? 0), 0) / c * 100).toFixed(1).replace('.', ',') : null; } },
  { nom: 'Mats en un coup joués', but: 'un sur deux', de: (L) => { const [d, j] = L.reduce((s, r) => [s[0] + (r.mats?.[0] ?? 0), s[1] + (r.mats?.[1] ?? 0)], [0, 0]); return d ? `${j} sur ${d}` : null; } },
  { nom: 'Positions gagnantes gagnées', but: 'trois sur quatre', de: (L) => { const g = L.filter((r) => r.res !== null && r.max >= 85); return g.length ? `${g.filter((r) => r.res === 1).length} sur ${g.length}` : null; } },
];
export function mesures(parties, debut) {
  const L = parties.filter((p) => p.resume), av = L.filter((p) => p.date < debut).map((p) => p.resume), ap = L.filter((p) => p.date >= debut).map((p) => p.resume);
  return { avant: av.length, depuis: ap.length, lignes: OBJECTIFS.map((o) => ({ nom: o.nom, but: o.but, avant: o.de(av), depuis: o.de(ap) })) };
}
