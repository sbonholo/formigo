#!/bin/bash
# Boots an iPhone simulator, runs the test build twice and pictures the share sheet.   ios.sh <App.app> <bundle id> <out folder>
set -u; APP=$1; ID=$2; OUT=$3; mkdir -p "$OUT"; FAIL=0
DEV=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];c=[(r,x['udid'],x['name']) for r in d if 'iOS' in r for x in d[r] if x['name'].startswith('iPhone')];c.sort();print(c[-1][1])")
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b >/dev/null; xcrun simctl install "$DEV" "$APP"
for n in 1-link 2-picture; do
  : > "$PWD/out-$n.txt"; xcrun simctl launch --terminate-running-process --console-pty "$DEV" "$ID" > "$PWD/out-$n.txt" 2>&1 & # a pty, or the app's log sits in a buffer
  sleep 9; xcrun simctl io "$DEV" screenshot "$OUT/$n-a-first-screen.png" >/dev/null 2>&1
  for i in $(seq 1 100); do grep -aq "SHARETEST OPEN" "$PWD/out-$n.txt" && break; sleep 2; done
  sleep 6; xcrun simctl io "$DEV" screenshot "$OUT/$n-b-sheet.png" >/dev/null 2>&1
  grep -aoE "SHARETEST .*" "$PWD/out-$n.txt" | sed "s/^/  $n /" | head -20
  grep -aiE "error|exception" "$PWD/out-$n.txt" | head -5
  L=$(tr -d "\000" < "$PWD/out-$n.txt"); echo "$L" | grep -q "SHARETEST OPEN" && ! echo "$L" | grep -q "SHARETEST RESULT failed" && xcrun simctl spawn "$DEV" launchctl list | grep -q "$ID" && echo "PASS $n: share asked the phone and the app is running" || { echo "FAIL $n"; tail -c 600 "$PWD/out-$n.txt"; FAIL=1; }
done
for f in "$OUT"/*.png; do sips -Z 900 -s format jpeg -s formatOptions 45 "$f" --out "${f%.png}.jpg" >/dev/null 2>&1; echo "IMG $(basename "${f%.png}") $(base64 < "${f%.png}.jpg" | tr -d "\n")"; done
exit $FAIL
