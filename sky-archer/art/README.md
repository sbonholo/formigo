# Sky Archer art

Every picture in `www/art` is made here, by code, with free tools. No paid generator, no stock art.

- `sky.cpp`: the 13 skies, the drifting clouds and the mist (ray-marched volumetric clouds and terrain). `g++ -O3 -march=native -fopenmp`, then `sky <scene> 1920 1080 out.ppm 1.3`.
- `bl.py` (shapes, materials, camera, light on Blender's `bpy` and Cycles) with `human.py`, `bows.py`, `creatures.py`, `pets.py`, `islands.py`, `props.py`, `uiicons.py`. Each figure is rendered in parts (head, torso, arm...) with its joint at 0,0, so the game can pose it.
- `atlas.py [sheet,sheet]`: trims, inks and packs the parts into `www/art/*.webp` and writes the frames to `www/art/art.js`.
- `look.test.mjs`: the same pictures of the released game and of this version in a real Chrome, plus frame times.

`www/gfx.js` draws them: it loads each sheet when a world first needs it, keeps half and quarter size copies tinted with the light of that world, and adds light on top.
Font: Lilita One (SIL Open Font License, `www/art/lilita-OFL.txt`).
