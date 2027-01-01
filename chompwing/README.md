# Chompwing (was Hatchfire)

Pedro's dragon game: hatch tiny, eat everything, grow huge. Work in progress on the branch `chompwing`, not an app yet.

- `www/`: the whole game, plain files, no build. Open `www/index.html` through any web server.
  `data.js` kingdoms, foes, bosses, powers, dragons, prices; `game.js` rules, drawing of a flight, screens; `gfx.js` pictures; `audio.js` live sound.
- `tools/art.py <web game's art folder> www/art`: makes the pictures (own skies, autumn and witch islands).
- `look.test.mjs`: pictures before and after with the `Tutorial test` workflow.
- `tools/sim.mjs`, `tools/fly.mjs`: a robot plays the real rules without a screen, to check difficulty and dead ends.
