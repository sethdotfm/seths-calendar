"""
A book for the torn-off leaves of a 2027 tear-off calendar: box, rim and lid.

Run (no window opens):
  "C:/Program Files/FreeCAD 1.1/bin/python.exe" make_box.py [output folder]
Writes box.step (assembled, as used) and one STL per printed part and color, lying as
printed. Parts that belong together share one origin. Millimetres.

Axes, looking at the front cover: x from the spine to the right, y from the front cover
to the back, z up. 1 January lies at the front, the last sheet, 1 January 2028, at the back.
"""
import math, os, sys, json
from datetime import date

# ------------------------------------------------------------------ MEASURE THIS
STACK      = 54.9      # all 367 leaves: 7.34 x a stack of 50, measured at 7.481 mm on 2026-12-28
# ------------------------------------------------------------------ paper
ALLOWANCE  = 2.1       # room for ink and handling, and to lift leaves out
PAGE_W, PAGE_H = 141.4, 209.0   # six-hole "A5" runs narrow: measured, see make_stand.py
PLAY_SPINE, PLAY_FORE = 1.0, 1.4   # beside the paper; the fore edge wall is a bridge and may sag
OUT        = 20.0      # paper above the color bars of the rim
HEADROOM   = 1.5       # paper to the inside of the lid
# ------------------------------------------------------------------ box and lid
WALL       = 3.6       # spine and covers
WALL_FORE  = 4.0       # fore edge
FLOOR, TOP = 3.0, 3.0
EDGE       = 0.8       # chamfer on the outer edges
# ------------------------------------------------------------------ rim: a collar that carries lid and colors
RIM_T      = 2.0       # thickness above the joint, and width of the color bars
RIM_LOW    = 1.2       # thickness inside the box wall
RIM_DEEP   = 9.0       # depth inside the box wall
RIM_HIGH   = 8.0       # bar tops above the joint
BAR        = 0.8       # height of the bars
BAR_ROOT   = 0.2       # green, yellow and red start this much deeper, so the bone slot is idle at the pause
SKIRT      = 1.4       # lid wall outside the rim
GAP_LID    = 0.2       # rim to lid, per side
GAP_BOX    = 0.15      # rim to box, front and back
GAP_SPINE, GAP_FORE = 0.2, 0.6     # the same at the spine and at the fore edge (bridge)
SNAP       = 28.0, 50.0            # clicks: start and length along the covers. Off centre: parts only fit one way round
CLICK      = 0.35      # lid click: height of the ridge; 0.15 mm of it has to flex
BARB       = 0.45      # hook that holds the rim in the box
# ------------------------------------------------------------------ the spine
DOT        = 3.0       # dot diameter
FIGURE     = 122.0     # length of the figure, dot centre to dot centre
FIGURE_Z   = 108.0     # its centre above the shelf
DOT_PAD    = 0.5       # color reaches this far beyond a dot, under the bone white
MERGE, APART = 2.92, 3.81          # dot spacing: near pairs join, others keep 0.8 mm of plastic between
# color below the face, from and to. Blue lies above the others: never more than four filaments, one swap
COLOR_AT   = {"winter": (0.4, 0.8), "spring": (1.0, 1.6), "summer": (1.0, 1.6), "autumn": (1.0, 1.6)}
YEAR       = "2027"    # outlines in lettering.json: Saira 700 at 75 % width
YEAR_W, YEAR_Z, YEAR_D = 34.0, 17.0, 0.6     # width, baseline above the shelf, depth of the recess
# ------------------------------------------------------------------ seasons, as in pages.html
SEASONS    = ["winter", "spring", "summer", "autumn"]
HEX        = dict(bone="#E9E6DF", winter="#1553BF", spring="#9AC16A", summer="#F1B13A", autumn="#EC5053")
STARTS     = [("winter", date(2027, 1, 1)), ("spring", date(2027, 3, 20)), ("summer", date(2027, 6, 21)),
              ("autumn", date(2027, 9, 22)), ("winter", date(2027, 12, 21)), (None, date(2028, 1, 2))]   # the last sheet is dated 2028-01-01
