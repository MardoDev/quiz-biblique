#!/bin/bash
# Lance l'application sur un iPhone et un iPad simulés, photographie chaque écran et relève le rapport.
set -uo pipefail
# Rien ne doit pouvoir bloquer la machine : chaque commande du simulateur a une durée limite.
lim() { perl -e 'alarm shift; exec @ARGV' "$@"; }
cd "$(dirname "$0")"; mkdir -p sortie; ID=io.github.mardodev.quizbiblique; APP=$(ls -d /tmp/simule/Build/Products/Debug-iphonesimulator/*.app); mauvais=0
parcours() {
  local nom=$1 modele=$2 uid dossier dernier='' n
  uid=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) for x in d[k] if x['name']==sys.argv[1]][-1])" "$modele") || return 1
  date; lim 60 xcrun simctl boot "$uid" 2>/dev/null; lim 480 xcrun simctl bootstatus "$uid" -b | tail -2; date; lim 120 xcrun simctl install "$uid" "$APP" && lim 120 xcrun simctl launch "$uid" $ID || return 1; date
  for _ in 1 2 3 4; do dossier=$(lim 90 xcrun simctl get_app_container "$uid" $ID data) && [ -n "$dossier" ] && break; sleep 5; done; dossier=$dossier/Documents
  for _ in $(seq 150); do
    n=$(cat "$dossier/photo.txt" 2>/dev/null || true)
    if [ -n "$n" ] && [ "$n" != "$dernier" ]; then sleep 1.2; lim 20 xcrun simctl io "$uid" screenshot "sortie/$nom-$n.png" >/dev/null 2>&1; dernier=$n; fi
    grep -q '"fin"' "$dossier/rapport.json" 2>/dev/null && break
    sleep 1
  done
  cp "$dossier/rapport.json" "sortie/$nom.json"; echo "== $modele"; cat "sortie/$nom.json"; echo
  python3 - "sortie/$nom.json" <<'P' || return 1
import json,sys
r=json.load(open(sys.argv[1])); assert r.get('fin') is True and not r['e'] and not r['deborde'], r
P
  lim 60 xcrun simctl shutdown "$uid"
}
parcours iphone 'iPhone 17' || mauvais=1
parcours ipad 'iPad mini (A17 Pro)' || mauvais=1
ls -la sortie; exit $mauvais
