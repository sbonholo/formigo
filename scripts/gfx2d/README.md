# GFX2D: advanced scenery for the 2D canvas games

`gfx2d.js` is one plain script (no imports, no packages, nothing downloaded). It sets `window.GFX2D`.
It owns one hidden WebGL2 canvas and gives a 2D game pictures to paint with `ctx.drawImage`. The game keeps drawing its characters, HUD, texts and hit areas itself, exactly where they were.

Used by Sky Archer, Santa's Big Night and Stud Rush. Each game ships its own copy in its `www/` (games are self-contained apps): after changing the kit, copy it again to every game.

## What it offers

| Thing | How it is done (plainly) |
|---|---|
| Live layers `bg`, `back`, `over`, `add` | Drawn in a picture 1/3 the size of the game's canvas, about 30 times a second, then stretched by `drawImage`. `bg` is solid, `back` and `over` are see-through (behind and in front of the game's things), `add` is light added on top. |
| `sky` | Four colours top to horizon, twinkling stars, sun or moon with glow. |
| `clouds`, `cloudtop`, `puffs`, `fog`, `steam` | Volumetric: ray-marched through a 32x32x32 noise picture, with a second sample towards the light for shading. `clouds` is a slab seen in perspective, `cloudtop` a map view, `puffs` single clouds where the game says, `fog` a band of mist, `steam` columns rising from points the game gives. |
| `mountains` | A fractal ridge (7 octaves of noise) with lit and shaded sides, snow line, forest, haze; conifers grown tier by tier along the ridge; grass on the edge. Stack several, far to near, with different `par` for parallax. |
| `city` | A skyline that never repeats: towers with set-backs, pitched roofs or masts, windows that go on and off, snow on roofs, haze. With `h` huge and `base` moving it is an endless wall of towers for a game that climbs. |
| `water` | Everything drawn before it is mirrored below the line `hor` and bent by waves from a wave spectrum (JONSWAP + Fourier transform, `WaveSpectrum`, about half a millisecond). One reflected ray a pixel, looked up in the mirror picture (screen space, not real 3D); sun glitter and foam. |
| `lava` | The same wave spectrum moves a crust of dark plates on glowing lava; a lake seen at a low angle, or a cut through it (`side: 1`). |
| `snowfield` | Fractal ground seen from above, lit from one side, with glints. Tiles without a seam in a square picture. |
| `rays` | Beams fanning out from the sun or moon, drifting slowly; each pixel also walks towards the light and is darkened by what stands in the way (`env.occ`, dark parts of `scene.pic`). Screen space. |
| `glow` | A band of light in the air (heat over lava). |
| `flare` | The anamorphic lens: every bright thing in `env.flares` gets a long level streak, a core and two ghosts. Analytic, no blur passes. |
| Particles | Simulated on the graphics chip (transform feedback): `snow`, `rain`, `embers`, `leaves`, `dust`, `sparks`. Wind plus curl noise; they wrap round the screen or are born in a band. |
| `bake(layers, w, h)` | The same layers drawn once at any size into an ordinary canvas the game keeps (sharp mountains, skylines, ground tiles). |
| `lit(canvas, options)` | A sprite lit again, PBR-like: a height is worked out from the sprite's outline and paint (or given as a grey picture), its slope is the normal, then sun, sky and ground light, a highlight by roughness and metalness, and a rim. Keep the result as a sprite. |
| `GFX2D.tree(options)` | A tree grown by rules into a small canvas (`conifer`: tiers; `broad`: each branch splits in two or three). No WebGL needed. |

Every layer's parameters and their defaults are in `GFX2D.layers.<type>.p`, particle kinds in `GFX2D.kinds`; the comments above each layer in `gfx2d.js` say what they mean.
Places are x and y from 0 to 1 of the screen (y down); sizes are in screen heights; colours are `'#rrggbb'` or `[r, g, b]` from 0 to 1.

## Adding it to a game, step by step

1. Copy `gfx2d.js` into the game's `www/` and load it before the game's own script: `<script src="gfx2d.js"></script>`. If the game's tests serve or count files (Stud Rush's playtest does), add the file there too.
2. Make one kit, once:
   ```js
   const FX = window.GFX2D ? GFX2D.create() : null; // { store: 'key' } would remember the last level in localStorage; the three games do not, their tests allow no extra keys
   ```
3. Describe the scene as plain objects, once. Keep references to the layers you will move:
   ```js
   const mist = { type: 'fog', y: 1.04, h: .16, lit: '#ffffff', shade: '#cfe4f8', light: [.7, .1] };
   const SCENE = {
     over: [mist],                                   // in front of the game
     add: [{ type: 'rays', pos: [.7, .1] }, { type: 'flare' }],
     particles: [{ kind: 'snow', target: 'add', n: 300 }]
   };
   const ENV = { t: 0, cam: [0, 0], wind: [0, 0], emit: [], puffs: [], occ: [], flares: [] };
   ```
