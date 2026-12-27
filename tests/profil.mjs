// Profil sur plusieurs parties : node tests/profil.mjs <fichier.pgn> <pseudo> [nombre] [profondeur]
import { readFileSync } from 'node:fs';
import { equipe, analyser } from './banc.mjs';
import { decouperPgn } from '../src/js/bilan.js';
import { resumer, profiler } from '../src/js/profil.js';
const [f, moi, nb = 8, prof = 9] = process.argv.slice(2);
const eq = await equipe(3), l = decouperPgn(readFileSync(f, 'utf8')).slice(0, +nb), t = Date.now();
const R = await Promise.all(l.map(async (pgn, k) => { const r = await analyser(eq, pgn, { profondeur: +prof }), c = r.tetes.White.toLowerCase() === moi.toLowerCase() ? 'w' : 'b'; return { id: 'p' + k, date: r.tetes.UTCDate, resume: resumer(r, r.fiches, c) }; }));
console.log(((Date.now() - t) / 1000).toFixed(1), 's');
console.log('trop peu :', JSON.stringify(profiler(R.slice(0, 2))));
const P = profiler(R);
for (const c of P.conseils) console.log(`\n# ${c.titre} (coût ${c.cout.toFixed(0)})\n  ${c.preuve}\n  ${c.conseil}\n  ${c.erreurs.map((e) => e.no + '.' + e.san).join(', ')}`);
console.log('\nStyle\n  ' + P.style.join('\n  ')); console.log(P.phases, P.ouvertures.map((o) => [o.nom, o.c, o.n, o.pts, o.prec?.toFixed(0)]), P.tendance);
process.exit(0);
