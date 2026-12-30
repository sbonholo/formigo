# Stud Rush: Tower Meltdown

Pedro's arcade tower climber: jump up a riveted steel tower ahead of rising magma, grab studs, bank them at
checkpoints, outclimb six rivals, buy upgrades and skins, rebirth for a permanent bonus.
One web page (`www/index.html`, canvas, no libraries), packaged for iOS and Android with Capacitor.

- **Source of truth for the game:** the private repo `sbonholo/stud-rush` (`index.html`, playtests, audit).
  `www/index.html`, `www/share-kit.js` and `www/tutorial-kit.js` here are copies from that repo's `main`. Re-copy them before each release; do not edit them here.
- App ID / bundle ID: `com.arborium.studrush` (publisher Arborium App LLC)
- iOS: `.github/workflows/stud-rush-ios.yml` (TestFlight, cloud signing, manual)
- Android: `.github/workflows/stud-rush-android.yml` (signed AAB, optional Play internal upload, manual)
- Listing: `fastlane/` + `.github/workflows/stud-rush-listing.yml` (English, Portuguese (Brazil), Spanish)
- Legal pages: `legal/` published by `web.yml` to https://sbonholo.github.io/formigo/stud-rush/
- Icon and splash sources: `assets/*.svg` (`npx capacitor-assets generate`). It also writes dark-mode copies (`drawable-*night*`, `*-dark.png`): same picture, so delete them.
- Store answers and listing notes: `STORE.md`

## App shell notes

- **Orientation:** phones are locked to portrait, tablets rotate freely. iOS: `Info.plist` lists portrait for
  iPhone and all four for iPad. Android: `MainActivity` locks portrait when the smallest width is under 600dp.
- **Android Back:** `MainActivity` asks `window.studRushBack()`, which closes the top card, pauses or resumes;
  only on the title or game-over screen does the app go to the background.
- **Saves:** key `sr.save` (plus `.bak`). In the app the save is mirrored to native storage
  (`@capacitor/preferences`) so it survives the system clearing web storage.
- **Haptics:** `@capacitor/haptics`, behind the Vibration setting.
- **Sharing:** `@capacitor/share` and `@capacitor/filesystem`, from the title screen, a record or first place, and a rebirth.
- **Text zoom** is fixed at 100% on Android; the page handles its own sizes and safe areas.
- No ads, no purchases, no analytics, no network requests.
