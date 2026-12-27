// Analyse d'avance les parties célèbres, pour qu'elles s'ouvrent sans attendre.
// Usage : node outils/celebres.mjs [profondeur]  (lit outils/donnees/celebres.pgn, écrit src/js/celebres.json)
import { readFileSync, writeFileSync } from 'node:fs';
import { equipe } from '../tests/banc.mjs';
import { decouperPgn, lirePartie, fin } from '../src/js/bilan.js';
const prof = +(process.argv[2] ?? 15), ici = new URL('.', import.meta.url), eq = await equipe(3);
const parties = await Promise.all(decouperPgn(readFileSync(new URL('donnees/celebres.pgn', ici), 'utf8')).map(async (pgn) => {
  const p = lirePartie(pgn), fens = [p.depart, ...p.coups.map((m) => m.after)];
  const l = await Promise.all(fens.map(async (f) => { const x = fin(f); return x ? `f${x.fin}` : (await eq.analyser(f, { profondeur: prof, ms: 4000 })).map((v) => `${v.mat !== undefined ? 'm' + v.mat : 'c' + v.cp} ${v.pv.slice(0, 8).join(' ')}`).join('|'); }));
  return { id: p.tetes.Event, pgn, prof, l };
}));
writeFileSync(new URL('../src/js/celebres.json', ici), JSON.stringify(parties));
console.log(parties.length, 'parties,', parties.reduce((s, p) => s + p.l.length, 0), 'positions'); process.exit(0);
