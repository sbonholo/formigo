#!/bin/bash
# ci.sh <folder with the game's repository> <test file in it> <out folder> : runs on a GitHub machine with its own Chrome
set -e; D=$(cd "$(dirname "$0")" && pwd)
(cd "$D" && [ -d node_modules/playwright ] || { cd "$D"; npm init -y >/dev/null; npm i --no-audit --no-fund --silent playwright@1.60.0; })
exec node "$D/run.mjs" "$@"
