# Zero Gravity Racing

Pedro's anti-gravity space racer: 5 tracks, 9 AI ships.
Three.js (vendored, r170) ES modules in `www/`, packaged for iOS and Android with Capacitor.
Landscape only. Source of truth while Pedro iterates: his claude.ai artifact
"Pedro · Zero Gravity Racing"; re-sync `www/` from it before each release.

- App ID / bundle ID: `com.arborium.zerogravityracing` (publisher Arborium App LLC)
- iOS: `.github/workflows/zero-gravity-racing-ios.yml` (TestFlight, cloud signing)
- Android: `.github/workflows/zero-gravity-racing-android.yml` (signed AAB, optional Play upload)
- Listing: `fastlane/` + `.github/workflows/zero-gravity-racing-listing.yml`
- Icon and splash sources: `assets/*.svg` (`npx @capacitor/assets generate`)

## App-only changes to the web build

- Page title without the "Pedro ·" prefix; error toasts say "restart the app" instead of "reload the page".
- Keyboard help hidden on touch screens.
- "Race friends" hidden: it and the shared leaderboard need the claude.ai artifact runtime (`window.claude`). Without it the leaderboard shows this device's times.
- Sharing (`www/share-kit.js`, `www/src/ui/share.js`, `shipPhoto()` in `main.js`, buttons `#mShare` and `#rShare`): the menu, and a podium, best time or best lap, open the phone's share sheet. Carry these over when re-syncing `www/`.
- Fully offline: fonts are inline, no network requests. Saves in `localStorage` (`pedro.zero-gravity-racing.v1`).
