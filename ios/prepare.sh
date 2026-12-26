#!/bin/bash
# Installe les outils et copie l'application (docs/) dans le projet iPhone.
set -euo pipefail
cd "$(dirname "$0")"
npm ci
rm -rf www && mkdir www && cp -R ../docs/. www/
rm -rf www/sw.js www/.nojekyll www/telecharger www/icones/partage.png
npx cap sync ios
