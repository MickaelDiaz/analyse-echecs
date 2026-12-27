// Stockfish en Node, avec la même interface qu'un Worker.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Equipe } from '../src/js/moteur.js';
import { installer } from '../src/js/ouvertures.js';
import { lirePartie, fin, noter, expliquer } from '../src/js/bilan.js';

const js = fileURLToPath(new URL('../src/moteur/stockfish-18-lite-single.js', import.meta.url));
export const fabrique = async () => {
  // Le dossier parent est en ESM : on lance le moteur comme CommonJS.
  const p = spawn(process.execPath, ['-e', `const f=${JSON.stringify(js)};const M=require('module');const m=new M(f,null);m.filename=f;m.paths=[];require.main=m;process.mainModule=m;global.__f=f;m._compile(require('fs').readFileSync(f,'utf8').replace('require.main===module','true'),f)`], { stdio: ['pipe', 'pipe', 'inherit'] });
  const w = { postMessage: (s) => p.stdin.write(s + '\n'), terminate: () => p.kill(), onmessage: null };
  let reste = '';
  p.stdout.on('data', (d) => { const l = (reste + d).split('\n'); reste = l.pop(); for (const x of l) w.onmessage?.({ data: x }); });
  return w;
};
installer(JSON.parse(readFileSync(new URL('../src/js/ouvertures.json', import.meta.url), 'utf8')));
export async function equipe(n = 3) { const e = new Equipe(); await e.demarrer(n, fabrique); return e; }
export async function analyser(eq, pgn, opts = {}) {
  const p = lirePartie(pgn), fens = [p.depart, ...p.coups.map((m) => m.after)];
  const lignes = await Promise.all(fens.map((f) => { const x = fin(f); return x ? [x] : eq.analyser(f, opts); }));
  const notes = p.coups.map((_, i) => noter(p.coups, lignes, i));
  return { ...p, lignes, notes, fiches: p.coups.map((_, i) => expliquer(p.coups, lignes, notes, i)) };
}
