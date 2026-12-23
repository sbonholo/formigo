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
the `<title>` and `<h1>` in `www/index.html`, the legal pages, this file (the icon, the splash
and the in-game text carry no name).
Do not change the bundle ID once the app exists in a store.

Candidate names if "Moatwarden" is not kept, searched on 2026-11-30 (general web search, and
searches limited to the App Store, Google Play, Steam and itch.io; no game with the exact name
was found, but this is not a trademark search): "Kingsmoat", "Bluecap Keep", "Moatborough".
"Gatewarden" was rejected: a fortress defence game with that name is on itch.io.

## Saves

`localStorage['pedro-stonekeep']` (the kingdom) and `localStorage['pedro-stonekeep-settings']`
(quality, sound, last difficulty). The keys are exactly Pedro's so existing kingdoms load.
Save format v2 adds `wagons` (trade wagons in flight), `cp` (checkpoint: the kingdom at the
start of the latest attack), `diff` (`easy` | `normal`) and `fallen` (set while the defeat
choice is pending). v1 saves load as Easy with no checkpoint. The art pass added optional
fields inside the same v2 save (old saves load without them): `works` (royal works built),
`feasts`, `mercs` (sellsword companies hired), `beaten` (attacks beaten), `rank`, `nextFrom`
and `nextA` (who attacks next) and `waveGap`. Older saves may carry `tutI`, and older settings
`tut: 1`, from the first guide; both now only mean "not a new player".
`localStorage['moatwarden-tutorial']` holds the first-play tutorial: `1` once finished or skipped,
`p0` to `p2` for the step to go on from.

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
The icon and splash are original art for this game: the castle's blue-roofed gate tower on
its ring of moat water at golden hour (`assets/icon.svg`; `fg.svg` and `bg.svg` are the two
Android adaptive layers; `splash.svg` is the tower alone on the dark leather colour, no name
on it, so a rename does not touch it). The title screen crest is the same tower.

Textures: `www/tex/*.png` are Pedro's procedural textures rendered once
(`node tools/bake-textures.cjs`, needs Playwright with Chromium). `-hi` is used on tablets and
computers, `-lo` (half size) on phones. If a file is missing the page generates it as before.

Fonts: `www/fonts/display.woff2` is a subset of Almendra Bold (by Ana Sanfelippo) used for
titles, and `www/fonts/text.woff2` is a subset of Nunito, weights 600 to 900 (by Vernon Adams
and the Nunito Project Authors) used for all other text and numbers. Both are under the SIL
Open Font License 1.1; the licence texts ship beside them (`OFL-Almendra.txt`,
`OFL-Nunito.txt`). Almendra has a reserved font name, so the subset is named "Keep Display"
inside the file and "MW Display" in the CSS. 48 KB together, basic Latin and Latin-1. They
were subset with fontTools (`pyftsubset`, woff2, no hinting) from the Google Fonts sources.

Testing: open `www/index.html?debug=1` from a local http server to get `window.__sk`
(`step(seconds)`, `startWave()`, `goView()`, `setTod(0..1)` to pin the time of day,
`setQuality()`, `info` (draw calls and triangles of the last frame, shadow pass included),
`camInside()`, `frames`, `audio`, `sfx`, `tut`). With `?debug=1` the page also keeps
`window.__perf` (script and render milliseconds per frame). Without `?debug=1` there is no hook.

Balance: `node tools/balance.cjs <easy|normal> <idle|active|active2|savvy> [runs] [capSeconds]`
plays a new kingdom through the real page (it taps New kingdom, picks the difficulty, skips
the tutorial and then presses the sheet buttons a player would, or nothing) and prints how long
the kingdom survives. Needs Playwright with Chromium. Results of the last run are in
"Art, first-run and late-game pass" below.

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

## Art, first-run and late-game pass

What was added on top of the store-readiness pass, and why. The loop, the castle and the
three forts are Pedro's; this pass is about how the game looks, sounds, teaches and ends.

1. First minutes. A new player's first kingdom opens with a three-step tutorial played for
   real (`www/tutorial-kit.js`, a copy of `scripts/tutorial-kit/`, the same file in every game):
   drag to look around, hire a spearman, plant a farm. A hand points at the exact control, a
   small cheer follows each step, Skip is always visible and a Next button comes up after a
   few seconds so nobody gets stuck. The first attack waits while it runs (for at most four
   minutes of game time). It is offered once, a device that already has a kingdom never sees
   it, and Menu, How to play can open it again. Test: `tutorial.test.mjs`.
