// Fabrique site/js/ouvertures.json à partir des fichiers TSV de lichess-org/chess-openings (CC0).
// Usage : node outils/ouvertures.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../src/js/chess.js';
import { cle } from '../src/js/ouvertures.js';

const ici = new URL('.', import.meta.url);

/* ---------- traduction des noms ---------- */

// Familles : nom anglais complet -> nom français d'usage
const FAMILLES = {
  'Sicilian Defense': 'Défense sicilienne', 'Ruy Lopez': 'Partie espagnole', 'French Defense': 'Défense française',
  "Queen's Gambit Declined": 'Gambit dame refusé', "Queen's Gambit Accepted": 'Gambit dame accepté', "Queen's Gambit": 'Gambit dame',
  'Italian Game': 'Partie italienne', 'English Opening': 'Ouverture anglaise', "King's Gambit Accepted": 'Gambit roi accepté',
  "King's Gambit Declined": 'Gambit roi refusé', "King's Gambit": 'Gambit roi', "King's Indian Defense": 'Défense est-indienne',
  'Caro-Kann Defense': 'Défense Caro-Kann', 'Nimzo-Indian Defense': 'Défense nimzo-indienne', "Queen's Pawn Game": 'Partie du pion dame',
  'Semi-Slav Defense': 'Défense semi-slave', 'Semi-Slav Defense Accepted': 'Défense semi-slave acceptée', 'Dutch Defense': 'Défense hollandaise',
  'Benoni Defense': 'Défense Benoni', 'Grünfeld Defense': 'Défense Grünfeld', 'Neo-Grünfeld Defense': 'Défense néo-Grünfeld',
  "Queen's Indian Defense": 'Défense ouest-indienne', "Queen's Indian Accelerated": 'Ouest-indienne accélérée',
  "Pseudo Queen's Indian Defense": 'Pseudo ouest-indienne', 'Alekhine Defense': 'Défense Alekhine', 'Scotch Game': 'Partie écossaise',
  'Indian Defense': 'Défense indienne', 'Slav Defense': 'Défense slave', 'Slav Indian': 'Indienne slave', "Petrov's Defense": 'Défense russe (Petrov)',
  'Four Knights Game': 'Partie des quatre cavaliers', 'Three Knights Opening': 'Partie des trois cavaliers', 'Zukertort Opening': 'Ouverture Zukertort',
  'Scandinavian Defense': 'Défense scandinave', 'Philidor Defense': 'Défense Philidor', 'Réti Opening': 'Ouverture Réti',
  'Nimzowitsch Defense': 'Défense Nimzowitsch', 'Vienna Game': 'Partie viennoise', 'Vienna Gambit': 'Gambit viennois', "Bishop's Opening": 'Partie du fou',
  'Modern Defense': 'Défense moderne', "King's Pawn Game": 'Partie du pion roi', "King's Pawn Opening": 'Partie du pion roi',
  "King's Knight Opening": 'Partie du cavalier roi', 'Catalan Opening': 'Ouverture catalane', 'Pirc Defense': 'Défense Pirc', 'Bird Opening': 'Ouverture Bird',
  'Tarrasch Defense': 'Défense Tarrasch', 'Polish Opening': 'Ouverture polonaise (Sokolski)', 'Polish Defense': 'Défense polonaise',
  'Blackmar-Diemer Gambit': 'Gambit Blackmar-Diemer', 'Bogo-Indian Defense': 'Défense bogo-indienne', "King's Indian Attack": 'Attaque est-indienne',
  'Hungarian Opening': 'Ouverture hongroise', 'Center Game': 'Partie du centre', 'Center Game Accepted': 'Partie du centre acceptée',
  'Latvian Gambit': 'Gambit letton', 'Old Indian Defense': 'Défense vieille-indienne', 'East Indian Defense': 'Défense est-indienne', 'Trompowsky Attack': 'Attaque Trompowsky',
  'Danish Gambit': 'Gambit danois', 'London System': 'Système de Londres', 'English Defense': 'Défense anglaise', 'Lion Defense': 'Défense du lion',
  'Elephant Gambit': "Gambit de l'éléphant", 'Portuguese Opening': 'Ouverture portugaise', 'Hippopotamus Defense': "Défense de l'hippopotame",
  'Kangaroo Defense': 'Défense kangourou', 'Rat Defense': 'Défense du rat', 'St. George Defense': 'Défense Saint-Georges', 'Mexican Defense': 'Défense mexicaine',
  'Czech Defense': 'Défense tchèque', 'Irish Gambit': 'Gambit irlandais', 'English Orangutan': 'Anglaise orang-outan', 'Amazon Attack': "Attaque de l'amazone",
  'Australian Defense': 'Défense australienne', 'Lemming Defense': 'Défense du lemming', 'Vulture Defense': 'Défense du vautour', 'Canard Opening': 'Ouverture du canard',
  'Pterodactyl Defense': 'Défense du ptérodactyle', "Queen's Pawn": 'Pion dame', 'Formation': 'Formation',
};

