#!/bin/bash
# Site d'essai volontairement ancien (n = 1), pour voir la mise à jour arriver. prepare.sh DOSSIER
set -e; cd "$(dirname "$0")/../.."; rm -rf "$1"; cp -r docs "$1"; rm -rf "$1/telecharger" "$1/bible/66.json"
{ echo 'window.ANCIEN=1;'; cat docs/app.js; } > "$1/app.js"; printf '%s' '{"d":"{\"n\":1}","s":""}' > "$1/maj.json"
