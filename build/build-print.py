"""The photographs of the year at print size -> <folder>/art/<id>.jpg, from the originals.

    python build-print.py <print folder> <originals folder> [id ...]

Same crops and tones as build-year.py. Pictures are never enlarged. Each one is compared with the picture on screen.
The generated pictures come from build-accents.py --print <print folder>/art.
"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
from tones import crop_for, retone, square

Image.MAX_IMAGE_PIXELS = None
PRINT = 2646  # 112 mm at 600 dpi
OUT, FULL, ONLY = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]; (OUT / "art").mkdir(parents=True, exist_ok=True)
rows = lambda f: [json.loads(l.rstrip().rstrip(",")) for l in Path(f).read_text("utf-8").split("\n") if l.startswith("{")]
PICKS, CAL = json.loads(Path("../review-picks.json").read_text("utf-8")), json.loads(Path("data/calendar.json").read_text("utf-8")); POOL = {p["id"]: p for p in rows("data/pool.js")}


def gray(f):
    im = ImageOps.exif_transpose(Image.open(f))
    if im.mode.startswith("I"): im = Image.fromarray((np.asarray(im, np.float32) / (257 if np.asarray(im).max() > 255 else 1)).astype("uint8"))  # 16-bit scans
    return im.convert("RGB").convert("L")


def make(y):
    i = y["id"]; p = POOL[i]; src = Path(p["src"]); full = [f for d, n in ((FULL, i), (src.parent / "full", src.stem)) if d.exists() for f in d.glob(n + ".*") if f.suffix != ".part"]
    small = Image.open(src); f = full[0] if full else src; im = gray(f); a, b = im.size[0] / im.size[1], small.size[0] / small.size[1]; note = "" if full else "no original"
    im = square(im, crop_for(i, p, PICKS, CAL)); dpi = round(min(PRINT, im.size[0]) / 112 * 25.4)
    if im.size[0] > PRINT: im = im.resize((PRINT, PRINT), Image.LANCZOS)
    tone = CAL.get("tone", {}).get(i)
    if tone: im = retone(im, **tone).convert("L")
    seen = np.asarray(Image.open(y["src"]).convert("L").resize((128, 128), Image.BOX), np.float32); now = np.asarray(im.resize((128, 128), Image.BOX), np.float32); diff = float(np.abs(seen - now).mean())
    if abs(a / b - 1) > .01: note += f" shape {a:.3f} not {b:.3f}"
    im = im.point([min(255, max(0, round((v - 127.5) * 1.06 + 127.5))) for v in range(256)])  # the contrast pages.html adds to photographs on screen
    im.save(OUT / "art" / f"{i}.jpg", quality=94, dpi=(dpi, dpi)); return [y["date"], i, dpi, round(diff, 1), note.strip()]


todo = [y for y in rows("data/year.js") if y["photo"] and (not ONLY or y["id"] in ONLY)]
with ThreadPoolExecutor(4) as ex: done = list(ex.map(make, todo))
Path(OUT / "photos.json").write_text(json.dumps(done, indent=0), "utf-8")
print(len(done), "photographs; below 300 dpi:", [d for d in done if d[2] < 300]); print("look at these:", *[d for d in done if d[3] > 4 or d[4]], sep="\n")