// Qualificatifs : [masculin, féminin]
const ADJ = {
  Classical: ['classique', 'classique'], Modern: ['moderne', 'moderne'], Old: ['ancien', 'ancienne'], Normal: ['normal', 'normale'], Closed: ['fermé', 'fermée'], Open: ['ouvert', 'ouverte'],
  English: ['anglais', 'anglaise'], French: ['français', 'française'], Dutch: ['hollandais', 'hollandaise'], Italian: ['italien', 'italienne'], Spanish: ['espagnol', 'espagnole'],
  Russian: ['russe', 'russe'], Hungarian: ['hongrois', 'hongroise'], Scotch: ['écossais', 'écossaise'], Swedish: ['suédois', 'suédoise'], Danish: ['danois', 'danoise'], Norwegian: ['norvégien', 'norvégienne'],
  Polish: ['polonais', 'polonaise'], Czech: ['tchèque', 'tchèque'], Yugoslav: ['yougoslave', 'yougoslave'], Argentine: ['argentin', 'argentine'], Icelandic: ['islandais', 'islandaise'], Portuguese: ['portugais', 'portugaise'],
  Romanian: ['roumain', 'roumaine'], Bulgarian: ['bulgare', 'bulgare'], American: ['américain', 'américaine'], Belgian: ['belge', 'belge'], Austrian: ['autrichien', 'autrichienne'], German: ['allemand', 'allemande'], Greek: ['grec', 'grecque'],
  Indian: ['indien', 'indienne'], Slav: ['slave', 'slave'], Sicilian: ['sicilien', 'sicilienne'], Viennese: ['viennois', 'viennoise'], Scandinavian: ['scandinave', 'scandinave'], Ukrainian: ['ukrainien', 'ukrainienne'], Finnish: ['finlandais', 'finlandaise'],
  Accelerated: ['accéléré', 'accélérée'], Symmetrical: ['symétrique', 'symétrique'], Orthodox: ['orthodoxe', 'orthodoxe'], Positional: ['positionnel', 'positionnelle'], Central: ['central', 'centrale'], Eastern: ['oriental', 'orientale'], Western: ['occidental', 'occidentale'],
  Delayed: ['différé', 'différée'], Deferred: ['différé', 'différée'], Improved: ['amélioré', 'améliorée'], Reversed: ['inversé', 'inversée'], Accepted: ['accepté', 'acceptée'], Declined: ['refusé', 'refusée'], Anti: ['anti', 'anti'],
  Exchange: ["d'échange", "d'échange"], Advance: ["d'avance", "d'avance"], Fianchetto: ['du fianchetto', 'du fianchetto'], Dragon: ['du dragon', 'du dragon'], 'Accelerated Dragon': ['du dragon accéléré', 'du dragon accéléré'], 'Four Knights': ['des quatre cavaliers', 'des quatre cavaliers'], 'Three Knights': ['des trois cavaliers', 'des trois cavaliers'],
  'Two Knights': ['des deux cavaliers', 'des deux cavaliers'], 'Four Pawns': ['des quatre pions', 'des quatre pions'], 'Three Pawns': ['des trois pions', 'des trois pions'], 'Fried Liver': ['Fegatello', 'Fegatello'], 'Bishop': ['du fou', 'du fou'], "Bishop's": ['du fou', 'du fou'], "King's": ['du roi', 'du roi'], "Queen's": ['de la dame', 'de la dame'],
  "King's Knight": ['du cavalier roi', 'du cavalier roi'], "Queen's Knight": ['du cavalier dame', 'du cavalier dame'], 'Poisoned Pawn': ['du pion empoisonné', 'du pion empoisonné'], Center: ['du centre', 'du centre'], 'Pawn Center': ['du centre de pions', 'du centre de pions'], Berlin: ['de Berlin', 'de Berlin'], London: ['de Londres', 'de Londres'], Vienna: ['de Vienne', 'de Vienne'], Moscow: ['de Moscou', 'de Moscou'],
  Leningrad: ['de Leningrad', 'de Leningrad'], Cambridge: ['de Cambridge', 'de Cambridge'], Hamburg: ['de Hambourg', 'de Hambourg'], Prague: ['de Prague', 'de Prague'], Paris: ['de Paris', 'de Paris'], Budapest: ['de Budapest', 'de Budapest'], Zurich: ['de Zurich', 'de Zurich'], Stonewall: ['stonewall', 'stonewall'], Hedgehog: ['du hérisson', 'du hérisson'], Wing: ["de l'aile", "de l'aile"],
  "King's Indian": ['est-indien', 'est-indienne'], "Queen's Indian": ['ouest-indien', 'ouest-indienne'], "Anti-Queen's Indian": ['anti-ouest-indien', 'anti-ouest-indienne'], "Beginner's": ['du débutant', 'du débutant'],
  'Bishop Attack': ["d'attaque du fou", "d'attaque du fou"], Semi: ['semi', 'semi'], Flexible: ['flexible', 'flexible'], Quiet: ['calme', 'calme'], Main: ['principal', 'principale'], Pin: ['du clouage', 'du clouage'], Traditional: ['traditionnel', 'traditionnelle'], Gothic: ['gothique', 'gothique'], Elephant: ["de l'éléphant", "de l'éléphant"], 'Snake': ['du serpent', 'du serpent'],
};

