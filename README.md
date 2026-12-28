# Seth's Calendar

A daily tear-away calendar for 2027, made for Seattle and printed on A5. Each front has the date in ISO 8601, one square picture, something to read, and the day's sunrise, sunset and moon. Each back is a ruled diary page with one question, so the torn leaves can be kept.

<p align="center"><img src="docs/family.jpg" width="800" alt="The calendar on its desk stand beside its storage box, with three loose pages in front"></p>

**The year is finished.** All 365 days have their picture, their words and their question, and the print file is built. One test page has been printed, and it looked great. The full run, the stand and the box have not been printed yet, so their pictures here are computer renders.

## The pages

![Front and back of one leaf: a day with a picture and a quote, and a ruled diary page with a question](docs/page-front-and-back.jpg)

One leaf, front and back. The diary side ends with the date, a space for the time, and a bar showing how much of the year has passed. Small print names the photographer or the technique behind the picture. An unusual word gets a faint dotted line on the front and its meaning on the back.

![Four calendar pages, one for each season, each with its own accent color](docs/four-seasons.jpg)

One page from each season. Holidays, clock changes, equinoxes and solstices are noted at the foot.

![The opening letter and the last page](docs/first-and-last.jpg)

A letter waits on the back of the cover. The last leaf is January 1, 2028. Its picture is the daylight of 2027, one day at a time, with a dot for each full moon. The two steps are the clock changes.

The stack is 367 leaves: the cover, 365 days and the last page.

## The design

- **Dates** are written the ISO 8601 way: `2027-01-01`, never 1/1/27.
- **Color** follows the seasons and changes at each solstice and equinox: blue in winter, green in spring, orange in summer, red in autumn.
- **The cover** is an analemma: where the sun stands over Seattle at 09:00 standard time, once for each of the 52 ISO weeks of 2027. Each dot takes the color of its season. The positions are calculated, then hung in front of a real mountain in the Enchantments.

<p align="center"><img src="docs/cover.jpg" width="420" alt="The cover, with the analemma in front of a mountain"></p>

## The stand and the book box

Both are 3D-printed in PETG on a Bambu Lab P2S with one AMS. These pictures are renders.

| The stand | The rear |
|---|---|
| ![The stand holding the full calendar](docs/stand-front.jpg) | ![The rear of the stand, with colored dots, and one color plate lying beside it](docs/stand-rear.jpg) |

The stand leans the calendar back, and two pins hold the six-hole paper. The analemma shows on both sides. Its dots are holes in the back, and a thin plate in four colors sits behind each face. The plates slide out, so you can keep them when the year is over.

| The box, closed | The box, open |
|---|---|
| ![A closed box shaped like a book, with the analemma and 2027 on its spine](docs/box-closed.jpg) | ![The open box with the pages standing out of it and four season colors along the rim](docs/box-open.jpg) |

The torn pages end up in a box shaped like a book. The colors along the rim line up with the pages of each season.

**To print them,** start with [`models/PRINT-FIRST.md`](models/PRINT-FIRST.md). It says how to measure your paper and which test pieces to print first. The [`models/`](models) folder has sliced files for the P2S, STEP files to edit, and the scripts that made them. Everything together takes about 17.5 hours and 680 g of filament. None of it has been printed yet.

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

No image-generation model is used. Of the 365 pictures, 204 are computed by the code here: simulated erosion, ray tracing, optics, fractals, reaction and diffusion, orbital geometry, and then a film-like tone curve and grain. A picture is a scene name plus a seed, and the same pair gives the same composition at any size, from a thumbnail to 600 dpi.

The color tells you which is which: every computed picture carries its season's color, often as one simple shape, and real photographs are always black and white.

The other 161 are real photographs: four of Seth's own, one to open each season, and public-domain work by Ansel Adams, other early photographers, NASA, the National Park Service and museums. See [CREDITS.md](CREDITS.md).

## The words

About half are on meaning and how to live, from Ecclesiastes to Kierkegaard. The rest are mostly old proverbs from many languages, with a few facts. Sources are printed under each one and listed with links in `words/`. The questions on the back are meant to sound like a friend asking, and to be worth reading again years later.

Quotations were checked for US copyright only. A few translations are our own.

## Look through the year

Open `app/year.html` in a browser to turn the pages, front and back. `app/words.html` lists every line of text, and `app/letter.html` is the opening letter. Notes and edits are saved only when `python app/serve.py` is running.

## Review the pictures

Open `app/index.html` in a browser. Choices, crops and notes are saved in the browser; Export writes them to `picks.json`.

| Key | What it does |
|---|---|
| `k`, `m`, `j` | Yes, maybe, no |
| `c` | Crop a real photo, with its size and print resolution shown live |
| `n` | Write a note about touch-ups or edits; Enter saves |
| `u` | Undo |
| `g` | Grid of decided pictures |
| `?` | All keys |

## Render them yourself

You need Windows, [Git Bash](https://gitforwindows.org), Google Chrome in its default location, Python with Pillow and NumPy, and a GPU that supports WebGL 2 with float textures. It was developed on an RTX 2080 Ti.

Run everything from the project folder:

```bash
perl art/pool.pl                                  # list every candidate: id, scene, seed, color
bash art/pool.sh 1000 .8 < data/pool.txt          # render them at review size into pool/
bash art/render.sh plates 2646 4 "peaks,1,1259D6" # one picture at 600 dpi: scene, seed, color
bash photos/fetch.sh                              # download the Ansel Adams photographs, slowly
bash art/photo.sh                                 # crop the photographs for review
bash art/select.sh                                # drop look-alikes and write data/pool.js, the review list
bash art/cover.sh plates/cover.png                # the cover picture
python build/build-accents.py                     # add the season's color to each computed picture
python build/build-year.py                        # put pictures and words on their dates: data/year.js
```

| Folder | What's in it |
|---|---|
| `art/` | The scenes and the GPU renderer that draws them, and the black-and-white printing for photographs |
| `build/` | Scripts that turn pictures and words into finished pages and print files |
| `data/` | Which picture goes on which date, every line of text, credits, holidays and the picture lists |
| `layout/` | Page designs: the days, the last page, the printer test sheets, and sun and moon times |
| `app/` | The review pages: choose pictures, turn through the year, edit words and the letter |
| `docs/` | The website, and the pictures in this README |
| `models/` | The stand and the box, ready to print |
| `photos/`, `pool/`, `plates/`, `year/` | Photographs, computed pictures, the cover, and the final picture for each date |
| `words/` | The quotes and questions, with their sources |

## Made with

Designed and directed by Seth, built with [Claude Code](https://claude.com/claude-code).

Code is under the [MIT License](LICENSE). Photographs and quotations are not covered by it: see [CREDITS.md](CREDITS.md).
