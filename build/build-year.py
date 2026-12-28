"""calendar.json (a picture for every date) + the words -> year.js for pages.html and year.html, with cropped photos in year/.

    python build-year.py [picks file]
"""
import csv, hashlib, html, json, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageOps
from tones import crop_for, retone, square

PICKS = json.loads(Path(sys.argv[1] if len(sys.argv) > 1 else "../review-picks.json").read_text("utf-8"))
CAL = json.loads(Path("data/calendar.json").read_text("utf-8")); DATES = CAL["dates"]
POOL = {p["id"]: p for p in (json.loads(l.rstrip().rstrip(",")) for l in Path("data/pool.js").read_text("utf-8").split("\n") if l.startswith('{"id"'))}
OUT = Path("year"); OUT.mkdir(exist_ok=True)
words = {}
for f in sorted(Path("words").glob("*.tsv")):
    if f.stem == "plan": continue
    for r in csv.DictReader(f.open(encoding="utf-8-sig", newline=""), delimiter="\t"):
        if r.get("date") and r.get("front") and r.get("question"): words[r["date"]] = [r["front"].replace(" / ", "<br>"), r["source_line"], r["question"]]
for d, _, a, b, c in re.findall(r"\['(2027-\d\d-\d\d)', '([^']*)', '([^']*)', '([^']*)', '([^']*)'\]", Path("data/days.js").read_text("utf-8")): words[d] = [a, b, c]  # finished pages win
jsonl = lambda f: [json.loads(l) for l in Path(f).read_text("utf-8").splitlines() if l.strip()] if Path(f).exists() else []
gloss, more, EDIT = {}, {}, PICKS.get("text", {})  # Seth's edits from words.html win over everything
for r in jsonl("words/polish.jsonl"): words[r["date"]] = [r["front"].replace(" / ", "<br>"), r["source"], r["question"]]
for r in jsonl("words/glossary.jsonl"): gloss.setdefault(r["date"], []).append([r["word"], r["meaning"]])
tidy = lambda t: html.escape(t.strip(), quote=False).replace("\n", "<br>")
for d, e in EDIT.items():
    if d not in words: continue
    words[d] = [tidy(e[k]) if k in e else old for k, old in zip(("front", "source", "ask"), words[d])]
    if "gloss" in e: gloss[d] = [[a.strip(), b.strip()] for a, b in (l.split(":", 1) for l in e["gloss"].split("\n") if ":" in l)]
    m = {k: [t.strip() for t in e[k].split("\n") if t.strip()] for k in ("credit", "note") if k in e}
    if m: more[d] = m
key = lambda *a: hashlib.sha1(json.dumps(a).encode()).hexdigest()[:8]


def picture(i):
    p, photo = POOL[i], POOL[i]["kind"] == "photo"; crop = crop_for(i, p, PICKS, CAL)
    tone = CAL.get("tone", {}).get(i); k = key(p["src"], crop, tone) if tone else key(p["src"], crop); now = "" if photo else hashlib.sha1(Path(p["src"]).read_bytes()).hexdigest()[:8]
    if now: k = now  # a render keeps its file name when it is redone, so name the copy after its contents: browsers and "Good" marks then notice
    thumb, src = OUT / f"t-{i}-{k}.webp", OUT / f"{i}-{k}.webp"
    if not thumb.exists() or not src.exists():
        im = Image.open(p["src"]); im.draft("RGB", (2400, 2400)); im = ImageOps.exif_transpose(im).convert("L" if photo else "RGB").convert("RGB"); im = square(im, crop)
        if tone: im = retone(im, **tone)
        if photo: im.resize((1100, 1100), Image.LANCZOS).save(src, quality=88)
        else: src.write_bytes(Path(p["src"]).read_bytes())
        im.resize((150, 150), Image.LANCZOS).save(thumb, quality=80)
    return i, src.as_posix(), thumb.as_posix(), photo, p["src"] if not now or CAL.get("same", {}).get(i) == now else src.as_posix()


with ThreadPoolExecutor(8) as ex: pics = {r[0]: r[1:] for r in ex.map(picture, DATES.values())}
rows = []
for d, i in sorted(DATES.items()):
    w = words.get(d); src, thumb, photo, seen = pics[i]
    rows.append({"date": d, "id": i, "src": src, "thumb": thumb, "photo": photo, "ready": bool(w), "front": w[0] if w else "The words for this day are still being written.", "source": w[1] if w else "", "ask": w[2] if w else "Question to come", "gloss": gloss.get(d, []), **more.get(d, {}), "v": key(src if photo else seen, w)})
assert len(rows) == 365 and len({r["id"] for r in rows}) == 365
Path("data/year.js").write_text("// Made by build-year.py: the whole year, one page a line.\nconst YEAR = [\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n];\n", "utf-8", newline="\n")
print(len(rows), "pages,", sum(r["ready"] for r in rows), "with words")
