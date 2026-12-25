#!/usr/bin/env bash
# Installe la version « release », suit le même parcours que sur iPhone, puis vérifie que l'application n'est pas tombée.
set -euo pipefail
adb install -r android/app/build/outputs/apk/direct/release/app-direct-release.apk
adb logcat -c
code=0
"$HOME/.maestro/bin/maestro" test ios/essai/parcours.yaml || code=$?
echo "--- pannes et messages de l'application"
adb logcat -d | grep -E "FATAL EXCEPTION|cm.kiva.app.*(Exception|Error)|Capacitor/Console.*(E |Error|illisible|impossible)" | head -40 || true
if adb shell run-as cm.kiva.app ls >/dev/null 2>&1; then echo "L'application est encore ouverte au débogage"; exit 1; fi
if adb logcat -d | grep -A3 "FATAL EXCEPTION" | grep -q cm.kiva.app; then exit 1; fi
exit $code
