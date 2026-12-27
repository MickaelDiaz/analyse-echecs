// L'école : repère le danger, coups typiques, ouvertures à rejouer, finales contre le moteur, parties célèbres.
import { Chess } from './chess.js';
import { lirePartie, fin, decrire } from './bilan.js';
import { plateau, enPrise, attaquants, numCase, nomCase, motifs, VAL, autre, le, leEn, feminin, sanFr } from './regles.js';
import { OUVERTURES, FINALES, THEMES, CELEBRES } from './cours.js';
import * as Ouv from './ouvertures.js';
import * as Mem from './stockage.js';

const SERIE = 8;
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const camp = (c) => (c === 'w' ? 'Blancs' : 'Noirs');
const numero = (m) => m.before.split(' ')[5] + (m.color === 'w' ? '. ' : '... ');
const lire = (id) => JSON.parse(document.getElementById(id).textContent);
let exercices = null, celebres = null;
const donnees = () => (exercices ??= lire('exercices'));
export const lesCelebres = () => (celebres ??= lire('celebres'));

// Analyse gardée en texte court : « c35 e2e4 e7e5|c20 d2d4 », « m3 … » pour un mat, « f100 » pour une partie finie.
export const depliee = (l) => l.map((p) => (p[0] === 'f' ? [{ fin: +p.slice(1), pv: [] }] : p.split('|').map((v) => { const [e, ...pv] = v.split(' '); return { [e[0] === 'm' ? 'mat' : 'cp']: +e.slice(1), pv }; })));

// Quel exercice pour quel défaut du profil
const THEME_DE = { fourchette: 'fourchette', clouage: 'clouage', enfilade: 'enfilade', decouverte: 'decouverte', 'echec-decouverte': 'decouverte', defenseur: 'defenseur', 'menace-mat': 'parer' };
export function exerciceDe(conseil) {
  const t = THEME_DE[conseil.theme]; // le motif le plus fréquent, celui que le conseil nomme
  const cible = { 'piece-en-prise': 'danger', 'tactique-subie': `theme:${t ?? 'parer'}`, 'tactique-ratee': `theme:${t ?? 'gratuit'}`, 'mat-permis': 'theme:parer', 'mat-rate': 'theme:mat1', conversion: 'finales', vite: 'danger', 'phase-ouverture': 'ouvertures', 'phase-milieu': 'danger', 'phase-finale': 'finales' }[conseil.id];
  if (!cible) return null;
  const [g, k] = cible.split(':');
  return { cible, nom: g === 'danger' ? 'Repère le danger' : g === 'theme' ? THEMES[k][0] : g === 'finales' ? 'Finales' : 'Ouvertures' };
}

