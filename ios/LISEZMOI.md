# Version iPhone et iPad

La même application que le site, embarquée avec Capacitor 9 (iOS 16 ou plus récent, Xcode 27).

- `prepare.sh` : installe les outils et copie `../docs` dans le projet.
- `essai/` : parcours automatique sur un iPhone et un iPad simulés (jamais livré).
- `.github/workflows/ios.yml` : compile et essaie à chaque changement, sans compte Apple. Les photos d'écran sont dans l'artefact « iphone ».
- `.github/workflows/ios-magasin.yml` : signe et envoie à TestFlight, sans Mac. À lancer à la main, une fois les quatre secrets Apple ajoutés.

Aucune clé Apple ne doit être écrite dans ce dépôt. Changer `MARKETING_VERSION` dans `ios/App/App.xcodeproj/project.pbxproj` à chaque version.
