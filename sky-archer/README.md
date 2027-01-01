# Sky Archer: Bow Battle

Pedro's games with one hero. The home screen has an island for each game: **Archer** (the archery duel
that started it, `www/index.html`), **Warrior** (from his Bladeborn, `www/battle.js`) and **Dragon** (from his
Hatchfire, `www/flight.js`). The **Grand Quest** leads through all three. One web page, plain canvas, no
libraries, packaged for iOS and Android with Capacitor. Landscape only.

A new game is one more entry in `GAMES`, one more picture in `ISLE` (both in `index.html`) and its own file.
Tests: `art/fights.test.mjs` (parts a to f); store pictures: parts g, h, i, framed by `art/store_hub.py`.

- App ID / bundle ID: `com.arborium.skyarcher` (publisher Arborium App LLC)
- iOS: `.github/workflows/sky-archer-ios.yml` (TestFlight, cloud signing)
- Android: `.github/workflows/sky-archer-android.yml` (signed AAB, optional Play upload)

## App notes (store build)

- **Offline, nothing leaves the device.** The page makes no network requests and uses no
  online runtime. Progress lives in `localStorage` (`pedro-sky-archer-v1-*`, 5 save slots);
  the Records screen ranks the slots on this device.
- **Free.** No ads, no purchases. The daily prize wheel is one free spin a day and every
  slice is a prize; nothing is ever paid or staked.
- **Kid-friendly.** Cartoon fights with bow, sword and dragon: hits make sparks and stars, defeated characters
  pop in a puff of smoke and tumble away. No blood.
- **Touch controls.** Drag back anywhere to aim, let go to shoot. On-screen buttons: pause,
  Jump, Sword/Bow, Shield (once bought), Fire/Ice/Zap/Bomb specials, and walk left/right in
  The Wall and at portals. Keyboard still works on desktop (Space, Q, S/Shift, 1-4, A/D, P).
- **Lifecycle.** Sound unlocks on the first touch; in the background the fight pauses, the
  frame loop stops and audio is suspended.
- **First-play tutorial** (`www/tutorial-kit.js`, copied from `scripts/tutorial-kit`). Three steps in the
  first fight: aim, shoot, dodge. Archers hold their fire until the first hit. New players only; How to
  play has a button to see it again. The opening story now comes after the first win. Test: `tutorial.test.mjs`.
- **Sharing** (`www/share-kit.js`). Share on the title screen, Share my win on the win cards and a
  small Share pill at the portals. Opens the phone's own share sheet with a picture of the hero;
  the game itself sends nothing and gives no reward for it.
- **Settings.** Sound, music, reduce motion (no shake, no hit-stop, fewer particles), hard
  mode, rebirth, reset.
- The art is rendered by our own code in `art/` (see `art/README.md`) into about 4 MB of pictures in
  `www/art`; `www/gfx.js` poses, lights and draws them on the canvas. The simple shapes in `index.html`
  stay as the fallback while a picture is missing.
