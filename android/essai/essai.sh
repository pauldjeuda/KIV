#!/usr/bin/env bash
# Installe la version « release », suit le même parcours que sur iPhone, puis vérifie que l'application n'est pas tombée.
set -euo pipefail
adb install -r android/app/build/outputs/apk/direct/release/app-direct-release.apk
adb shell settings put global hide_error_dialogs 1 # une panne du simulateur lui-même ne doit pas cacher Kiva
# le simulateur doit être au repos, sinon une fenêtre « System UI ne répond pas » recouvre Kiva
fermer_pannes() { # « Pixel Launcher / System UI isn't responding » : appuie sur « Wait », puis redémarre ce qui bloque
  for i in 1 2 3 4 5 6; do
    adb shell uiautomator dump /sdcard/e.xml >/dev/null 2>&1 || true
    B=$(adb shell cat /sdcard/e.xml 2>/dev/null | grep -oE 'text="Wait"[^>]*bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | grep -oE '[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+' | tr -c '0-9\n' ' ' || true)
    [ -z "$B" ] && return 0
    set -- $B; echo "fenêtre d'erreur du simulateur fermée"; adb shell input tap $((($1 + $3) / 2)) $((($2 + $4) / 2)); sleep 2
    adb shell am force-stop com.google.android.apps.nexuslauncher; [ "$i" -gt 3 ] && adb shell am force-stop com.android.systemui; sleep 20
  done
}
sleep 60; fermer_pannes
adb logcat -c
code=0
for tour in $(seq "${TOURS:-3}"); do adb shell am force-stop cm.kiva.app; sleep 5; fermer_pannes; "$HOME/.maestro/bin/maestro" test ios/essai/parcours.yaml || {
  code=$?; echo "--- ce que montre l'écran"
  adb shell uiautomator dump /sdcard/ecran.xml >/dev/null 2>&1; adb shell cat /sdcard/ecran.xml | grep -oE '(text|content-desc)="[^"]{2,}"' | head -60 || true
  adb logcat -d -b all | grep -E "cm\.kiva\.app|DEBUG  :|Fatal signal|tombstone" | grep -vE "ModernMedia|Finsky" | tail -90 || true
  break
}; done
echo "--- widget et raccourcis"
adb shell dumpsys appwidget | grep -m1 KivaWidget || code=1
adb shell dumpsys shortcut cm.kiva.app | grep -E "id=(noter|aide)" || code=1
adb shell am force-stop cm.kiva.app
for etat in froid ouvert; do
  adb shell am start -a android.intent.action.VIEW -d kiva://ouvrir/saisie -n cm.kiva.app/.MainActivity
  "$HOME/.maestro/bin/maestro" test android/essai/widget.yaml || { echo "widget : échec ($etat)"; code=1; }
  adb shell input keyevent BACK; sleep 2
done
echo "--- rappels"
adb shell am force-stop cm.kiva.app
"$HOME/.maestro/bin/maestro" test android/essai/rappel.yaml || { echo "rappels : échec"; code=1; }
sleep 4
adb shell dumpsys notification --noredact | grep -E "pkg=cm.kiva.app|android.text=.*(rappel|Kiva)" | head -5
adb shell dumpsys notification --noredact | grep -q "Un rappel pour vous" || { echo "rappel d'essai : absent"; code=1; }
adb shell dumpsys alarm | grep -c "cm.kiva.app" || { echo "aucun rappel programmé"; code=1; }
echo "--- effacement"
"$HOME/.maestro/bin/maestro" test android/essai/effacer.yaml || { echo "effacement : échec"; code=1; }
adb shell dumpsys activity activities | grep -m1 topResumedActivity
echo "--- pannes et messages de l'application"
adb logcat -d | grep -E "FATAL EXCEPTION|cm.kiva.app.*(Exception|Error)|Capacitor/Console.*(E |Error|illisible|impossible)" | head -40 || true
if adb shell run-as cm.kiva.app ls >/dev/null 2>&1; then echo "L'application est encore ouverte au débogage"; exit 1; fi
if adb logcat -d | grep -A3 "FATAL EXCEPTION" | grep -q cm.kiva.app; then exit 1; fi
exit $code
