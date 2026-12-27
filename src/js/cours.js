// Cours : ouvertures (lignes commentées, en PGN), finales à jouer contre le moteur, thèmes tactiques, parties célèbres.
// Les commentaires suivent le coup qu'ils expliquent. tests/cours.mjs vérifie chaque ligne avec Stockfish.

export const OUVERTURES = [
  { id: 'dame-h5', nom: 'Contre la dame en h5', cote: 'b', debut: true, quoi: "Le mat du berger et ses cousins : comment en profiter au lieu de le subir.", lignes: [
    { nom: 'Dame en h5 au deuxième coup', pgn: `1. e4 e5 2. Qh5 {La dame attaque le pion e5 et regarde f7. Rien ne menace encore mat.} Nc6 {Défends e5 en développant. Pas 2...g6 : la dame prend e5 avec échec, puis la tour h8. Pas 2...Ch6 non plus : e5 tombe avec échec.} 3. Bc4 {Cette fois, Dxf7 mat est une vraie menace.} g6 {Maintenant g6 est bon, puisque e5 est défendu. La dame doit partir.} 4. Qf3 {La dame vise encore f7, par la colonne f.} Nf6 {Le cavalier bouche la colonne et se développe.} 5. Ne2 Bg7 {Le fou prend la grande diagonale et prépare le roque.} 6. d3 d6 {Ouvre la route au fou c8.} 7. O-O O-O {Tu as développé trois pièces, et la dame blanche a joué deux fois pour rien.}` },
    { nom: 'Si la dame insiste en b3', pgn: `1. e4 e5 2. Qh5 Nc6 3. Bc4 g6 4. Qf3 Nf6 5. Qb3 {Dame et fou visent f7 ensemble.} Nd4 {Contre-attaque : le cavalier attaque la dame et la case c2.} 6. Bxf7+ Ke7 {Le roi est au centre, mais les Blancs ont deux pièces attaquées.} 7. Qc4 b5 {La dame est chassée une fois de trop : elle ne peut plus garder à la fois c2 et le fou f7.}` },
    { nom: 'Le fou sort avant la dame', pgn: `1. e4 e5 2. Bc4 {Le fou d'abord. La menace de mat viendra avec la dame.} Nf6 {Le plus simple : le cavalier garde h5, la dame ne viendra pas.} 3. d3 Nc6 {Développe et soutient e5.} 4. Nf3 Bc5 {Ton fou vise f2, le point faible symétrique.} 5. O-O d6 {Solide : e5 est tenu et le fou c8 peut sortir.} 6. c3 O-O {Ton roi est à l'abri.}` },
  ] },
  { id: 'italienne', nom: 'Partie italienne', cote: 'w', debut: true, quoi: "Idéale pour débuter : des pièces vers le centre, un roque rapide, la case f7 en vue.", lignes: [
    { nom: 'Le plan calme', pgn: `1. e4 {Prends le centre et ouvre la route du fou et de la dame.} e5 2. Nf3 {Développe et attaque déjà le pion e5.} Nc6 3. Bc4 {Le fou vise f7, que seul le roi noir défend.} Bc5 4. c3 {Prépare d4, et donne une case de repli au fou.} Nf6 5. d3 {Défend e4. La poussée d4 viendra plus tard.} d6 6. O-O {Le roi se met à l'abri : c'est la priorité avant toute attaque.} O-O 7. Re1 {La tour soutient e4.} a6 8. Bb3 {Le fou recule avant d'être attaqué par b5 ou Ca5.} Ba7 9. h3 {Empêche une pièce noire de venir en g4 clouer ton cavalier.} h6 10. Nbd2 {La dernière pièce légère part vers f1, puis g3, près du roi noir.}` },
    { nom: 'Le piège 3...Cd4', pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 {Un appât. Si tu prends e5, la dame noire arrive en g5 et attaque le cavalier et g2.} 4. Nxd4 {Échange simplement le cavalier : le piège disparaît.} exd4 5. O-O {Ton fou est dehors, ton roi à l'abri. Les Noirs n'ont encore rien développé.} d6 6. c3 {Attaque le pion d4, avancé et difficile à soutenir.}` },
    { nom: 'Punir 2...f6', pgn: `1. e4 e5 2. Nf3 f6 {Défendre e5 avec ce pion affaiblit le roi.} 3. Nxe5 {Le sacrifice est juste : la diagonale h5-e8 est ouverte.} fxe5 4. Qh5+ {Si 4...g6, la dame prend e5 avec échec, puis la tour h8.} Ke7 5. Qxe5+ {Un deuxième pion, et le roi court.} Kf7 6. Bc4+ {Développe avec échec.} d5 7. Bxd5+ {Un troisième pion pour le cavalier, et le roi doit sortir.} Kg6 8. h4 {Menace h5+ et ouvre la route à la tour.}` },
  ] },
  { id: 'reponse-cf3', nom: 'Défendre e5 avec Cc6', cote: 'b', debut: true, quoi: "Après 1.e4 e5 2.Cf3, la réponse simple : défendre le pion en développant une pièce.", lignes: [
    { nom: "Contre l'italienne", pgn: `1. e4 e5 {Prends ta part du centre.} 2. Nf3 Nc6 {Défend e5 et développe. 2...Fd6 bloquerait ton pion d, 2...f6 affaiblirait ton roi.} 3. Bc4 Bc5 {Ton fou vise f2.} 4. c3 Nf6 {Attaque e4 : les Blancs doivent s'en occuper.} 5. d3 d6 {Tient e5 et ouvre le fou c8.} 6. O-O O-O {Le roi à l'abri, comme dans presque toutes tes parties.} 7. Re1 a6 {Donne une case de repli au fou en a7.} 8. Bb3 Ba7 {Le fou reste sur sa belle diagonale.} 9. h3 h6 {Interdit la case g5 aux pièces blanches.}` },
    { nom: "Contre l'espagnole", pgn: `1. e4 e5 2. Nf3 Nc6 3. Bb5 {Le fou presse le cavalier qui défend e5.} a6 {Demande au fou ce qu'il veut.} 4. Ba4 Nf6 {Attaque e4.} 5. O-O Be7 {Prépare le roque avant tout.} 6. Re1 b5 {Le fou menaçait de prendre c6, puis Cxe5. On le chasse.} 7. Bb3 d6 {Tient e5.} 8. c3 O-O {Le développement est sain, la partie commence.}` },
    { nom: "Contre l'écossaise", pgn: `1. e4 e5 2. Nf3 Nc6 3. d4 {Les Blancs ouvrent le centre tout de suite.} exd4 {Prends, sinon e5 tombe.} 4. Nxd4 Nf6 {Attaque e4 en développant.} 5. Nc3 Bb4 {Cloue le cavalier qui défend e4.} 6. Nxc6 bxc6 {Reprends vers le centre, avec le pion b.} 7. Bd3 d5 {Ta part du centre.} 8. exd5 cxd5 9. O-O O-O {Tes pièces sont actives, la position est égale.}` },
    { nom: 'Contre 4.Cg5', pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 {Cavalier et fou attaquent f7 à deux.} d5 {Le seul bon coup : il coupe la diagonale du fou.} 5. exd5 Na5 {Attaque le fou. Reprendre par 5...Cxd5 est risqué : les Blancs sacrifient en f7.} 6. Bb5+ c6 {Donne un pion pour gagner du temps.} 7. dxc6 bxc6 8. Be2 h6 {Chasse le cavalier.} 9. Nf3 e4 {Encore un temps gagné. Tu as un pion de moins, mais l'initiative.}` },
  ] },
  { id: 'noirs-d4', nom: 'Répondre à 1.d4', cote: 'b', debut: true, quoi: "Un seul dispositif contre tout : d5, Cf6, e6, Fe7 et le roque.", lignes: [
    { nom: 'Contre le gambit dame', pgn: `1. d4 d5 {Occupe le centre à ton tour.} 2. c4 {Les Blancs proposent un pion pour dévier d5.} e6 {Tiens d5. Le pion c4 se reprend toujours, inutile de s'y accrocher.} 3. Nc3 Nf6 {Développe et soutient d5.} 4. Bg5 Be7 {Sors du clouage tout de suite.} 5. e3 O-O {Le roi à l'abri au cinquième coup.} 6. Nf3 h6 {Demande au fou de choisir.} 7. Bh4 b6 {Prépare une sortie au fou c8, le problème de cette ouverture.} 8. Bd3 Bb7 {Problème réglé : dès que d5 s'échangera, le fou visera e4.}` },
    { nom: "Le piège de l'éléphant", pgn: `1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 {Semble oublier d5. C'est voulu.} 5. cxd5 exd5 6. Nxd5 {Les Blancs croient que le cavalier f6 est cloué.} Nxd5 {Tu prends quand même et tu laisses la dame.} 7. Bxd8 Bb4+ {Voilà l'idée : un seul coup légal, la dame doit s'interposer.} 8. Qd2 Bxd2+ {Tu récupères la dame.} 9. Kxd2 Kxd8 {Compte : tu as une pièce de plus.}` },
    { nom: 'Contre le système de Londres', pgn: `1. d4 d5 2. Bf4 Nf6 {Développement naturel.} 3. e3 c5 {Attaque d4 tout de suite.} 4. c3 Nc6 {Remets de la pression sur d4.} 5. Nd2 e6 {Ouvre le fou f8.} 6. Ngf3 Bd6 {Propose l'échange du bon fou blanc.} 7. Bg3 O-O {À l'abri.} 8. Bd3 b6 {Le fou c8 ira en b7.}` },
  ] },
  { id: 'petrov', nom: 'Contre 2...Cf6', cote: 'w', debut: true, quoi: "La défense russe : prendre e5, reculer, développer. Et un piège si les Noirs sont pressés.", lignes: [
    { nom: 'Le piège de la dame en e2', pgn: `1. e4 e5 2. Nf3 Nf6 {Les Noirs attaquent e4 au lieu de défendre e5.} 3. Nxe5 {Prends : personne ne défend ce pion.} Nxe4 {Erreur fréquente : reprendre tout de suite.} 4. Qe2 {Attaque le cavalier, et la colonne e mène au roi noir.} Nf6 {Le cavalier fuit et ouvre la colonne.} 5. Nc6+ {Échec à la découverte : la dame donne échec, le cavalier attaque la dame d8. Elle est perdue.}` },
    { nom: 'La suite correcte', pgn: `1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 {Le bon ordre : chasser le cavalier d'abord.} 4. Nf3 {Recule simplement.} Nxe4 5. d4 {Prends le centre et ouvre le fou c1.} d5 6. Bd3 {Développe et vise le cavalier e4.} Be7 7. O-O {Le roi à l'abri avant d'ouvrir le jeu.} O-O 8. c4 {Attaque d5, le seul soutien du cavalier.}` },
  ] },
  { id: 'philidor', nom: 'Contre 2...d6', cote: 'w', quoi: "La Philidor : prends l'espace avec d4. Avec en prime le mat de Légal.", lignes: [
    { nom: "Prendre l'espace", pgn: `1. e4 e5 2. Nf3 d6 {Solide, mais le fou f8 est enfermé.} 3. d4 {Ouvre le centre pendant que les Noirs sont à l'étroit.} exd4 4. Nxd4 {Ton cavalier domine le centre.} Nf6 5. Nc3 {Défend e4.} Be7 6. Be2 {Prépare le roque.} O-O 7. O-O {Tu as plus d'espace, développe tranquillement le fou c1.}` },
    { nom: 'Le mat de Légal', pgn: `1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 {Cloue ton cavalier sur la dame.} 4. Nc3 {Une troisième pièce prête à attaquer.} g6 {Un coup lent, qui ne protège rien.} 5. Nxe5 {Le cavalier « cloué » bouge quand même. Si 5...dxe5, tu prends le fou g4 et tu gagnes un pion.} Bxd1 {Les Noirs prennent la dame.} 6. Bxf7+ {Le roi n'a qu'une case.} Ke7 7. Nd5# {Mat : trois pièces légères contre un roi entouré des siens.}` },
  ] },
  { id: 'deux-cavaliers', nom: 'Deux cavaliers, 4.Cg5', cote: 'w', quoi: "L'attaque directe sur f7. Tactique, amusante, et souvent mal défendue.", lignes: [
    { nom: 'Le sacrifice en f7', pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 {Deux attaquants sur f7, un seul défenseur.} d5 5. exd5 {Rouvre la diagonale du fou.} Nxd5 {Naturel, mais dangereux.} 6. Nxf7 {Le roi est obligé de prendre et de sortir.} Kxf7 7. Qf3+ {Échec, et une deuxième attaque sur d5.} Ke6 {Le seul coup qui garde la pièce, avec un roi au centre de l'échiquier.} 8. Nc3 {Troisième attaquant sur d5, qui est cloué.} Ne7 9. d4 {Ouvre le centre contre le roi. Ne cherche pas de mat immédiat, amène tes pièces.}` },
    { nom: 'La défense correcte', pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 {Les Noirs évitent le sacrifice.} 6. Bb5+ {Garde le pion de plus.} c6 7. dxc6 bxc6 8. Be2 {Recul simple.} h6 9. Nf3 {Le cavalier rentre.} e4 10. Ne5 {Au centre, bien placé. Tu as un pion de plus, les Noirs ont de l'activité.}` },
  ] },
  { id: 'e4-autres', nom: 'Si les Noirs ne jouent pas e5', cote: 'w', quoi: "Une ligne simple contre chaque défense : tu n'as besoin que de six ou sept coups.", lignes: [
    { nom: 'Sicilienne, 1...c5', pgn: `1. e4 c5 {Les Noirs luttent pour d4 avec un pion de côté.} 2. Nf3 {Prépare d4.} d6 3. d4 {Ouvre le jeu : tu seras mieux développé.} cxd4 4. Nxd4 Nf6 5. Nc3 {Défend e4.} a6 6. Be2 {Simple et solide, le roque suit.} e5 7. Nb3 {Le cavalier recule. La case d5 des Noirs, elle, reste faible.} Be7 8. O-O {Ton roi est à l'abri, le fou c1 sortira ensuite.}` },
    { nom: 'Française, 1...e6', pgn: `1. e4 e6 2. d4 {Deux pions au centre, puisqu'on te les laisse.} d5 3. exd5 {L'échange : plus de chaîne de pions à comprendre.} exd5 4. Nf3 Nf6 5. Bd3 {Vise h7.} Bd6 6. O-O O-O 7. Bg5 {Cloue le cavalier f6 sur la dame.}` },
    { nom: 'Caro-Kann, 1...c6', pgn: `1. e4 c6 2. d4 d5 3. exd5 {Encore l'échange.} cxd5 4. Bd3 {Empêche le fou c8 de sortir en f5.} Nc6 5. c3 {Protège d4.} Nf6 6. Bf4 {Le fou trouve une diagonale active et contrôle e5.}` },
    { nom: 'Scandinave, 1...d5', pgn: `1. e4 d5 2. exd5 {Prends.} Qxd5 {La dame sort tôt.} 3. Nc3 {Développe en l'attaquant : un temps gagné.} Qa5 4. d4 {Le centre est à toi.} Nf6 5. Nf3 c6 6. Bc4 {Le fou vise f7.} Bf5 7. Bd2 {Prépare une découverte : si le cavalier c3 bouge, le fou attaque la dame.}` },
    { nom: 'Alekhine, 1...Cf6', pgn: `1. e4 Nf6 {Provoque ton pion.} 2. e5 {Avance : le cavalier doit bouger encore.} Nd5 3. d4 {Le centre.} d6 4. Nf3 {Soutiens e5 et arrête-toi là, trop de pions avancés deviennent des cibles.} Bg4 5. Be2 {Sors du clouage et prépare le roque.}` },
  ] },
  { id: 'londres', nom: 'Système de Londres et gambit Englund', cote: 'w', quoi: "Si tu ouvres avec 1.d4 : un dispositif facile, et la réponse à 1...e5.", lignes: [
    { nom: 'Le dispositif', pgn: `1. d4 d5 2. Bf4 {Sors le fou avant de jouer e3, sinon il reste enfermé.} Nf6 3. e3 {Soutient d4.} c5 4. c3 {Si les Noirs prennent d4, tu reprends avec un pion.} Nc6 5. Nd2 {Contrôle e4. L'autre cavalier ira en f3.} e6 6. Ngf3 Bd6 7. Bg3 {Laisse les Noirs échanger : la colonne h s'ouvrirait pour ta tour.} O-O 8. Bd3 {Vise h7.}` },
    { nom: 'Contre 1...e5', pgn: `1. d4 e5 {Le gambit Englund : un pion offert, avec un piège derrière.} 2. dxe5 {Prends, il n'y a rien à craindre.} Nc6 3. Nf3 {Défend e5 en développant.} Qe7 {Attaque e5 une deuxième fois, et lorgne b4.} 4. Nc3 {Développe plutôt que de t'accrocher au pion.} Nxe5 5. Nxe5 Qxe5 6. e4 {Matériel égal, mais tu as le centre et de l'avance de développement.}` },
    { nom: "Le piège de l'Englund", pgn: `1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 {Jouable aussi, si tu connais la suite.} Qb4+ {Attaque ton roi, ton fou et b2.} 5. Bd2 {Pare tout sauf b2.} Qxb2 6. Nc3 {Surtout pas 6.Fc3, à cause de 6...Fb4. Avec le cavalier, la dame noire est en danger.}` },
  ] },
  { id: 'gambit-dame', nom: 'Gambit dame', cote: 'w', quoi: "Le grand classique avec 1.d4 : proposer c4 pour gagner le centre.", lignes: [
    { nom: 'Refusé', pgn: `1. d4 d5 2. c4 {Attaque d5 avec un pion de côté.} e6 3. Nc3 {Remets de la pression sur d5.} Nf6 4. Bg5 {Cloue le défenseur de d5.} Be7 5. e3 {Ouvre le fou f1.} O-O 6. Nf3 Nbd7 7. Rc1 {La colonne c va s'ouvrir.} c6 8. Bd3 {Développement terminé, il reste à roquer.}` },
    { nom: "Accepté, et le pion qu'on ne garde pas", pgn: `1. d4 d5 2. c4 dxc4 {Les Noirs prennent.} 3. e3 {Ouvre le fou : c4 est attaqué.} b5 {Vouloir garder le pion est une erreur.} 4. a4 {Attaque la chaîne à sa base.} c6 5. axb5 cxb5 6. Qf3 {La tour a8 est attaquée sur la diagonale, et rien ne la défend. Les Noirs perdent une pièce.}` },
  ] },
  { id: 'gambit-roi', nom: 'Contre le gambit roi', cote: 'b', quoi: "2.f4 : accepte le pion, puis rends-le avec d5 pour te développer.", lignes: [
    { nom: 'La réponse simple', pgn: `1. e4 e5 2. f4 {Les Blancs offrent un pion pour ouvrir la colonne f.} exf4 {Accepte. 2...f6 affaiblirait ton roi.} 3. Nf3 {Empêche l'échec de ta dame en h4.} d5 {Frappe au centre au lieu de garder le pion à tout prix. Évite 3...g5 tant que tu ne connais pas la suite.} 4. exd5 Nf6 {Développe, d5 sera repris.} 5. Bc4 Nxd5 {Le cavalier protège f4.} 6. O-O Be7 {Prépare le roque. Tes pièces sortent toutes facilement.}` },
  ] },
  { id: 'espagnole', nom: 'Partie espagnole', cote: 'w', quoi: "Un grand classique des champions. À regarder quand l'italienne est acquise.", lignes: [
    { nom: 'La variante fermée', pgn: `1. e4 e5 2. Nf3 Nc6 3. Bb5 {Presse le défenseur de e5.} a6 4. Ba4 {Garde la pression.} Nf6 5. O-O {Le pion e4 n'est pas vraiment en danger : Te1 le récupère.} Be7 6. Re1 {Défend e4.} b5 7. Bb3 {Le fou retrouve la diagonale de f7.} d6 8. c3 {Prépare d4, et une retraite en c2.} O-O 9. h3 {Empêche le clouage en g4 avant de jouer d4.}` },
  ] },
  { id: 'ecossaise', nom: 'Partie écossaise', cote: 'w', quoi: "Ouvrir le centre au troisième coup, pour un jeu direct.", lignes: [
    { nom: 'Contre 4...Fc5', pgn: `1. e4 e5 2. Nf3 Nc6 3. d4 {Ouvre tout de suite.} exd4 4. Nxd4 {Cavalier au centre.} Bc5 5. Be3 {Défend d4 et prépare une menace cachée.} Qf6 6. c3 {Soutient d4 solidement.} Nge7 7. Bc4 {Développe vers f7.} O-O 8. O-O {Position active et saine.}` },
    { nom: 'Contre 4...Cf6', pgn: `1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 {Échange avant de pousser.} bxc6 6. e5 {Chasse le cavalier.} Qe7 7. Qe2 {Défend e5.} Nd5 8. c4 {Chasse-le encore, tu gagnes de l'espace.}` },
  ] },
  { id: 'sicilienne', nom: 'Défense sicilienne', cote: 'b', quoi: "Pour jouer à déséquilibrer dès le premier coup. Demande de la tactique.", lignes: [
    { nom: 'Le dragon', pgn: `1. e4 c5 {Contrôle d4 sans copier les Blancs.} 2. Nf3 d6 {Prépare Cf6.} 3. d4 cxd4 {Échange un pion de côté contre un pion central.} 4. Nxd4 Nf6 {Attaque e4.} 5. Nc3 g6 {Le fou ira en g7, sur la grande diagonale.} 6. Be3 Bg7 7. f3 O-O {Roque avant l'attaque blanche.} 8. Qd2 Nc6 {Presse d4.}` },
  ] },
  { id: 'francaise', nom: 'Défense française', cote: 'b', quoi: "Très solide, avec un plan clair : attaquer d4.", lignes: [
    { nom: "Contre l'avance", pgn: `1. e4 e6 {Prépare d5.} 2. d4 d5 {Attaque e4.} 3. e5 {Les Blancs bloquent le centre.} c5 {Attaque la base de la chaîne, en d4.} 4. c3 Nc6 {Une deuxième pièce contre d4.} 5. Nf3 Qb6 {Une troisième, et b2 est visé aussi.} 6. Be2 cxd4 {Ouvre la colonne c.} 7. cxd4 Nge7 {Va en f5, pour attaquer d4 une fois de plus.}` },
    { nom: "Contre l'échange", pgn: `1. e4 e6 2. d4 d5 3. exd5 exd5 {Ton fou c8 est libre, le gros souci de la française disparaît.} 4. Nf3 Nf6 {Développe.} 5. Bd3 Bd6 {Symétrique et sain.} 6. O-O O-O {Roque.} 7. Bg5 Bg4 {Cloue à ton tour.}` },
  ] },
  { id: 'caro-kann', nom: 'Défense Caro-Kann', cote: 'b', quoi: "La solidité de la française, avec le fou c8 dehors.", lignes: [
    { nom: 'Classique', pgn: `1. e4 c6 {Prépare d5, sans enfermer le fou c8.} 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 {Développe en attaquant le cavalier.} 5. Ng3 Bg6 {Reste sur la bonne diagonale.} 6. h4 h6 {Une case de fuite : h5 menaçait d'enfermer le fou.} 7. Nf3 Nd7 {Contrôle e5.} 8. h5 Bh7 9. Bd3 Bxd3 {Échange, tu n'as plus de mauvaise pièce.} 10. Qxd3 e6 {Une muraille, et rien à reprocher à ta position.}` },
    { nom: "Contre l'avance", pgn: `1. e4 c6 2. d4 d5 3. e5 Bf5 {D'abord le fou, ensuite e6.} 4. Nf3 e6 {La structure est solide.} 5. Be2 c5 {Attaque d4, comme dans la française.} 6. Be3 Nd7 {Développe et défend c5.}` },
  ] },
];

// Finales jouées contre le moteur : il défend, tu dois mater.
export const FINALES = [
  { id: 'escalier', nom: 'Mater avec deux tours', quoi: "Le mat en escalier. À savoir les yeux fermés.", but: 'mat', max: 25,
    methode: ["Une tour coupe une rangée, l'autre donne échec sur la suivante. Le roi recule d'une marche à chaque fois.", "Si le roi s'approche d'une tour, déplace-la tout au bout de la même rangée, de l'autre côté.", "Ton roi n'a pas besoin de bouger."],
    fens: ['8/8/8/3k4/8/8/8/RR4K1 w - - 0 1', '8/8/4k3/8/8/8/1K6/R6R w - - 0 1', '4R3/8/8/2k5/8/8/6K1/R7 w - - 0 1'] },
  { id: 'dame', nom: 'Mater avec la dame', quoi: "Dame et roi contre roi : gagner sans tomber dans le pat.", but: 'mat', max: 30,
    methode: ["Place la dame à un saut de cavalier du roi adverse : il perd des cases sans jamais être en échec.", "Suis-le ainsi jusqu'au bord. Quand il n'a plus que deux cases dans le coin, arrête la dame.", "Amène ton roi, puis mate avec la dame juste devant le roi, soutenue par le tien.", "Le danger est le pat : avant chaque coup, vérifie qu'il reste au roi une case, ou qu'il est en échec."],
    fens: ['8/8/8/4k3/8/8/8/1Q2K3 w - - 0 1', '8/8/3k4/8/8/1K6/8/7Q w - - 0 1', '4k3/8/8/8/8/8/3K4/3Q4 w - - 0 1'] },
  { id: 'tour', nom: 'Mater avec une tour', quoi: "Tour et roi contre roi. Une seule tour de plus suffit à gagner, si tu connais la méthode.", but: 'mat', max: 50,
    methode: ["La tour coupe : elle enferme le roi dans un rectangle, puis tu rétrécis le rectangle.", "Ton roi doit travailler. Amène-le face au roi adverse, avec une case entre les deux.", "Quand les rois se font face, donne échec avec la tour : le roi doit reculer d'une rangée.", "S'il attaque la tour, éloigne-la sur la même ligne. Et au bord, vérifie le pat avant chaque coup."],
    fens: ['8/8/8/8/8/3k4/8/R3K3 w - - 0 1', '8/8/4k3/8/8/8/3K4/7R w - - 0 1', '1k6/7R/2K5/8/8/8/8/8 w - - 0 1'] },
  { id: 'pion', nom: 'Promouvoir un pion', quoi: "Roi et pion contre roi : le roi passe devant, le pion suit.", but: 'mat', max: 60,
    methode: ["Ton roi marche devant le pion, pas derrière.", "Prends l'opposition : les rois face à face, une case entre eux, et c'est à l'autre de jouer. Il doit s'écarter.", "Quand ton roi contrôle la case de promotion, pousse le pion. Puis mate avec la dame."],
    fens: ['3k4/8/3K4/3P4/8/8/8/8 w - - 0 1', '8/8/3k4/8/3K4/8/3P4/8 w - - 0 1', '8/2k5/8/2K5/8/2P5/8/8 w - - 0 1'] },
];

// Thèmes tactiques : [nom, ce qu'il faut chercher]
export const THEMES = {
  mat1: ['Mat en un coup', "Regarde tous tes échecs, un par un. L'un d'eux mate."],
  gratuit: ['Pièce gratuite', "Une pièce adverse n'est pas défendue, ou pas assez. Trouve-la."],
  fourchette: ['Fourchette', "Une pièce qui en attaque deux. Cherche surtout les cavaliers et les échecs."],
  couloir: ['Mat du couloir', "Un roi enfermé par ses propres pions : la dernière rangée est à toi."],
  clouage: ['Clouage', "Une pièce qui ne peut pas bouger ne défend plus rien. Attaque-la, ou prends ce qu'elle gardait."],
  enfilade: ['Enfilade', "Attaque la grosse pièce : quand elle s'écarte, celle de derrière tombe."],
  decouverte: ['Attaque à la découverte', "Bouge une pièce avec menace, celle de derrière attaque aussi."],
  parer: ['Parer une menace', "Cette fois, c'est toi qui es menacé. Trouve le coup qui tient."],
  mat2: ['Mat en deux coups', "Un échec qui force la réponse, puis le mat."],
  f7: ['Attaque sur f7 ou f2', "La case que seul le roi défend au début de la partie."],
  etouffe: ["Mat à l'étouffée", "Le roi est entouré par ses propres pièces, le cavalier suffit."],
  defenseur: ['Éliminer le défenseur', "Prends la pièce qui protège l'autre."],
  devier: ['Attirer ou dévier', "Oblige une pièce à quitter son poste, ou le roi à venir sur une mauvaise case."],
  promotion: ['Promotion', "Un pion près du but vaut presque une dame."],
};

// Ce qu'il y a à regarder dans chaque partie : [titre, note]
export const CELEBRES = {
  opera: ["La partie de l'Opéra", "Toutes les pièces blanches jouent. Le fou f8 et la tour h8 des Noirs n'ont jamais bougé. Regarde 10.Cxb5, puis le sacrifice 16.Db8+."],
  'morphy-1850': ['Morphy en quatorze coups', "Le roi noir reste au centre : 13.Cd6+, puis 14.Fg5 cloue la dame sur lui."],
  'morphy-1858': ['Le roi noir en b4', "Le sacrifice 8.Cxf7 de la leçon « Deux cavaliers », mené jusqu'au bout."],
  'paulsen-morphy': ['La dame de Morphy en f3', "17...Dxf3 : la dame contre une attaque de tour et de fou. Suis les échecs du 18e au 24e coup."],
  'bird-morphy': ['La troisième rangée', "17...Txf2 détourne le fou e3, qui barrait la route : la dame passe de h3 à a3."],
  'morphy-anderssen': ['Une sicilienne en 17 coups', "9.Cd5 laisse un fou en prise pour ouvrir la route vers le roi noir."],
  'morphy-anderssen-2': ['La colonne e', "Le roi noir perd le roque au 11e coup. Compte les pièces blanches qui arrivent sur la colonne e."],
  immortelle: ["L'Immortelle", "Un fou, deux tours et la dame sont donnés, puis trois pièces légères matent. Le moteur y voit aussi des fautes, des deux côtés."],
  'toujours-jeune': ['La Toujours jeune', "20.Txe7+, puis 21.Dxd7+ : tout est donné pour un échec double."],
  steinitz: ['La tour imprenable', "À partir de 22.Txe7+, la tour reste en prise plusieurs coups de suite, et les Noirs ne peuvent jamais la prendre."],
  'lasker-bauer': ['Le sacrifice des deux fous', "15.Fxh7+ et 17.Fxg7 mettent le roi à nu. 22.Dd7 récupère ensuite une pièce par une fourchette."],
  rubinstein: ["L'Immortelle de Rubinstein", "22...Txc3 laisse la dame en prise, 23...Td2 en rajoute. Toutes les pièces noires visent le roi."],
  reti: ['Mat en onze coups', "La dame se donne en d8 pour un échec double."],
  'capablanca-marshall': ["Résister à une attaque", "Les Noirs attaquent avec tout. Capablanca pare une menace à la fois et garde le matériel."],
  capablanca: ['Le roi attaque', "Finale de tours : du 35e au 39e coup, le roi blanc abandonne deux pions pour entrer dans le camp noir."],
  siecle: ['La partie du siècle', "Fischer a 13 ans. 17...Fe6 laisse la dame pour une série d'échecs à la découverte."],
  'fischer-benko': ['Une tour en f6', "19.Tf6 bloque le pion f7, pour préparer e5 et la menace de mat en h7."],
  tal: ['Le pion b2 empoisonné', "La dame noire prend en b2. Les Blancs se développent pendant qu'elle cherche à rentrer."],
  'fischer-spassky': ['Fischer contre Spassky, 6e partie', "Championnat du monde 1972. Un centre qui avance sans se presser, puis 38.Txf6."],
  short: ['Le roi se promène', "31.Rh2, 32.Rg3, 33.Rf4, 34.Rg5 : le roi blanc vient aider au mat, dames sur l'échiquier."],
  kasparov: ['La chasse au roi', "24.Txd4, puis 25.Te7+ : deux tours offertes pour attirer le roi noir jusqu'en d1."],
};
