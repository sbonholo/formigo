# Santa's Big Night

Pedro's Christmas game: build toys with the elves in the workshop, then fly the
sleigh over the town and drop a present down every chimney before sunrise.
One web page (`www/index.html`, canvas, no libraries), packaged for iOS and
Android with Capacitor. Portrait only.

- App ID / bundle ID: `com.arborium.santasbignight` (publisher Arborium App LLC)
- Status: staged, NOT yet created in the stores (waiting for the owner's go)
- iOS: `.github/workflows/santas-big-night-ios.yml` (manual)
- Android: `.github/workflows/santas-big-night-android.yml` (manual)

## What is in the game

- **Workshop:** tap + and - to give elves a job, tap a bench to help, spend
  cookies in the Elf shop (hire an elf, better tools, fast reindeer, long night).
- **Night flight:** drag anywhere to steer, fly over a chimney to drop a present,
  wait while a window is lit, stay out of snow clouds, finish before sunrise.
  New things arrive one Christmas at a time: a snowman who gives more time (2),
  a northern-lights speed lane (3), twin houses that need two presents (4).
- **Stars:** one to three per Christmas. The main run is 12 Christmases (36 stars),
  shown on the Christmas map; any won Christmas can be played again for more stars.
- **My tree:** every star hangs an ornament (tap them, they ring). Lights at 6
  stars, presents at 12, a toy train at 24, and the big star lights up at 36,
  with a thank-you card. After Christmas 12 the game goes on as bonus years.

Everything is drawn in code and every sound is synthesized: no images, fonts or
audio files, no network requests, no ads, no purchases, no data collected.

## Notes for whoever edits it

- **Sizes** are in `rem`: phones 16px, small tablets 20px, big tablets 24px.
  Canvas drawing uses the same scale (`U`) and the safe-area insets (`SA`).
- **Save:** `localStorage` key `pedro-santas-big-night-v1`. The first version's
  fields are unchanged; `play`, `orn`, `seen` and `end` are new and optional, so
  old saves load as they are.
- **Sound** starts on the first touch and sleeps with the game when the app goes
  to the background (`sleep()` / `wake()`).
- **Sharpness** follows the device up to 3x and steps down by itself on slow
  phones (`quality()`).
- After editing `www/index.html`, run `npx cap sync`.

## Playtests

`tools/playtest/` holds Playwright scripts (Playwright is not part of the app
build; a global install is enough). They serve the page locally, read the game
state through a hook injected only into the served copy, and play with real
touch events.

    node tools/playtest/checks.js            # old saves, safe areas, zoom guards, sound, tap targets
    node tools/playtest/play.js p390 3       # touch-only run of Christmas 1 to 3
    node tools/playtest/playlong.js          # all 12 Christmases, replays, both ending cards
    node tools/playtest/smoke.js p360 t768   # a screenshot of every screen
    node tools/playtest/store.js out/        # the six store screenshots, 1290x2796

## App notes

- **Age rating form:** cartoon Santa, elves and reindeer; no violence, nothing
  scary, no bad language; no chat, links, ads, purchases, accounts or data
  collection. The only pressure is a gentle timer.
- **Not yet checked on real devices:** notch and home-bar spacing on Android
  (the page reads `env(safe-area-inset-*)` and the `--safe-area-inset-*`
  variables), and sound with the iPhone ring switch on silent.
