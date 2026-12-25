#!/usr/bin/env bash
# Installe la version « release », suit le même parcours que sur iPhone, puis vérifie que l'application n'est pas tombée.
set -euo pipefail
adb install -r android/app/build/outputs/apk/direct/release/app-direct-release.apk
adb shell settings put global hide_error_dialogs 1 # une panne du simulateur lui-même ne doit pas cacher Kiva
adb logcat -c
code=0
"$HOME/.maestro/bin/maestro" test ios/essai/parcours.yaml || code=$?
echo "--- widget et raccourcis"
adb shell dumpsys appwidget | grep -m1 KivaWidget || code=1
adb shell dumpsys shortcut cm.kiva.app | grep -E "id=(noter|aide)" || code=1
adb shell am force-stop cm.kiva.app
for etat in froid ouvert; do
  adb shell am start -a android.intent.action.VIEW -d kiva://ouvrir/saisie -n cm.kiva.app/.MainActivity
  "$HOME/.maestro/bin/maestro" test android/essai/widget.yaml || { echo "widget : échec ($etat)"; code=1; }
  adb shell input keyevent BACK; sleep 2
done
echo "--- pannes et messages de l'application"
adb logcat -d | grep -E "FATAL EXCEPTION|cm.kiva.app.*(Exception|Error)|Capacitor/Console.*(E |Error|illisible|impossible)" | head -40 || true
if adb shell run-as cm.kiva.app ls >/dev/null 2>&1; then echo "L'application est encore ouverte au débogage"; exit 1; fi
if adb logcat -d | grep -A3 "FATAL EXCEPTION" | grep -q cm.kiva.app; then exit 1; fi
exit $code
