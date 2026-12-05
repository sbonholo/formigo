#!/usr/bin/env bash
# Builds the Marombinha game (checked out from sbonholo/Gymgosh into $1) as the store
# build and copies it into marombinha/www. Videos stay on the website (GitHub Pages),
# so the app stays under Google Play's 200 MB limit. Public values only (same as the
# website build in Gymgosh's deploy-pages.yml).
set -euo pipefail
SRC="$1"; DEST="$(cd "$(dirname "$0")/.." && pwd)/www"
cd "$SRC"
npm ci
VITE_STORE_BUILD=1 \
VITE_SUPABASE_URL=https://bobirvkhwybzuythvtmp.supabase.co \
VITE_SUPABASE_KEY=sb_publishable_P-zGNoEu0dmZMj3SKfnFOw__Y1AzxDC \
VITE_CLOUD_DEFAULT=on VITE_EMAIL_LOGIN=off VITE_TELEMETRY=on \
  npm run build
find dist -name '*.mp4' -delete
find dist -name '*.webm' -delete
rm -f dist/sw.js dist/workbox-*.js dist/push-sw.js dist/registerSW.js
rm -rf "$DEST"; cp -R dist "$DEST"
du -sh "$DEST"
