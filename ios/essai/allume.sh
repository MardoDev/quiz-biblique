#!/bin/bash
# Allume l'iPhone d'essai et note le temps que prend chaque étape.
uid=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) for x in d[k] if x['name']=='iPhone 17'][-1])")
date; echo "$uid"; xcrun simctl boot "$uid"; date; xcrun simctl bootstatus "$uid" -b; date
