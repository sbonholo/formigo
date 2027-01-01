# Lickety Swing

One-finger 3D game: a frog swings from flower to flower by its tongue through eight places. Plain web page in `www/`
(Three.js r170 in `www/vendor`, no build step, no network), packaged for iOS and Android with Capacitor.

- App ID / bundle ID: `com.arborium.licketyswing`, publisher Arborium App LLC
- `www/js`: `sim.js` rules and physics (no graphics), `data.js` places, frogs and goals, `places.js` scenery and visitors of
  each place, `world.js`, `gfx.js` (High, Medium, Low, Light, picked by itself), `frog.js`, `main.js`, `audio.js`
- `www/share-kit.js`, `www/tutorial-kit.js`: copies of the shared kits in `scripts/`. Android Back: `window.licketyBack`
- Saves in `localStorage` (`lickety-swing-v1`, `lickety-swing-gfx`, `lickety-swing.tutorial`)
- Tests run on GitHub with "Tutorial test", `test=lickety-swing/test/<file>`; `store-*.test.mjs` take the store pictures
- Icons and splash: `python3 tools/icons.py` from `assets/`
- Workflows, run by hand: `lickety-swing-ios` (TestFlight), `lickety-swing-android`, `lickety-swing-listing`. None submits for review.
- Store answers: `STORE.md`