COVER      = 1         # cover leaf, in front of 1 January: counted with the first band
# ------------------------------------------------------------------ fit test
TEST_IN    = 40.0      # inside length of the short loops
TEST_H     = 13.0      # each side of the joint
# ------------------------------------------------------------------

FC = os.environ.get("FREECAD_BIN", r"C:\Program Files\FreeCAD 1.1\bin")
for p in (FC, os.path.join(FC, "..", "lib")):
    if os.path.isdir(p): sys.path.append(p)
import FreeCAD, Part, MeshPart
from shapely.geometry import MultiPoint, Point, Polygon, box as rect
from shapely.ops import voronoi_diagram, unary_union
from shapely.affinity import affine_transform
V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))

def leaves():
    """[(season, leaves)] front to back, the cover leaf included in the first."""
    n = [(a, (e - b).days) for (a, b), (_, e) in zip(STARTS, STARTS[1:])]
    return [(n[0][0], n[0][1] + COVER)] + n[1:]

class Dims:
    """Every derived size. inside: inner length, spine to fore edge (shorter for the fit test)."""
    def __init__(s, inside=None):
        s.w_in = inside or PAGE_W + PLAY_SPINE + PLAY_FORE
        s.d_in = STACK + ALLOWANCE
        s.x0, s.x1 = WALL, WALL + s.w_in                        # inner faces
        s.y0, s.y1 = WALL, WALL + s.d_in
        s.W, s.D = s.x1 + WALL_FORE, s.y1 + WALL
        s.paper0, s.paper1 = FLOOR, FLOOR + PAGE_H
        s.bars = s.paper1 - OUT                                 # top of the color bars
        s.rim = s.bars - BAR                                    # top of the bone part of the rim
        s.joint = s.bars - RIM_HIGH                             # where lid meets box
        s.H = s.paper1 + HEADROOM + TOP
        s.snap = (s.x0 + SNAP[0], SNAP[1]) if not inside else (s.x0 + 8, s.w_in - 20)
    def bands(s):
        """[(season, y from, y to, leaves)]: the inner width shared out by leaves."""
        L = leaves(); n = sum(k for _, k in L); y, out = s.y0, []
        for name, k in L: out.append((name, y, y + s.d_in * k / n, k)); y = out[-1][2]
        return out

def tower(st):
    """Solid through rectangles (z, x0, x1, y0, y1), bottom to top."""
    r = [[V(a, c, z), V(b, c, z), V(b, d, z), V(a, d, z)] for z, a, b, c, d in st]
    face = lambda p: Part.Face(Part.makePolygon(p + [p[0]]))
    fs = [face(r[0]), face(r[-1])] + [face([a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]]) for a, b in zip(r, r[1:]) for j in range(4)]
    q = Part.Solid(Part.Shell(fs))
    if q.Volume < 0: q.reverse()
    return q

def out(m, z, spine, fore, long_):
    """Rectangle at height z, so far outside the inner faces."""
    return z, m.x0 - spine, m.x1 + fore, m.y0 - long_, m.y1 + long_

def ridge(m, z, face, proud, side, flat_top=False, grow=0.0):
    """Ridge along a cover, on a face so far outside the inner face. 45 degree flanks;
    a hook has a flat top. grow: bigger all round, for the groove."""
    a, n = m.snap; a -= grow; n += 2 * grow; p = proud + grow; root = -0.3   # sunk into the part
    prof = [(root, -p + root), (p, 0.0)] + ([(p, 0.4 + grow), (root, 0.4 + grow)] if flat_top else [(root, p - root)])
    s, y = (-1, m.y0 - face) if side == "front" else (1, m.y1 + face)
    pts = [V(a, y + s * d, z + h) for d, h in prof]
    return Part.Face(Part.makePolygon(pts + [pts[0]])).extrude(V(n, 0, 0))

