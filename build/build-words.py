"""The simplified text (words/polish.jsonl) and the definitions (words/glossary.jsonl) beside the first version -> words.js, for words.html."""
import csv, json, re
from pathlib import Path

lines = lambda f: [json.loads(l) for l in Path(f).read_text("utf-8").splitlines() if l.strip()] if Path(f).exists() else []
first, kind = {}, {}
for f in sorted(Path("words").glob("*.tsv")):
    if f.stem == "plan": continue
    for r in csv.DictReader(f.open(encoding="utf-8-sig", newline=""), delimiter="\t"):
        first[r["date"]] = [r["front"].replace(" / ", "\n"), r["source_line"], r["question"]]; kind[r["date"]] = r["kind"]
for d, _, a, b, c in re.findall(r"\['(2027-\d\d-\d\d)', '([^']*)', '([^']*)', '([^']*)', '([^']*)'\]", Path("data/days.js").read_text("utf-8")): first[d] = [a.replace("<br>", "\n"), b, c]
polish, gloss = {r["date"]: r for r in lines("words/polish.jsonl")}, {}
for g in lines("words/glossary.jsonl"): gloss.setdefault(g["date"], []).append(f'{g["word"]}: {g["meaning"]}')
rows = []
for d in sorted(first):
    p, was = polish.get(d, {}), first[d]; now = [p["front"].replace(" / ", "\n"), p["source"], p["question"]] if p else was
    rows.append(dict(date=d, fact=kind.get(d) == "fact", was=was, now=now, gloss="\n".join(gloss.get(d, [])), drop=bool(p.get("drop")), why=p.get("why", "")))
Path("data/words.js").write_text("// Made by build-words.py.\nconst WORDS = [\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n];\n", "utf-8", newline="\n")
print(len(rows), "days,", sum(r["was"] != r["now"] for r in rows), "changed,", len(gloss), "with definitions")
