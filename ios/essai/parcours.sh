#!/bin/bash
# Lance l'application sur un iPhone et un iPad simulés, photographie chaque écran et relève le rapport.
set -uo pipefail
cd "$(dirname "$0")"; mkdir -p sortie; ID=io.github.mardodev.quizbiblique; APP=$(ls -d /tmp/simule/Build/Products/Debug-iphonesimulator/*.app); mauvais=0
parcours() {
  local nom=$1 modele=$2 uid dossier dernier='' n
  uid=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) for x in d[k] if x['name']==sys.argv[1]][-1])" "$modele") || return 1
  xcrun simctl boot "$uid"; xcrun simctl bootstatus "$uid" -b >/dev/null; xcrun simctl install "$uid" "$APP" && xcrun simctl launch "$uid" $ID || return 1
  dossier=$(xcrun simctl get_app_container "$uid" $ID data)/Documents
  for _ in $(seq 150); do
    n=$(cat "$dossier/photo.txt" 2>/dev/null || true)
    if [ -n "$n" ] && [ "$n" != "$dernier" ]; then sleep 1.2; xcrun simctl io "$uid" screenshot "sortie/$nom-$n.png" >/dev/null 2>&1; dernier=$n; fi
    grep -q '"fin"' "$dossier/rapport.json" 2>/dev/null && break
    sleep 1
  done
  cp "$dossier/rapport.json" "sortie/$nom.json"; echo "== $modele"; cat "sortie/$nom.json"; echo
  python3 - "sortie/$nom.json" <<'P' || return 1
import json,sys
r=json.load(open(sys.argv[1])); assert r.get('fin') is True and not r['e'] and not r['deborde'], r
P
  xcrun simctl shutdown "$uid"
}
parcours iphone 'iPhone 17' || mauvais=1
parcours ipad 'iPad mini (A17 Pro)' || parcours ipad 'iPad mini (A20 Pro)' || mauvais=1
ls -la sortie; exit $mauvais