def block(m):
    """The closed book: one block with eased edges."""
    b = Part.makeBox(m.W, m.D, m.H)
    return b.makeChamfer(EDGE, b.Edges)

def fuse(a): return a[0].multiFuse(a[1:]).removeSplitter() if len(a) > 1 else a[0]
def one(s):
    s = s.removeSplitter(); assert s.isValid() and len(s.Solids) == 1, "not one valid solid"; return s.Solids[0]

CLICK_Z, BARB_Z = 3.6, -4.6            # heights of the clicks, from the joint
def make_rim(m):
    j, low = m.joint, m.joint - RIM_DEEP
    f = RIM_T - RIM_LOW
    r = tower([out(m, low, *[RIM_LOW - .3] * 3), out(m, low + .3, *[RIM_LOW] * 3), out(m, j - f, *[RIM_LOW] * 3),
               out(m, j, *[RIM_T] * 3), out(m, m.rim, *[RIM_T] * 3)])
    for side in ("front", "back"):
        r = r.fuse(ridge(m, j + CLICK_Z, RIM_T, CLICK, side)).fuse(ridge(m, j + BARB_Z, RIM_LOW, BARB, side, True))
    lead = 0.8                                                   # eased along the covers, where leaves go in
    r = r.cut(tower([out(m, low - 1, 0, 0, 0), out(m, m.rim + 1, 0, 0, 0)]))
    r = r.cut(tower([out(m, m.rim - lead, 0, 0, 0), out(m, m.rim + .2, 0, 0, lead + .2)]))
    bars = {}
    for q in SEASONS:
        z = m.rim - (0 if q == "winter" else BAR_ROOT); s = []
        for name, a, b, _ in m.bands():
            if name == q: s += [Part.makeBox(RIM_T, b - a, m.bars - z, V(x, a, z)) for x in (m.x0 - RIM_T, m.x1)]
        bars[q] = s
        if q != "winter": r = r.cut(fuse(s))
    return one(r), {q: Part.makeCompound(s) for q, s in bars.items()}

def make_box(m, spine=True):
    j, low = m.joint, m.joint - RIM_DEEP
    b = block(m).common(Part.makeBox(m.W, m.D, j))
    b = b.cut(tower([out(m, FLOOR, 0, 0, 0), out(m, j + 1, 0, 0, 0)]))
    f = RIM_T - RIM_LOW; g = (GAP_SPINE, GAP_FORE, GAP_BOX); lo = [RIM_LOW + k for k in g]
    hi = [k + f for k in lo]
    b = b.cut(tower([out(m, low, *lo), out(m, j - f, *lo), out(m, j, *hi), out(m, j + 1, *hi)]))
    for side in ("front", "back"): b = b.cut(ridge(m, j + BARB_Z, RIM_LOW, BARB, side, True, GAP_BOX))
    if not spine: return one(b), {}
    D, holes, pads, year = spine_art(m)
    b = b.cut(fuse(prisms(m, year, -1, YEAR_D))); parts = {}
    for q, name in enumerate(SEASONS):
        a, c = COLOR_AT[name]; p = fuse(prisms(m, pads[q], a, c))
        b = b.cut(p).cut(fuse(prisms(m, holes[q], -1, a))); parts[name] = p
    return one(b), parts

def make_lid(m):
    j = m.joint; b = block(m).cut(Part.makeBox(m.W + 2, m.D + 2, j + 1, V(-1, -1, -1)))
    k = [RIM_T + GAP_LID, RIM_T + GAP_FORE, RIM_T + GAP_LID]     # room for the rim, then a 45 degree funnel for the paper
    top = m.bars + .6; n = max(k)
    b = b.cut(tower([out(m, j - 1, *k), out(m, top, *k), out(m, top + n, 0, 0, 0), out(m, m.H - TOP, 0, 0, 0)]))
    for side in ("front", "back"): b = b.cut(ridge(m, j + CLICK_Z, RIM_T, CLICK, side, False, .1))
    return one(b)

