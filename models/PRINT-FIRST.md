# Print the stand and the book box

Printer: Bambu Lab P2S, 0.4 mm nozzle, textured plate. Everything is PETG HF, 0.20 mm layers, no supports. Dry the filament first. Each file opens in Bambu Studio already sliced.

## 1. Measure the paper

**These files fit six-hole paper 141 x 209 mm, with the hole centers 7.8 mm from the edge.** "A5" on the label is not enough: real A5 is 148 x 210 mm, and planner paper is often narrower. Measure the width, the height and the hole position first. For other paper, change `PAGE_W`, `PAGE_H` and `HOLE_EDGE` in `stand/make_stand.py`, and `PAGE_W` and `PAGE_H` in `box/make_box.py`.

Stack 50 of the punched sheets, press lightly, and measure the height. The whole calendar (367 sheets) is 7.34 times that.

| 50 sheets measure | What to do |
|---|---|
| up to 7.6 mm | Print everything as it is. |
| 7.6 to 7.7 mm | Print the stand. Don't print the box yet: it needs to be deeper. |
| over 7.7 mm | Print neither yet: the stand's pins and ledge need to grow too. |

These files are made for 7.48 mm, measured on 2026-12-28. That makes the whole calendar 54.9 mm thick, and the box is 57.0 mm deep inside. 152 printed sheets took up 22.75 mm of the pins, which is the same thickness a sheet.

If a part has to grow, change `STACK` in `box/make_box.py`, or `D_PEG_LEN` and `D_LEDGE` in `stand/make_stand.py`. Run the script with FreeCAD's Python and slice again.

## 2. Print in this order

The stand and its gauge are solid (100% infill). Wash the plate with dish soap and hot water first: the pins are narrow and need a clean plate.

| | File | Filament and AMS slot | Time | Weight |
|---|---|---|---|---|
| 1 | `stand/stand-fit-gauge.3mf` | 1 bone white | 46 min | 23 g |
| 2 | `box/box-fit-test.3mf` | 1 bone white | 1 h 13 min | 25 g |
| 3 | `stand/stand-body.3mf` | 1 bone white | 8 h 39 min | 361 g |
| 4 | `stand/stand-color-plates.3mf` | 1 blue, 2 green, 3 yellow, 4 red | 1 h 7 min | 32 g |
| 5 | `box/box-body.3mf` | 1 bone white, 2 blue **then green**, 3 yellow, 4 red | 5 h 25 min | 277 g |
| 6 | `box/box-rim.3mf` | 1 bone white **then blue**, 2 green, 3 yellow, 4 red | 53 min | 23 g |
| 7 | `box/box-lid.3mf` | 1 bone white | 2 h 40 min | 67 g |

Total: about 21 h and 810 g, of which about 765 g is bone white.

## 3. Check the two test prints

- **Stand gauge:** skip it if its pins have already printed well and fit your paper; the pins have not changed. It is the first 6.5 mm of the stand, sliced the same way. Both pins must stay flat on the plate. Trim the brim off the pins, then check that real sheets drop onto both and lift off freely.
- **Box fit test**, four pieces:
  - The U-shaped piece is as wide inside as the box. Multiply your measured height by 7.34 and check that this much paper slips in.
  - Press the thin loop into the box loop, hooks down, until it clicks. It should stay.
  - The lid loop must click on and pull off with two fingers. The real lid is a little easier.

If something binds or falls off, stop and change the files before the long prints.

## 4. Two prints pause for a spool swap

- **Box body** pauses after 1.0 mm. Take **blue** out of slot 2, put **green** in, resume. The screen keeps showing blue; that is fine.
- **Box rim** pauses after 16.2 mm. Take **bone white** out of slot 1, put **blue** in, resume.

The slot you change is not in use at that moment. Put the slots back as listed before the next print.

## 5. Put it together

1. Slide one color plate into the stand from its right side, colors to the front. Turn the stand around and do the same at the back. The big rounded corner goes in first, at the bottom.
2. Press the rim into the box with the long blue bar at the front cover. It fits only one way and is meant to stay.
3. The lid clicks on, also only one way. Don't lift a full box by its lid.
