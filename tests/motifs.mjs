// Positions choisies à la main : chaque motif doit être vu, et pas ailleurs.
import { Chess } from '../src/js/chess.js';
import { motifs, defauts, derouler, plateau, gainPrise, numCase, ecrireLigne } from '../src/js/regles.js';
import { installer, nomDe, coupsDeLivre, ideesDe } from '../src/js/ouvertures.js';
import { decouperPgn, lirePartie } from '../src/js/bilan.js';
import { readFileSync } from 'node:fs';
let ko = 0;
const ok = (nom, v, d = '') => { if (!v) ko++; console.log(v ? 'ok  ' : 'KO  ', nom, v ? '' : d); };
const cas = (nom, fen, san, veut = [], refuse = []) => {
  const g = new Chess(fen), m = g.move(san), l = motifs(m.before, m, m.after), ids = l.map((x) => x.id);
  ok(nom, veut.every((x) => ids.includes(x)) && refuse.every((x) => !ids.includes(x)), JSON.stringify(l.map((x) => x.txt)));
};
cas('fourchette royale', 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 30', 'Nc7+', ['fourchette']);
cas('fausse fourchette (cavalier prenable)', 'r3k3/3q4/8/1N6/8/8/8/4K3 w - - 0 30', 'Nc7+', [], ['fourchette']);
cas('fourchette de pion', '4k3/8/2n1b3/8/3PP3/8/8/4K3 w - - 0 30', 'd5', ['fourchette']);
cas('clouage absolu', '4k3/8/2n5/8/8/8/4B3/4K3 w - - 0 30', 'Bb5', ['clouage']);
cas('clouage relatif', 'r2qkb1r/ppp1pppp/2n2n2/3p4/3P4/2N5/PPP1PPPP/R1BQKBNR w KQkq - 2 4', 'Bg5', [], ['clouage']);
cas('clouage sur la dame', 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4', 'Bg5', [], ['enfilade']);
cas('enfilade', '8/8/8/2k3r1/8/8/8/R3K3 w - - 0 40', 'Ra5+', ['enfilade']);
cas('découverte', '3qk3/8/8/3N4/8/8/8/3RK3 w - - 0 30', 'Nb4', ['decouverte']);
cas('échec à la découverte', '4k3/8/8/8/4N3/8/8/K3R3 w - - 0 30', 'Nc5+', ['echec-decouverte']);
cas('échec double', '4k3/8/8/8/4N3/8/8/K3R3 w - - 0 30', 'Nf6+', ['echec-double']);
cas('mat du couloir', '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 30', 'Ra8#', ['mat-couloir']);
cas("mat à l'étouffée", '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 30', 'Nf7#', ['mat-etouffe']);
cas('mat du berger', 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Qxf7#', ['mat-berger']);
cas('pat', '7k/8/5K2/6Q1/8/8/8/8 w - - 0 60', 'Qg6', ['pat']);
cas('en passant', 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3', 'exd6', ['en-passant']);
cas('petit roque', 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O', ['roque']);
cas('promotion', '8/P6k/8/8/8/8/8/K7 w - - 0 60', 'a8=Q', ['promotion']);
cas('élimine le défenseur', '4k3/8/2n5/4b3/8/8/1B4B1/5K2 w - - 0 30', 'Bxc6+', ['gain', 'defenseur']);
cas('menace de mat', '6k1/5ppp/8/8/8/8/3R4/4K1Q1 w - - 0 30', 'Rd1', ['menace-mat']);
const b = plateau('4k3/8/3p4/4p3/8/5N2/4R3/4K3 w - - 0 1');
ok('pion défendu : prise perdante', gainPrise(b, numCase('e5'), 'w') === 0);
{ const g = new Chess('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'), m = g.move('Ke2'); ok('perd le roque', defauts(m.before, m, m.after)[0]?.id === 'perd-roque'); }
{ const d = derouler('4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1', ['c3d5', 'e8d7']); ok('gain de dame', d.gain === 9 && ecrireLigne('4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1', d.coups) === '1. Cxd5 Rd7', d.gain); }
installer(JSON.parse(readFileSync(new URL('../src/js/ouvertures.json', import.meta.url), 'utf8')));
{ const g = new Chess(); for (const s of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']) g.move(s); const o = nomDe(g.fen()); ok('italienne', o.fr === 'Partie italienne' && ideesDe(o.en), JSON.stringify(o)); ok('coups de théorie', coupsDeLivre(g).some((x) => x.san === 'Nf6')); }
{ const g = new Chess(); for (const s of ['Nf3', 'Nc6', 'e4', 'e5', 'Bc4']) g.move(s); ok('italienne par interversion', nomDe(g.fen())?.fr === 'Partie italienne'); }
const mois = process.argv[2];
if (mois) { const l = decouperPgn(readFileSync(mois, 'utf8')); let t = 0; for (const p of l) { const x = lirePartie(p); t += x.coups.filter((m) => m.temps !== null).length; } ok(`fichier de ${l.length} parties, ${t} temps lus`, l.length === 12 && t > 100); }
console.log(ko ? `${ko} échec(s)` : 'tout passe'); process.exit(ko ? 1 : 0);
