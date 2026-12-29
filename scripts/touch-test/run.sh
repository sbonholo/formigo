#!/bin/bash
# run.sh "<name>|<folder in this checkout, or web address>|<patch 0/1>|<start js>|<field 0/1>" ...   Prints what the page said after every touch.
set -u; H=$(cd "$(dirname "$0")" && pwd); OUT=$PWD/shots; mkdir -p "$OUT"; export LOG=/tmp/zt.log; : > $LOG
which xcodegen >/dev/null || brew install -q xcodegen >/dev/null 2>&1
cd "$H" && xcodegen generate --quiet && cd - >/dev/null
python3 "$H/server.py" & SRV=$!
DEV=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];c=[(r,x['udid'],x['name']) for r in d if 'iOS' in r for x in d[r] if x['name'] in ('iPhone 16e','iPhone 17e')];c.sort();print(c[-1][1])")
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b >/dev/null; echo "booted $(date +%T)"
xcodebuild -quiet -project "$H/Touch.xcodeproj" -scheme Touch -destination "id=$DEV" -derivedDataPath /tmp/dd build-for-testing || exit 1; echo "built $(date +%T)"
for c in "$@"; do IFS='|' read -r NAME WHERE PATCH START FIELD <<< "$c"; echo "=== $NAME"; : > $LOG
  case "$WHERE" in http*) PAGE=$WHERE;; *) PAGE="http://127.0.0.1:8123/$WHERE/index.html";; esac
  J=$(python3 -c "import json,sys;print(json.dumps(sys.argv[1]))" "$START")
  TEST_RUNNER_NAME="$NAME" TEST_RUNNER_PAGE="$PAGE" TEST_RUNNER_PATCH="$PATCH" TEST_RUNNER_PATCH_JS="$(cat "$H/patch.js")" TEST_RUNNER_PROBE="window.__START=$J;$(cat "$H/probe.js")" TEST_RUNNER_FIELD="${FIELD:-0}" TEST_RUNNER_SHOTS="$OUT" \
  perl -e 'alarm shift; exec @ARGV' 420 xcodebuild -quiet -project "$H/Touch.xcodeproj" -scheme Touch -destination "id=$DEV" -derivedDataPath /tmp/dd test-without-building >/tmp/x.txt 2>&1 || { echo "test ended with an error"; grep -E "error:|Assert" /tmp/x.txt | head -5; }
  python3 - <<'P'
import json
prev=None;step=''
for l in open('/tmp/zt.log'):
    t,m=l[:7],l[7:].strip()
    if m.startswith('STEP'): print(t,m); prev=None; continue
    try: d=json.loads(m)
    except Exception: continue
    k=(d['zoom'],d['sound'],d['session'],d['locked'],d['peak']>.002,d['errs'])
    if k!=prev: print(t,'   ',m)
    prev=k
P
done
kill $SRV
