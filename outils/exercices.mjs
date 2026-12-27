// Choisit les exercices dans la base de problèmes de Lichess (CC0, database.lichess.org).
// Usage : node outils/exercices.mjs <extrait.csv>, lignes « id|fen|coups|difficulté|thèmes ». Écrit src/js/exercices.json
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../src/js/chess.js';
import { plateau, enPrise, nomCase, numCase, attaquesDe, autre } from '../src/js/regles.js';
import { equipe } from '../tests/banc.mjs';

const P = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => { const [id, fen, coups, r, t] = l.split('|'); return { id, fen, coups: coups.split(' '), r: +r, t: new Set(t.split(' ')) }; });
const a = (...l) => (p) => l.some((x) => p.t.has(x)), pas = (...l) => (p) => !l.some((x) => p.t.has(x));
const mat = pas('mate', 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4');
// thème : [filtre, difficulté maximale, nombre, coups à trouver au plus]
const THEMES = {
  mat1: [(p) => a('mateIn1')(p) && pas('backRankMate', 'smotheredMate')(p), 800, 40, 1],
  gratuit: [(p) => a('hangingPiece')(p) && mat(p), 950, 36, 2],
  fourchette: [(p) => a('fork')(p) && mat(p) && pas('hangingPiece')(p), 950, 36, 2],
  couloir: [a('backRankMate'), 900, 28, 2],
  clouage: [(p) => a('pin')(p) && mat(p) && pas('fork', 'hangingPiece')(p), 1150, 28, 2],
  enfilade: [(p) => a('skewer')(p) && mat(p) && pas('fork')(p), 1050, 28, 2],
  decouverte: [(p) => a('discoveredAttack', 'discoveredCheck', 'doubleCheck')(p) && mat(p), 1150, 28, 2],
  parer: [(p) => a('defensiveMove')(p) && mat(p), 1250, 20, 2],
  mat2: [(p) => a('mateIn2')(p) && pas('backRankMate', 'smotheredMate')(p), 950, 36, 2],
  f7: [(p) => a('attackingF2F7')(p), 1050, 24, 2],
  etouffe: [a('smotheredMate'), 1100, 20, 2],
  defenseur: [(p) => a('capturingDefender')(p) && mat(p), 1300, 16, 2],
  devier: [(p) => a('deflection', 'attraction')(p) && pas('backRankMate')(p), 1150, 24, 2],
  promotion: [(p) => a('promotion')(p) && mat(p), 1000, 24, 2],
};
const pris = new Set(), themes = {};
for (const [k, [f, max, n, long]] of Object.entries(THEMES)) {
  const l = P.filter((p) => !pris.has(p.id) && p.r <= max && p.coups.length <= long * 2 && f(p)).sort((x, y) => x.r - y.r);
  // Une progression régulière, du plus facile au plus dur
  const choisis = [...new Set([...Array(n)].map((_, i) => l[Math.floor((i / n) * l.length)]))].filter(Boolean);
  choisis.forEach((p) => pris.add(p.id));
  themes[k] = choisis.map((p) => [p.fen, p.coups.join(' '), p.r]);
  console.log(k, l.length, 'possibles,', choisis.length, 'pris, de', choisis[0]?.r, 'à', choisis.at(-1)?.r);
}

// Repère le danger : le dernier coup adverse attaque une seule pièce, ou aucune.
const eq = await equipe(2), avec = [], sans = [], compte = {};
const nul = (fen) => { const f = fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; try { const g = new Chess(f.join(' ')); return g.isCheck() ? null : g.fen(); } catch { return null; } };
for (const p of P) {
  if (avec.length >= 48 && sans.length >= 16) break;
  if (pris.has(p.id) || p.r < 600 || a('endgame', 'mate')(p)) continue;
  const g = new Chess(p.fen), c = autre(g.turn()), avant = enPrise(plateau(p.fen), c);
  if (avant.length) continue;
  const u = p.coups[0], m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  if (g.isCheck()) continue;
  const B = plateau(m.after), l = enPrise(B, c), passe = nul(m.after);
  if (!passe) continue;
  if (l.length === 1 && l[0].gain >= 2 && l[0].t !== 'p' && avec.length < 48 && (compte[l[0].t] ?? 0) < 14) {
    const best = (await eq.analyser(passe, { profondeur: 12, multipv: 1 }))[0]?.pv[0];
    if (best?.slice(2, 4) !== nomCase(l[0].s)) continue;
    compte[l[0].t] = (compte[l[0].t] ?? 0) + 1;
    avec.push([p.fen, u, nomCase(l[0].s), best]);
  } else if (!l.length && sans.length < 16 && !m.captured && attaquesDe(B, numCase(m.to)).some((s) => B[s]?.c === c && B[s].t !== 'p')) {
    const r = (await eq.analyser(passe, { profondeur: 12, multipv: 1 }))[0];
    if (!r || r.mat !== undefined || new Chess(passe).move({ from: r.pv[0].slice(0, 2), to: r.pv[0].slice(2, 4), promotion: r.pv[0][4] }).captured) continue;
    sans.push([p.fen, u, '', '']);
  }
}
console.log('danger', avec.length, compte, 'sans', sans.length);
// Une position tranquille toutes les quatre
const danger = avec.flatMap((x, i) => (i % 3 === 2 && sans[(i - 2) / 3] ? [x, sans[(i - 2) / 3]] : [x]));
writeFileSync(new URL('../src/js/exercices.json', import.meta.url), JSON.stringify({ themes, danger }));
process.exit(0);
