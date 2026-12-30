import { Chess } from './chess.js';
import { Equipe } from './moteur.js';
import * as Ouv from './ouvertures.js';
import { CLASSES, MAUVAIS, CAUSES, chances, pour, ecrireEval, direEval, lirePartie, decouperPgn, fin, noter, precisionJoueur, expliquer, nomCoup, lecons, momentsCles, sanFr } from './bilan.js';
import { derouler, ecrireLigne, le } from './regles.js';
import { resumer, profiler, resultat } from './profil.js';
import { LEXIQUE } from './lexique.js';
import { Echiquier } from './echiquier.js';
import * as Mem from './stockage.js';
import { CELEBRES } from './cours.js';
import { creerEcole, lesCelebres, depliee, exerciceDe } from './ecole.js';
import { etat, mesures, jourDe, PUZZLES, QUESTIONS } from './programme.js';

const $ = (s, r = document) => r.querySelector(s);
const ech = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const typo = (s) => s.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const T = (s) => typo(ech(s));
const signe = (c) => `<span class="signe k-${c}" aria-hidden="true">${CLASSES[c].signe}</span>`;
const pct = (x) => (x === null || x === undefined ? '…' : `${Math.round(x)}\u00a0%`);
const numero = (m) => m.before.split(' ')[5] + (m.color === 'w' ? '. ' : '... ');
const camp = (c) => (c === 'w' ? 'Blancs' : 'Noirs');

/* ================= état ================= */

const E = { vue: 'accueil', p: null, ply: 0, onglet: 'bilan', ligne: null, exo: null, sens: 'w', etat: '' };
const cache = new Map(); // parties déjà lues, par identifiant
const evals = new Map(); // positions explorées à la main
let minuterie = null;

const table = new Echiquier($('#echiquier'), { coupsDe: coupsJouables, surCoup: joue, surCase: (c) => E.vue === 'lecon' && Ecole.surCase(c) });
const mini = new Echiquier($('#mini'), { fixe: true });

/* ================= moteur ================= */

const equipe = new Equipe();
let demarrage = null;
function moteurPret(suivi) {
  demarrage ??= (async () => {
    suivi?.('Démarrage du moteur');
    await new Promise((r) => setTimeout(r, 30)); // laisse le message s'afficher avant de décoder le moteur
    await equipe.demarrer(Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 2) - 1)));
  })();
  demarrage.catch(() => { demarrage = null; });
  return demarrage;
}

/* ================= parties ================= */

function empreinte(tetes, coups) {
  const lien = tetes.Link?.match(/([\w-]{6,})\/?$/)?.[1];
  return lien ?? Ouv.cle(`${tetes.White}|${tetes.Black}|${tetes.Date}|${coups.map((m) => m.lan).join('')} x x x`);
}

function preparer(pgn, rec) {
  const lu = lirePartie(pgn);
  const p = { ...lu, pgn, id: rec?.id ?? empreinte(lu.tetes, lu.coups), lignes: rec?.lignes ?? [], notes: [], fiches: [], causes: [], fini: !!rec?.lignes, profondeur: rec?.profondeur, exos: rec?.exos ?? {}, celebre: rec?.celebre };
  const moi = Mem.reglages.pseudo?.toLowerCase();
  p.cote = p.celebre ? null : rec?.cote ?? (moi && lu.tetes.White?.toLowerCase() === moi ? 'w' : moi && lu.tetes.Black?.toLowerCase() === moi ? 'b' : null);
  if (p.fini) conclure(p);
  cache.set(p.id, p);
  return p;
}

const fiche = (p, i) => (p.fiches[i] ??= p.notes[i] ? expliquer(p.coups, p.lignes, p.notes, i) : null);

function conclure(p) {
  p.fini = true;
  p.fiches = [];
  p.notes = p.coups.map((_, i) => noter(p.coups, p.lignes, i));
  p.coups.forEach((_, i) => { if (p.notes[i] && MAUVAIS.includes(p.notes[i].classe)) p.causes[i] = fiche(p, i)?.cause; });
  const ev = p.lignes.map((l) => l?.[0]);
  p.prec = { w: precisionJoueur(p.notes, ev, 'w', p.coups), b: precisionJoueur(p.notes, ev, 'b', p.coups) };
}

function enregistrer(p, vue = Date.now()) {
  if (p.celebre || !p.fini) return;
  const t = p.tetes, deja = Mem.trouver(p.id);
  Mem.garder({
    id: p.id, compte: deja ? deja.compte : Mem.reglages.pseudo, pgn: p.pgn, cote: p.cote, profondeur: p.profondeur, lignes: p.lignes, exos: p.exos, vue, date: (t.UTCDate ?? t.Date ?? '').replace(/\./g, '-'),
    blancs: t.White, noirs: t.Black, res: t.Result, prec: p.prec, resume: p.cote ? resumer(p, p.fiches, p.cote) : null,
  });
}

// L'écran reste allumé tant qu'une analyse tourne, si le téléphone l'accepte.
let calculs = 0, eveil = null;
async function eveiller(d) {
  calculs += d;
  try {
    if (calculs > 0 && !document.hidden) eveil ??= await navigator.wakeLock?.request('screen');
    if (calculs <= 0 && eveil) { const w = eveil; eveil = null; await w.release(); }
  } catch { eveil = null; }
}
// Une analyse annulée ne se termine jamais : c'est ici qu'elle rend l'écran.
const dormir = (p) => { if (p.eveil) { p.eveil = false; eveiller(-1); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && calculs > 0) { eveil = null; eveiller(0); } });

async function analyser(p, groupe = p.id, suivi) {
  p.profondeur = +(Mem.reglages.profondeur ?? 15);
  const fens = [p.depart, ...p.coups.map((m) => m.after)];
  const dire = (s) => { E.etat = s; suivi?.(p, s); if (E.p === p) progres(p); };
  p.fait = 0;
  try { await moteurPret(dire); } catch (e) { p.panne = e.message; if (E.p === p) panneau(); return; }
  dire('');
  p.eveil = true; eveiller(1);
  await Promise.all(fens.map(async (f, i) => {
    if (!p.lignes[i]) {
      const f0 = fin(f);
      p.lignes[i] = f0 ? [f0] : (await equipe.analyser(f, { profondeur: p.profondeur, groupe })).map((l) => ({ ...l, pv: l.pv.slice(0, 8) }));
    }
    p.fait++;
    suivi?.(p);
    for (const k of [i - 1, i]) if (k >= 0 && k < p.coups.length && !p.notes[k]) p.notes[k] = noter(p.coups, p.lignes, k);
    if (E.p !== p) return;
    progres(p);
    if (E.onglet === 'coup' && !E.ligne && (i === E.ply || i === E.ply - 1)) montrer();
  }));
  dormir(p);
  conclure(p);
  enregistrer(p);
  if (E.p === p && E.vue === 'analyse') { montrer(); }
}

function ouvrirCelebre(nom) {
  const c = lesCelebres().find((x) => x.id === nom), id = 'celebre:' + nom;
  ouvrir(cache.get(id) ?? preparer(c.pgn, { id, celebre: nom, lignes: depliee(c.l), profondeur: c.prof }), { onglet: 'bilan' });
}

function ouvrir(p, { ply = 0, onglet = p.fini ? 'coup' : 'bilan' } = {}) {
  if (E.p && E.p !== p && !E.p.fini) { equipe.annuler(E.p.id); dormir(E.p); cache.delete(E.p.id); }
  Object.assign(E, { p, ply, onglet, ligne: null, exo: null, sens: p.cote ?? (p.celebre && p.tetes.Result === '0-1' ? 'b' : 'w') });
  vue('analyse');
  montrer();
  scrollTo(0, 0);
  if (!p.fini && !p.lance) { p.lance = true; analyser(p); }
}

/* ================= import ================= */

function erreur(msg) { const e = $('#erreur'); e.hidden = !msg; e.textContent = msg ? typo(msg) : ''; }

function importer(txt) {
  erreur('');
  txt = txt.trim();
  if (!txt) return erreur("Colle d'abord un PGN, ou ouvre un fichier.");
  if (/^https?:\/\/\S+$/.test(txt)) return erreur("C'est le lien de la partie, pas son PGN. Dans chess.com : loupe, Options, Partager, puis Copier.");
  if (Mem.estSauvegarde(txt)) {
    let n; try { n = Mem.restaurer(txt); } catch { return erreur('Cette sauvegarde est incomplète. Recopie-la en entier.'); }
    $('#pgn').value = ''; accueil();
    return erreur(n ? `${n} partie${n > 1 ? 's' : ''} récupérée${n > 1 ? 's' : ''}.` : 'Tout était déjà là.');
  }
  const l = decouperPgn(txt);
  if (l.length > 1) { proposer(l); return; }
  lancer(l[0]);
}

