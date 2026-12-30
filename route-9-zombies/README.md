# Route 9 Zombies

3D zombie survival story in five chapters. One web page (`www/index.html`, Three.js built in, no network),
packaged for iOS and Android with Capacitor. Landscape only.

- App ID / bundle ID: `com.arborium.route9zombies`, publisher Arborium App LLC
- Workflows (run by hand): `route-9-zombies-ios` (TestFlight), `route-9-zombies-android` (signed bundle, optional Play
  internal testing), `route-9-zombies-listing` (store text and pictures). None of them submits for review.
- `www/index.html` is made from the game's own build: `node tools/store-copy.mjs <game index.html>`. Never edit it by hand.
  The script changes the name, takes out fresh blood (the game is for 14 and over) and adds the buttons used by `www/store.js`.
- `www/store.js`, `www/store.css`: sharing, the 3-step tutorial, Android Back (`window.r9Back`), phones held sideways.
  `share-kit.js` and `tutorial-kit.js` are copies of the shared ones in `scripts/`.
- Icons and splash: `python3 tools/icons.py` from `assets/`.
- Privacy and support: `legal/`, published by `web.yml` at https://sbonholo.github.io/formigo/route-9-zombies/
- Saves in `localStorage` (`route-9-zombies-v1`).
