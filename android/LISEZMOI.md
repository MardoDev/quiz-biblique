# Version Android

Tout le contenu (Bible, jeux) est embarqué. Il faut Node 24, Java 21 et le SDK Android 37.

1. `npm install`
2. Copier `../docs` dans `www`, sans `sw.js` ni `.nojekyll`.
3. `npx cap sync android`
4. Dans `android/` : `./gradlew assembleDebug` (essai) ou `./gradlew bundleRelease` (magasin).

La clé de signature n'est jamais dans ce dépôt. `QUIZ_CLE` indique un fichier de propriétés
(`fichier`, `motDePasse`, `alias`) ; sans lui, le fichier produit n'est pas signé.
Augmenter `versionCode` dans `android/app/build.gradle` à chaque envoi.

## Mise à jour automatique

L'application installée cherche `docs/maj.json` sur le site, télécharge les fichiers changés, les vérifie et les lance.
`sources/signe.py` signe cette liste avec la clé, gardée hors du dépôt ; l'APK ne contient que la clé publique (`res/raw/maj_cle.der`).
Sans nouvelle signature, le site change mais les APK restent à l'ancienne version. Une version qui ne démarre pas est remplacée par la précédente.
Pour un changement de la partie Android (Java, autorisations), il faut toujours un nouvel APK : augmenter alors `NIVEAU` dans `Maj.java` et `a` dans `signe.py` si l'application web en dépend.
`essai/` et `.github/workflows/android.yml` vérifient tout cela sur un téléphone simulé.
