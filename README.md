# Seth's Calendar

A daily tear-away calendar for 2027, made for Seattle and printed on A5. Each front has the date in ISO 8601, one square picture, a line of philosophy or an old proverb, and the day's sunrise, sunset and moon. Each back will be a ruled diary page, so the torn leaves can be kept.

**Work in progress.** The page fronts, the picture generator and the review app are being built. The diary backs and the full year are not done yet.

## The design

- **Dates** are written the ISO 8601 way: `2027-01-01`, never 1/1/27.
- **Color** follows the seasons and changes at each solstice and equinox: blue in winter, green in spring, orange in summer, red in autumn.
- **The cover** is an analemma: where the sun stands over Seattle at 09:00 standard time, once for each of the 52 ISO weeks of 2027. Each dot takes the color of its season. The positions are calculated, then hung in front of a real mountain in the Enchantments.

## The pictures

No image-generation model is used. Almost every picture is computed by the code here: simulated erosion, ray tracing, optics, fractals, reaction and diffusion, orbital geometry, and then a film-like tone curve and grain. A picture is a scene name plus a seed, and the same pair gives the same composition at any size, from a thumbnail to 600 dpi.

The rest are real photographs: Seth's own, Ansel Adams's work for the US National Park Service, and NASA's *Earthrise*. See [CREDITS.md](CREDITS.md).

## Review the pictures

Open `index.html` in a browser. Press `k` for yes, `j` for no, `u` to undo, `g` for the grid and `?` for the rest. Choices are saved in the browser; Export writes them to `picks.json`.

## Render them yourself

You need Windows, [Git Bash](https://gitforwindows.org), Google Chrome in its default location, and a GPU that supports WebGL 2 with float textures. It was developed on an RTX 2080 Ti.

```bash
perl pool.pl                                  # list every candidate: id, scene, seed, color
bash pool.sh 1000 .8 < pool.txt               # render them at review size into pool/
bash render.sh plates 2646 4 "peaks,1,1259D6" # one picture at 600 dpi: scene, seed, color
bash photos/fetch.sh                          # download the Ansel Adams photographs, slowly
bash photo.sh                                 # crop the photographs for review
bash select.sh                                # drop look-alikes and write pool.js, the review list
bash cover.sh plates/cover.png                # the cover picture
```

| File | What it does |
|---|---|
| `art.js`, `art2.js`, `art3.js` | The scenes and the GPU renderer |
| `photo.js` | Black-and-white printing and cropping for photographs |
| `pages.html`, `days.js` | Page layout, and the quotes with their sources |
| `sky.js`, `notes.js` | Sun times, moon phases, holidays and clock changes |

## Made with

Designed and directed by Seth, built with [Claude Code](https://claude.com/claude-code).

Code is under the [MIT License](LICENSE). Photographs and quotations are not covered by it: see [CREDITS.md](CREDITS.md).
