#!/usr/bin/env bash
# Fills marombinha/www with the Marombinha store build. The game code is in the private repo
# sbonholo/Gymgosh; its Pages deploy publishes the store build (VITE_STORE_BUILD=1, videos left
# on the website so the app stays ~70 MB) as a public zip, so no token is needed here.
set -euo pipefail
DEST="$(cd "$(dirname "$0")/.." && pwd)/www"
URL="https://sbonholo.github.io/Gymgosh/store"
echo "Gymgosh commit: $(curl -fsSL "$URL/commit.txt")"
curl -fsSL "$URL/marombinha-store.zip" -o "$RUNNER_TEMP/marombinha-store.zip"
rm -rf "$DEST"; mkdir -p "$DEST"
unzip -q "$RUNNER_TEMP/marombinha-store.zip" -d "$DEST"
test -f "$DEST/index.html"
du -sh "$DEST"
