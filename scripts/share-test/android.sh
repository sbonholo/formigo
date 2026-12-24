#!/bin/bash
# Boots an Android emulator, runs the test build twice and checks that the system share sheet opens and closes.
#   android.sh <apk> <package> <out folder>
set -u; APK=$1; PKG=$2; OUT=$3; mkdir -p "$OUT"; FAIL=0
adb(){ timeout 60 "$(type -P adb)" "$@"; } # a stuck emulator must not hold the job
shot(){ adb exec-out screencap -p > "$OUT/$1.png"; }
sheet(){ adb shell dumpsys activity activities | grep -E "ResumedActivity|topResumedActivity" | grep -qiE "chooser|resolver|intentresolver"; }
for t in 1 2 3; do timeout 150 "$(type -P adb)" install -r "$APK" && break; [ $t = 3 ] && exit 1; timeout 20 "$(type -P adb)" kill-server; sleep 5; done
adb shell settings put secure immersive_mode_confirmations confirmed # no system tip over full-screen games
tutorial(){ # first launch shows the tutorial in the real app, Back does not break it, and a second launch works
  for n in 1-new 2-again; do
    adb logcat -c; adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; ok=0
    for i in $(seq 1 60); do sleep 2; timeout 15 "$(type -P adb)" get-state >/dev/null 2>&1 || { echo "EMULATOR LOST $n"; exit 3; }; adb logcat -d | grep -q "SHARETEST TUTORIAL" && { ok=1; break; }; done
    sleep 3; shot "$n-a-tutorial"; [ $ok = 1 ] && echo "PASS $n: the tutorial shows" || { echo "FAIL $n: no tutorial"; FAIL=1; }
    [ $n = 1-new ] && { adb shell input keyevent 4; sleep 5; shot "$n-b-after-back"; adb shell pidof "$PKG" >/dev/null && echo "PASS $n: the app is alive after Back" || { echo "FAIL $n: app gone after Back"; FAIL=1; }; }
    adb logcat -d | grep -oE "SHARETEST .*" | sed "s/^/  $n /" | head -12; adb logcat -d | grep -E -A6 "FATAL EXCEPTION|ANR in $PKG" && FAIL=1; adb logcat -d | grep -q "SHARETEST PAGEERROR" && FAIL=1
    adb shell am force-stop "$PKG"; sleep 2
  done; }
case "${SEL:-}" in TUTORIAL*) tutorial; LAUNCHES=" ";; esac
for n in ${LAUNCHES:-1-link 2-picture}; do
  timeout 15 "$(type -P adb)" get-state >/dev/null 2>&1 || { echo "EMULATOR LOST before $n"; tail -5 /tmp/emu.log; exit 3; }
  adb logcat -c; adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  ok=0; for i in $(seq 1 45); do sleep 2; timeout 20 "$(type -P adb)" get-state >/dev/null 2>&1 || { echo "EMULATOR LOST during $n"; tail -5 /tmp/emu.log; exit 3; }; [ "$i" = 4 ] && shot "$n-a-first-screen"; if sheet; then ok=1; break; fi; done
  sleep 3; shot "$n-b-sheet"
  [ $ok = 1 ] && echo "PASS $n: share sheet opened" || { echo "FAIL $n: share sheet did not open"; FAIL=1; adb shell dumpsys activity activities | grep -E "ResumedActivity" ; }
  adb shell input keyevent 4; sleep 4
  if sheet; then adb shell input keyevent 4; sleep 3; fi
  shot "$n-c-closed"; sleep 8; shot "$n-d-later"
  adb shell dumpsys activity activities | grep -E "ResumedActivity" | grep -q "$PKG" && echo "PASS $n: back in the game" || { echo "FAIL $n: game not in front after closing"; FAIL=1; }
  adb logcat -d | grep -oE "SHARETEST .*" | sed "s/^/  $n /" | head -20
  adb logcat -d | grep -E -A6 "FATAL EXCEPTION|ANR in $PKG" && FAIL=1
  adb logcat -d | grep -iE "Process $PKG|Start proc .*$PKG|Killing .*$PKG|lowmemorykiller.*$PKG|render(er)? process.*(gone|crash)|Fatal signal|tombstone" | tail -8 | cut -c1-240
  adb logcat -d | grep -E "Displayed $PKG|Skipped [0-9]+ frames" | tail -4 | cut -c1-200
  adb shell am force-stop "$PKG"; sleep 2
done
for f in "$OUT"/*.png; do convert "$f" -resize 900x900 -quality 45 "${f%.png}.jpg" && echo "IMG $(basename "${f%.png}") $(base64 -w0 "${f%.png}.jpg")"; done
exit $FAIL
