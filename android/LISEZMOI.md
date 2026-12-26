# Version Android

Tout le contenu (Bible, jeux) est embarqué. Il faut Node 24, Java 21 et le SDK Android 37.

1. `npm install`
2. Copier `../docs` dans `www`, sans `sw.js` ni `.nojekyll`.
3. `npx cap sync android`
4. Dans `android/` : `./gradlew assembleDebug` (essai) ou `./gradlew bundleRelease` (magasin).

La clé de signature n'est jamais dans ce dépôt. `QUIZ_CLE` indique un fichier de propriétés
(`fichier`, `motDePasse`, `alias`) ; sans lui, le fichier produit n'est pas signé.
Augmenter `versionCode` dans `android/app/build.gradle` à chaque envoi.
