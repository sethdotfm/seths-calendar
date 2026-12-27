# Seth's Calendar

A daily tear-away calendar for 2027, made for Seattle and printed on A5. Each front has the date in ISO 8601, one square picture, a line of philosophy or an old proverb, and the day's sunrise, sunset and moon. Each back is a ruled diary page with one question, so the torn leaves can be kept.

<p align="center"><img src="docs/stand-full.jpg" width="560" alt="The calendar on its desk stand, showing the cover: a figure eight of 52 colored dots in front of a black-and-white mountain"></p>

**Work in progress.** The page design is settled. The pictures are being chosen, the stand is being revised, and the quotes and questions for the full year are still to come. Nothing has been printed yet: the stand pictures here are computer renders.

## The pages

![Front and back of one leaf: January 18 with a picture and a quote, and a ruled diary page with a question](docs/page-front-and-back.jpg)

One leaf, front and back. The diary side ends with the date, a space for the time, and a bar showing how much of the year has passed.

![Four calendar pages, one for each season, each with its own accent color](docs/four-seasons.jpg)

One page from each season. Holidays, clock changes, equinoxes and solstices are noted at the foot.

## The design

- **Dates** are written the ISO 8601 way: `2027-01-01`, never 1/1/27.
- **Color** follows the seasons and changes at each solstice and equinox: blue in winter, green in spring, orange in summer, red in autumn.
- **The cover** is an analemma: where the sun stands over Seattle at 09:00 standard time, once for each of the 52 ISO weeks of 2027. Each dot takes the color of its season. The positions are calculated, then hung in front of a real mountain in the Enchantments.

<p align="center"><img src="docs/cover.jpg" width="420" alt="The cover, with the analemma in front of a mountain"></p>

## The stand

A 3D-printed desk stand that leans the calendar back 15 degrees. Two pegs hold the six-hole paper in place, and the ledge carries its weight.

| Side | Without the calendar |
|---|---|
| ![The stand from the side with a full year of paper](docs/stand-side.jpg) | ![The empty stand, with the colored analemma set into its back](docs/stand-analemma.jpg) |

These show an earlier version. The next one has shorter pegs and an analemma you can see from both sides, made from colored cards you can take out and keep at the end of the year. The model files will be added when it is finished.

## Test your printer first

Seven double-sided A5 sheets check a printer before the full run. Each side asks one question, shows good and bad results, and says how to fix a bad one.

[**Download the test sheets (PDF, 8 MB)**](docs/printer-test-sheets.pdf). Print at 100% scale, double-sided, flipped on the long edge.

| Sheet | Front | Back |
|---|---|---|
| 1 | Is it true size, and centered? | Do front and back line up? |
| 2 | Do the holes fit? | Did it flip the right way? |
| 3 | Is the black solid? | Can you write on it? |
| 4 | Do the shadows survive? | Are the grays smooth? |
| 5 | Are these the right colors? | Do the colors stay in place? |
| 6 | Is the small type clear? | Which lines feel right? |
| 7 | Does a real picture hold up? | Is it ready for a whole year? |

[![Overview of all fourteen test pages](docs/printer-test-sheets.jpg)](docs/printer-test-sheets.pdf)

## The pictures

No image-generation model is used. Almost every picture is computed by the code here: simulated erosion, ray tracing, optics, fractals, reaction and diffusion, orbital geometry, and then a film-like tone curve and grain. A picture is a scene name plus a seed, and the same pair gives the same composition at any size, from a thumbnail to 600 dpi.

The rest are real photographs: Seth's own, Ansel Adams's work for the US National Park Service, and a growing set from NASA. See [CREDITS.md](CREDITS.md).

## Review the pictures

Open `index.html` in a browser. Choices, crops and notes are saved in the browser; Export writes them to `picks.json`.

| Key | What it does |
|---|---|
| `k`, `m`, `j` | Yes, maybe, no |
| `c` | Crop a real photo, with its size and print resolution shown live |
| `n` | Write a note about touch-ups or edits; Enter saves |
| `u` | Undo |
| `g` | Grid of decided pictures |
| `?` | All keys |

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
| `art.js`, `art2.js`, `art3.js`, `sets/` | The scenes and the GPU renderer |
| `pool2.txt`, `pool2.sh`, `build-pool.pl` | The second, larger round of pictures and its review list |
| `testsheets.html` | The printer test sheets |
| `photo.js` | Black-and-white printing and cropping for photographs |
| `pages.html`, `days.js` | Page layout, and the quotes with their sources |
| `sky.js`, `notes.js` | Sun times, moon phases, holidays and clock changes |

## Made with

Designed and directed by Seth, built with [Claude Code](https://claude.com/claude-code).

Code is under the [MIT License](LICENSE). Photographs and quotations are not covered by it: see [CREDITS.md](CREDITS.md).