const TETES = { // mot anglais final -> [mot français, genre]
  Variation: ['variante', 1], Variations: ['variantes', 1], Attack: ['attaque', 1], Counterattack: ['contre-attaque', 1], Defense: ['défense', 1], Gambit: ['gambit', 0], Countergambit: ['contre-gambit', 0], System: ['système', 0], Line: ['ligne', 1],
  Opening: ['ouverture', 1], Formation: ['formation', 1], Trap: ['piège', 0], Sacrifice: ['sacrifice', 0], Bind: ['étau', 0], Game: ['partie', 1], Invitation: ['invitation', 1], Transfer: ['transfert', 0], Setup: ['dispositif', 0],
};

const ENTIERS = {
  'Main Line': 'ligne principale', 'Giuoco Piano': 'Giuoco Piano', 'Giuoco Pianissimo': 'Giuoco Pianissimo', 'Fried Liver Attack': 'attaque Fegatello (foie frit)', 'Two Knights Defense': 'défense des deux cavaliers', 'Evans Gambit': 'gambit Evans',
  'Closed': 'fermée', 'Open': 'ouverte', 'Accepted': 'accepté', 'Declined': 'refusé', 'Reversed Sicilian': 'sicilienne inversée', 'Dragon Variation': 'variante du dragon', 'Accelerated Dragon': 'dragon accéléré', 'Hyperaccelerated Dragon': 'dragon hyperaccéléré',
  "King's English Variation": 'anglaise avec ...e5', 'Anglo-Indian Defense': 'défense anglo-indienne', 'Classical': 'classique', 'Alapin Variation': 'variante Alapin (c3)', 'Smith-Morra Gambit': 'gambit Smith-Morra', 'Four Knights': 'quatre cavaliers', 'Other Variations': 'autres variantes', "Bishop's Attack": 'attaque du fou',
  'Marshall Attack': 'attaque Marshall', 'Berlin Defense': 'défense berlinoise', 'Morphy Defense': 'défense Morphy (3...a6)', 'Closed Variation': 'variante fermée', 'Open Variation': 'variante ouverte', 'English Attack': 'attaque anglaise', 'Double Fianchetto': 'double fianchetto', 'Fool\'s Mate': 'mat du lion', "Scholar's Mate": 'mat du berger',
};

