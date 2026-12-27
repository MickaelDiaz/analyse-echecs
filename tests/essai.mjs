import { readFileSync } from 'node:fs';
import { equipe, analyser } from './banc.mjs';
import { precisionJoueur, ecrireEval, sanFr, CLASSES } from '../src/js/bilan.js';
const PGN = {
  opera: '[White "Morphy"]\n[Black "Duc de Brunswick et comte Isouard"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
  berger: '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0',
};
const q = process.argv[2] ?? 'opera', pgn = PGN[q] ?? readFileSync(q, 'utf8');
const eq = await equipe(3), t = Date.now();
const r = await analyser(eq, pgn, { profondeur: 14 });
console.log(`${r.coups.length} demi-coups en ${((Date.now() - t) / 1000).toFixed(1)} s`);
r.coups.forEach((m, i) => {
  const n = r.notes[i], f = r.fiches[i];
  console.log(`\n${m.color === 'w' ? Math.floor(i / 2) + 1 + '.' : '...'} ${sanFr(m.san)} ${CLASSES[n.classe].signe} ${CLASSES[n.classe].nom}  ${ecrireEval(n.evAvant)} > ${ecrireEval(n.evApres)}${m.temps !== null ? `  (${m.temps.toFixed(1)} s)` : ''}`);
  console.log('   ' + f.paras.join(' '));
  if (f.mieux) console.log(`   Mieux : ${f.mieux.san}. ${f.mieux.pourquoi} [${f.mieux.txt}]`);
  if (f.tags.length) console.log('   #' + f.tags.join(' #'));
});
const ev = r.lignes.map((l) => l[0]);
console.log('\nPrécision', precisionJoueur(r.notes, ev, 'w', r.coups)?.toFixed(1), precisionJoueur(r.notes, ev, 'b', r.coups)?.toFixed(1));
process.exit(0);
