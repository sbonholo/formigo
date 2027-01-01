# Toy Sort Town

Sort toys between glass jars until each jar holds one kind; every level adds a building to a small 3D town.
Plain script files in `www/` (Three.js included, no network), packaged for iOS and Android with Capacitor.

- App ID / bundle ID: `com.arborium.toysorttown`, publisher Arborium App LLC, version 1.0.0
- Workflows (run by hand): `toy-sort-town-ios` (TestFlight), `toy-sort-town-android` (signed bundle, optional Play internal testing), `toy-sort-town-listing` (store text and pictures). None of them submits for review.
- `www/`: `solver.js` rules and solver, `levels.js` 120 levels, `toys.js` and `town-models.js` models, `look.js` materials, `shelf.js` jars and shelf, `town.js` town, `game.js` flow, `store.js` sharing, tutorial, how-to card and Android Back.
- `tools/`: `make-levels.mjs` and `check-levels.mjs` (every level proven solvable), `make-toys.mjs` and `make-town.mjs` (all models made in code), `icon.html` and `icons.py` (icon and splash), `engine.mjs` (Three.js), `preview.mjs` (a page that starts at a chosen level).
- Legal pages: `legal/`. Saves in `localStorage` (`toy-sort-town-v1`). The app carries no personal names.
- Sharing and outside links wait behind a grown-up sum. Android Back: `MainActivity` asks `window.toyBack()`.