2. Time of day. A day lasts eight minutes of game time: morning, noon, Pedro's golden hour,
   sunset, a blue night with a moon and stars, dawn. The Sky add-on is now only used once, to
   bake the environment map; what the player sees is a painted sky dome (one draw call) whose
   horizon is always the fog colour, so the far hills melt into it. At night the windows,
   torches, mine lanterns and beacons glow and throw pools of warm light on the ground.
3. Draw calls. The village is five instanced meshes instead of six meshes per house; farms,
   fences, torches, the royal terrace, the king and queen, market awnings, the mine cart,
   lanterns and flag poles are merged; the 140 smoke sprites became one particle system (two
   draw calls) that also draws dust, sparks, flames, glows, fireworks and confetti. This paid
   for everything else in this list: Low now draws about half the calls it did (numbers below).
4. Readability. Soldiers are drawn up to 1.5 times bigger when the camera is far away, stand
   on a soft blue or red ring, and wear brighter team colours; villagers wear seven colours.
   Hits spark, the gate shakes, feet raise dust, arrows are larger. When an attack is beaten
   the army cheers and a banner says what it cost. A foam line marks every shore.
5. HUD. One panel style (dark leather, gold hairline), one icon family, the two bundled fonts.
   Resources sit in one bar and show "+140" or "-25" when they change in a step. The watch
   chip names the fort that will attack a minute ahead (its label on the map says so too),
   turns amber, then red with a drumbeat and a red edge on the screen for the last seconds;
   during a fight it becomes a blue-against-red bar and a tap flies to the battle. Sheets are
   two-column cards (35 to 45 percent of a phone screen, was 55). Tapping something you cannot
   afford says what is missing and how to get it. Every control is at least 44 px (the watch
   chip is 32 px tall with a 48 px touch area).
6. Late game. A second Build tab, Royal works, gives gold somewhere to go and changes how the
   castle looks: Windmill (farms +40% food), Royal banners (soldiers +10% damage), Market
   fountain (market gold +50%), Bell tower (villagers arrive twice as fast, room for 12 more),
   Wall beacons (wall archers +40% damage), War hall (eight levels, every soldier +8% health
   and damage per level), Golden roofs and the Royal feast (heals the army, fireworks). Army
   has Sellswords: five soldiers for gold alone, for when villagers or food run short. Every
   captured fort puts a golden trophy under its banner on the keep terrace, flies your flag
   and sets off fireworks; taking the third one brings the "whole land is yours" celebration.
   All of it earns glory, which raises a rank (Squire to Warden of the Land) shown in the
   Royal works tab, the menu and the welcome line.
7. Sound. Still fully synthesized, no audio files: birds by day (a dawn chorus in the
   morning), crickets and an owl at night, war drums while enemies are near, a countdown drum,
   sparks, thuds on the gate, ticks for the buttons, hammers for building, a wagon bell, a
   short fanfare with a cheer for victories and a longer one for a captured fort. One
   AudioContext, suspended in the background exactly as before.
8. Identity. New icon and splash (see Build) and the tower crest on the title screen.

Cost of the Low preset, 390 x 844 at pixel ratio 1.5, draw calls and triangles of one frame
including the shadow pass, script time per frame in the software-rendering test rig (frame
rate there means nothing, so cost is judged by these three):

| Scene | Draw calls before | after | Triangles before | after | Script ms before | after |
|---|---|---|---|---|---|---|
| New kingdom, castle view | 216 | 106 | 472k | 462k | 1.2 | 1.2 |
| Battle (5 waves), battle view | 119 | 80 | 480k | 480k | 0.7 | 0.9 |
| Minute 26 save, castle view | 260 | 115 | 524k | 517k | 1.3 | 1.1 |
| Minute 26 save, village view | 263 | 84 | 520k | 515k | 1.0 | 0.9 |
| Minute 26 save, battle | 161 | 78 | 549k | 535k | 1.35 | 1.0 |

Balance (`tools/balance.cjs`, two runs each, capped at 60 minutes). Idle: Easy falls at
18.6 to 20.6 minutes, Normal at 11.2 to 12.8. Attentive (the original button set): Easy survives the
60 minute cap (attack 27), Normal falls at 28.4 to 29.4 minutes in attack 15 (28.3 to 28.4
before this pass: unchanged within run-to-run noise). A player who also uses the late-game
tools (savvy): Easy survives the cap with the works built, Normal falls at 29.5 to 30.8 minutes.
Neither difficulty has a strength ceiling, so a kingdom still always falls in the end.