function lancer(pgn) {
  const variante = pgn.match(/\[Variant "([^"]+)"\]/)?.[1];
  if (variante && !/^(standard|chess|from position)$/i.test(variante)) return erreur(`La variante « ${variante} » n'est pas prise en charge, seulement les échecs classiques.`);
  if (serieEnCours) ACTIONS['stop-serie']();
  let p;
  try { p = preparer(pgn); } catch { return erreur("Ce texte n'est pas un PGN lisible. Il doit contenir les coups, par exemple « 1. e4 e5 2. Nf3 »."); }
  if (!p.coups.length) return erreur('Ce PGN ne contient aucun coup.');
  const rec = Mem.trouver(p.id);
  if (rec?.lignes) p = preparer(rec.pgn, rec);
  $('#pgn').value = '';
  ouvrir(p);
}

const tete = (pgn, k) => pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`))?.[1] ?? '';
const dateFr = (d) => { const m = d?.match(/^(\d{4})[.-](\d\d)[.-](\d\d)$/); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : d?.slice(0, 4) ?? ''; };
function cadence(tc) {
  const m = tc?.match(/^(\d+)(?:\+(\d+))?$/);
  if (!m) return /\//.test(tc ?? '') ? 'par correspondance' : '';
  return `${+m[1] >= 60 ? +m[1] / 60 + ' min' : m[1] + ' s'}${m[2] ? ` + ${m[2]} s` : ''}`;
}
const issue = (res, c) => { const r = c ? resultat(res, c) : null; return r === null ? res?.replace('1/2-1/2', '½-½') ?? '' : r === 1 ? 'Gagnée' : r === 0 ? 'Perdue' : 'Nulle'; };

let choix = [], choixNeuf = false, vus = 20, serieEnCours = null;
const connue = (g) => { const l = tete(g, 'Link').match(/([\w-]{6,})\/?$/)?.[1]; return !!l && !!Mem.trouver(l)?.lignes; };
const aFaire = () => { const moi = Mem.reglages.pseudo?.toLowerCase(); return choix.filter((g) => !connue(g) && !/\[Variant "(?!Standard)/i.test(g) && [tete(g, 'White'), tete(g, 'Black')].some((x) => x.toLowerCase() === moi)); };

// Plusieurs parties à la suite, pour nourrir le profil sans les ouvrir une par une.
async function serie(n, seule = false) {
  const S = (serieEnCours = { stop: false }), l = aFaire().slice(0, n);
  const dire = (h) => { const z = $('#serie'); if (z) z.innerHTML = h; };
  let faites = 0;
  for (const g of l) {
    let p; try { p = preparer(g); } catch { continue; }
    if (!p.coups.length) continue;
    p.lance = true;
    const total = p.coups.length + 1;
    S.groupe = 'serie:' + p.id;
    const montre = (q, etat) => { if (!S.stop) dire(`<p>${T(etat || `Partie ${faites + 1} sur ${l.length}, position ${Math.min((q.fait ?? 0) + 1, total)} sur ${total}`)}</p><div class="barre"><i style="width:${((faites + (q.fait ?? 0) / total) / l.length) * 100}%"></i></div><p class="petit">${T("Garde la page ouverte et l'écran allumé.")}</p><div class="rangee"><button type="button" data-a="stop-serie">Arrêter</button></div>`); };
    montre(p);
    await Promise.race([analyser(p, S.groupe, montre), new Promise((r) => { S.finir = r; })]);
    if (S.stop) { if (!p.fini) { dormir(p); cache.delete(p.id); } break; }
    if (p.panne) { dire(`<p class="erreur">${T('Le moteur ne démarre pas. Recharge la page.')}</p>`); serieEnCours = null; return; }
    faites++;
  }
  if (serieEnCours !== S) return; // le compte a changé entre-temps
  serieEnCours = null;
  if (E.vue === 'accueil') { accueil(); if (faites && !seule) $('#faiblesses').scrollIntoView({ block: 'start' }); }
  listerChoix();
}
const quand = (g) => (tete(g, 'EndDate') || tete(g, 'UTCDate') || tete(g, 'Date')) + (tete(g, 'EndTime') || tete(g, 'UTCTime'));
// neuves : la liste vient de chess.com et ne montre que ce qui n'est pas encore analysé.
function proposer(liste, { neuves = false, defiler = true } = {}) {
  choix = [...liste].sort((a, b) => (quand(a) < quand(b) ? 1 : -1)); choixNeuf = neuves; vus = neuves ? 5 : 20;
  listerChoix();
  if (defiler) $('#choix').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function listerChoix() {
  const moi = Mem.reglages.pseudo?.toLowerCase(), el = $('#choix');
  if (choixNeuf) choix = choix.filter((g) => !connue(g));
  el.hidden = !choix.length;
  const reste = moi ? aFaire().length : 0, s = choix.length > 1 ? 's' : '';
  el.innerHTML = `<h2>${choix.length} partie${s} ${choixNeuf ? 'à analyser' : `trouvée${s}`}</h2>${reste ? '' : `<p>${T(`Aucune de ces parties n'est au nom de ${Mem.reglages.pseudo}. Touche celle que tu veux relire. Pour en tirer un profil, change de compte dans Réglages.`)}</p>`}${reste > (choixNeuf ? 0 : 1) ? `<div id="serie"><p>${T('Touche une partie pour la relire, ou analyse les plus récentes à la suite pour remplir ton profil.')}</p><div class="rangee">${[5, 10, ...(reste > 10 && reste <= 60 ? [reste] : [])].filter((n, k) => !k || reste > 5).map((n) => `<button type="button" data-serie="${n}">Analyser ${reste === 1 ? 'ma dernière partie' : reste <= n ? `les ${reste}` : `les ${n} dernières`}</button>`).join('')}</div></div>` : ''}<ul class="liste">${choix.slice(0, vus).map((g, i) => {
    const b = tete(g, 'White'), n = tete(g, 'Black'), c = moi === b.toLowerCase() ? 'w' : moi === n.toLowerCase() ? 'b' : null;
    return rang(`data-choix="${i}"`, c ? `contre ${c === 'w' ? n : b}` : `${b} contre ${n}`, issue(tete(g, 'Result'), c), `${dateFr(tete(g, 'UTCDate') || tete(g, 'Date'))}${cadence(tete(g, 'TimeControl')) ? ', ' + cadence(tete(g, 'TimeControl')) : ''}`, connue(g) ? 'déjà analysée' : c ? camp(c) : '');
  }).join('')}</ul>${choix.length > vus ? '<div class="rangee"><button type="button" data-a="plus">Afficher plus de parties</button></div>' : ''}`;
}
const rang = (attr, a, b, c, d, fin = '') => `<li><button type="button" class="ligne-partie" ${attr}><b>${T(a)}</b><span class="d">${T(b)}</span><small>${T(c)}</small><small class="d">${T(d)}</small></button>${fin}</li>`;

/* chess.com : le seul moment où la page utilise le réseau. À l'ouverture (seule), une panne reste muette :
   sans réseau, la page sert à relire et à s'exercer. */
let demande = 0;
async function chesscom({ seule = false } = {}) {
  const out = $('#retour-chesscom'), pseudo = Mem.reglages.pseudo, moi = ++demande;
  const u = encodeURIComponent(pseudo.toLowerCase()), base = `https://api.chess.com/pub/player/${u}/games/`;
  out.innerHTML = '<p>Lecture de tes parties…</p>';
  try {
    const r = await fetch(base + 'archives');
    if (moi !== demande) return;
    if (r.status === 404) { out.innerHTML = `<p class="erreur">${T(`chess.com ne connaît pas le pseudo « ${pseudo} ».`)}</p>`; return; }
    if (!r.ok) throw new Error(r.status);
    const mois = (await r.json()).archives.slice(-2);
    const jeux = (await Promise.all(mois.map((m) => fetch(m).then((x) => x.json())))).flatMap((x) => x.games).filter((g) => g.rules === 'chess' && g.pgn);
    if (!jeux.length) { out.innerHTML = '<p>Aucune partie classique sur les deux derniers mois joués.</p>'; return; }
    if (moi !== demande || serieEnCours) return;
    const l = jeux.map((g) => g.pgn), neuves = l.filter((g) => !connue(g)).length, libre = E.vue === 'accueil';
    out.innerHTML = neuves ? '' : `<p>${T(`À jour : toutes les parties récentes de ${pseudo} sont analysées.`)}</p>`;
    proposer(l, { neuves: true, defiler: !seule && neuves > 0 });
    if (seule && neuves && libre) serie(5, true);
  } catch { if (moi === demande) out.innerHTML = seule ? '' : `<p class="erreur">${T("chess.com ne répond pas. Il faut du réseau pour cette liste ; sinon, colle un PGN.")}</p>`; }
}

