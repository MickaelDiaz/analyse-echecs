// Reconnaissance des ouvertures et idées de jeu.

// Empreinte courte d'une position (pièces, trait, roques, prise en passant), sans les compteurs.
export function cle(fen) {
  const s = fen.split(' ').slice(0, 4).join(' ');
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

let table = null;

export function installer(liste) {
  table = new Map();
  for (const [eco, fr, en, cles] of liste) {
    const o = eco ? { eco, fr, en } : null;
    for (const k of cles.split(' ')) if (k) table.set(k, o);
  }
}

export function charger() { installer(JSON.parse(document.getElementById('table-ouvertures').textContent)); }

export const estLivre = (fen) => !!table && table.has(cle(fen));
export const nomDe = (fen) => table?.get(cle(fen)) ?? null;

// Coups de théorie depuis une position : [{san, nom}]
export function coupsDeLivre(chess) {
  if (!table) return [];
  const res = [];
  for (const m of chess.moves({ verbose: true })) {
    const k = cle(m.after);
    if (table.has(k)) res.push({ san: m.san, uci: m.lan, nom: table.get(k) });
  }
  return res;
}

// Idées par famille (clé : nom anglais, le plus précis d'abord).
const IDEES = [
  ['Italian Game: Two Knights', "Les Noirs contre-attaquent tout de suite le pion e4 au lieu de développer le fou.", "Choisir : Cg5 pour viser f7 (très tactique), ou d3 pour une partie calme.", "Contre Cg5, répondre d5. Après exd5, préférer Ca5 à Cxd5, qui expose au sacrifice en f7."],
  ['Italian Game: Evans', "Un pion offert pour gagner du temps et occuper le centre.", "Jouer c3 puis d4, roquer vite et viser f7.", "Prendre le pion, puis ne pas hésiter à le rendre pour finir le développement."],
  ['Italian Game', "Développement rapide, avec un fou en c4 qui regarde f7, le point faible des Noirs.", "Roquer, jouer c3 et préparer d4, ou d3 pour une lutte plus lente.", "Développer Cf6 et Fc5, roquer, puis chercher la poussée d5 au bon moment."],
  ['Ruy Lopez: Berlin', "Les Noirs attaquent e4 tout de suite et visent une position très solide.", "Roquer puis d4, ou d3 pour garder les dames sur l'échiquier.", "Accepter la finale sans dames : la structure est saine et la paire de fous compense le roi au centre."],
  ['Ruy Lopez', "Le fou en b5 met la pression sur le cavalier qui défend e5.", "Roquer, Te1, c3 puis d4 pour construire un grand centre.", "Chasser le fou avec a6 et b5, roquer, puis contester le centre avec d6 ou d5."],
  ['Scotch Game', "Les Blancs ouvrent le centre dès le troisième coup.", "Profiter de l'espace et des lignes ouvertes pour développer vite.", "Attaquer le cavalier d4 et le pion e4 avec Cf6 ou Fc5."],
  ['Four Knights Game', "Développement symétrique et sain, peu de risques.", "Choisir entre Fb5 (calme) et d4 (plus ouvert).", "Copier avec prudence : casser la symétrie dès qu'un pion ou une pièce est vraiment attaqué."],
  ["Petrov's Defense", "Les Noirs contre-attaquent e4 au lieu de défendre e5.", "Après Cxe5, jouer d4 et occuper le centre.", "Jouer d6 avant de reprendre en e4 : prendre tout de suite perd du matériel après De2."],
  ['Philidor Defense', "Défense solide mais un peu passive du pion e5.", "Jouer d4 vite pour prendre l'espace.", "Tenir e5 avec Cd7, développer Fe7 et roquer avant toute action."],
  ["King's Gambit", "Un pion offert dès le deuxième coup pour ouvrir la colonne f vers le roi noir.", "Développer Cf3 et Fc4, roquer vite et attaquer sur la colonne f.", "Prendre le pion, puis frapper au centre avec d5 plutôt que de s'accrocher au pion."],
  ['Vienna', "Comme un gambit roi mieux préparé : le cavalier soutient e4 avant la poussée f4.", "Jouer f4 ou Fc4 selon la réponse noire.", "Cf6 puis d5 contre f4 donne un jeu équilibré."],
  ["Bishop's Opening", "Le fou vise f7 avant même de sortir le cavalier.", "Souvent d3 puis Cf3, ce qui rejoint une italienne calme.", "Cf6 attaque e4 et gagne du temps."],
  ['Center Game', "Les Blancs ouvrent le centre mais sortent la dame tôt.", "Développer vite et souvent roquer côté dame.", "Attaquer la dame avec Cc6, ce qui gagne un temps de développement."],
  ['Danish Gambit', "Deux pions sacrifiés pour deux fous braqués sur le roi noir.", "Développer sans perdre de temps et attaquer f7.", "Prendre, puis rendre un pion avec d5 pour casser l'attaque."],
  ['Scandinavian Defense', "Les Noirs attaquent e4 immédiatement, au prix d'une dame sortie tôt.", "Prendre en d5, puis gagner un temps avec Cc3 sur la dame.", "Placer la dame en a5 ou d6, puis c6 pour lui garder une retraite."],
  ['Sicilian Defense: Najdorf', "La plus riche des siciliennes : a6 contrôle b5 et prépare b5.", "Choisir un plan clair : Fe3 et f3 avec grand roque, ou Fg5.", "Préparer e5 ou e6, puis jouer sur la colonne c et avec b5."],
  ['Sicilian Defense: Dragon', "Le fou noir en g7 domine la grande diagonale.", "Attaque yougoslave : Fe3, f3, Dd2, grand roque, puis h4 et h5.", "Contre-attaquer sur la colonne c, souvent par un sacrifice de tour en c3."],
  ['Sicilian Defense: Alapin', "Les Blancs préparent d4 avec c3 pour avoir deux pions au centre.", "Jouer d4 et reprendre avec le pion c.", "Répondre tout de suite d5 ou Cf6 : c3 est occupé, la dame noire n'est pas gênée par un cavalier."],
  ['Sicilian Defense: Smith-Morra', "Un pion offert pour des colonnes ouvertes et du développement.", "Cc3, Cf3, Fc4, tours en c1 et d1.", "Accepter, jouer e6, d6, a6 et ne pas laisser passer e5."],
  ['Sicilian Defense', "Les Noirs échangent leur pion c contre le pion d des Blancs et jouent sur la colonne c.", "Ouvrir avec d4, développer vite et attaquer le roi.", "Se développer sans retard, puis jouer sur l'aile dame et préparer d5."],
  ['French Defense: Advance', "Le centre est bloqué : les Blancs ont l'espace, les Noirs des cibles.", "Tenir d4 avec c3 et Cf3, jouer à l'aile roi.", "Attaquer la base de la chaîne : c5, Cc6, Db6 sur d4."],
  ['French Defense', "Très solide, mais le fou c8 reste souvent enfermé derrière e6.", "Garder l'espace et jouer à l'aile roi.", "Frapper le centre avec c5 (et parfois f6), et trouver une sortie au fou c8."],
  ['Caro-Kann Defense', "Solide comme la française, mais le fou c8 peut sortir.", "Prendre l'espace avec e5, ou développer simplement après exd5.", "Sortir le fou en f5 ou g4 avant de jouer e6."],
  ['Pirc Defense', "Les Noirs laissent le centre aux Blancs pour l'attaquer ensuite.", "Occuper le centre et développer sans se presser d'attaquer.", "Fg7, roque, puis casser avec e5 ou c5."],
  ['Modern Defense', "Le fou va en g7 et les Noirs attendent avant de s'attaquer au centre.", "Occuper le centre avec d4 et e4, développer simplement.", "Ne pas attendre trop longtemps : c5, e5 ou d5 selon le placement blanc."],
  ['Alekhine Defense', "Le cavalier provoque l'avance des pions blancs pour les attaquer ensuite.", "Avancer sans excès : e5 et d4 suffisent.", "Attaquer le centre avec d6, puis Fg4 ou g6."],
  ["Queen's Gambit Accepted", "Les Noirs prennent c4 mais ne cherchent pas à garder le pion.", "Récupérer c4 avec e3 et Fxc4, puis pousser e4.", "Jouer Cf6, e6, c5 pour libérer le jeu. Défendre le pion c4 à tout prix coûte cher."],
  ["Queen's Gambit Declined", "Les Noirs tiennent d5 avec e6 : solide, le fou c8 est le problème à résoudre.", "Développer Cc3, Fg5 ou Ff4, puis mettre la pression sur la colonne c.", "Roquer, puis se libérer avec c5 ou dxc4."],
  ["Queen's Gambit", "Les Blancs proposent le pion c pour détourner le pion d5 du centre.", "Si les Noirs prennent, e3 ou e4 récupère le pion avec un bon centre.", "Tenir d5 avec e6 ou c6, ou prendre en c4 sans s'y accrocher."],
  ['Semi-Slav Defense', "Pions en c6 et e6 : une muraille qui peut exploser au centre.", "Choisir entre e3 (solide) et Fg5 (très tranchant).", "Prendre en c4 au bon moment, puis b5 et c5."],
  ['Slav Defense', "d5 est soutenu par c6, et le fou c8 garde sa diagonale.", "Cf3, Cc3, puis e3 ou a4 pour récupérer c4.", "Sortir le fou en f5 ou g4 avant e6."],
  ['Tarrasch Defense', "Les Noirs acceptent un pion d5 isolé contre une activité maximale.", "Bloquer puis attaquer le pion isolé.", "Jouer actif : pièces au centre et colonnes ouvertes, éviter les échanges."],
  ['Catalan Opening', "Gambit dame avec un fou en g2 qui presse la grande diagonale.", "Roquer, récupérer c4, puis presser l'aile dame.", "Roquer, puis libérer le jeu avec c5 ou prendre en c4."],
  ['London System', "Un dispositif presque automatique : d4, Ff4, e3, c3, Cf3, Fd3.", "Placer un cavalier en e5 et attaquer l'aile roi.", "Attaquer vite d4 et b2 avec c5 et Db6."],
  ['Colle System', "d4, e3, Fd3, puis la poussée e4 pour ouvrir le jeu.", "Préparer e4 avec Cbd2 et la dame ou la tour.", "Sortir le fou c8 avant e6, ou casser avec c5."],
  ['Nimzo-Indian Defense', "Le fou en b4 cloue le cavalier c3 et empêche e4.", "Obtenir la paire de fous sans abîmer sa structure (Dc2 ou e3).", "Doubler les pions c, puis bloquer la position et jouer contre eux."],
  ["Queen's Indian Defense", "Le fou en b7 contrôle e4 à distance.", "g3 et Fg2 pour contester la grande diagonale.", "Tenir e4, puis jouer d5 ou c5."],
  ['Bogo-Indian Defense', "Un échec en b4 pour simplifier et développer vite.", "Interposer Fd2 ou Cbd2 et garder l'espace.", "Échanger les fous de cases noires, puis d6 et e5."],
  ["King's Indian Defense", "Les Noirs laissent le centre, puis attaquent le roi blanc.", "Jouer à l'aile dame avec c5 et b4.", "Fixer le centre avec e5, puis f5 et l'assaut à l'aile roi."],
  ["King's Indian Attack", "Le même dispositif que l'est-indienne, avec les Blancs et un temps de plus.", "Cf3, g3, Fg2, roque, d3, Cbd2, puis e4 et e5.", "Prendre l'espace au centre et jouer à l'aile dame."],
  ['Grünfeld Defense', "Les Noirs laissent un grand centre blanc et le bombardent.", "Tenir le centre et le faire avancer au bon moment.", "Pression sur d4 : c5, Cc6, Fg7 et la dame."],
  ['Benoni Defense', "Centre asymétrique : majorité blanche au centre, noire à l'aile dame.", "Préparer la poussée e5.", "Pousser b5 et utiliser le fou g7."],
  ['Benko Gambit', "Un pion contre une pression durable sur les colonnes a et b.", "Finir le développement, rendre le pion si besoin.", "Tours en a8 et b8, fou en g7, viser a2 et b2."],
  ['Dutch Defense', "f5 contrôle e4 et annonce une attaque à l'aile roi.", "g3 et Fg2, puis préparer e4.", "Surveiller la diagonale e8-h5 : f5 affaiblit le roi."],
  ['Englund Gambit', "Un gambit piège, douteux si les Blancs connaissent la suite.", "Prendre en e5, développer Cf3 et surveiller b2 et b4.", "Dame en e7 puis b4 pour viser b2 : sans erreur blanche, il manque un pion."],
  ['Trompowsky Attack', "Le fou attaque tout de suite le cavalier f6.", "Prendre en f6 pour doubler les pions, ou garder le fou.", "Ce4 attaque le fou, ou e6 pour rester simple."],
  ['English Opening', "Contrôle de d5 par le côté.", "g3, Fg2, Cc3, puis expansion à l'aile dame.", "e5 donne une sicilienne inversée, c5 une partie symétrique."],
  ['Réti Opening', "Les Blancs attaquent d5 par le côté au lieu d'occuper le centre.", "c4, g3, Fg2, puis pression sur d5.", "Tenir d5 avec c6 ou e6, ou avancer d4."],
  ['Zukertort Opening', "Un coup d'attente souple qui peut rejoindre beaucoup d'ouvertures.", "Choisir ensuite d4, c4 ou g3.", "d5 ou Cf6 et un développement naturel."],
  ['Bird Opening', "Une hollandaise avec un temps de plus.", "Contrôler e5, jouer Cf3, e3, puis attaquer à l'aile roi.", "d5 et g6 sont solides ; e5 propose un gambit."],
  ['Polish Opening', "b4 prend l'espace à l'aile dame.", "Fb2 sur la grande diagonale.", "Attaquer b4 ou occuper le centre avec e5 et d5."],
  ['Nimzo-Larsen Attack', "Le fou en b2 vise e5 et g7.", "Presser e5 avec Fb2, e3, Fb5.", "Occuper le centre avec e5 et d5, bien le soutenir."],
  ['Grob', "g4 affaiblit l'aile roi sans rien obtenir de clair.", "Miser sur la surprise avec Fg2.", "Occuper le centre avec d5 et attaquer g4."],
  ["Queen's Pawn Game", "Début au pion dame sans c4 immédiat.", "Développer, puis choisir entre c4, Ff4 et e3.", "Occuper le centre et jouer c5."],
  ["King's Pawn Game", "Début au pion roi, positions ouvertes.", "Cf3 attaque e5 et développe.", "Défendre e5 en développant, le plus souvent avec Cc6."],
  ['Indian Defense', "Les Noirs contrôlent e4 avec le cavalier avant de choisir leur structure.", "c4 et Cc3 pour préparer e4.", "Choisir entre e6, g6 et c5 selon la structure voulue."],
];

export function ideesDe(nomAnglais) {
  const i = nomAnglais && IDEES.find(([k]) => nomAnglais.startsWith(k));
  return i ? { idee: i[1], blancs: i[2], noirs: i[3] } : null;
}
