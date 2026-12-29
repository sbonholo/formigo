# Zero Gravity Racing

Pedro's anti-gravity space racer: 5 tracks, 9 AI ships.
Three.js (vendored, r170) ES modules in `www/`, packaged for iOS and Android with Capacitor.
Landscape only. Source of truth while Pedro iterates: his claude.ai artifact
"Pedro · Zero Gravity Racing"; re-sync `www/` from it before each release.

- App ID / bundle ID: `com.arborium.zerogravityracing` (publisher Arborium App LLC)
- iOS: `.github/workflows/zero-gravity-racing-ios.yml` (TestFlight, cloud signing)
- Android: `.github/workflows/zero-gravity-racing-android.yml` (signed AAB, optional Play upload)
- Listing: `fastlane/` + `.github/workflows/zero-gravity-racing-listing.yml`
- Icon and splash sources: `assets/*.svg` (`npx @capacitor/assets generate`). It also writes dark-mode copies (`drawable-*night*`, `*-dark.png`): same picture, so delete them.

## App-only changes to the web build

- Page title without the "Pedro ·" prefix; error toasts say "restart the app" instead of "reload the page".
- Keyboard help hidden on touch screens.
- "Race friends" hidden: it and the shared leaderboard need the claude.ai artifact runtime (`window.claude`). Without it the leaderboard shows this device's times.
- Sharing (`www/share-kit.js`, `www/src/ui/share.js`, `shipPhoto()` in `main.js`, buttons `#mShare` and `#rShare`): the menu, and a podium, best time or best lap, open the phone's share sheet. Carry these over when re-syncing `www/`.
- Tutorial (`www/tutorial-kit.js`, `www/src/ui/tutorial.js`, three hooks in `main.js`: `initTutorial`, `tutorial.start(mode)` and `window.zgBack`; button `#hTut` and the `.tut #msg` rule in `index.html`): a new player's first race teaches itself in three steps. Players with a lap or race saved never see it; Help > Show me plays it again. Carry these over when re-syncing `www/`.
- Lighter on the phone (Dec 2026): `src/main.js` (`warmUp()`, `oldMats`, the two composer buffers in `render()`), `src/world/space.js`, `src/world/rocks.js`, `src/track/mesh.js`, `src/fx/fx.js`, `src/core/util.js`. Same picture, but a track change no longer leaks graphics memory and shaders are built once. Carry these over when re-syncing `www/` (or put them in the artifact too).
- Advanced graphics (`www/src/gfx/`, Dec 2026): `ocean.js` wave spectrum, `atmosphere.js` steam, clouds, light rays and anamorphic lens, `reflect.js` ray-traced deck reflections, `land.js` fractal planet and forest, `city.js`, `dust.js` particles, `noise.js` textures and relief. Wired in `src/main.js` (`QUALITY`, `G.fx`, which steps down before the resolution does), `src/world/space.js`, `src/world/rocks.js`, `src/track/mesh.js` and `src/track/tracks.js`. Carry these over when re-syncing `www/`.
- Android Back: `MainActivity` asks `window.zgBack()`: closes a panel, pauses or resumes; only on the menu does the app go to the background.
- Fully offline: fonts are inline, no network requests. Saves in `localStorage` (`pedro.zero-gravity-racing.v1`).
