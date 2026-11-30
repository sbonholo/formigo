# Moatwarden (working title)

Pedro's 3D castle strategy game: guard the king and queen, grow the villages, dig the
mine, trade with River Port, raise an army and raid the three enemy forts until the whole
land is yours. One web page (`www/index.html`) on a bundled copy of three.js
(`www/three.module.min.js`, `www/addons/`), packaged for iOS and Android with Capacitor 8.
Free: no ads, no purchases, no accounts, no analytics, no network requests.

- App ID / bundle ID: `com.arborium.moatwarden` (publisher Arborium App LLC), version 1.0.0
- Status: staged, NOT created in either store (waiting for the owner's go)
- iOS: `.github/workflows/moatwarden-ios.yml` (manual only; the first run registers the bundle ID)
- Android: `.github/workflows/moatwarden-android.yml` (manual only; signed AAB, optional Play draft)
- Legal pages: `legal/privacy.html`, `legal/support.html` (contact info@arborium.app)

## Name

"Moatwarden" is a provisional working title. The original name, "Stonekeep", belongs to an
existing game and must not appear anywhere a player can see (title, store listing, icon,
splash). It survives only in internal identifiers that players never see: the save keys
below and the debug hook name `__sk`. Renaming later = `capacitor.config.json` appName,
`android/app/src/main/res/values/strings.xml`, `ios/App/App/Info.plist` CFBundleDisplayName,
the `<title>` and `<h1>` in `www/index.html`, the welcome toast, the legal pages, this file.
Do not change the bundle ID once the app exists in a store.

## Saves

`localStorage['pedro-stonekeep']` (the kingdom) and `localStorage['pedro-stonekeep-settings']`
(quality, sound, last difficulty). The keys are exactly Pedro's so existing kingdoms load.
Save format v2 adds `wagons` (trade wagons in flight), `cp` (checkpoint: the kingdom at the
start of the latest attack), `diff` (`easy` | `normal`) and `fallen` (set while the defeat
choice is pending). v1 saves load as Easy with no checkpoint.

## Build

```
npm ci
npx cap sync            # copies www/ into ios/ and android/
```

The workflows do the signed builds. Icons and splash come from `assets/*.svg`:
render the PNGs (`icon-only.png`, `icon-foreground.png`, `icon-background.png`,
`splash.png`, `splash-dark.png`) with sharp, then
`npx @capacitor/assets generate --iconBackgroundColor '#1b1410' --splashBackgroundColor '#1b1410'`
(delete the `icons/` folder and `www/manifest.json` it also writes; this app is not a PWA).
The icon is a first pass; an art pass may refine it.

Textures: `www/tex/*.png` are Pedro's procedural textures rendered once
(`node tools/bake-textures.cjs`, needs Playwright with Chromium). `-hi` is used on tablets and
computers, `-lo` (half size) on phones. If a file is missing the page generates it as before.

Testing: open `www/index.html?debug=1` from a local http server to get `window.__sk`
(`step(seconds)`, `startWave()`, `goView()`, `camInside()`, `frames`, `audio`). Without
`?debug=1` there is no hook.

## Orientation

Portrait first. Phones are locked to portrait (iOS `UISupportedInterfaceOrientations` =
portrait; Android `MainActivity` sets portrait when `smallestScreenWidthDp < 600`). iPads
and Android tablets rotate freely; the layout is checked at 768x1024, 1024x768 and 1366x1024.

## What changed from Pedro's original, and why

1. Clean shell: removed the outer wrapper document (the file began with a second
   doctype/html/head/body), the "Pedro ·" title, the `window.claude` authoring hooks and the
   `claude:` meta tag. Viewport fit cover with no zoom, safe-area padding on every edge, no
   text selection, callout, drag or rubber-band scrolling.
2. Defeat no longer deletes the kingdom. The game keeps an autosave checkpoint at the start
   of every attack. When the castle falls the player can go back to just before that attack
   (penalty: a fifth of their gold and food, 60 to 90 seconds to prepare) or start over. The
   choice survives a reload. The message now says "in attack N, after you held off N-1" (the
   old text said "after N attacks" while the Nth attack was still in progress, and kept
   counting after defeat in the test hook).
3. Difficulty: Easy (default on first run) and Normal, chosen on the New kingdom card and
   switchable in the menu. Easy: first attack at 4:00, 110 to 170 s between attacks, smaller
   attacks, enemy strength +4% per attack, knights from attack 5. Normal: first attack at
   3:00, 85 to 145 s, bigger attacks, +6% per attack, knights from attack 3. Neither has a
   strength ceiling, so a kingdom left alone always falls.
4. Phone cost: new default quality "Low" on touch devices (pixel ratio capped at 1.5,
   1024 shadow map with plain PCF filtering, fewer grass tufts, no bloom). The mirror
   `Water` (renders the scene twice) only exists on High; Low and Medium use one animated,
   environment-lit water surface with two scrolling normal layers. Flags wave in the vertex
   shader with an analytic normal instead of rewriting vertices and calling
   `computeVertexNormals()` every frame. Procedural textures are baked once (see above).
   Medium (2048 shadows) and High (mirror water, bloom, pixel ratio 2) stay in the menu.
5. Lifecycle: the render loop stops when the app is hidden and restarts when it returns;
   the AudioContext is suspended on `visibilitychange`, `pagehide` and `freeze` and resumed
   on return and on the first touch, so nothing sounds in the background.
6. Camera: it can never be inside a wall, tower, gatehouse, the keep, a house or an enemy
   fort, on any view or while dragging (pushed to the nearest outside face every frame).
   "Watch battle" and "Follow raid" now look from the far side of the fight, away from the
   castle, or from above when the fight is in the courtyard.
7. Trade wagons in flight are saved and resume after a reload (goods were lost before).
8. Small things: fort labels are 44 px tap targets (were 40); the test hook needs
   `?debug=1`; Android back closes the top dialog or sheet (plain `MainActivity` code,
   `window.__mwBack()`); no network requests (fonts are system fonts, nothing remote).