/* ================= accueil ================= */

function vue(v) {
  E.vue = v;
  document.body.dataset.vue = v;
  $('#accueil').hidden = v !== 'accueil';
  $('#cours').hidden = v !== 'cours';
  $('#table').hidden = v === 'accueil' || v === 'cours';
}

const exosDe = (r) => (r.resume?.erreurs ?? []).filter((e) => (e.perte >= 10 || e.cause === 'mat-rate') && !(r.exos?.[e.i] > 0)).map((e) => ({ id: r.id, i: e.i, perte: e.perte, san: e.san, no: e.no }));
// Chaque partie appartient au compte sous lequel elle a été analysée ; à défaut, au nom du camp choisi.
const duCompte = (r) => { const n = r.compte ?? (r.cote === 'w' ? r.blancs : r.cote === 'b' ? r.noirs : ''); return !n || /^\?*$/.test(n) || n.toLowerCase() === Mem.reglages.pseudo.toLowerCase(); };
const mesParties = () => Mem.lister().filter(duCompte);
const tousExos = () => mesParties().slice(0, 40).flatMap(exosDe);

function rangerTable() {
  stopper();
  if (E.p && !E.p.fini) { equipe.annuler(E.p.id); dormir(E.p); cache.delete(E.p.id); }
  Object.assign(E, { p: null, ligne: null, exo: null });
}
function accueil() {
  rangerTable();
  vue('accueil');
  const L = mesParties(), exos = tousExos();
  $('#profondeur').value = Mem.reglages.profondeur ?? 15;
  if (document.activeElement !== $('#pseudo')) $('#pseudo').value = Mem.reglages.pseudo;
  $('#intro').textContent = typo(`Les parties de ${Mem.reglages.pseudo}, relues coup par coup par Stockfish : quoi jouer à la place, et pourquoi.`);

  // Vitrine : ton prochain exercice, ou un exemple célèbre
  if (exos.length) {
    const e = exos[0], p = partieDe(e.id), m = p.coups[e.i];
    mini.orienter(m.color);
    mini.poser(m.before, { dernier: e.i ? [p.coups[e.i - 1].from, p.coups[e.i - 1].to] : [] });
    $('#legende').textContent = typo(`À toi : trouve mieux que ${numero(m)}${sanFr(m.san)}`);
    $('#vitrine').dataset.a = 'exos';
  } else {
    const g = lirePartie(lesCelebres()[0].pgn);
    mini.orienter('w');
    mini.poser(g.coups[30].before, {});
    $('#legende').textContent = typo('Paris, 1858 : Morphy mate en 2 coups. Voir la partie analysée');
    $('#vitrine').dataset.a = 'exemple';
  }

  $('#parties').innerHTML = L.length ? `<h2>Parties analysées</h2><ul class="liste">${L.map((r) => {
    const c = r.cote;
    return rang(`data-partie="${ech(r.id)}"`, c ? `contre ${c === 'w' ? r.noirs : r.blancs}` : `${r.blancs} contre ${r.noirs}`, issue(r.res, c), `${dateFr(r.date)}${r.resume?.ouv ? ', ' + r.resume.ouv[1].split(' : ')[0] : ''}`, c && r.prec ? `${pct(r.prec[c])} de précision` : '', `<button type="button" class="oter" data-oter="${ech(r.id)}" aria-label="Supprimer cette partie">×</button>`);
  }).join('')}</ul><div class="rangee"><button type="button" data-a="copier">Copier une sauvegarde</button></div><p id="copie" class="petit" role="status"></p>` : '';
  if (!Mem.durable) $('#parties').insertAdjacentHTML('beforeend', `<p class="erreur">${T("Cette app n'enregistre rien : tes parties disparaîtront à la fermeture. Copie une sauvegarde avant de quitter.")}</p>`);
  $('#apprendre').innerHTML = Ecole.resume();
  programme();
  profil(L);
}

const dehors = (url, texte, classe = 'bouton') => `<a class="${classe}" href="${url}" target="_blank" rel="noopener">${T(texte)}</a>`;
let jourAffiche = null;
function programme() {
  const e = etat(Mem.reglages.programme), m = mesures(mesParties(), e.debut), z = $('#programme'), ouverts = [...z.querySelectorAll('details')].map((d) => d.open);
  jourAffiche = e.jour;
  const reste = e.taches.length - e.faits.length, jours = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const but = `<ul class="objectifs">${m.lignes.map((l) => `<li><b>${T(l.nom)}</b> : ${T(`objectif ${l.but}.`)}<br>${T([l.avant && `Avant : ${l.avant}.`, l.depuis && `Depuis le ${jours(e.debut)} : ${l.depuis}.`].filter(Boolean).join(' ') || 'Pas encore de partie analysée pour le mesurer.')}</li>`).join('')}</ul>${m.depuis && m.depuis < 10 ? `<p class="petit">${T(`Sur ${m.depuis} partie${m.depuis > 1 ? 's' : ''} seulement : attends-en une dizaine avant d'y croire.`)}</p>` : ''}`;
  if (e.fini) { z.innerHTML = `<h2>Programme terminé</h2><p>${T('Les quatre semaines sont passées. Voici où tu en es.')}</p><div style="margin-top:14px">${but}</div><div class="rangee"><button type="button" class="plein" data-a="reprendre">Recommencer quatre semaines</button></div>`; return; }
  z.innerHTML = `<h2>Programme du jour</h2>
    <p>${T(`Semaine ${e.semaine + 1} sur 4${e.avant ? `, à partir du ${jours(e.debut)}` : ''}. ${reste ? 'Environ 45 min.' : 'Journée faite, à demain.'}${e.complets ? ` Cette semaine : ${e.complets} jour${e.complets > 1 ? 's' : ''} complet${e.complets > 1 ? 's' : ''}.` : ''}`)}</p>
    <ul class="taches">${e.taches.map((t) => `<li><label><input type="checkbox" data-tache="${t.id}"${e.faits.includes(t.id) ? ' checked' : ''}><span><b>${T(t.nom)}</b><small>${T(t.note)}</small></span></label>${t.lien ? dehors(t.lien, t.action) : t.a && !tousExos().length ? '' : `<button type="button" ${t.a ? `data-a="${t.a}"` : `data-ecole="${t.ecole}"`} aria-label="${ech(typo(`${t.action} : ${t.nom}`))}">${t.action}</button>`}</li>`).join('')}</ul>
    <details><summary>À chaque coup, trois questions</summary><ol>${QUESTIONS.map((q) => `<li>${T(q)}</li>`).join('')}</ol></details>
    <details><summary>${T(`Objectifs du ${jours(e.fin)}`)}</summary>${but}</details>`;
  z.querySelectorAll('details').forEach((d, i) => { d.open = !!ouverts[i]; });
}
function cocher(id, oui) {
  const p = Mem.reglages.programme ?? {}, j = jourAffiche, l = new Set(p.faits?.[j] ?? []);
  if (oui) l.add(id); else l.delete(id);
  Mem.regler('programme', { ...p, faits: { ...p.faits, [j]: [...l] } });
  programme();
  $(`[data-tache="${id}"]`).focus({ preventScroll: true });
}

async function copierSauvegarde() {
  const t = Mem.sauvegarde(), z = $('#copie');
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch {
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a);
    a.select(); a.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch { /* refusé */ } a.remove();
  }
  z.textContent = typo(ok ? 'Copié. Colle ce texte dans Notes pour le garder. Pour tout retrouver, colle-le ici à la place du PGN.' : "La copie est refusée par cette app.");
}

