"""accents.json -> pool/accent/*.webp, and points pool.js at them. Run after build-pool.pl.

Every generated picture carries its season's color. Where the scene has none, accents.json adds a simple shape.
"moved" pictures changed season: the old accent color is swapped for the new one. Photos never get a color.
"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from accent import C, hexc, put
from retouch import AFTER, FIX

PRINT, SCREEN = 2646, 1600  # 112 mm at 600 dpi, and the size the review app shows
PAPER = Path(sys.argv.pop(sys.argv.index("--print") + 1)) if "--print" in sys.argv else None  # a folder for print-size JPEGs; pool/ and pool.js stay as they are
ONLY = [a for a in sys.argv[1:] if a != "--print"]  # ids to redo; everything when empty


def swap(im, a, b):
    """A picture is gray plus some amount of its accent: keep the gray, change the accent."""
    v = np.asarray(im.convert("RGB"), np.float32) / 255; ca, cb = hexc(C[a]), hexc(C[b])
    k = (v.max(2) - v.min(2)) / (ca.max() - ca.min()); k = np.where(k < .03, 0, k)[..., None]
    return Image.fromarray((255 * ((v - k * ca).mean(2, keepdims=True) + k * cb)).clip(0, 255).astype("uint8"))


def main():
    todo = json.loads(Path("data/accents.json").read_text("utf-8")); Path("pool/accent").mkdir(exist_ok=True)
    lines = Path("data/pool.js").read_text("utf-8").split("\n"); jobs = []
    for n, line in enumerate(lines):
        if not line.startswith('{"id"'): continue
        p = json.loads(line.rstrip().rstrip(",")); big = Path(f'../masters/{p["id"]}.webp').exists(); a = todo.get(p["id"]) or ({"season": p["season"]} if big else None)
        if not a: continue
        if p["kind"] != "photo":
            src, out = f'../masters/{p["id"]}.webp' if big else f'pool/{p["id"]}.webp', f'pool/accent/{p["id"]}-{a["season"]}.webp'
            jobs.append((src, out, a, p.get("was", p["season"]))); line = line.replace(f'"src":"{p["src"]}"', f'"src":"{out}"')
        if p["season"] != a["season"]: line = line.replace(f'"season":"{p["season"]}"', f'"season":"{a["season"]}","was":"{p["season"]}"')
        lines[n] = line

    def make(j):
        src, out, a, was = j; im = Image.open(src).convert("RGB"); fix = FIX.get(Path(src).stem); im = fix(im) if fix else im
        if im.size[0] > PRINT: im = im.resize((PRINT, PRINT), Image.LANCZOS)  # drawn larger, then shrunk: smooth edges
        if a.get("gray"): im = im.convert("L").convert("RGB")  # drop the color the scene drew itself, keep only the shape
        elif was != a["season"]: im = swap(im, was, a["season"])
        if "shape" in a: im = put(im, a["season"], *a["shape"])
        if Path(src).stem in AFTER: im = AFTER[Path(src).stem](im)
        if PAPER: im.save(PAPER / (Path(src).stem + ".jpg"), quality=93, subsampling=0, dpi=(600, 600)); return
        if im.size[0] > SCREEN: im = im.resize((SCREEN, SCREEN), Image.LANCZOS)
        im.save(out, quality=90)
    with ThreadPoolExecutor(5) as ex: list(ex.map(make, [j for j in jobs if not ONLY or Path(j[1]).name.rsplit("-", 1)[0] in ONLY]))
    if PAPER: return
    Path("data/pool.js.new").write_text("\n".join(lines), "utf-8", newline="\n"); Path("data/pool.js.new").replace("data/pool.js")
    print(len(jobs), "pictures")


if __name__ == "__main__": main()
