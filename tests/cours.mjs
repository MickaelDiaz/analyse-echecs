// Vérifie les cours : coups légaux, coups de l'élève approuvés par Stockfish, exercices justes, finales gagnantes.
// Usage : node tests/cours.mjs [lignes|themes|finales] [profondeur]
import { readFileSync } from 'node:fs';
import { Chess } from '../src/js/chess.js';
import { lirePartie, pour, ecrireEval, fin } from '../src/js/bilan.js';
import { estLivre } from '../src/js/ouvertures.js';
import { OUVERTURES, FINALES, THEMES } from '../src/js/cours.js';
import { equipe } from './banc.mjs';
const [quoi = 'lignes', prof = 13] = process.argv.slice(2), eq = await equipe(2);
const an = async (f, multipv = 1, p = +prof) => fin(f) ? [fin(f)] : eq.analyser(f, { profondeur: p, multipv });
let ko = 0; const dire = (ok, ...m) => { if (!ok) ko++; if (!ok || process.env.TOUT) console.log(ok ? 'ok  ' : 'KO  ', ...m); };
if (quoi === 'lignes') {
  const ids = new Set(); let n = 0;
  await Promise.all(OUVERTURES.flatMap((o) => { dire(!ids.has(o.id), 'identifiant en double', o.id); ids.add(o.id); return o.lignes.map(async (l) => {
    const g = new Chess(); let p; try { p = lirePartie(l.pgn); g.loadPgn(l.pgn); } catch (e) { return dire(false, o.id, l.nom, e.message); }
    const com = new Set(g.getComments().map((c) => c.fen)), ev = await Promise.all([p.depart, ...p.coups.map((m) => m.after)].map((f) => an(f)));
    let livre = 0; p.coups.forEach((m, i) => { n++; if (estLivre(m.after)) livre = i + 1;
      const d = pour(ev[i][0], m.color) - pour(ev[i + 1][0], m.color), eleve = m.color === o.cote;
      if (eleve) dire(d < 7, o.id, '/', l.nom, m.before.split(' ')[5] + (m.color === 'w' ? '.' : '...') + m.san, 'perd', d.toFixed(0), ecrireEval(ev[i][0]), '→', ecrireEval(ev[i + 1][0]), 'mieux', ev[i][0].pv?.[0]);
      else if (d >= 10) console.log('     faute adverse', o.id, '/', l.nom, m.san, d.toFixed(0)); });
    console.log('fin ', o.id.padEnd(14), l.nom.padEnd(36), p.coups.length, 'coups, théorie', livre, ', commentaires', com.size, ', chances', pour(ev.at(-1)[0], o.cote).toFixed(0), ecrireEval(ev.at(-1)[0]));
  }); }));
  console.log(n, 'coups');
}
if (quoi === 'themes') {
  const D = JSON.parse(readFileSync(new URL('../src/js/exercices.json', import.meta.url))); let n = 0;
  for (const k of new Set([...Object.keys(THEMES), ...Object.keys(D.themes)])) dire(!!THEMES[k] && !!D.themes[k], 'thème incomplet', k);
  await Promise.all(Object.entries(D.themes).flatMap(([k, l]) => l.map(async ([fen, coups], i) => {
    const g = new Chess(fen), u = coups.split(' ');
    for (let j = 0; j < u.length; j++) {
      if (j % 2) { const e = await an(g.fen(), 1, 11), c = g.turn(), m = new Chess(g.fen()).move({ from: u[j].slice(0, 2), to: u[j].slice(2, 4), promotion: u[j][4] }), a = await an(m.after, 1, 11); let d = pour(e[0], c) - pour(a[0], c);
        if (d >= 6) d = pour((await an(g.fen(), 1, 20))[0], c) - pour((await an(m.after, 1, 20))[0], c); // doute : on creuse
        dire(d < 6, k, i, u[j], 'perd', d.toFixed(0), g.fen()); n++; }
      try { g.move({ from: u[j].slice(0, 2), to: u[j].slice(2, 4), promotion: u[j][4] }); } catch { return dire(false, k, i, 'illégal', u[j]); }
    }
    if (/^mat|couloir|etouffe/.test(k)) dire(g.isCheckmate(), k, i, 'ne finit pas par mat');
  })));
  console.log(n, 'coups à trouver');
}
if (quoi === 'finales') for (const f of FINALES) for (const fen of f.fens) { const [e] = await eq.analyser(fen, { profondeur: 26, multipv: 1, ms: 6000 }), g = new Chess(fen); dire(g.turn() === 'w' && !g.isCheck() && pour(e, 'w') > (f.id === 'tour' ? 75 : 85), f.id, fen, ecrireEval(e)); console.log('     ', f.id, fen, ecrireEval(e)); }
console.log(ko ? ko + ' à corriger' : 'tout passe'); process.exit(ko ? 1 : 0);
