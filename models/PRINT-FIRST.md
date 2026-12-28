# Print the stand and the book box

Printer: Bambu Lab P2S, 0.4 mm nozzle, textured plate. Everything is PETG HF, 0.20 mm layers, no supports. Dry the filament first. Each file opens in Bambu Studio already sliced.

## 1. Measure the paper

Stack 50 of the punched sheets, press lightly, and measure the height. The whole calendar (367 sheets) is 7.34 times that.

| 50 sheets measure | What to do |
|---|---|
| up to 7.2 mm | Print everything as it is. About 7.0 mm is expected, so the box is a close fit. |
| 7.2 to 7.7 mm | Print the stand. Don't print the box yet: it needs to be deeper. |
| over 7.7 mm | Print neither yet: the stand's pins and ledge need to grow too. |

If a part has to grow, change `STACK` in `box/make_box.py`, or `D_PEG_LEN` and `D_LEDGE` in `stand/make_stand.py`. Run the script with FreeCAD's Python and slice again.

## 2. Print in this order

| | File | Filament and AMS slot | Time | Weight |
|---|---|---|---|---|
| 1 | `stand/stand-fit-gauge.3mf` | 1 bone white | 34 min | 15 g |
| 2 | `box/box-fit-test.3mf` | 1 bone white | 1 h 12 min | 24 g |
| 3 | `stand/stand-body.3mf` | 1 bone white | 5 h 14 min | 231 g |
| 4 | `stand/stand-color-plates.3mf` | 1 blue, 2 green, 3 yellow, 4 red | 1 h 12 min | 34 g |
| 5 | `box/box-body.3mf` | 1 bone white, 2 blue **then green**, 3 yellow, 4 red | 5 h 39 min | 283 g |
| 6 | `box/box-rim.3mf` | 1 bone white **then blue**, 2 green, 3 yellow, 4 red | 53 min | 23 g |
| 7 | `box/box-lid.3mf` | 1 bone white | 2 h 44 min | 67 g |

Total: about 17 h 30 min and 680 g, of which about 635 g is bone white and 23 g is waste.

## 3. Check the two test prints

- **Stand gauge:** real sheets must drop onto both pins and lift off freely.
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
