# Hungry Tornado

Pedro's game, with new graphics (Jan 2027). Open `www/index.html` from any web server; there is no build step. Three.js r170 is in `www/vendor`.

- `www/src/main.js`: game, camera, screens. `world.js`, `models.js`, `town.js`: maps and everything on them. `tornado.js`: the tornado.
- `www/src/materials.js`: surfaces (how rough, how shiny, wet streets, windows with rooms). `www/src/gfx/`: wave spectrum, traced reflections and bounce light, steam, dust, clouds, light rays, lens, mountains, grass, flying leaves.
- Four graphics levels. The first is chosen from the device; the game steps down by itself below 36 pictures a second.
- `?test` opens `window.T` for tests. `bench/` plays and times the game in Chrome and in Safari's engine.
- Sizes, points, what fits the circle and the three maps are Pedro's and unchanged.

## Tornado strength: what is real

| Level | Real wind, mph (km/h) | What the real damage list says | In the game |
|---|---|---|---|
| EF0 | 65 to 85 (105 to 137) | light damage, branches broken | sizes 1 and 2 |
| EF1 | 86 to 110 (138 to 177) | roofs badly stripped, windows broken | size 3 |
| EF2 | 111 to 135 (178 to 219) | large trees snapped or uprooted, cars lifted off the ground | sizes 4 and 5 |
| EF3 | 136 to 165 (220 to 266) | whole floors of well built houses destroyed | sizes 6 and 7 |
| EF4 | 166 to 200 (267 to 322) | well built houses leveled, cars thrown | sizes 8 and 9 |
| EF5 | over 200 (over 322) | tall buildings badly bent out of shape | size 10, growing up to 300 mph |

Real, read at the source on Jan 1 2027:
- Levels, winds, 3-second gusts, estimates made from damage and not measurements: US National Weather Service, https://www.weather.gov/oun/efscale and https://www.weather.gov/spotterguide/tor_basics
- Close to 300 mph as the strongest winds: NOAA, https://www.nesdis.noaa.gov/about/k-12-education/severe-weather/the-most-extreme-weather-america

Game rules, not real: the ten sizes and which level each one gets, the wind inside level EF5, how wide the tornado is and how fast it travels, eating whole towers and the ground, lightning, and how long gusts, shields and the other powers last (the gust lasts 3 seconds like the real measure, but its speed is a game rule).