const coupsFr = (s) => s.replace(/\b([NBRQK])(?=[a-h]?[1-8]?x?[a-h][1-8])/g, (m) => ({ N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' })[m]);
const adj = (q, g) => {
  if (ADJ[q]) return ADJ[q][g];
  return q.split(' ').map((m) => ADJ[m]?.[g] ?? m).join(' ');
};

function morceau(p) {
  p = p.trim();
  if (ENTIERS[p]) return ENTIERS[p];
  if (p.startsWith('with ')) return 'avec ' + coupsFr(p.slice(5).replace(/\bLine\b/, '').trim());
  const mots = p.split(' ');
  if (mots.length > 1 && /^(Accepted|Declined|Deferred|Delayed|Reversed)$/.test(mots.at(-1)) && TETES[mots.at(-2)]) {
    return `${morceau(mots.slice(0, -1).join(' '))} ${ADJ[mots.at(-1)][TETES[mots.at(-2)][1]]}`;
  }
  const t = TETES[mots.at(-1)];
  if (!t) return coupsFr(ADJ[p] ? ADJ[p][1] : p);
  const q = mots.slice(0, -1).join(' ');
  if (!q) return t[0];
  // « Closed Gambit Variation » : on ne retourne que le dernier nom
  return coupsFr(`${t[0]} ${adj(q, t[1])}`);
}

export function traduire(nom) {
  const [tete, ...suite] = nom.split(': ');
  const [famille, ...apres] = tete.split(', ');
  let f = FAMILLES[famille];
  if (!f) {
    const m = famille.match(/^(.*) (Accepted|Declined)$/);
    if (m) f = (FAMILLES[m[1]] ?? maj(morceau(m[1]))) + (m[2] === 'Accepted' ? ' accepté' : ' refusé');
    else f = maj(morceau(famille.replace(/'s\b/, '')));
  }
  const reste = [...apres, ...suite.join(': ').split(', ')].filter(Boolean).map(morceau);
  return reste.length ? `${f} : ${reste.join(', ')}` : f;
}
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- fabrication ---------- */

const noms = [], index = new Map(), positions = {};
let lignes = 0;
for (const l of 'abcde') {
  for (const brut of readFileSync(new URL(`donnees/${l}.tsv`, ici), 'utf8').split('\n').slice(1)) {
    if (!brut.trim()) continue;
    const [eco, nom, pgn] = brut.split('\t');
    const c = new Chess();
    for (const san of pgn.replace(/\d+\.+/g, ' ').trim().split(/\s+/)) {
      c.move(san);
      const k = cle(c.fen());
      if (!(k in positions)) positions[k] = -1; // position de passage, sans nom propre
    }
    const id = `${eco}|${nom}`;
    if (!index.has(id)) { index.set(id, noms.length); noms.push([eco, traduire(nom), nom]); }
    positions[cle(c.fen())] = index.get(id);
    lignes++;
  }
}
// Regroupement par nom : bien plus compact qu'un dictionnaire clé -> numéro
const parNom = noms.map(() => []), passage = [];
for (const [k, i] of Object.entries(positions)) (i < 0 ? passage : parNom[i]).push(k);
const sortie = '[\n' + [JSON.stringify(['', '', '', passage.join(' ')]), ...noms.map((n, i) => JSON.stringify([...n, parNom[i].join(' ')]))].join(',\n') + '\n]\n';
if (process.argv[1].endsWith('ouvertures.mjs')) {
  writeFileSync(new URL('../src/js/ouvertures.json', ici), sortie);
  console.log(`${lignes} lignes, ${noms.length} noms, ${Object.keys(positions).length} positions, ${(sortie.length / 1024).toFixed(0)} Ko`);
}
