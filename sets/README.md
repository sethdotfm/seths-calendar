# Scene sets

Each file here adds scenes to the calendar. A scene is a function `(W, R, n) -> { L, sun, tint }`: picture width in pixels, a seeded random function, samples per pixel. The same scene and seed always give the same picture at any size (360 px for a contact sheet, 2646 px for print).

## How to write one

- Wrap the file in `(() => { 'use strict'; ... Object.assign(SCENES, { name: [fn, { mid: .34, hi: .993 }, samples] }); })();`. Names are camelCase letters only, no underscore or digit, and must not exist in another file.
- Randomness comes only from `R`. Never `Math.random`, dates or anything that depends on `W`. Coordinates run from 0 to 1 (y points down), and line widths and dot sizes are fractions of the picture, never pixels.
- `trace(W, glsl, n, textures, { max, top })` runs `vec3 shade(vec2 p)` on the GPU, n jittered samples per pixel, and returns `{ L, sun, tint }` from x = brightness (0 to about 1.3), y = solid season colour (0 to 1), z = season-coloured tint that keeps the shading (0 to 1). Use `rnd()` inside for soft shadows, depth of field and fog.
- Helpers: read `art.js` lines 60 to 150 and 350 to 379 and the top of `art2.js` (`rr`, `pick`, `coin`, `v2`, `v3`, `canvasTex`, `f` to print a number into GLSL, `tex`, `bake`, `n2`, `fbm`, `ridged`, `clouds`, `S` for smoothstep, `sat`). `MARCH`, `SEA`, `SKY`, `STAR` and `HASH` are worth reading too.
- Simulations may run in JavaScript on a `Float32Array` (up to about 1024 square, under about 5 seconds) and be uploaded with `tex`, or accumulate points into a density buffer. Keep grids fixed, not tied to `W`, and use `CUBIC`/`bic` or linear filtering so nothing looks pixelated in print.
- `mid` is where the median brightness lands and `hi` the white percentile. `develop` in `art.js` adds the film curve and grain.
- `bash try.sh set out-dir "scene scene" 8` renders eight seeds per scene to one contact sheet and reports how alike they are.

## What makes the cut

- Every seed has to look like a different picture, not the same picture nudged. Give each scene at least three structurally different modes (composition, viewpoint, topology, scale, light, positive or negative), then vary the numbers inside each over wide ranges.
- Black and white, with one accent colour. The colour is the subject or does something in the scene. If it would just sit there, leave it out. About half the pictures should have none. Never a plain coloured dot dropped in as decoration.
- It should look like a film still, a great photograph or a fine print: deep blacks, real light, depth, a clear composition with somewhere for the eye to land. Not a textbook figure, a screensaver or a shader demo.
- No visible grids of pixels, seams, clipped edges, banding or noise. No people, animals or faces.