# ---------------------------------------------------------------- spine art, as seen from outside: h to the right, z up
def dots():
    """The sun over Seattle at 09:00 PST on the Monday of each ISO week of 2027, as on the
    calendar's cover, turned so that the figure stands upright. Returns (h, z, season)."""
    o, r = [], math.pi / 180
    for i in range(52):
        n = (1799082000 + 604800 * i) / 86400 - 10957.5
        g = (357.528 + .9856003 * n) * r
        lon = 280.46 + .9856474 * n + 1.915 * math.sin(g) + .02 * math.sin(2 * g)
        l, e, p = lon * r, 23.439 * r, 47.6062 * r
        ra, dc = math.atan2(math.cos(e) * math.sin(l), math.cos(l)), math.asin(math.sin(e) * math.sin(l))
        H = (280.46062 + 360.98564737 * n - 122.3321) * r - ra
        al = math.asin(math.sin(p) * math.sin(dc) + math.cos(p) * math.cos(dc) * math.cos(H))
        az = math.atan2(-math.cos(dc) * math.sin(H), math.sin(dc) * math.cos(p) - math.cos(dc) * math.sin(p) * math.cos(H))
        o.append(((az / r % 360 - 124) * math.cos(al), al / r, int((lon + 90) % 360 // 90)))
    def turned(a):
        c, s = math.cos(a), math.sin(a); return [(x * c + y * s, y * c - x * s) for x, y, _ in o]
    span = lambda q, k: max(p[k] for p in q) - min(p[k] for p in q)
    a = min((k / 10 * r for k in range(200, 600)), key=lambda a: span(turned(a), 0) / span(turned(a), 1))   # clockwise
    q = turned(a); k = FIGURE / span(q, 1); mid = lambda i: (max(p[i] for p in q) + min(p[i] for p in q)) / 2
    dots.turn, dots.scale = a / r, k
    return [((x - mid(0)) * k, FIGURE_Z + (y - mid(1)) * k, s[2]) for (x, y), s in zip(q, o)]

def nudged():
    """The same dots, moved a little so neighbours either join or leave a printable web."""
    D = dots(); P = [list(d[:2]) for d in D]
    pairs = [(i, j, math.dist(D[i][:2], D[j][:2])) for i in range(52) for j in range(i)]
    for _ in range(4000):
        for i, j, d0 in pairs:
            if d0 > 6: continue
            a, b = P[i], P[j]; d = math.dist(a, b)
            want = min(d, MERGE) if d0 < 3.35 else max(d, APART)
            if abs(want - d) < 1e-9 or d0 < 2.6: continue
            for q in (0, 1):
                e = (b[q] - a[q]) / d * (d - want) / 2; a[q] += e; b[q] -= e
    return [(a, b, d[2]) for (a, b), d in zip(P, D)]

def spine_art(m):
    D = nudged()
    cells = voronoi_diagram(MultiPoint([d[:2] for d in D]), envelope=rect(-60, -20, 60, 260)).geoms
    own = lambda q: unary_union([p for p in cells if any(k == q and p.contains(Point(x, u)) for x, u, k in D)])
    disc = lambda r: unary_union([Point(d[:2]).buffer(r, 16) for d in D])
    holes = [disc(DOT / 2).intersection(own(q)) for q in range(4)]
    pads = [disc(DOT / 2 + DOT_PAD).intersection(own(q)) for q in range(4)]
    data = json.load(open(os.path.join(HERE, "lettering.json")))[YEAR]
    year = unary_union([affine_transform(Polygon(r[0], r[1:]), [YEAR_W, 0, 0, YEAR_W, -YEAR_W / 2, YEAR_Z]) for r in data])
    return D, holes, pads, year

def prisms(m, g, x0, x1):
    """Areas on the spine as solids. Seen from outside, right is towards the front cover."""
    o = []
    for p in getattr(g, "geoms", [g]):
        if p.is_empty or p.geom_type != "Polygon" or p.area < 1e-4: continue
        w = [Part.makePolygon([V(x0, m.D / 2 - a, b) for a, b in r.coords]) for r in [p.exterior] + list(p.interiors)]
        o.append(Part.Face(w, "Part::FaceMakerBullseye").extrude(V(x1 - x0, 0, 0)))
    return o

# ---------------------------------------------------------------- output
def spine_down(shape):
    """Spine on the bed: x becomes the print height."""
    r = shape.copy(); r.rotate(V(0, 0, 0), V(0, 1, 0), -90); return r       # (x, y, z) -> (-z, y, x)

def move(shape, *v): r = shape.copy(); r.translate(V(*v)); return r

def stl(shape, path, fine=0.02):
    MeshPart.meshFromShape(Shape=shape, LinearDeflection=fine, AngularDeflection=0.15).write(path)

def fit_test():
    """Short closed loops cut at the joint, and an open gauge for the leaves."""
    m = Dims(TEST_IN); j = m.joint; big = lambda a, b: Part.makeBox(900, 900, b - a, V(-300, -300, a))
    rim, bars = make_rim(m); rim = one(fuse([rim] + [s for b in bars.values() for s in b.Solids]))
    low = one(make_box(m, False)[0].common(big(j - TEST_H, j))); lid = one(make_lid(m).common(big(j, j + TEST_H + 2)))
    g = tower([out(m, 0, 2.4, 0, 2.4), out(m, 6, 2.4, 0, 2.4)]).cut(tower([out(m, -1, 0, 9, 0), out(m, 7, 0, 9, 0)]))
    return m, low, lid, rim, one(g)

def main():
    dst = sys.argv[1] if len(sys.argv) > 1 else HERE
    m = Dims(); box, art = make_box(m); rim, bars = make_rim(m); lid = make_lid(m)
    import Import
    doc = FreeCAD.newDocument("box"); objs = []
    for name, s in [("box", box)] + [("spine " + k, v) for k, v in art.items()] + [("rim", rim)] + [("bar " + k, v) for k, v in bars.items()] + [("lid", lid)]:
        assert s.isValid(), name
        o = doc.addObject("Part::Feature", name.replace(" ", "_")); o.Label = name; o.Shape = s; objs.append(o)
    Import.export(objs, os.path.join(dst, "box.step"))
    save = lambda s, n: stl(s, os.path.join(dst, n + ".stl"))
    save(spine_down(box), "box-body-bone")
    for k, v in art.items(): save(spine_down(v), "box-body-" + k)
    z = -(m.joint - RIM_DEEP); save(move(rim, 0, 0, z), "box-rim-bone")
    for k, v in bars.items(): save(move(v, 0, 0, z), "box-rim-" + k)
    save(spine_down(lid), "box-lid")
    _, low, lid2, rim2, g = fit_test()
    plate = [spine_down(low), spine_down(lid2), move(rim2, 0, 0, z), g]
    x = 0.0
    for i, p in enumerate(plate):                                 # side by side, 12 mm apart
        b = p.BoundBox; plate[i] = move(p, x - b.XMin, -b.YMin, 0); x += b.XLength + 12
    for a, b in zip(plate, plate[1:]): assert a.distToShape(b)[0] > 11.9
    save(Part.makeCompound(plate), "box-fit-test")
    print("outside %.1f x %.1f x %.1f, inside %.1f x %.1f, joint at %.1f, bars at %.1f" % (m.W, m.D, m.H, m.w_in, m.d_in, m.joint, m.bars))
    for n, y0, y1, k in m.bands(): print("  %-7s %3d leaves  %6.2f mm  (from %.2f)" % (n, k, y1 - y0, y0 - m.y0))
    print("figure turned %.1f degrees clockwise, dots %.1f" % (dots.turn, DOT))
    for n, s in (("box", box), ("rim", rim), ("lid", lid)): print("%-4s %.1f cm3" % (n, s.Volume / 1e3))

if __name__ == "__main__":
    main()
