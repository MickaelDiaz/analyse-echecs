# Analyse de partie

Relit une partie d'échecs coup par coup avec Stockfish 18, en français : le coup à jouer, pourquoi, le nom des motifs et des ouvertures, et ce qui revient d'une partie à l'autre. Tout le calcul se fait dans l'appareil.

Le « Programme du jour » propose cinq tâches à cocher, qui changent chaque semaine pendant quatre semaines, et mesure les progrès sur les parties analysées. Les puzzles se font sur chess.com.

La partie « Apprendre » contient des exercices (pièces en danger, coups typiques), 15 ouvertures expliquées à rejouer de mémoire, des finales à gagner contre Stockfish et 21 parties célèbres déjà analysées.

Page en ligne : https://mickaeldiaz.github.io/analyse-echecs/

## Sur iPhone

1. Ouvrir l'adresse dans Safari, puis Partager, « Sur l'écran d'accueil ».
2. Ouvrir une fois la page depuis cette icône, avec du réseau, jusqu'à lire en bas « Page enregistrée sur cet appareil ».
3. Ensuite elle s'ouvre sans réseau. Les parties analysées restent dans l'appareil et ne sont envoyées nulle part.

À l'ouverture, s'il y a du réseau, la page demande à chess.com la liste publique des parties du compte suivi et analyse les 5 plus récentes. C'est son seul échange avec l'extérieur. Le compte se change dans « Réglages » ; celui de départ est `DEFAUT`, dans `src/js/stockage.js`.

Sur ordinateur, `python3 construire.py` fabrique aussi `analyse-echecs.html`, un fichier unique à ouvrir d'un double-clic.

## Modifier

Les sources sont dans `src/`. Après un changement : `python3 construire.py`, qui refait `docs/` (la version en ligne, publiée par GitHub Pages depuis `main`).

- `js/regles.js` : lecture tactique (échanges, fourchettes, clouages, pièces en prise…).
- `js/bilan.js` : note de chaque coup, explications, précision (formule de Lichess).
- `js/profil.js` : ce qui revient d'une partie à l'autre (au moins 3 parties).
- `js/cours.js` : textes et coups des ouvertures, des finales, des thèmes et des parties célèbres.
- `js/ecole.js` : déroulement des leçons et des exercices.
- `js/programme.js` : programme de quatre semaines, tâches de chaque jour et objectifs (date de départ : `DEBUT`).
- `js/stockage.js` : parties gardées dans l'appareil, sauvegarde en texte à recoller dans le champ PGN.
- `js/ouvertures.json` : fabriqué par `node outils/ouvertures.mjs` à partir de `outils/donnees/*.tsv`.
- `js/exercices.json` : fabriqué par `node outils/exercices.mjs extrait.csv` à partir d'un extrait de la base d'exercices de Lichess.
- `js/celebres.json` : fabriqué par `node outils/celebres.mjs` à partir de `outils/donnees/celebres.pgn`.

## Tests

    node tests/motifs.mjs                       # motifs tactiques, ouvertures
    node tests/cours.mjs lignes                 # leçons vérifiées par Stockfish (aussi : themes, finales)
    node tests/essai.mjs opera                  # une partie commentée en console (ou un fichier .pgn)
    node tests/profil.mjs parties.pgn pseudo    # profil sur plusieurs parties
    node tests/navigateur.mjs tests/s_exemple.mjs /tmp/captures 390 664 clair     # Chrome, réseau coupé
    node tests/navigateur.mjs tests/s_ecole.mjs /tmp/captures 390 664 clair       # « Apprendre », au doigt
    PSEUDO=pseudo PGN=partie.pgn node tests/navigateur.mjs tests/s_reel.mjs /tmp/captures
    MOIS=parties.pgn node tests/navigateur.mjs tests/s_profil.mjs /tmp/captures
    node tests/navigateur.mjs tests/s_programme.mjs /tmp/captures 390 664 clair     # programme du jour, à des dates imposées
    MOIS=parties.pgn PSEUDO=Pseudo node tests/navigateur.mjs tests/s_compte.mjs /tmp/captures     # compte, analyse automatique, réglages (chess.com imité)
    WEBKIT_DISABLE_COMPOSITING_MODE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 GDK_BACKEND=x11 python3 tests/webkit.py /tmp/webkit.png
    node tests/hors_ligne.mjs /tmp/captures     # version en ligne, puis serveur coupé (Chrome)
    python3 tests/webkit_heberge.py /tmp/captures pseudo     # pareil dans WebKit, avec la liste chess.com (mêmes variables que webkit.py)

`s_reel.mjs` est écrit pour une partie précise : adapter le numéro du coup pour une autre. chess.com refuse Chrome sans interface, la liste se teste donc dans WebKit.

## Licences

Ce dépôt est sous GPLv3 (`LICENSE`), comme Stockfish qu'il embarque.

Stockfish.js : GPLv3 (`src/moteur/LICENCE-GPLv3.txt`, sources sur github.com/nmrugg/stockfish.js). chess.js : BSD-2 (Jeff Hlywa). Ouvertures : CC0. Exercices : base de Lichess (database.lichess.org), CC0. Coups des parties célèbres : pgnmentor.com. Pièces : Colin M. L. Burnett, CC BY-SA 3.0, contours recolorés. Police Libre Franklin : OFL.