export function creerEcole({ $, T, table, vue, accueil, equipe, moteurPret, rang, ouvrirCelebre }) {
  let X = null; // séance en cours
  const P = () => { const e = Mem.reglages.ecole ?? {}; return { o: {}, t: {}, d: [], f: {}, ...e }; };
  const noter = (f) => { const p = P(); f(p); Mem.regler('ecole', p); };
  const plus = (id, l) => { const s = l.length; return s ? `${s} sur ${id}` : ''; };

  /* ---------- listes ---------- */

  function resume() {
    const p = P(), nT = Object.values(p.t).reduce((s, l) => s + l.length, 0), D = donnees(), tT = Object.values(D.themes).reduce((s, l) => s + l.length, 0);
    const lignes = OUVERTURES.reduce((s, o) => s + o.lignes.length, 0), sues = Object.values(p.o).filter((x) => x === 2).length, tF = FINALES.reduce((s, f) => s + f.fens.length, 0);
    return `<h2>Apprendre</h2><ul class="liste">${[
      ['danger', 'Repère le danger', plus(D.danger.length, p.d), 'Quelle pièce vient-il d’attaquer ? Le réflexe qui sauve le plus de points.'],
      ['themes', 'Coups typiques', plus(tT, { length: nT }), 'Fourchettes, clouages, mats : trouve le coup, du plus facile au plus dur.'],
      ['ouvertures', 'Ouvertures', plus(lignes, { length: sues }), 'Des lignes expliquées, à rejouer ensuite de mémoire.'],
      ['finales', 'Finales', plus(tF, Object.keys(p.f)), 'Mate Stockfish avec une dame, une tour ou un pion.'],
      ['celebres', 'Parties célèbres', String(lesCelebres().length), 'Morphy, Fischer, Kasparov : analysées coup par coup.'],
    ].map(([k, a, b, c]) => rang(`data-ecole="${k}"`, a, b, c, '')).join('')}</ul>`;
  }

  function page(titre, intro, corps, retour) {
    X = null;
    vue('cours');
    $('#cours h1').textContent = titre;
    $('#cours .intro').innerHTML = T(intro);
    $('#cours-retour').dataset.ecole = retour;
    $('#cours-liste').innerHTML = corps;
    scrollTo(0, 0);
  }
  const section = (titre, l) => `<section>${titre ? `<h2>${T(titre)}</h2>` : ''}<ul class="liste">${l.join('')}</ul></section>`;

  const PAGES = {
    accueil,
    themes() {
      const p = P(), D = donnees().themes;
      page('Coups typiques', 'Chaque thème commence facile. Un coup trouvé du premier essai, sans indice, est acquis.',
        section('', Object.entries(THEMES).map(([k, [nom, quoi]]) => rang(`data-ecole="theme:${k}"`, nom, `${(p.t[k] ?? []).length} sur ${D[k].length}`, quoi, ''))), 'accueil');
    },
    ouvertures() {
      const p = P(), r = (o) => rang(`data-ecole="ouverture:${o.id}"`, o.nom, `${o.lignes.filter((_, k) => p.o[`${o.id}:${k}`] === 2).length} sur ${o.lignes.length}`, o.quoi, '');
      const l = (d, c) => OUVERTURES.filter((o) => !!o.debut === d && o.cote === c).map(r);
      page('Ouvertures', "Lis la ligne, puis rejoue-la sans aide. Une ouverture par couleur suffit pour commencer : le reste se perd vite si tu en apprends dix.",
        section('Pour commencer, avec les Noirs', l(true, 'b')) + section('Pour commencer, avec les Blancs', l(true, 'w')) + section('Ensuite, avec les Blancs', l(false, 'w')) + section('Ensuite, avec les Noirs', l(false, 'b')), 'accueil');
    },
    ouverture(id) {
      const p = P(), o = OUVERTURES.find((x) => x.id === id);
      page(o.nom, o.quoi, section(`Tu joues les ${camp(o.cote)}`, o.lignes.map((l, k) => { const e = p.o[`${id}:${k}`]; return rang(`data-ecole="ligne:${id}:${k}"`, l.nom, e === 2 ? 'sue' : e ? 'à revoir' : '', suiteCourte(l.pgn), ''); })), 'ouvertures');
    },
    finales() {
      const p = P();
      page('Finales', "Gagner une position gagnée, ça s'apprend. Tu joues les Blancs, Stockfish défend.",
        section('', FINALES.map((f) => rang(`data-ecole="finale:${f.id}"`, f.nom, `${f.fens.filter((_, k) => p.f[`${f.id}:${k}`]).length} sur ${f.fens.length}`, f.quoi, ''))), 'accueil');
    },
    finale(id) {
      const p = P(), f = FINALES.find((x) => x.id === id);
      page(f.nom, f.quoi, `<section><h2>La méthode</h2><ol class="methode">${f.methode.map((m) => `<li>${T(m)}</li>`).join('')}</ol></section>${section('À toi', f.fens.map((_, k) => { const n = p.f[`${id}:${k}`]; return rang(`data-ecole="position:${id}:${k}"`, `Position ${k + 1}`, n ? `mat en ${n} coups` : '', n ? 'Ton meilleur score' : 'Pas encore gagnée', ''); }))}`, 'finales');
    },
    celebres() {
      page('Parties célèbres', "Déjà analysées : elles s'ouvrent tout de suite. Avance coup par coup et essaie de deviner le suivant.",
        section('', lesCelebres().map(({ id, pgn }) => { const t = (k) => pgn.match(new RegExp(`\\[${k} "([^"]*)"`))[1]; const n = Math.max(...[...pgn.matchAll(/(\d+)\./g)].map((m) => +m[1]).filter((x) => x < 200)); return rang(`data-ecole="celebre:${id}"`, CELEBRES[id]?.[0] ?? `${t('White')} contre ${t('Black')}`, `${n} coups`, `${t('White')} contre ${t('Black')}, ${t('Site')}, ${t('Date').slice(0, 4)}.`.replace('contre Duc', 'contre le duc'), ''); })), 'accueil');
    },
    celebre: (id) => ouvrirCelebre(id),
    danger: () => seance('danger', donnees().danger, P().d, { titre: 'Repère le danger', retour: 'accueil' }),
    theme: (k) => seance('theme', donnees().themes[k], P().t[k] ?? [], { titre: THEMES[k][0], cle: k, retour: 'themes' }),
    ligne: (id, k) => ouvrirLigne(id, +k, 'lire'),
    rejouer: (id, k) => ouvrirLigne(id, +k, 'rejouer'),
    position: (id, k) => ouvrirFinale(id, +k),
  };
  const suiteCourte = (pgn) => pgn.replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim().split(/ (?=\d+\.)/).slice(0, 4).map(sanFr).join(' ').replace(/(\d+)\. /g, '$1.');

  function ouvrir(chemin) { const [g, ...r] = chemin.split(':'); PAGES[g](...r); }

  /* ---------- cadre commun d'une séance ---------- */

  function commencer(x, sens) {
    X = x;
    vue('lecon');
    document.body.toggleAttribute('data-lire', x.mode === 'lire');
    table.orienter(sens);
    X.sens = sens;
    $('#j-haut').innerHTML = `<b>${T(x.titre)}</b>`;
    $('#j-bas').innerHTML = `<b>${T(`Tu joues les ${camp(sens)}`)}</b>`;
    scrollTo(0, 0);
  }
  const panneau = (h) => { $('#panneau').innerHTML = h; };
  const boutons = (...l) => `<div class="rangee">${l.filter(Boolean).map(([k, nom, fort]) => `<button type="button" data-lecon="${k}" ${fort ? 'class="plein"' : ''}>${T(nom)}</button>`).join('')}</div>`;
  const plusTard = (ms, f) => { const x = X, k = x.k; setTimeout(() => { if (X === x && x.k === k) f(); }, ms); };
  const jouerSur = (fen, u) => new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const deco = (m) => (m ? { dernier: [m.from, m.to] } : {});
  const ditCoup = (m) => { const d = decrire(motifs(m.before, m, m.after), 2); return d ? `${sanFr(m.san)} ${d}.` : ''; };

  /* ---------- séries : thèmes et danger ---------- */

  function seance(mode, tout, faits, { titre, cle, retour }) {
    const su = new Set(faits), neufs = tout.map((_, i) => i).filter((i) => !su.has(i)), vieux = [...su].sort(() => Math.random() - 0.5);
    // Les prochaines positions pas encore acquises ; s'il en manque, on révise.
    commencer({ mode, titre, cle, retour, tout, l: [...neufs, ...vieux].slice(0, SERIE), k: -1, bons: 0 }, 'w');
    suivante();
  }

  function suivante() {
    X.k++;
    if (X.k >= X.l.length) return bilanSerie();
    const [fen, coups] = X.tout[X.l[X.k]], c = autre(fen.split(' ')[1]);
    Object.assign(X, { u: coups.split(' '), j: 1, fen, etat: 'pose', faute: false, aide: 0, premier: null, sens: c });
    table.orienter(c); table.poser(fen, {});
    $('#j-bas').innerHTML = `<b>${T(`Tu joues les ${camp(c)}`)}</b>`;
    const m = (X.prec = jouerSur(fen, X.u[0]));
    enonce();
    plusTard(450, () => { X.fen = m.after; X.etat = 'attente'; table.poser(m.after, deco(m)); });
  }

  function enonce(retour = '') {
    const ou = `<p class="petit">${T(`Position ${X.k + 1} sur ${X.l.length}`)}</p>`, m = X.prec;
    if (X.mode === 'danger') return panneau(`<div>${ou}<h2>${T(`${maj(camp(m.color))} : ${numero(m)}${sanFr(m.san)}. Que menace ce coup ?`)}</h2><p>${T('Touche ta pièce en danger. S’il n’y en a pas, dis-le.')}</p></div>${retour}${boutons(['aucune', 'Aucune pièce en danger'], ['solution', 'Voir la réponse'], ['quitter', 'Quitter'])}`);
    panneau(`<div>${ou}<h2>${T(X.titre)}</h2><p>${T(THEMES[X.cle][1])}</p></div>${retour}${boutons(X.aide < 1 && ['indice', 'Indice'], ['solution', 'Voir la solution'], ['quitter', 'Quitter'])}`);
  }
  const bulle = (t) => `<div class="bloc"><p>${T(t)}</p></div>`;

  function repondreTheme(m) {
    X.etat = 'pose';
    table.poser(m.after, deco(m));
    if (m.lan !== X.u[X.j] && !m.san.endsWith('#')) {
      X.faute = true;
      plusTard(800, () => { X.etat = 'attente'; table.poser(X.fen, deco(X.prec)); });
      return enonce(bulle(`${sanFr(m.san)} n'est pas le bon coup. Cherche encore.`));
    }
    X.premier ??= m;
    if (m.san.endsWith('#') || X.j + 1 >= X.u.length) return trouve(m);
    const r = jouerSur(m.after, X.u[X.j + 1]);
    X.j += 2; X.aide = 0;
    enonce(bulle(`Oui, ${sanFr(m.san)}. Il répond ${sanFr(r.san)}. Finis le travail.`));
    plusTard(650, () => { X.fen = r.after; X.prec = r; X.etat = 'attente'; table.poser(r.after, deco(r)); });
  }

  function acquis() {
    const i = X.l[X.k];
    X.bons++;
    noter((p) => { const l = X.mode === 'danger' ? p.d : (p.t[X.cle] ??= []); if (!l.includes(i)) l.push(i); });
  }
  const suite = () => boutons(['suivante', X.k + 1 < X.l.length ? 'Position suivante' : 'Terminer', true], X.k + 1 < X.l.length && ['quitter', 'Quitter']);

  function trouve(m) {
    X.etat = 'fini';
    if (!X.faute && !X.vu) acquis();
    X.vu = false;
    table.decorer({ ...deco(m), marque: { case: m.to, signe: '✓', classe: 'meilleur' } });
    const a = ditCoup(X.premier);
    panneau(`<div><h2>${T(`${sanFr(m.san)}, c'est ça`)}</h2><p>${T(a || 'Bien vu.')}</p>${X.faute ? `<p class="petit">${T('Tu la reverras : elle compte quand tu la trouves du premier coup.')}</p>` : ''}</div>${suite()}`);
  }

  function repondreDanger(n) {
    const [, , bonne, best] = X.tout[X.l[X.k]], B = plateau(X.fen), c = X.sens;
    if (n && (!B[numCase(n)] || B[numCase(n)].c !== c)) return;
    const juste = (n ?? '') === bonne;
    if (!juste && n) {
      X.faute = true;
      const s = numCase(n), att = attaquants(B, s, autre(c)).length, f = feminin(B[s].t);
      table.decorer({ ...deco(X.prec), cercles: [] });
      return enonce(bulle(B[s].t === 'k' ? "Ton roi n'est pas en échec. Cherche une autre pièce." : `${maj(leEn(B, s))} ${att ? `est ${f ? 'attaquée' : 'attaqué'}, mais assez ${f ? 'défendue' : 'défendu'}` : `n'est pas ${f ? 'attaquée' : 'attaqué'}`}. Suis les lignes de la pièce qui vient de bouger.`));
    }
    if (!juste) { X.faute = true; return enonce(bulle('Si, une pièce est en danger. Regarde ce que la pièce qui vient de bouger attaque, et ce qu’elle a découvert derrière elle.')); }
    X.etat = 'fini';
    if (!X.faute && !X.vu) acquis();
    X.vu = false;
    montrerDanger(bonne, best, X.faute ? 'Voilà' : 'Exact');
  }
  function montrerDanger(bonne, best, titre) {
    const B = plateau(X.fen), c = X.sens;
    if (!bonne) return panneau(`<div><h2>${T(titre === 'Exact' ? 'Exact, rien à craindre' : 'Rien à craindre')}</h2><p>${T('Tout ce qui est attaqué est assez défendu. Tu peux suivre ton plan.')}</p></div>${suite()}`);
    const s = numCase(bonne), de = numCase(best.slice(0, 2)), f = feminin(B[s].t), def = attaquants(B, s, c).length;
    table.decorer({ ...deco(X.prec), fleches: [{ de: nomCase(de), vers: bonne, type: 'danger' }], cercles: [bonne] });
    const raison = !def ? `Rien ne ${f ? 'la' : 'le'} défend.` : VAL[B[de].t] < VAL[B[s].t] ? `${f ? 'Elle est défendue' : 'Il est défendu'}, mais ${f ? 'elle' : 'il'} vaut plus que l'attaquant.` : `${f ? 'Elle' : 'Il'} n'est pas assez ${f ? 'défendue' : 'défendu'}.`;
    panneau(`<div><h2>${T(`${titre} : ${leEn(B, s)}`)}</h2><p>${T(`${maj(leEn(B, de))} peut ${f ? 'la' : 'le'} prendre. ${raison}`)}</p></div>${suite()}`);
  }

  function solution() {
    X.vu = true; X.faute = true;
    if (X.etat !== 'attente') return;
    X.etat = 'fini';
    if (X.mode === 'danger') { const [, , b, best] = X.tout[X.l[X.k]]; return montrerDanger(b, best, 'Réponse'); }
    const m = jouerSur(X.fen, X.u[X.j]);
    table.decorer({ ...deco(X.prec), fleches: [{ de: m.from, vers: m.to, type: 'mieux' }] });
    panneau(`<div><h2>${T(`Il fallait jouer ${sanFr(m.san)}`)}</h2><p>${T(ditCoup(m))}</p></div>${suite()}`);
    X.vu = false;
  }

  function bilanSerie() {
    X.etat = 'bilan';
    const n = X.l.length;
    panneau(`<div><h2>${T(`${X.bons} sur ${n} du premier coup`)}</h2><p>${T(X.bons === n ? 'Sans faute. La prochaine série sera un peu plus dure.' : 'Les positions ratées reviendront à la prochaine série.')}</p></div>${boutons(['encore', 'Encore une série', true], ['quitter', 'Terminer'])}`);
  }

  /* ---------- ouvertures ---------- */

  function ouvrirLigne(id, k, mode) {
    const o = OUVERTURES.find((x) => x.id === id), l = o.lignes[k], p = lirePartie(l.pgn), g = new Chess();
    g.loadPgn(l.pgn);
    commencer({ mode, o, k: 0, no: k, titre: l.nom, retour: `ouverture:${id}`, coups: p.coups, depart: p.depart, com: new Map(g.getComments().map((c) => [c.fen, c.comment])), i: 0, fautes: 0, essais: 0, etat: 'pose' }, o.cote);
    if (mode === 'lire') return montrerLigne();
    table.poser(p.depart, {});
    avancer('Rejoue la ligne de mémoire.');
  }

  function montrerLigne() {
    const { coups, i } = X, m = coups[i - 1];
    table.poser(m ? m.after : X.depart, deco(m));
    const nom = m && Ouv.nomDe(m.after), com = m && (X.com.get(m.after) ?? (maj(ditCoup(m)) || `Coup des ${camp(m.color)}.`));
    const fil = coups.map((x, n) => `${x.color === 'w' ? `<span><span class="no">${x.before.split(' ')[5]}.</span>` : ''}<button type="button" data-vers="${n + 1}" ${n === i - 1 ? 'aria-current="true"' : ''}>${sanFr(x.san)}</button>${x.color === 'b' || n === coups.length - 1 ? '</span>' : ''}`).join('');
    if (innerWidth < 900 && scrollY > 40) scrollTo(0, 0); // l'échiquier d'abord
    panneau(`<div>${m ? `<h2>${T(numero(m) + sanFr(m.san))}</h2><p>${T(com)}</p>${nom ? `<p class="petit">${T(nom.fr)}</p>` : ''}` : `<h2>${T(X.o.lignes[X.no].nom)}</h2><p>${T('Avance avec la flèche rose. Chaque coup est expliqué. Ensuite, rejoue la ligne sans aide.')}</p>`}</div>
      <div class="fil">${fil}</div>${i === coups.length ? boutons(['rejouer', 'Rejouer de mémoire', true], X.o.lignes[X.no + 1] && ['ligne-suivante', 'Ligne suivante']) : ''}`);
    const b = (a) => $(`#nav [data-a=${a}]`);
    b('debut').disabled = b('avant').disabled = !i;
    b('apres').disabled = i >= coups.length;
    b('moment').disabled = false; b('moment').textContent = 'Rejouer de mémoire';
  }

  // Joue les coups adverses jusqu'au prochain coup de l'élève.
  function avancer(texte) {
    const m = X.coups[X.i];
    if (!m) {
      X.etat = 'fini';
      const sue = !X.fautes;
      noter((p) => { const c = `${X.o.id}:${X.no}`; p.o[c] = sue ? 2 : Math.max(1, p.o[c] ?? 1); });
      const der = X.com.get(X.coups.at(-1).after);
      return panneau(`<div><h2>${T(sue ? 'Ligne sue, sans une faute' : `Ligne finie, ${X.fautes} coup${X.fautes > 1 ? 's' : ''} à revoir`)}</h2>${der ? `<p>${T(der)}</p>` : ''}</div>${boutons(['rejouer', 'Rejouer', !sue], X.o.lignes[X.no + 1] && ['ligne-suivante', 'Ligne suivante', sue], ['quitter', 'Terminer'])}`);
    }
    if (m.color !== X.o.cote) {
      X.etat = 'pose';
      consigne(texte, false);
      return plusTard(X.i ? 700 : 400, () => { X.i++; table.poser(m.after, deco(m)); avancer(`${texte ? texte + ' ' : ''}${X.com.get(m.after) ? `${sanFr(m.san)} : ${X.com.get(m.after)}` : ''}`.trim()); });
    }
    X.etat = 'attente'; X.essais = 0; X.fen = m.before;
    table.poser(m.before, deco(X.coups[X.i - 1]));
    consigne(texte, true);
  }
  function consigne(texte, aToi) {
    const n = X.coups[X.i];
    panneau(`<div><h2>${T(aToi ? `À toi, coup ${n.before.split(' ')[5]}` : 'Il répond')}</h2>${texte ? `<p>${T(texte)}</p>` : ''}</div>${boutons(['indice', 'Indice'], ['solution', 'Voir le coup'], ['relire', 'Relire la ligne'], ['quitter', 'Quitter'])}`);
  }
  function repondreLigne(m) {
    const bon = X.coups[X.i];
    X.etat = 'pose';
    table.poser(m.after, deco(m));
    if (m.lan === bon.lan) { X.i++; return avancer(X.com.get(m.after) ?? ''); }
    if (!X.essais) X.fautes++;
    X.essais++;
    const livre = Ouv.estLivre(m.after);
    plusTard(800, () => { X.etat = 'attente'; table.poser(X.fen, { ...deco(X.coups[X.i - 1]), cercles: X.essais > 1 ? [bon.from] : [] }); });
    consigne(livre ? `${sanFr(m.san)} se joue aussi, mais cette ligne prend un autre chemin.` : `${sanFr(m.san)}, ce n'est pas la ligne. ${X.essais > 1 ? 'La pièce à jouer est entourée.' : 'Quelle est l’idée ici ?'}`, true);
  }

  /* ---------- finales contre le moteur ---------- */

  function ouvrirFinale(id, k) {
    const f = FINALES.find((x) => x.id === id);
    commencer({ mode: 'finale', f, no: k, k: 0, titre: f.nom, retour: `finale:${id}`, fen: f.fens[k], pile: [], n: 0, etat: 'attente' }, 'w');
    table.poser(X.fen, {});
    etatFinale('Mets le roi noir mat.');
    moteurPret().catch(() => {});
  }
  function etatFinale(texte, fini = false, fort = '') {
    panneau(`<div><h2>${T(fort || (X.n ? `Coup ${X.n + 1}` : X.f.nom))}</h2><p>${T(texte)}</p></div>${fini ? boutons(['recommencer', 'Recommencer', true], X.pile.length && ['reprendre', 'Reprendre mon dernier coup'], X.f.fens[X.no + 1] && ['position-suivante', 'Position suivante'], ['quitter', 'Terminer'])
      : boutons(['indice', 'Indice'], X.pile.length && ['reprendre', 'Reprendre mon coup'], ['quitter', 'Quitter'])}<details><summary>La méthode</summary><ol class="methode">${X.f.methode.map((m) => `<li>${T(m)}</li>`).join('')}</ol></details>`);
  }
  async function jouerFinale(m) {
    X.pile.push({ fen: X.fen, n: X.n });
    X.etat = 'pose'; X.n++; X.k++; X.fen = m.after;
    table.poser(m.after, deco(m));
    const g = new Chess(m.after);
    if (g.isCheckmate()) {
      X.etat = 'fini';
      const c = `${X.f.id}:${X.no}`;
      if (!X.aidee) noter((p) => { p.f[c] = Math.min(X.n, p.f[c] ?? 999); });
      table.decorer({ ...deco(m), marque: { case: m.to, signe: '✓', classe: 'meilleur' } });
      return etatFinale(X.aidee ? 'Avec un indice : refais-la sans aide pour qu’elle compte.' : X.n <= X.f.max ? 'Dans une vraie partie, le point est à toi.' : `C'est gagné, mais un peu long : vise moins de ${X.f.max} coups.`, true, `Mat en ${X.n} coups`);
    }
    if (g.isStalemate()) { X.etat = 'fini'; return etatFinale("Le roi noir n'est pas en échec et n'a plus une seule case : la partie est nulle. Avant chaque coup, vérifie qu'il lui en reste une.", true, 'Pat'); }
    const x = X, k = X.k;
    etatFinale('Stockfish cherche la meilleure défense.');
    let rep;
    try { await moteurPret(); [rep] = await equipe.analyser(m.after, { profondeur: 12, multipv: 1, ms: 1500, urgent: true, groupe: 'finale' }); } catch { /* dit plus bas */ }
    if (X !== x || X.k !== k) return;
    if (!rep?.pv?.length) { X.etat = 'attente'; return etatFinale('Le moteur ne répond pas. Reprends ton coup et réessaie.'); }
    const r = jouerSur(m.after, rep.pv[0]), h = new Chess(r.after);
    X.fen = r.after;
    setTimeout(() => {
      if (X !== x || X.k !== k) return;
      table.poser(r.after, deco(r));
      if (h.isInsufficientMaterial() || !h.board().flat().some((q) => q?.color === 'w' && q.type !== 'k')) { X.etat = 'fini'; return etatFinale(`${sanFr(r.san)} prend ta dernière pièce : il n'y a plus de quoi mater. Garde-la loin du roi, ou protégée.`, true, 'Partie nulle'); }
      if (+r.after.split(' ')[4] >= 100) { X.etat = 'fini'; return etatFinale('Cinquante coups sans prise ni coup de pion : la partie est nulle. Relis la méthode.', true, 'Partie nulle'); }
      X.etat = 'attente';
      etatFinale(r.captured ? `${sanFr(r.san)} : il t'a pris du matériel.` : `Il joue ${sanFr(r.san)}.`);
    }, 250);
  }
  async function indiceFinale() {
    if (X.etat !== 'attente') return;
    const x = X, f = X.fen; X.aidee = true;
    try { await moteurPret(); const [r] = await equipe.analyser(f, { profondeur: 18, multipv: 1, ms: 2500, urgent: true, groupe: 'finale' }); if (X === x && X.fen === f && r?.pv.length) table.decorer({ fleches: [{ de: r.pv[0].slice(0, 2), vers: r.pv[0].slice(2, 4), type: 'mieux' }] }); } catch { /* sans moteur, pas d'indice */ }
  }

  /* ---------- commandes ---------- */

  const refaire = (mode = 'rejouer') => ouvrirLigne(X.o.id, X.no, mode);
  const COMMANDES = {
    quitter: () => { equipe.annuler('finale'); ouvrir(X.retour); },
    suivante, encore: () => ouvrir(X.mode === 'danger' ? 'danger' : `theme:${X.cle}`),
    aucune: () => X.etat === 'attente' && repondreDanger(null),
    rejouer: () => refaire(), relire: () => refaire('lire'), 'ligne-suivante': () => ouvrirLigne(X.o.id, X.no + 1, 'lire'),
    recommencer: () => ouvrirFinale(X.f.id, X.no), 'position-suivante': () => ouvrirFinale(X.f.id, X.no + 1),
    reprendre: () => { equipe.annuler('finale'); const p = X.pile.pop(); if (!p) return; X.k++; Object.assign(X, p, { etat: 'attente' }); table.poser(X.fen, {}); etatFinale('Coup repris. Cherche mieux.'); },
    indice: () => {
      if (X.mode === 'finale') return indiceFinale();
      if (X.etat !== 'attente') return;
      const de = X.mode === 'theme' ? X.u[X.j].slice(0, 2) : X.coups[X.i].from;
      if (X.mode === 'theme') { X.faute = true; X.aide = 1; enonce(bulle(`Joue ${le(new Chess(X.fen).get(de).type)} de la case entourée.`)); } else if (!X.essais) { X.fautes++; X.essais = 1; }
      table.decorer({ ...deco(X.mode === 'theme' ? X.prec : X.coups[X.i - 1]), cercles: [de] });
    },
    solution: () => {
      if (X.mode !== 'rejouer') return solution();
      if (X.etat !== 'attente') return;
      if (!X.essais) X.fautes++;
      X.essais++;
      const m = X.coups[X.i];
      table.decorer({ ...deco(X.coups[X.i - 1]), fleches: [{ de: m.from, vers: m.to, type: 'mieux' }] });
    },
  };

  return {
    resume, ouvrir,
    commande: (k) => X && COMMANDES[k]?.(),
    vers: (n) => { if (X?.mode === 'lire') { X.i = n; montrerLigne(); } },
    remonter: () => (X ? COMMANDES.quitter() : accueil()),
    nav: (a) => { if (X?.mode !== 'lire') return; if (a === 'moment') return refaire(); X.i = a === 'debut' ? 0 : Math.max(0, Math.min(X.coups.length, X.i + (a === 'apres' ? 1 : -1))); montrerLigne(); },
    // Lire une ligne, c'est aussi pouvoir jouer le coup suivant sur l'échiquier.
    fen: () => (!X ? null : X.mode === 'lire' ? X.coups[X.i]?.before : X.mode !== 'danger' && X.etat === 'attente' ? X.fen : null),
    joue: (c) => {
      const m = new Chess(X.mode === 'lire' ? X.coups[X.i].before : X.fen).move(c);
      if (X.mode === 'lire') { if (m.lan === X.coups[X.i].lan) X.i++; return montrerLigne(); }
      return ({ theme: repondreTheme, rejouer: repondreLigne, finale: jouerFinale })[X.mode](m);
    },
    surCase: (n) => { if (X?.mode !== 'danger') return false; if (X.etat === 'attente') repondreDanger(n); return true; },
  };
}