function profil(L) {
  // Les résumés d'une version précédente n'ont pas toutes les mesures : on les refait une fois.
  for (const r of L) if (r.resume && r.resume.v !== 2) { const p = partieDe(r.id); if (p?.fini && p.cote) enregistrer(p, r.vue); }
  const el = $('#faiblesses'), P = profiler(mesParties());
  el.hidden = !P.n;
  if (!P.n) return;
  const nb = tousExos().length;
  const bouton = nb ? `<div class="rangee"><button type="button" class="plein" data-a="exos">${nb > 1 ? `S'entraîner sur mes ${nb} erreurs` : "S'entraîner sur mon erreur"}</button></div>` : '';
  if (P.manque) { el.innerHTML = `<h2>Ton profil de joueur</h2><p>${T(`Encore ${P.manque} partie${P.manque > 1 ? 's' : ''} à analyser pour voir ce qui revient d'une partie à l'autre : erreurs répétées, phase fragile, style.`)}</p>${bouton}`; return; }
  const bExo = (c) => { const x = exerciceDe(c); return !x ? '' : x.puzzles ? dehors(PUZZLES, `Puzzles : ${x.nom}`, 'bouton plein') : `<button type="button" class="plein" data-ecole="${x.cible}">${T(`Exercice : ${x.nom}`)}</button>`; };
  const noms = { ouverture: 'Ouverture', milieu: 'Milieu', finale: 'Finale' };
  el.innerHTML = `<h2>Ton profil sur ${P.n} parties</h2><div class="profil">
    ${P.conseils.length ? `<ol class="conseils">${P.conseils.map((c) => `<li><h3>${T(c.titre)}</h3><p class="preuve">${T(c.preuve)}.</p><p>${T(c.conseil)}</p>${c.erreurs.length ? `<div class="voir">${c.erreurs.slice(0, 3).map((e) => `<button type="button" data-partie="${ech(e.id)}" data-ply="${e.i + 1}">${T(`Voir ${e.no}${partieDe(e.id)?.coups[e.i].color === 'b' ? '...' : '.'} ${e.san}`)}</button>`).join('')}${bExo(c)}</div>` : ''}</li>`).join('')}</ol>` : `<p>${T("Aucune erreur ne se répète assez pour en faire un défaut. Continue d'ajouter des parties.")}</p>`}
    ${bouton}
    <div class="deux">
      <div><h3>Ta façon de jouer</h3><ul class="constats">${P.style.map((s) => `<li>${T(s)}</li>`).join('')}${P.tendance ? `<li>${T(tendance(P.tendance))}</li>` : ''}</ul></div>
      <div><h3>Précision par phase</h3><div class="phases">${Object.entries(P.phases).map(([k, v]) => `<div><span>${noms[k]}</span><span class="barre"><i style="width:${v.moy}%"></i></span><span>${pct(v.moy)}</span></div>`).join('')}</div></div>
    </div>
    ${P.ouvertures.length ? `<div><h3>Tes ouvertures</h3><table><thead><tr><th>Ouverture</th><th>Parties</th><th>Points</th><th>Précision</th></tr></thead><tbody>${P.ouvertures.map((o) => `<tr><td>${T(o.nom)}, ${camp(o.c)}</td><td>${o.n}</td><td>${o.joues ? pct(o.pts / o.joues * 100) : ''}</td><td>${pct(o.prec)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  </div>`;
}
const tendance = ({ avant, apres }) => (Math.abs(apres - avant) < 2 ? `Ta précision est stable : ${avant.toFixed(0)} %, puis ${apres.toFixed(0)} % sur la seconde moitié de tes parties.` : apres > avant ? `Tu progresses : ${avant.toFixed(0)} % de précision au début, ${apres.toFixed(0)} % sur la seconde moitié de tes parties.` : `Ta précision baisse : ${avant.toFixed(0)} % au début, ${apres.toFixed(0)} % sur la seconde moitié de tes parties.`);

function partieDe(id) {
  const r = Mem.trouver(id);
  return cache.get(id) ?? (r ? preparer(r.pgn, r) : null);
}

/* ================= affichage de la table ================= */

const fenDe = (p, ply) => (ply ? p.coups[ply - 1].after : p.depart);

function montrer() {
  const p = E.p;
  if (!p) return;
  table.orienter(E.sens);
  if (E.ligne) return montrerLigne();
  const m = p.coups[E.ply - 1], n = p.notes[E.ply - 1], f = n && fiche(p, E.ply - 1);
  const fl = [];
  if (f?.mieux && n.classe !== 'livre') fl.push({ de: f.mieux.lan.slice(0, 2), vers: f.mieux.lan.slice(2, 4), type: 'mieux' });
  if (n && MAUVAIS.includes(n.classe) && f.suite?.uci[0]) fl.push({ de: f.suite.uci[0].slice(0, 2), vers: f.suite.uci[0].slice(2, 4), type: 'danger' });
  table.poser(fenDe(p, E.ply), { dernier: m ? [m.from, m.to] : [], marque: n && { case: m.to, signe: CLASSES[n.classe].signe, classe: n.classe }, fleches: fl });
  jauge(p.lignes[E.ply]?.[0]);
  joueurs();
  nav();
  panneau();
}

function jauge(e) {
  const j = $('#jauge'), x = e ? chances(e) : 50;
  j.firstElementChild.style.width = `${x}%`;
  const b = j.lastElementChild;
  b.textContent = e ? ecrireEval(e) : '';
  Object.assign(b.style, x >= 50 ? { left: 0, right: 'auto', color: '#1B2045' } : { left: 'auto', right: 0, color: '#EEF0FB' });
  j.setAttribute('aria-label', e ? `Évaluation ${ecrireEval(e)}, ${direEval(e)}` : 'Évaluation en cours');
}

const horloge = (s) => (s === null || s === undefined ? '' : `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
function joueurs() {
  const p = E.p, c = (x) => {
    const t = p.tetes, nom = (x === 'w' ? t.White : t.Black) || camp(x), elo = x === 'w' ? t.WhiteElo : t.BlackElo;
    let h = null; for (let i = E.ply - 1; i >= 0; i--) if (p.coups[i].color === x) { h = p.coups[i].pendule; break; }
    return `<b>${ech(nom)}</b>${elo && elo !== '?' ? `<span class="elo">${ech(elo)}</span>` : ''}<span class="h">${horloge(h)}</span>`;
  };
  $('#j-haut').innerHTML = c(E.sens === 'w' ? 'b' : 'w');
  $('#j-bas').innerHTML = c(E.sens);
}

function prochainMoment() {
  const l = momentsCles(E.p.notes, E.p.coups).map((i) => i + 1);
  return l.find((x) => x > E.ply) ?? null;
}
function nav() {
  const b = (a) => $(`#nav [data-a=${a}]`), L = E.ligne, p = E.p;
  b('debut').disabled = b('avant').disabled = !L && E.ply === 0;
  b('apres').disabled = L ? L.i >= L.coups.length : E.ply >= p.coups.length;
  b('moment').textContent = L ? 'Revenir à la partie' : 'Moment clé suivant';
  b('moment').disabled = !L && !prochainMoment();
}

function progres(p) {
  const b = $('#avance');
  if (!b) { if (E.vue === 'analyse' && (E.onglet === 'bilan')) panneau(); return; }
  b.querySelector('i').style.width = `${(p.fait / (p.coups.length + 1)) * 100}%`;
  $('#avance-txt').textContent = typo(E.etat || `Position ${Math.min(p.fait + 1, p.coups.length + 1)} sur ${p.coups.length + 1}`);
  const g = $('#graphe'); if (g) graphe(g, p);
  nav();
}

function panneau() {
  const p = E.p, el = $('#panneau');
  document.querySelectorAll('.onglets button').forEach((b) => b.setAttribute('aria-selected', b.dataset.o === E.onglet));
  if (p.panne) { el.innerHTML = `<div class="bloc"><h2>Le moteur ne démarre pas</h2><p>${T('Il faut iOS 16 ou plus récent. Recharge la page ; si rien ne change, ouvre-la dans Safari.')}</p><p class="petit">${ech(p.panne)}</p></div>`; return; }
  el.innerHTML = E.onglet === 'coup' ? coup(p) : E.onglet === 'feuille' ? feuille(p) : bilan(p);
  const g = $('#graphe', el); if (g) { graphe(g, p); obs.observe(g); }
}
const obs = new ResizeObserver((l) => l.forEach((x) => x.target.isConnected && E.p && graphe(x.target, E.p)));

/* ---------- onglet Coup ---------- */

function etiquettes(tags) {
  const l = tags.filter((t) => LEXIQUE[t]);
  return l.length ? `<div class="tags">${l.map((t) => `<button type="button" data-def="${t}" aria-expanded="false">${T(LEXIQUE[t][0])}</button>`).join('')}</div>` : '';
}

function coup(p) {
  const i = E.ply - 1;
  if (i < 0) return `<div><h2>Position de départ</h2><p>${T('Touche la flèche rose pour avancer. Tu peux aussi jouer un coup sur l’échiquier pour voir ce que le moteur en pense.')}</p></div>${blocOuverture(p, 0)}`;
  const m = p.coups[i], n = p.notes[i];
  if (!n) return `<div class="verdict"><h2>${numero(m)}${sanFr(m.san)}</h2></div><p>Analyse de ce coup en cours…</p>`;
  const f = fiche(p, i), K = CLASSES[n.classe], mal = MAUVAIS.includes(n.classe);
  const qui = p.cote ? (m.color === p.cote ? 'Ton coup' : "Coup de l'adversaire") : `Coup des ${camp(m.color)}`;
  const temps = m.temps !== null ? `, joué en ${m.temps < 10 ? m.temps.toFixed(1).replace('.', ',') : Math.round(m.temps)} s` : '';
  const presse = m.temps !== null && m.temps < 3 && n.perte >= 10 && m.color === p.cote ? '<p>' + T(`Joué en moins de 3 secondes : prends le temps de vérifier les prises adverses.`) + '</p>' : '';
  return `<div class="verdict ${mal ? 'mal' : ''}">${signe(n.classe)}<h2>${numero(m)}${sanFr(m.san)} <span class="v">${K.nom.toLowerCase()}</span></h2><span class="ev">${ecrireEval(n.evAvant)} → ${ecrireEval(n.evApres)}</span>
      <p class="n">${T(`${qui} : ${nomCoup(m)}${temps}`)}</p></div>
    <div>${f.paras.map((x) => `<p>${T(x)}</p>`).join('')}${presse}</div>
    ${f.mieux ? `<div class="bloc"><h3>${T(mal ? `Il fallait jouer ${f.mieux.san}` : `Un peu mieux : ${f.mieux.san}`)}</h3><p>${T(f.mieux.pourquoi)}</p><p class="suite">${ech(f.mieux.txt)}</p>
      <div class="rangee"><button type="button" data-a="voir-mieux">Voir la bonne suite</button>${f.suite ? `<button type="button" data-a="voir-suite">${mal ? 'Voir la punition' : 'Voir la suite'}</button>` : ''}</div></div>` : ''}
    ${etiquettes(f.tags)}
    ${f.alternatives.length > 1 ? `<details><summary>Les meilleurs coups ici</summary><ul class="variantes">${f.alternatives.map((a, k) => `<li><button type="button" data-var="${k}"><b>${ecrireEval(a.ev)}</b><span>${ech(a.txt)}</span></button></li>`).join('')}</ul></details>` : ''}
    ${blocOuverture(p, E.ply)}`;
}

function blocOuverture(p, ply) {
  let dernier = 0;
  while (dernier < p.coups.length && Ouv.estLivre(p.coups[dernier].after)) dernier++;
  if (ply > dernier + 1) return '';
  let nom = null; for (let k = Math.min(ply, p.coups.length); k > 0 && !nom; k--) nom = Ouv.nomDe(p.coups[k - 1].after);
  const sortie = ply === dernier + 1;
  const base = sortie ? fenDe(p, ply - 1) : fenDe(p, ply);
  const l = Ouv.coupsDeLivre(new Chess(base)).sort((a, b) => !!b.nom - !!a.nom).slice(0, 5);
  const id = nom && Ouv.ideesDe(nom.en);
  const liste = l.length ? `<p>${sortie ? T('Sortie de la théorie. Les livres jouent ici : ') : T('Suites connues : ')}${l.map((x) => `<strong>${sanFr(x.san)}</strong>${x.nom ? ` (${T(x.nom.fr)})` : ''}`).join(', ')}.</p>` : '';
  if (!nom && !liste) return '';
  return `<div class="bloc">${nom ? `<h3>${T(nom.fr)}</h3><p class="petit">${ech(nom.eco)}, ${ech(nom.en)}</p>` : '<h3>Ouverture</h3>'}
    ${id ? `<p>${T(id.idee)}</p><p><strong>Plan blanc</strong> : ${T(id.blancs)}</p><p><strong>Plan noir</strong> : ${T(id.noirs)}</p>`.replace(/<\/strong> :/g, '</strong>\u00a0:') : ''}${liste}</div>`;
}

/* ---------- onglet Feuille ---------- */

function feuille(p) {
  const cel = (i) => {
    const m = p.coups[i]; if (!m) return '<span></span>';
    const n = p.notes[i], montre = n && [...MAUVAIS, 'brillant', 'tresbon'].includes(n.classe);
    return `<button type="button" data-ply="${i + 1}" ${E.ply === i + 1 ? 'aria-current="true"' : ''}>${sanFr(m.san)}${montre ? signe(n.classe) + `<span class="cache">${CLASSES[n.classe].nom}</span>` : ''}</button>`;
  };
  let h = '', i = 0, no = +p.depart.split(' ')[5];
  if (p.coups[0].color === 'b') { h += `<span class="no">${no++}</span><span></span>${cel(0)}`; i = 1; }
  for (; i < p.coups.length; i += 2) h += `<span class="no">${no++}</span>${cel(i)}${cel(i + 1)}`;
  return `<svg id="graphe" role="img" aria-label="Évaluation au fil de la partie"></svg><div class="feuille">${h}</div>`;
}

function graphe(svg, p) {
  const w = svg.clientWidth || 340, h = 120, n = p.coups.length, x = (i) => (i / Math.max(1, n)) * w, y = (v) => h - 4 - (v / 100) * (h - 8);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const pts = p.lignes.slice(0, n + 1).map((l, i) => (l?.length ? [x(i), y(chances(l[0]))] : null));
  const seg = pts.filter(Boolean);
  if (!seg.length) { svg.innerHTML = ''; return; }
  svg.innerHTML = `<path d="M${seg[0][0]},${h} L${seg.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' L')} L${seg.at(-1)[0]},${h} Z" fill="#EEF0FB"/>
    <line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}" stroke="#8C9AD3" stroke-dasharray="3 4"/>
    ${p.notes.map((nt, i) => (nt && ['erreur', 'gaffe', 'manque'].includes(nt.classe) && pts[i + 1] ? `<circle cx="${pts[i + 1][0]}" cy="${pts[i + 1][1]}" r="4.5" fill="${nt.classe === 'gaffe' ? '#D6202D' : nt.classe === 'manque' ? '#8E2F86' : '#E0592A'}" stroke="#fff" stroke-width="1.5"/>` : '')).join('')}
    ${E.ply ? `<line x1="${x(E.ply)}" x2="${x(E.ply)}" y1="0" y2="${h}" stroke="#F06A8A" stroke-width="2"/>` : ''}`;
}

/* ---------- onglet Bilan ---------- */

function bilan(p) {
  const t = p.tetes;
  if (!p.fini) return `<div><h2>Stockfish relit la partie</h2><p id="avance-txt">${T(E.etat || `Position ${(p.fait ?? 0) + 1} sur ${p.coups.length + 1}`)}</p><div class="barre" id="avance"><i style="width:${((p.fait ?? 0) / (p.coups.length + 1)) * 100}%"></i></div></div>
    <svg id="graphe" role="img" aria-label="Évaluation au fil de la partie"></svg><p>${T("Garde la page ouverte, l'iPhone met le calcul en pause quand l'écran s'éteint. Tu peux déjà parcourir les coups.")}</p>`;
  const compte = (c) => p.notes.reduce((o, n, i) => (p.coups[i].color === c && n && ((o[n.classe] = o[n.classe] ?? []).push(i)), o), {});
  const W = compte('w'), B = compte('b'), cote = p.cote;
  const nom = (c) => (cote === c ? 'Toi' : (c === 'w' ? t.White : t.Black) || camp(c));
  const lec = cote && lecons(p, cote), cles = momentsCles(p.notes, p.coups, cote ?? undefined);
  const nbExos = cote ? p.notes.filter((n, i) => n && p.coups[i].color === cote && (n.perte >= 10 || p.causes[i] === 'mat-rate')).length : 0;
  let ouv = null; for (const m of p.coups) ouv = Ouv.nomDe(m.after) ?? ouv;
  const saut = (l) => (l?.length ? `<button type="button" class="saut" data-ply="${l[0] + 1}" data-suite="${l.map((x) => x + 1).join(' ')}">${l.length}</button>` : '0');
  const note = p.celebre && CELEBRES[p.celebre];
  return `${note ? `<div class="bloc"><h2>${T(note[0])}</h2><p>${T(note[1])}</p><p class="petit">${T(`${t.Site}, ${t.Date.slice(0, 4)}. ${t.Result === '1-0' ? 'Les Blancs gagnent' : 'Les Noirs gagnent'}.`)}</p></div>` : ''}${ouv ? `<p>${T(`${ouv.fr} (${ouv.eco})`)}${t.Termination ? `. ${T(issue(t.Result, cote))}${cote ? '' : ''}, ${p.coups.length} demi-coups.` : '.'}</p>` : ''}
    <div class="scores"><div><b>${pct(p.prec.w)}</b><span>${T(nom('w'))}, Blancs</span></div><div><b>${pct(p.prec.b)}</b><span>${T(nom('b'))}, Noirs</span></div></div>
    <svg id="graphe" role="img" aria-label="Évaluation au fil de la partie"></svg>
    ${cote || p.celebre ? '' : `<div class="bloc"><h3>De quel côté jouais-tu ?</h3><div class="rangee"><button type="button" data-cote="w">${T(t.White || 'Blancs')}</button><button type="button" data-cote="b">${T(t.Black || 'Noirs')}</button></div></div>`.replace(' ?', '\u00a0?')}
    ${nbExos ? `<div class="rangee"><button type="button" class="plein" data-a="exos-partie">${nbExos > 1 ? `Rejouer mes ${nbExos} erreurs` : 'Rejouer mon erreur'}</button></div>` : ''}
    ${lec?.causes.length ? `<div><h2>${T('Ce que cette partie t’a coûté')}</h2>${lec.causes.slice(0, 3).map((c) => `<div class="bloc" style="margin-top:10px"><h3>${T(CAUSES[c.id].nom)}, ${c.n} fois</h3><p>${T(CAUSES[c.id].conseil)}</p><div class="voir">${c.plys.slice(0, 4).map((i) => `<button type="button" data-ply="${i + 1}">${numero(p.coups[i])}${sanFr(p.coups[i].san)}</button>`).join('')}</div></div>`).join('')}${lec.vite >= 2 ? `<p style="margin-top:10px">${T(`${lec.vite} de ces erreurs ont été jouées en moins de 5 secondes.`)}</p>` : ''}</div>` : cote ? `<p>${T('Aucune erreur notable de ton côté.')}</p>` : ''}
    ${cles.length ? `<div><h2>Moments clés</h2><ul class="moments" style="margin-top:8px">${cles.map((i) => `<li><button type="button" data-ply="${i + 1}">${signe(p.notes[i].classe)}<b>${numero(p.coups[i])}${sanFr(p.coups[i].san)}</b><small>${T(fiche(p, i).paras[0] ?? '')}</small></button></li>`).join('')}</ul></div>` : ''}
    ${lec ? `<div><h2>Précision par phase</h2><div class="phases" style="margin-top:8px">${Object.entries({ ouverture: 'Ouverture', milieu: 'Milieu', finale: 'Finale' }).filter(([k]) => lec.phases[k].n).map(([k, l]) => `<div><span>${l}</span><span class="barre"><i style="width:${lec.phases[k].moy}%"></i></span><span>${pct(lec.phases[k].moy)}</span></div>`).join('')}</div></div>` : ''}
    <div><h2>Qualité des coups</h2><table><thead><tr><th></th><th>Blancs</th><th>Noirs</th></tr></thead><tbody>${Object.entries(CLASSES).filter(([k]) => W[k] || B[k]).map(([k, v]) => `<tr><th scope="row" title="${ech(v.aide)}">${signe(k)}<span>${v.nom}</span></th><td>${saut(W[k])}</td><td>${saut(B[k])}</td></tr>`).join('')}</tbody></table></div>
    <p class="petit">${T(`Analyse à la profondeur ${p.profondeur}. La précision suit la formule de Lichess : elle ne tombe pas pile sur celle de chess.com.`)}</p>
    ${cote ? `<p class="petit">Tu jouais les ${camp(cote)}. <button type="button" class="saut" data-cote="${cote === 'w' ? 'b' : 'w'}">Changer</button></p>` : ''}`;
}

/* ================= navigation et variantes ================= */

function stopper() { clearInterval(minuterie); minuterie = null; }
// Sur téléphone, l'échiquier doit rester visible quand la position change.
const voirEchiquier = () => { if (innerWidth < 900 && scrollY > 40) scrollTo(0, 0); };
function aller(ply) {
  stopper();
  voirEchiquier();
  if (E.ligne) equipe.annuler('essai');
  E.ligne = null;
  E.ply = Math.max(0, Math.min(E.p.coups.length, ply));
  montrer();
}
function pas(d) {
  stopper();
  const L = E.ligne;
  if (!L) return aller(E.ply + d);
  if (L.i + d < 0) return aller(E.ply);
  L.i = Math.min(L.coups.length, L.i + d);
  montrerLigne();
}

function coupsJouables(c) {
  if (E.vue === 'lecon') { if (!Ecole.fen()) return []; } else if (E.vue === 'entrainement' ? E.exo?.etat !== 'attente' : E.vue !== 'analyse') return [];
  const fen = E.vue === 'lecon' ? Ecole.fen() : E.vue === 'entrainement' ? E.exo.fen : table.fenVoulu;
  if (!fen) return [];
  if (table.memo?.fen !== fen) {
    const l = {}; for (const m of new Chess(fen).moves({ verbose: true })) (l[m.from] ??= []).push(m);
    table.memo = { fen, l };
  }
  return table.memo.l[c] ?? [];
}
// Le calcul des coups légaux a besoin de la position avant même qu'elle soit posée.
const poser0 = table.poser.bind(table);
table.poser = (fen, deco) => { table.fenVoulu = fen; poser0(fen, deco); };

function joue({ from, to, promotion }) {
  if (E.vue === 'lecon') return Ecole.joue({ from, to, promotion });
  if (E.vue === 'entrainement') return repondre({ from, to, promotion });
  stopper();
  const fen = table.fenVoulu, m = new Chess(fen).move({ from, to, promotion });
  const prochain = E.p.coups[E.ply];
  if (!E.ligne && prochain?.lan === m.lan) return aller(E.ply + 1);
  if (!E.ligne) E.ligne = { fen, coups: [], i: 0, titre: 'Ton essai', essai: true, base: E.ply };
  const L = E.ligne;
  L.coups = [...L.coups.slice(0, L.i), m]; L.i++;
  if (!L.essai) { L.titre = 'Ton essai'; }
  E.onglet = 'coup';
  montrerLigne();
}

function lireLigne(fen, uci, titre) {
  stopper();
  voirEchiquier();
  const { coups } = derouler(fen, uci, 6);
  E.ligne = { fen, coups, i: 0, titre, base: E.ply };
  montrerLigne();
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit) return;
  minuterie = setInterval(() => { const L = E.ligne; if (!L || L.i >= L.coups.length) return stopper(); L.i++; montrerLigne(); }, 1000);
}

function montrerLigne() {
  const L = E.ligne, m = L.coups[L.i - 1], fen = m ? m.after : L.fen;
  table.poser(fen, { dernier: m ? [m.from, m.to] : [] });
  joueurs(); nav();
  const connu = evals.get(fen) ?? (fin(fen) ? [fin(fen)] : null);
  const affiche = (r, fini) => {
    if (E.ligne !== L || (L.coups[L.i - 1]?.after ?? L.fen) !== fen) return;
    jauge(r?.[0]);
    const z = $('#ligne-eval'); if (!z) return;
    z.innerHTML = texteLigne(L, fen, r, fini);
    if (r?.[0]?.pv?.length && L.essai) table.decorer({ dernier: m ? [m.from, m.to] : [], fleches: [{ de: r[0].pv[0].slice(0, 2), vers: r[0].pv[0].slice(2, 4), type: 'danger' }] });
  };
  document.querySelectorAll('.onglets button').forEach((b) => b.setAttribute('aria-selected', b.dataset.o === 'coup'));
  const deb = L.fen.split(' ');
  $('#panneau').innerHTML = `<div><h2>${T(L.titre)}</h2><p class="suite">${L.coups.map((x, k) => { const s = x.color === 'w' ? numero(x) : k === 0 && deb[1] === 'b' ? numero(x) : ''; return `${s}${k === L.i - 1 ? `<strong>${sanFr(x.san)}</strong>` : sanFr(x.san)}`; }).join(' ')}</p></div><div id="ligne-eval"></div>
    <div class="rangee"><button type="button" class="plein" data-a="retour">Revenir à la partie</button></div>`;
  equipe.annuler('essai');
  if (connu) return affiche(connu, true);
  $('#ligne-eval').innerHTML = '<p>Le moteur réfléchit…</p>';
  moteurPret().then(() => equipe.analyser(fen, { profondeur: 15, multipv: 1, ms: 2500, urgent: true, groupe: 'essai', surInfo: (r) => r[0].p >= 9 && affiche(r, false) }))
    .then((r) => { if (r.length) { evals.set(fen, r); affiche(r, true); } }, () => { const z = $('#ligne-eval'); if (z) z.textContent = 'Le moteur ne répond pas.'; });
}

function texteLigne(L, fen, r, fini) {
  if (!r?.length) return '';
  let h = '';
  const base = E.p.lignes[L.base]?.[0];
  if (L.essai && L.i === 1 && base && fini) {
    const c = L.coups[0].color, d = pour(base, c) - pour(r[0], c), best = E.p.lignes[L.base][0].pv?.[0];
    const joue = E.p.notes[L.base];
    h += `<p><strong>${T(L.coups[0].lan === best ? "C'est le meilleur coup." : d < 2 ? 'Aussi bon que le premier choix du moteur.' : d < 5 ? 'Bon coup, presque au niveau du meilleur.' : d < 10 ? 'Jouable, mais un peu imprécis.' : d < 20 ? 'Ce coup serait une erreur.' : 'Ce coup serait une gaffe.')}</strong>${joue && L.base < E.p.coups.length ? ' ' + T(joue.perte - d > 3 ? 'Il est meilleur que le coup de la partie.' : d - joue.perte > 3 ? 'Il est moins bon que le coup de la partie.' : 'Il vaut le coup de la partie.') : ''}</p>`;
  }
  h += `<p>${T(`${ecrireEval(r[0])}, ${direEval(r[0])}.`)}</p>`;
  if (L.essai && r[0].pv?.length) h += `<p class="suite">${T('Suite prévue : ')}${ech(ecrireLigne(fen, derouler(fen, r[0].pv, 5).coups))}</p>`;
  return h;
}

/* ================= entraînement ================= */

function entrainer(q, retour) {
  if (!q.length) return;
  stopper();
  if (E.p && !E.p.fini) equipe.annuler(E.p.id);
  E.exo = { q, k: 0, bons: 0, retour };
  vue('entrainement');
  scrollTo(0, 0);
  poserExo();
}
function poserExo() {
  const X = E.exo;
  if (X.k >= X.q.length) {
    X.etat = 'fin';
    $('#panneau').innerHTML = `<h2>${X.bons} trouvé${X.bons > 1 ? 's' : ''} sur ${X.q.length}</h2><p>${T(X.bons === X.q.length ? 'Tu as corrigé toutes ces erreurs.' : 'Les positions passées, montrées ou trouvées avec un indice reviendront à la prochaine série.')}</p><div class="rangee"><button type="button" class="plein" data-a="quitter">Terminer</button></div>`;
    return;
  }
  const { id, i } = X.q[X.k], p = partieDe(id);
  if (!p) { X.k++; return poserExo(); }
  E.p = p; E.ply = i; E.ligne = null;
  Object.assign(X, { p, i, m: p.coups[i], fen: p.coups[i].before, etat: 'attente', aide: 0 });
  E.sens = X.m.color;
  table.orienter(E.sens);
  const pr = p.coups[i - 1];
  X.etat = 'pose';
  if (pr) table.poser(pr.before, {});
  setTimeout(() => { if (E.exo !== X || X.m !== p.coups[i]) return; X.etat = 'attente'; remettre(); }, pr ? 350 : 0);
  jauge(p.lignes[i][0]); joueurs();
  question();
}
function remettre() {
  const X = E.exo, pr = X.p.coups[X.i - 1];
  X.etat = 'attente';
  table.poser(X.fen, { dernier: pr ? [pr.from, pr.to] : [], cercles: X.aide > 1 ? [X.p.lignes[X.i][0].pv[0].slice(0, 2)] : [] });
}
function question(retour = '') {
  const X = E.exo, f = fiche(X.p, X.i), adv = X.m.color === 'w' ? X.p.tetes.Black : X.p.tetes.White;
  $('#panneau').innerHTML = `<div><p class="petit">${T(`Position ${X.k + 1} sur ${X.q.length}, contre ${adv || 'ton adversaire'}`)}</p><h2>${T(`Trouve mieux que ${numero(X.m)}${sanFr(X.m.san)}`)}</h2><p>${T(`Tu as les ${camp(X.m.color)}. Joue ton coup sur l'échiquier.`)}</p></div>
    ${X.aide ? `<div class="bloc"><p>${T(`Type d'erreur : ${CAUSES[f.cause]?.nom.toLowerCase() ?? 'choix de plan'}.`)}${X.aide > 1 ? ' ' + T(`Joue ${le(new Chess(X.fen).get(X.p.lignes[X.i][0].pv[0].slice(0, 2)).type)} de la case orange.`) : ''}</p></div>` : ''}
    ${retour}
    <div class="rangee"><button type="button" data-a="indice" ${X.aide > 1 ? 'disabled' : ''}>Indice</button><button type="button" data-a="solution">Voir la solution</button><button type="button" data-a="passer">Passer</button><button type="button" data-a="quitter">Quitter</button></div>`;
}
async function repondre({ from, to, promotion }) {
  const X = E.exo, p = X.p, i = X.i, m = new Chess(X.fen).move({ from, to, promotion }), c = m.color;
  X.etat = 'verif';
  table.poser(m.after, { dernier: [from, to] });
  const L = p.lignes[i], connu = L.find((l) => l.pv[0] === m.lan);
  let e = connu, rep = null;
  if (m.lan === X.m.lan) { e = p.lignes[i + 1][0]; rep = e; }
  else if (!connu) {
    const f0 = fin(m.after);
    if (f0) e = f0;
    else {
      $('#panneau').innerHTML = '<p>Je vérifie ton coup…</p>';
      try { await moteurPret(); [e] = await equipe.analyser(m.after, { profondeur: 14, multipv: 1, ms: 3000, urgent: true, groupe: 'exo' }); } catch { e = null; }
      if (E.exo !== X || X.m !== p.coups[i]) return;
      if (!e) { remettre(); return question(`<div class="bloc"><p>${T('Le moteur ne répond pas. Réessaie.')}</p></div>`); }
      rep = e;
    }
  }
  const perte = pour(L[0], c) - pour(e, c);
  const mat1 = Math.abs(L[0].mat) === 1 && !m.san.endsWith('#'); // seul un mat remplace un mat en un coup
  if (perte < 5 && !mat1) return reussir(m, perte);
  const r = rep?.pv?.length ? derouler(m.after, rep.pv, 4) : null;
  const mieux = p.notes[i].perte - perte > 5;
  setTimeout(() => { if (E.exo === X && X.m === p.coups[i] && X.etat === 'verif') remettre(); }, 900);
  question(`<div class="bloc"><p><strong>${T(m.lan === X.m.lan ? "C'est le coup que tu avais joué." : mat1 ? `${sanFr(m.san)} garde l'avantage, mais il y a mat tout de suite.` : mieux ? `${sanFr(m.san)} est mieux que dans la partie, mais il y a plus fort.` : `${sanFr(m.san)} ne résout pas le problème.`)}</strong>${r?.coups.length ? ' ' + T(`L'adversaire répond ${sanFr(r.coups[0].san)}.`) : ''}</p></div>`);
}
function reussir(m, perte) {
  const X = E.exo, f = fiche(X.p, X.i);
  X.etat = 'resolu'; if (!X.vue) X.bons++;
  noterExo(!X.vue);
  table.decorer({ dernier: [m.from, m.to], marque: { case: m.to, signe: perte < 0.5 ? '★' : '✓', classe: perte < 0.5 ? 'meilleur' : 'excellent' } });
  const best = f.mieux && m.lan === f.mieux.lan;
  $('#panneau').innerHTML = `<div><h2>${T(best ? `${sanFr(m.san)}, le meilleur coup` : `${sanFr(m.san)}, ça marche`)}</h2><p>${T(best ? f.mieux.pourquoi : f.mieux ? `Le moteur préfère ${f.mieux.san}, la différence est mince. ${f.mieux.pourquoi}` : 'Bien vu.')}</p>${f.mieux ? `<p class="suite">${ech(f.mieux.txt)}</p>` : ''}</div>${etiquettes(f.tags)}<div class="rangee"><button type="button" class="plein" data-a="exo-suivant">Position suivante</button><button type="button" data-a="quitter">Quitter</button></div>`;
}
function solution() {
  const X = E.exo, f = fiche(X.p, X.i), u = X.p.lignes[X.i][0].pv[0];
  X.etat = 'vu';
  noterExo(false);
  table.poser(X.fen, { fleches: [{ de: u.slice(0, 2), vers: u.slice(2, 4), type: 'mieux' }] });
  $('#panneau').innerHTML = `<div><h2>${T(`Il fallait jouer ${f.mieux?.san ?? u}`)}</h2><p>${T(f.mieux?.pourquoi ?? '')}</p><p class="suite">${ech(f.mieux?.txt ?? '')}</p></div><div class="bloc"><p>${f.paras.map(T).join(' ')}</p></div>${etiquettes(f.tags)}<div class="rangee"><button type="button" class="plein" data-a="exo-suivant">Position suivante</button><button type="button" data-a="quitter">Quitter</button></div>`;
}
function noterExo(ok) {
  const X = E.exo, p = X.p;
  p.exos[X.i] = ok ? (p.exos[X.i] ?? 0) + 1 : 0;
  const r = Mem.trouver(p.id);
  if (r) { r.exos = p.exos; Mem.garder(r); }
}

/* ================= commandes ================= */

const Ecole = creerEcole({ $, T, table, vue: (v) => { if (E.p || E.exo) rangerTable(); vue(v); }, accueil, equipe, moteurPret, rang, ouvrirCelebre });

const ACTIONS = {
  accueil, remonter: () => (E.vue === 'lecon' ? Ecole.remonter() : E.p?.celebre ? Ecole.ouvrir('celebres') : accueil()), debut: () => (E.ligne ? (stopper(), E.ligne.i = 0, montrerLigne()) : aller(0)), avant: () => pas(-1), apres: () => pas(1),
  moment: () => { if (E.ligne) return aller(E.ply); const x = prochainMoment(); if (x) { E.onglet = 'coup'; aller(x); } },
  retour: () => aller(E.ply),
  tourner: () => { if (E.vue === 'lecon') return table.orienter(table.sens === 'w' ? 'b' : 'w'); E.sens = E.sens === 'w' ? 'b' : 'w'; table.orienter(E.sens); joueurs(); },
  'voir-mieux': () => { const f = fiche(E.p, E.ply - 1).mieux; lireLigne(f.fen, f.uci, `La bonne suite : ${f.san}`); },
  'voir-suite': () => { const f = fiche(E.p, E.ply - 1).suite; lireLigne(f.fen, f.uci, `Après ${sanFr(E.p.coups[E.ply - 1].san)}`); },
  exemple: () => ouvrirCelebre('opera'),
  exos: () => entrainer(tousExos().slice(0, 10), 'accueil'),
  'exos-partie': () => { const p = E.p; entrainer(p.notes.flatMap((n, i) => (n && p.coups[i].color === p.cote && (n.perte >= 10 || p.causes[i] === 'mat-rate') ? [{ id: p.id, i }] : [])), p); },
  indice: () => { E.exo.aide++; E.exo.vue = E.exo.aide > 1; if (E.exo.etat !== 'verif') remettre(); question(); },
  solution, passer: () => { E.exo.k++; E.exo.vue = false; poserExo(); }, 'exo-suivant': () => { E.exo.k++; E.exo.vue = false; poserExo(); },
  quitter: () => { const r = E.exo.retour; E.exo = null; if (r === 'accueil') accueil(); else ouvrir(r, { ply: 0, onglet: 'bilan' }); },
  'stop-serie': () => { const S = serieEnCours; if (S) { S.stop = true; equipe.annuler(S.groupe); S.finir?.(); } },
  chercher: () => { if (serieEnCours) $('#choix').scrollIntoView({ behavior: 'smooth', block: 'start' }); else chesscom(); },
  reglages: () => { const z = $('#reglages'); z.hidden = !z.hidden; $('[data-a=reglages]').setAttribute('aria-expanded', !z.hidden); },
  reprendre: () => { Mem.regler('programme', { debut: jourDe(), faits: {} }); programme(); },
  copier: copierSauvegarde, plus: () => { vus += 40; listerChoix(); },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('button, #graphe');
  if (!b) return;
  if (b.id === 'graphe') { const r = b.getBoundingClientRect(); aller(Math.round((e.clientX - r.left) / r.width * E.p.coups.length)); return; }
  const d = b.dataset;
  if (E.vue === 'lecon' && ['debut', 'avant', 'apres', 'moment'].includes(d.a)) return Ecole.nav(d.a);
  if (d.a) return ACTIONS[d.a]?.();
  if (d.ecole) return Ecole.ouvrir(d.ecole);
  if (d.lecon) return Ecole.commande(d.lecon);
  if (d.vers) return Ecole.vers(+d.vers);
  if (d.o) { stopper(); if (E.ligne) equipe.annuler('essai'); const L = E.ligne; E.ligne = null; E.onglet = d.o; return L ? montrer() : panneau(); }
  if (d.serie) return serie(+d.serie);
  if (d.choix) return lancer(choix[+d.choix]);
  if (d.oter) { if (b.dataset.sur) { Mem.oublier(d.oter); cache.delete(d.oter); accueil(); } else { b.dataset.sur = 1; b.textContent = 'Supprimer'; b.style.color = 'var(--rouge)'; } return; }
  if (d.partie) { const p = partieDe(d.partie), r = Mem.trouver(d.partie); r.vue = Date.now(); Mem.garder(r); return ouvrir(p, d.ply ? { ply: +d.ply, onglet: 'coup' } : { onglet: 'bilan' }); }
  if (d.suite) { const l = d.suite.split(' ').map(Number); E.onglet = 'coup'; return aller(l[0]); }
  if (d.ply) { E.onglet = 'coup'; return aller(+d.ply); }
  if (d.cote) { const p = E.p; p.cote = d.cote; E.sens = d.cote; enregistrer(p); return montrer(); }
  if (d.def) {
    const z = b.parentElement, o = b.getAttribute('aria-expanded') === 'true';
    z.querySelector('.def')?.remove(); z.querySelectorAll('button').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    if (!o) { b.setAttribute('aria-expanded', 'true'); const q = document.createElement('p'); q.className = 'def'; q.textContent = typo(LEXIQUE[d.def][1]); z.append(q); }
    return;
  }
  if (d.var) { const a = fiche(E.p, E.ply - 1).alternatives[+d.var]; lireLigne(E.p.coups[E.ply - 1].before, a.uci, `Variante ${a.san}`); }
});

$('#programme').addEventListener('change', (e) => { if (e.target.dataset.tache) cocher(e.target.dataset.tache, e.target.checked); });
// Page laissée ouverte jusqu'au lendemain : les cases repartent à zéro
document.addEventListener('visibilitychange', () => { if (!document.hidden && E.vue === 'accueil' && jourAffiche !== jourDe()) programme(); });
$('#import').addEventListener('submit', (e) => { e.preventDefault(); importer($('#pgn').value); });
$('#fichier').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(await f.text()); });
$('#profondeur').addEventListener('change', (e) => Mem.regler('profondeur', +e.target.value));
$('#chesscom').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#pseudo').value.trim();
  if (!v) { $('#pseudo').value = Mem.reglages.pseudo; return; }
  ACTIONS['stop-serie'](); serieEnCours = null;
  Mem.regler('pseudo', v); choix = []; $('#choix').hidden = true; $('#choix').innerHTML = '';
  accueil(); chesscom();
});
document.addEventListener('keydown', (e) => {
  if (!['analyse', 'lecon'].includes(E.vue) || e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
  const a = { ArrowLeft: 'avant', ArrowRight: 'apres', ArrowDown: 'moment', Home: 'debut', f: 'tourner' }[e.key];
  if (a) { e.preventDefault(); const b = $(`#nav [data-a=${a}]`); if (b.offsetParent && !b.disabled) b.click(); }
});

/* ================= démarrage ================= */

try { Ouv.charger(); } catch { /* sans la table, l'analyse marche mais les ouvertures n'ont pas de nom */ }
accueil();
if (navigator.onLine) chesscom({ seule: true });
// Hébergée, la page s'enregistre dans le téléphone et s'ouvre ensuite sans réseau.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const dire = (t) => { const z = $('#hors-ligne'); z.hidden = false; z.textContent = t.replace(' :', '\u00a0:'); };
  const rate = () => dire('La page n’a pas pu s’enregistrer sur cet appareil : il lui faut encore le réseau.');
  navigator.serviceWorker.register('sw.js').then((r) => {
    const w = r.installing;
    if (!r.active) w?.addEventListener('statechange', () => { if (w.state === 'redundant') rate(); });
    return navigator.serviceWorker.ready;
  }).then(() => dire('Page enregistrée sur cet appareil : elle s’ouvre sans réseau.')).catch(rate);
  navigator.storage?.persist?.().catch(() => {});
}
if (location.hash === '#test') window.__e = { calculs: () => calculs, E, Mem, importer, preparer, analyser, ouvrir, profiler, Ecole, table };
