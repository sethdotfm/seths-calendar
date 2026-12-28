"""pdfjoin.py out.pdf part.pdf ...  Joins the PDFs that Chrome prints into one, without touching pictures, type or page order."""
import re, sys
from pathlib import Path


def objects(b):
    """Reads the plain cross-reference table that Chrome writes -> {number: raw bytes}, and the number of the page tree's root."""
    at = int(re.findall(rb"startxref\s+(\d+)", b)[-1]); assert b[at:at + 4] == b"xref", "not a plain cross-reference table"
    pos, off = at + 4, {}
    while m := re.compile(rb"\s*(\d+) (\d+)\s*\n").match(b, pos):
        pos = m.end()
        for k in range(int(m[2])):
            row = b[pos:pos + 20]; pos += 20
            if row[17:18] == b"n": off[int(m[1]) + k] = int(row[:10])
    ends = sorted(off.values()) + [at]; nxt = dict(zip(ends, ends[1:])); root = int(re.search(rb"/Root (\d+) 0 R", b[pos:])[1])
    out = {n: re.sub(rb"^\d+ 0 obj\s*", b"", b[o:nxt[o]]).rsplit(b"endobj", 1)[0].rstrip() for n, o in off.items()}
    return out, int(re.search(rb"/Pages (\d+) 0 R", out[root])[1])


REF = re.compile(rb"(?<![\d.])(\d+) 0 R\b"); total = 0
def shift(o, by):  # only the dictionary holds references, never the stream after it
    head, s, body = o.partition(b"stream\n") if b"stream\n" in o else o.partition(b"stream\r\n"); return REF.sub(lambda m: b"%d 0 R" % (int(m[1]) + by), head) + s + body


with open(sys.argv[1], "wb") as f:
    f.write(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n"); where, n, kids = {}, 3, []
    for part in sys.argv[2:]:
        O, top = objects(Path(part).read_bytes()); by = n - 1; pages = int(re.search(rb"/Count (\d+)", O[top])[1]); total += pages; kids.append(top + by)
        for k, o in O.items():
            o = shift(o, by)
            if k == top: o = o.replace(b"<<", b"<</Parent 2 0 R\n", 1)
            where[k + by] = f.tell(); f.write(b"%d 0 obj\n" % (k + by) + o + b"\nendobj\n"); n = max(n, k + by + 1)
        print(Path(part).name, pages)
    for k, o in ((1, b"<</Type /Catalog /Pages 2 0 R /ViewerPreferences <</PrintScaling /None /Duplex /DuplexFlipLongEdge>>>>"), (2, b"<</Type /Pages /Count %d /Kids [%s]>>" % (total, b" ".join(b"%d 0 R" % k for k in kids)))):
        where[k] = f.tell(); f.write(b"%d 0 obj\n" % k + o + b"\nendobj\n")
    at = f.tell(); f.write(b"xref\n0 %d\n0000000000 65535 f \n" % n + b"".join(b"%010d 00000 n \n" % where[k] if k in where else b"0000000000 65535 f \n" for k in range(1, n)))
    f.write(b"trailer\n<</Size %d /Root 1 0 R /Info <</Title (Seth's Calendar 2027)>>>>\nstartxref\n%d\n%%%%EOF\n" % (n, at))
print(total, "pages")
