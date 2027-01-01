# Arborium (app build)

Photograph real trees, register them on the map, collect Tree Cards and gather Leaves.
Shipped as **version 2.0 of the existing App Store app "Arborium App"** (bundle `com.arborium.app`,
App Store ID 6474360529) and as a new Google Play app, package **`com.arborium.trees`** (`com.arborium.app` is
already taken on Google Play). The Android `namespace` and Java package stay `com.arborium.app`; only the
`applicationId` differs. Publisher Arborium App LLC.

- **Source of truth for the app:** the private repo `sbonholo/ArboriumApp` (`www/`, also published at
  https://sbonholo.github.io/ArboriumApp/). `www/` here is a copy of that repo's `main`. Re-copy it before each
  release and then set the store-build switches in `www/js/config.js`:
  `exchange: false` (the Canopy Exchange is not open yet), `app: true` (hides Export, which needs a browser
  download) and `privacyUrl: 'https://sbonholo.github.io/ArboriumApp/privacy.html'`.
  Keep `registry: false` until the privacy policy covers the shared registry.
- iOS: `.github/workflows/arborium-ios.yml` (TestFlight, cloud signing, manual; build numbers start at run + 10,
  above the old app's builds). iPhone and iPad: the old app supported iPad, so updates must too.
- Android: `.github/workflows/arborium-android.yml` (signed AAB, optional Play internal upload, manual)
- Listing: `fastlane/` + `.github/workflows/arborium-listing.yml` (English)
- Screenshots and Play graphics: `.github/workflows/arborium-shots.yml` runs `tools/store/shots.mjs` on a runner
  (real app, demo grove in Rio's Jardim Botanico, public-domain tree photos from Wikimedia Commons, listed in
  `fastlane/screenshot-photos.txt`) and commits them.
- Privacy policy and support pages live in the ArboriumApp repo (`www/privacy.html`, `www/support.html`).
- Store answers: `STORE.md`

## App shell notes

- Permissions: camera (photograph the tree) and location while in use (map, tree position). iOS strings in
  `Info.plist`; Android `CAMERA` and location in the manifest.
- **Tutorial:** three welcome slides on the first visit (`openIntro` in `www/js/app.js`): find a tree, take its photo, come back
  for Leaves and give a name. The reasons for location and camera are on the first two, before the system asks. Again: You > How Arborium works.
  Browser test: `tutorial.test.mjs`.
- **Nothing made up:** S's rule. A tree's size comes from the photo, its map record or the person, never a preset (`prefill` in `www/js/capture.js`,
  `dbhFrom` / `heightFrom` on each tree); without both sizes there is no CO₂ and no card. Every figure is marked as an estimate
  and has a published source, listed in `SOURCES.md`. Older trees with a preset size show "Size not set yet" until the owner taps one (`reviseTrees` in `game.js`).
  Store screenshots show only recorded trees (`tools/store/trees.json`).
- **Steward name:** the only personal detail the app keeps. Edit on the You tab changes it on the profile and on every Tree Card
  (`renameSteward` in `www/js/game.js`). Browser test: `rename.test.mjs`.
- **Android Back:** `MainActivity` asks `window.arboriumBack()`, which goes one slide back in the tutorial, closes the capture screen or an open card,
  then returns to the map; on the map the app goes to the background.
- Sharing: `www/js/share.js` opens the system share sheet (Share and Filesystem plugins) from the welcome screen, the map,
  a new catch and an open Tree Card. The picture never carries the place, position, date, steward name or token.
- Phones are locked to portrait; tablets rotate.
- Data stays on the device (IndexedDB). Network: OpenFreeMap tiles, Overpass and Nominatim (OpenStreetMap).
