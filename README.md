# Quiz biblique

Application installable, en français, pour découvrir la Bible en jouant : sentier de questions, jeux, lecture des 66 livres, entraînements selon les lacunes, rendez-vous du jour, cartes de versets à partager, jeu en groupe et prières de pasteurs.

Adresse : https://mardodev.github.io/quiz-biblique/

- `docs/` : l'application prête à servir (GitHub Pages, branche `main`, dossier `/docs`).
- `sources/` : le code lisible, la construction (`construit.py`) et les tests. Les chemins de construction sont ceux de la machine de développement.
- `serveur/` : le serveur Apps Script (jeu en groupe, contenu ajouté, prières des pasteurs).
- `android/` : le projet de l'application Android (voir `android/LISEZMOI.md`).
- `ios/` : le projet de l’application iPhone et iPad (voir `ios/LISEZMOI.md`).

## Sources et limites
- Texte biblique : Louis Segond 1910, domaine public, complété et comparé avec https://github.com/midvash/bible-data
- Questions rédigées avec l'aide d'une intelligence artificielle, puis reliées à leur passage. Une erreur reste possible : la Bible fait foi.
- Canon protestant en 66 livres.
- Polices Barlow, licence SIL OFL (`docs/polices/LICENCE.txt`).

## Vie privée
Pas de compte, pas de publicité, pas de mesure d'audience. La progression reste sur le téléphone. Le compteur commun de partages ne reçoit que la référence du verset et peut être arrêté dans les réglages.

Politique complète : https://mardodev.github.io/quiz-biblique/confidentialite.html