4. Every frame, before drawing: set what moves, then let the kit draw when it is due (it skips by itself between updates):
   ```js
   let live = false;
   if (FX && FX.ok && FX.level > 0 && !reducedMotion) {
     ENV.t = time; ENV.wind[0] = wind; ENV.flares.length = 0;
     if (explosion) ENV.flares.push([x / W, y / H, 1.5, .3, '#ffb060']);
     FX.resize(canvas.width, canvas.height);       // the canvas size in its own pixels; cheap when unchanged
     FX.update(performance.now(), SCENE, ENV);
     live = FX.ok && FX.level > 0;
   }
   ```
5. Paint the pictures where they belong in the game's own drawing order, in screen space (reset the transform first if the game is inside a camera transform). Each call returns `false` when there is nothing to paint: then draw the old thing.
   ```js
   if (!(live && FX.draw(ctx, 'bg', 0, 0, W, H))) drawOldBackground();
   // ... the game's world ...
   if (live) FX.draw(ctx, 'add', 0, 0, W, H);                       // light on top
   if (!(live && FX.draw(ctx, 'over', 0, 0, W, H, .6, 1))) drawOldMist(); // only the bottom 40 %: less to paint
   ```
6. Call `FX.measure(now)` once a frame while the game is being played (not in menus or when paused). That is what moves the quality level.
7. Baked pictures and lit sprites: make them once (when the screen size or the level changes), keep the canvas, draw it like any image, and give it back with `FX.free(canvas)` when the level ends. Bake before `FX.update` in a frame, never after. Both return `null` when the kit is off: keep the old drawing for that case.
   ```js
   const land = FX.bake([{ type: 'mountains', base: .4, amp: .3, trees: .8 }, { type: 'city', base: .5, h: .08, snowa: 1 }], w, h);
   const roof = FX.lit(roofCanvas, { light: [-.5, -.6, .6], height: roofHeightCanvas, rough: .4 });
   ```

## Quality levels and falling back

- Level 2, full: 1/3 size, 30 updates a second. Level 1, medium: 1/4 size, 15 updates a second, 60 % of the marching steps and particles. Level 0, low: the kit draws nothing and the game must draw what it drew before the kit (always keep that code).
- The kit starts at medium (or at the level stored last time, when `store` is used) and adapts: `measure()` takes the screen's own rhythm from the fastest tenth of recent frames; 60 frames much slower than that (1.4 times) step down, four good checks in a row step up, never back into a level that failed twice in a session. Its own drawing time counts too. It also counts frames over each second of real time: under 45 % of what the screen can show twice running, or under 20 % once, steps down at once; under 12 frames a second the kit switches off for the session (and stores `off` when `store` is given, so a device without a real graphics chip is not tried again).
- `FX.setCap(0 | 1 | 2)` lets the game's own quality setting hold the kit down (Stud Rush: tier 0, 1, 2 give cap 2, 1, 0).
- `FX.ok` is false when WebGL2 is missing, when WebGL is imitated by the processor (SwiftShader, llvmpipe: test machines and a few old devices; `?gfx2d=full` overrides this for tests), a shader does not compile, a GL error shows up after something new was built, or the context is lost. Nothing is thrown and nothing is logged; `FX.reason` says why. `update`, `draw`, `bake` and `lit` then do nothing and return `false` or `null`.
- Less motion: with the system setting on, the kit draws no particles. A game with its own setting should also skip the kit or the moving layers, as the three games do.
- For tests and pictures add `?gfx2d=full`, `medium` or `low` to the address: the level is then fixed and errors are printed to the console.
- `FX.stats()` gives level, picture size, the kit's time per update in milliseconds, the screen rhythm it measured, and how often it stepped down and up.

## Cost and memory

- Each live picture is one more `drawImage` stretched over the game's canvas, so use as few targets as the look needs, and paint only the band you use (`y0`, `y1`).
- A picture that shows only in part of the screen (a sky above a ground line) can also be worked out only there: `scene.clip = { bg: [y0, y1] }` (0 to 1 from the top; Formigo). Paint the same band with `draw`.
- Up to 8 layers a target; a `water` layer needs one more pass.
- Programs are compiled when a new combination of layer types is first drawn (about ten are kept). Change parameters freely; change the list of layer types rarely (per world, not per frame).
- Created on first use only: the 3D noise (32 KB), the wave spectrum, particle buffers (32 bytes a particle). `FX.dispose()` frees everything.
- Baked and lit pictures are ordinary canvases owned by the game: full-size ones cost width x height x 4 bytes. Bake soft things smaller.

## What to check on a new game

- Play is never harder to read: keep light layers gentle over enemies and hazards, keep hazards drawn by the game itself with their own shapes.
- Look at it with `?gfx2d=low` (must be exactly the old game), `medium` and `full`, at phone size, in every world.
- Things the kit cannot know (where chimneys, islands or the sun of a painted backdrop are) are given by the game each frame through `env`.
