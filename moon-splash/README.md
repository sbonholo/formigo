# Moon Splash

A baby orca wants to touch the Moon. One finger: hold to dive, let go to fly, hold in the air to spin.

- 5 worlds, 20 stages: 15 routes with an end and 5 bosses. Each has three crescents (finish, three pearls or a fast win, one challenge).
- No build step: `www/` is the whole game. Serve it over http and open `index.html`. three.js r170 is in `www/vendor` (MIT).
- `www/src/sim.js` and `boss.js` are the rules with no graphics, `stages.js` the stages, the rest draws and sounds. All art, music and sound are made in code.

## Robots that play it

```
node test/play.mjs all 1 .15     # a good but clumsy player, every stage
node test/random.mjs 12          # presses at random; must still finish every stage
node test/reach.mjs all 200      # how often luck finds each pearl, friend and challenge
node test/pearls.mjs 1-1,1-2 4   # a robot that goes after them
```

## Apps

- iPhone and Android with Capacitor (`ios/`, `android/`), `com.arborium.moonsplash`, publisher Arborium App LLC. Workflows run by hand: `moon-splash-ios`, `moon-splash-android`, `moon-splash-listing`. None of them submits for review. Answers for the stores: `STORE.md`.
- `share-kit.js` (sharing behind a grown-up sum) and `tutorial-kit.js` (first dive) are the shared kits. Android Back: `MainActivity` asks `window.moonBack()`.
- The app carries no personal names. Saves in `localStorage` (`moon-splash-v2`).
