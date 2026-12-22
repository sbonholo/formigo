#!/bin/bash
# Boots an iPhone simulator, runs the test build twice and pictures the share sheet.   ios.sh <App.app> <bundle id> <out folder>
set -u; APP=$1; ID=$2; OUT=$3; mkdir -p "$OUT"; FAIL=0
DEV=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];c=[(r,x['udid'],x['name']) for r in d if 'iOS' in r for x in d[r] if x['name'].startswith('iPhone')];c.sort();print(c[-1][1])")
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b >/dev/null; xcrun simctl install "$DEV" "$APP"
for n in 1-link 2-picture; do
  xcrun simctl launch --terminate-running-process --stdout="$PWD/out-$n.txt" --stderr="$PWD/err-$n.txt" "$DEV" "$ID" >/dev/null
  sleep 9; xcrun simctl io "$DEV" screenshot "$OUT/$n-a-first-screen.png" >/dev/null 2>&1
  for i in $(seq 1 25); do grep -hq "SHARETEST OPEN" "$PWD/out-$n.txt" "$PWD/err-$n.txt" && break; sleep 2; done
  sleep 6; xcrun simctl io "$DEV" screenshot "$OUT/$n-b-sheet.png" >/dev/null 2>&1
  cat "$PWD/out-$n.txt" "$PWD/err-$n.txt" | grep -oE "SHARETEST .*" | sed "s/^/  $n /" | head -20
  L=$(cat "$PWD/out-$n.txt" "$PWD/err-$n.txt"); echo "$L" | grep -q "SHARETEST OPEN" && ! echo "$L" | grep -q "SHARETEST RESULT failed" && xcrun simctl spawn "$DEV" launchctl list | grep -q "$ID" && echo "PASS $n: share asked the phone and the app is running" || { echo "FAIL $n"; FAIL=1; }
done
exit $FAIL
