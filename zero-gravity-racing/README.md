# Zero Gravity Racing

Pedro's anti-gravity space racer: 5 tracks, 9 AI ships, build your own track.
Three.js (vendored, r170) ES modules in `www/`, packaged for iOS and Android with Capacitor.
Landscape only. Source of truth: `zero-gravity-racing/` in sbonholo/pedro-sandbox. `www/` is generated there:
run `node tools/make-store.mjs` in that folder and copy `dist/store-www/` over `www/`. Do not edit `www/` by hand.

- App ID / bundle ID: `com.arborium.zerogravityracing` (publisher Arborium App LLC)
- iOS: `.github/workflows/zero-gravity-racing-ios.yml` (TestFlight, cloud signing)
- Android: `.github/workflows/zero-gravity-racing-android.yml` (signed AAB, optional Play upload)
- Listing: `fastlane/` + `.github/workflows/zero-gravity-racing-listing.yml`
- Icon and splash sources: `assets/*.svg` (`npx @capacitor/assets generate`). It also writes dark-mode copies (`drawable-*night*`, `*-dark.png`): same picture, so delete them.

## App-only changes to the web build

- Page title without the "Pedro ·" prefix; error toasts say "restart the app" instead of "reload the page".
- Keyboard help hidden on touch screens.
- "Race friends" hidden: it and the shared leaderboard need the claude.ai artifact runtime (`window.claude`). Without it the leaderboard shows this device's times.
- Sharing (`www/share-kit.js`, `www/src/ui/share.js`, `shipPhoto()` in `main.js`, buttons `#mShare` and `#rShare`): the menu, and a podium, best time or best lap, open the phone's share sheet.
- Tutorial (`www/src/ui/tutorial-kit.js`, `www/src/ui/tutorial.js`, three hooks in `main.js`: `initTutorial`, `tutorial.start(mode)` and `window.zgBack`; button `#hTut` and the `.tut #msg` rule in `index.html`): a new player's first race teaches itself in three steps. Players with a lap or race saved never see it; Help > Show me plays it again.
- Lighter on the phone (Dec 2026): `src/main.js` (`warmUp()`, `oldMats`, the two composer buffers in `render()`), `src/world/space.js`, `src/world/rocks.js`, `src/track/mesh.js`, `src/fx/fx.js`, `src/core/util.js`. Same picture, but a track change no longer leaks graphics memory and shaders are built once. Now in Pedro's source too.
- Advanced graphics (`www/src/gfx/`, Dec 2026): `ocean.js` wave spectrum, `atmosphere.js` steam, clouds, light rays, anamorphic lens and the last film step, `reflect.js` ray-traced road reflections, `land.js` fractal planet and forest, `city.js`, `dust.js` particles, `noise.js` textures and relief. Wired in `src/main.js` (`QUALITY`, `G.fx`), `src/world/space.js`, `src/world/rocks.js`, `src/track/mesh.js` and `src/track/tracks.js`.
- Joined in 1.5.0 (game 0.25.0, Jan 2027): Pedro's 0.24.0 and the advanced graphics. This folder is now ahead of Pedro's page, which has no `src/gfx/`: bring new work from the page over as changes (a three-way merge with the 0.24.0 source), never by copying the whole folder over this one. On a slow phone `tuneSpeed()` in `main.js` first makes the clouds and sun rays simpler, then softens the picture down to Pedro's floor, then steps the graphics level down. The Fast level has the plain road and no air effects.
- Android Back: `MainActivity` asks `window.zgBack()`: closes a panel, pauses or resumes; only on the menu does the app go to the background.
- Fully offline: fonts are inline, no network requests. Saves in `localStorage` (`pedro.zero-gravity-racing.v1`).
