# Tree Topper: Elf Climb

Pedro's Christmas 3D platformer: help the elf hop from ornament to ornament up
24 trees to the star. Built as a single web page (`www/index.html`, three.js
bundled in), packaged for iOS and Android with Capacitor.

- App ID / bundle ID: `com.arborium.treetopper` (publisher Arborium App LLC)
- iOS: `.github/workflows/tree-topper-ios.yml` (TestFlight, cloud signing)
- Android: `.github/workflows/tree-topper-android.yml` (signed AAB, optional Play upload)
- App store listing: `fastlane/` + `.github/workflows/tree-topper-listing.yml`
- Icon and splash sources: `assets/*.svg` (`npx @capacitor/assets generate`)

App-only changes to the web build: fonts bundled locally (no network), keyboard
help and the keyboard 2-player mode hidden on touch screens, audio resumed
after the first touch and paused in the background.

Sharing (`www/share-kit.js`): a Share button next to Play on the first screen, and
"Share my climb" on the win card, which sends a picture of the elf at the star
with the time and medal.

First-play tutorial (`www/tutorial-kit.js`, copied from `scripts/tutorial-kit`): three steps on the
first climb (run, jump on a present, hop up), with a gold arrow over the next hop. New players only;
Pause, How to play shows it again. Test: `tutorial.test.mjs`.

Advanced picture (`www/gfx-kit.js`, `www/gfx.js`): a separate, commented layer over the bundled game. One hook in `index.html`
hands it the bundle's three.js classes and a read-only look at the game. It adapts by itself (steps 1 to 3; the game's own
"Fast" stays below them) and falls back to the old look if a shader fails.
