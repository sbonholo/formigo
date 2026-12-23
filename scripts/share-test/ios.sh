#!/bin/bash
# Boots an iPhone simulator, runs the test build twice and pictures the share sheet.   ios.sh <App.app> <bundle id> <out folder>
set -u; APP=$1; ID=$2; OUT=$3; mkdir -p "$OUT"; FAIL=0; T0=$(date +%s)
lim(){ perl -e 'alarm shift; exec @ARGV' "$@"; } # no command may hold the job
say(){ echo "[$(( $(date +%s) - T0 ))s] $*"; }
DEV=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];c=[(r,x['udid'],x['name']) for r in d if 'iOS' in r for x in d[r] if x['name'].startswith('iPhone')];c.sort();import os;small=[x for x in c if 'SE' in x[2] or 'mini' in x[2] or x[2][-1]=='e'];pick=(small if os.environ.get('SMALL') and small else c)[-1];print(pick[2],file=sys.stderr);print(pick[1])")
lim 120 xcrun simctl boot "$DEV"; lim 600 xcrun simctl bootstatus "$DEV" -b >/dev/null; say booted; lim 300 xcrun simctl install "$DEV" "$APP"; say installed
N="1-link 2-picture"; case "${SEL:-}" in TUTORIAL*) N=""
  for n in 1-new 2-again; do
    xcrun simctl launch --terminate-running-process --console-pty "$DEV" "$ID" > "$PWD/out-$n.txt" 2>&1 &
    for i in $(seq 1 120); do grep -aq "SHARETEST TUTORIAL" "$PWD/out-$n.txt" && break; sleep 2; done; sleep 4; lim 90 xcrun simctl io "$DEV" screenshot "$OUT/$n-a-tutorial.png" >/dev/null 2>&1
    grep -aoE "SHARETEST .*" "$PWD/out-$n.txt" | sed "s/^/  $n /" | head -12
    grep -aq "SHARETEST TUTORIAL" "$PWD/out-$n.txt" && ! grep -aq "SHARETEST PAGEERROR" "$PWD/out-$n.txt" && lim 120 xcrun simctl spawn "$DEV" launchctl list | grep -q "$ID" && echo "PASS $n: the tutorial shows and the app is running" || { echo "FAIL $n"; tail -c 600 "$PWD/out-$n.txt"; FAIL=1; }
  done;; esac
for n in $N; do
  : > "$PWD/out-$n.txt"; xcrun simctl launch --terminate-running-process --console-pty "$DEV" "$ID" > "$PWD/out-$n.txt" 2>&1 & # a pty, or the app's log sits in a buffer
  sleep 9; lim 90 xcrun simctl io "$DEV" screenshot "$OUT/$n-a-first-screen.png" >/dev/null 2>&1
  for i in $(seq 1 100); do grep -aq "SHARETEST OPEN" "$PWD/out-$n.txt" && break; sleep 2; done
  say "$n: waited for the share"; sleep 6; lim 90 xcrun simctl io "$DEV" screenshot "$OUT/$n-b-sheet.png" >/dev/null 2>&1
  grep -aoE "SHARETEST .*" "$PWD/out-$n.txt" | sed "s/^/  $n /" | head -20
  grep -aiE "error|exception" "$PWD/out-$n.txt" | head -5
  L=$(tr -d "\000" < "$PWD/out-$n.txt"); echo "$L" | grep -q "SHARETEST OPEN" && ! echo "$L" | grep -q "SHARETEST RESULT failed" && lim 120 xcrun simctl spawn "$DEV" launchctl list | grep -q "$ID" && echo "PASS $n: share asked the phone and the app is running" || { echo "FAIL $n"; tail -c 600 "$PWD/out-$n.txt"; FAIL=1; }
done
for f in "$OUT"/*.png; do sips -Z 900 -s format jpeg -s formatOptions 45 "$f" --out "${f%.png}.jpg" >/dev/null 2>&1; echo "IMG $(basename "${f%.png}") $(base64 < "${f%.png}.jpg" | tr -d "\n")"; done
say done; pkill -f "simctl launch" || true; exit $FAIL
