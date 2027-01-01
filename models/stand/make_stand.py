"""
Desk stand for a punched A5 tear-off calendar. One folded line, a back that
tapers from the fold to the top, and a few pegs.

Run (no window opens):
  "C:/Program Files/FreeCAD 1.1/bin/python.exe" make_stand.py [a|b|b2|c|d] [output folder]
a   the plain stand (default)
b   the analemma as flush color bodies in the back, one five-filament print
b2  the analemma as 52 holes in the back, with a color card that slides in behind them
c   like b2 but visible from both sides: two identical coasters
d   the light one: slimmer, with two identical thin color plates in place of the coasters
STEP files stand as used; STL files lie as printed, and parts that belong together
share one origin. Millimetres.
"""
import math, os, sys, json

# ------------------------------------------------------------------ MEASURE THESE
HOLES     = [32, 51, 70, 140, 159, 178]   # hole centres from the page BOTTOM
HOLE_EDGE = 7.8        # hole centre to the LEFT edge of the paper: on the first stand (pins for 5.5) it hung 5.6 mm over, not 3.3
HOLE_D    = 5.5        # smallest hole the pegs must pass
PEG_HOLES = [0, 5]     # which holes get a peg, 0 = lowest
STACK     = 53.0       # whole pad, loosely stacked
# ------------------------------------------------------------------ paper
PAGE_W, PAGE_H = 141.4, 209.0   # six-hole "A5" runs narrow. Measured 141 x 209; 141.4 is what the first stand, 141.4 wide, showed
SHEETS, GSM    = 366, 120.0
# ------------------------------------------------------------------ design
LEAN      = 15.0       # degrees back from vertical
T         = 4.0        # ledge, front edge, foot and the top of the back
T_FOLD    = 7.0        # back thickness at the fold; tapers to T at the top
PEG_ROOT  = HOLE_D - 0.7   # octagonal peg, across flats, where it leaves the back
PEG_END   = HOLE_D - 1.3   # and at its tip: a slight taper, loose where sheets go on
PEG_OUT   = 1.0        # peg length beyond a full pad
PEG_TIP   = 1.2        # 45 degree lead-in
FLARE     = 1.6        # radius that eases the peg into the back, sunk in a groove so sheets lie flat
LEDGE_OUT = 2.0        # ledge beyond a full pad (taken up by the front radius)
R_FRONT, R_TOP, R_HEEL, R_ROOT, R_TOE = 2.0, 1.5, 1.5, 12.0, 4.0
EDGE      = 0.5        # chamfer round both side faces
# ------------------------------------------------------------------ the mark (b, b2)
DOT       = 3.0        # dot diameter; the whole mark scales with it
MARK_X, MARK_U = PAGE_W / 2, PAGE_H / 2   # its centre: the middle of the page
INLAY     = 0.8        # b: how deep the color goes
WEB       = 0.84       # b2: plastic in front of the card (two 0.42 mm lines)
SLOT, CARD = 1.3, 1.0  # b2: slot width and card thickness
CARD_GAP  = 0.2        # b2: play at the card edges
CARD_FACE = 0.6        # b2: season colors this deep, then one backing color
# ------------------------------------------------------------------ version c only
C_PEG_LEN = 30.0       # pin length; the pad is thicker, so the pins stay hidden until it is down to 30 mm
C_PEG_ROOT, C_PEG_END = HOLE_D - 1.1, HOLE_D - 2.0   # looser pins: 0.37 mm to a corner at the root
C_T       = 7.0        # ledge and foot
C_BACK    = 12.4       # back, same thickness all the way: web, slot, core, slot, web
C_WEB     = 1.26       # plastic in front of each coaster (three 0.42 mm lines)
C_THICK   = 3.4        # coaster, one printed piece
C_SLOT    = C_THICK + 0.3   # slot for it
C_PLAY    = 0.1, 0.4   # slot play below and at the inner end, where the coaster seats, and above it
C_SIZE    = 128.0      # coaster, square; as high as the figure is centred, and flush with the edge of the stand
C_CORNER, C_KEY = 9.0, 16.0   # corner radius, and the one larger corner that keys it in the slot
C_PAD     = 0.5        # the color reaches this far beyond a dot, under the bone white
# depth of the color below the face, from and to. Blue lies above the other three, so no
# layer holds more than four filaments and one spool swap is enough. The bone white layer
# between them (0.8 to 1.0) leaves the swapped slot idle at the pause. Whole 0.2 mm layers.
C_COLOR   = {"winter": (0.4, 0.8), "spring": (1.0, 1.6), "summer": (1.0, 1.6), "autumn": (1.0, 1.6)}
LINES     = "2027", "in Seattle"   # outlines in lettering.json: Saira 700 at 75 % width, the calendar's date type
C_TEXT_W, C_TEXT_D = 39.0, 0.4     # width of both lines, and depth of the recess
C_TEXT_AT = 9.7, 10.9, 22.4        # from the lower left corner: left side, lower and upper baseline
C_NOTCH   = 9.0        # half-round notch through the back, to pinch the coaster and pull it out
C_FILL    = 0.58       # sliced: 295 g / 510 g solid
C_MERGE, C_APART = 2.92, 3.81  # dot spacing: pairs under 3.35 join, others keep 0.8 mm of plastic between
C_GAUGE   = 6.5        # fit gauge: this much of the start of the print
# ------------------------------------------------------------------ version d only (all PETG)
D_T       = 4.5        # ledge and foot
D_BACK    = 9.0        # back, same thickness all the way
D_PEG_LEN = 60.0       # pin length: through every sheet, with 3 mm to spare on the thickest likely pad
D_SHEETS  = 367        # cover, 365 days, and the last sheet, dated 2028-01-01
D_PAD     = 45.0, 54.9, 57.0   # all of them: thinnest, measured, thickest. 50 sheets are 7.481 mm; 152 printed ones took 22.75 mm of the pins
D_LEDGE   = 59.0       # ledge depth: the thickest pad and the front radius
D_PEG_D   = 4.8, 4.2   # round pin: diameter where it leaves the back, and at its round tip
D_FLARE   = 2.5        # radius that eases the pin into the back
D_WEB     = 1.26       # plastic in front of each plate (three 0.42 mm lines)
D_PLATE   = 0.8        # plate: 0.6 mm of season color on one backing layer
D_COLOR   = 0.6
D_SLOT    = D_PLATE + 0.3
D_PLAY    = 0.1, 0.4   # slot play below and at the inner end, and above
D_MARGIN  = 4.5        # plate edge to the nearest dot centres
D_CORNER, D_KEY = 2.0, 12.0
D_NOTCH   = 6.0        # half-round thumb opening through that wall only, to push the plate out
D_TEXT    = 36.0, 0.4, 7.0, 8.0, 18.6   # lettering: width, depth, left side, lower and upper baseline
D_FILL    = 0.556       # printed weight / solid weight, from the slice
D_DENSITY = 1.28e-3    # PETG HF, g/mm3
SEASONS   = ["winter", "spring", "summer", "autumn"]
# ------------------------------------------------------------------ mass, from the Bambu Studio slice
DENSITY   = 1.32e-3    # PLA Matte, g/mm3
FILL      = 0.73       # 4 walls, 15 % infill: 233 g sliced / 319 g solid
# ------------------------------------------------------------------

FC = os.environ.get("FREECAD_BIN", r"C:\Program Files\FreeCAD 1.1\bin")
for p in (FC, os.path.join(FC, "..", "lib")):
    if os.path.isdir(p): sys.path.append(p)
import FreeCAD, Part, MeshPart
V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))

s, c = math.sin(math.radians(LEAN)), math.cos(math.radians(LEAN))
PEG_D   = PEG_ROOT

REVEAL  = HOLE_EDGE - PEG_ROOT / 2      # paper overhang left, right and top
X0, X1  = REVEAL, PAGE_W - REVEAL
BACK_H  = PAGE_H - REVEAL
LEDGE   = STACK + LEDGE_OUT
PEG_LEN = STACK + PEG_OUT

def yz(u, v):
    """Page coordinates (u up the page, v out of it) -> (forward, height).
    Origin: where the back meets the ledge, height T above the desk."""
    return (-u * s + v * c, T + u * c + v * s)
def P(f, z, x=0.0):          # front of the stand faces -Y
    return V(x, -f, z)
def Q(u, v, x=0.0):
    f, z = yz(u, v); return P(f, z, x)
def v_at_z(u, z): return (z - T - u * c) / s
def u_at_z(v, z): return (z - T - v * s) / c

def back_rear(z):
    """Rear face of the tapered back: from T_FOLD thick at u = 0 to T at the top."""
    a, b = yz(0, -T_FOLD), yz(BACK_H, -T_TOP)
    k = (z - a[1]) / (b[1] - a[1])
    return (a[0] + k * (b[0] - a[0]), z)

# Outline.
def shape_back(fold, top):
    global T_FOLD, T_TOP, HEEL, outline
    T_FOLD, T_TOP = fold, top
    back_top_rear = yz(BACK_H, -T_TOP)
    HEEL = back_top_rear[0]                               # foot ends under the top edge
    A = yz(0, 0)
    outline = dict(
        corner   = A,                                     # sharp: the pad sits in it
        front    = yz(0, LEDGE),
        toe_f    = yz(u_at_z(LEDGE, 0), LEDGE),
        toe_b    = yz(u_at_z(LEDGE - T, 0), LEDGE - T),
        toe_in   = yz(-T, LEDGE - T),
        under    = yz(-T, v_at_z(-T, 0)),
        heel_b   = (HEEL, 0.0),
        heel_t   = (HEEL, T),
        root     = back_rear(T),
        top_r    = back_top_rear,
        top_f    = yz(BACK_H, 0),
    )
shape_back(T_FOLD, T)
radii = dict(front=R_FRONT, toe_in=R_TOE, heel_t=R_HEEL, root=R_ROOT, top_r=R_TOP, top_f=R_TOP)

def setup_c():
    """Pins, reveal and back of version c. The other versions keep the values above."""
    global T, FILL, PEG_ROOT, PEG_END, PEG_LEN, REVEAL, X0, X1, BACK_H
    T, FILL = C_T, C_FILL
    PEG_ROOT, PEG_END, PEG_LEN = C_PEG_ROOT, C_PEG_END, C_PEG_LEN
    REVEAL = HOLE_EDGE - PEG_ROOT / 2
    X0, X1, BACK_H = REVEAL, PAGE_W - REVEAL, PAGE_H - REVEAL
    shape_back(C_BACK, C_BACK)

def setup_d():
    """Like c, with the slim back and foot, long round pins and a deeper ledge."""
    global T, FILL, DENSITY, PEG_LEN, STACK, SHEETS, LEDGE, peg, groove
    setup_c(); T, FILL, DENSITY = D_T, D_FILL, D_DENSITY            # reveal and width stay those of c
    PEG_LEN, STACK, SHEETS, LEDGE = D_PEG_LEN, D_PAD[1], D_SHEETS, D_LEDGE
    peg, groove = peg_round, groove_round
    shape_back(D_BACK, D_BACK)

def build():
    pts = [P(f, z, X0) for f, z in outline.values()]
    solid = Part.Face(Part.makePolygon(pts + [pts[0]])).extrude(V(X1 - X0, 0, 0))
    for name, r in radii.items():
        f, z = outline[name]
        e = [e for e in solid.Edges if abs(e.Length - (X1 - X0)) < 1e-6
             and abs(e.Vertexes[0].Y + f) < 1e-6 and abs(e.Vertexes[0].Z - z) < 1e-6]
        assert len(e) == 1, name
        solid = solid.makeFillet(r, e)
    side = [e for e in solid.Edges
            if all(abs(v.X - X0) < 1e-6 for v in e.Vertexes) or all(abs(v.X - X1) < 1e-6 for v in e.Vertexes)]
    solid = solid.makeChamfer(EDGE, side)
    left = Part.makeBox(60, 900, 900, V(X0, -450, -450))
    for i in PEG_HOLES:                               # groove first, then the flared peg
        solid = solid.cut(groove(HOLES[i]))
    for i in PEG_HOLES:
        solid = solid.fuse(peg(HOLES[i]).common(left))
    solid = solid.removeSplitter()
    return solid.Solids[0] if len(solid.Solids) == 1 else solid

def flare():
    """Stations of the eased root, from the back face (v = 0) down into the back."""
    a = [math.radians(d) for d in (0, 18, 36, 54, 72)]
    return [(-FLARE * math.sin(p), PEG_ROOT + 2 * FLARE * (1 - math.cos(p))) for p in a]

def groove(u):
    v, d = flare()[-1]
    return prism(u, [(v, d), (0.0, d - 2 * v), (0.5, d - 2 * v)])

def peg(u):
    f = flare()[::-1]
    return prism(u, [(-T * 0.6, f[0][1])] + f +
                 [(PEG_LEN - PEG_TIP, PEG_END, 1), (PEG_LEN, PEG_END - 2 * PEG_TIP, 1)])

def prism(u, st):
    """Octagonal solid through stations (v, across flats). A station marked 1 keeps the
    peg's underside on the left face, so the whole peg lies on the print bed."""
    def ring(v, d, bed=0):
        k = d / 2 * math.tan(math.pi / 8); h = d / 2
        drop = (PEG_ROOT - max(d, PEG_END)) / 2 if bed else 0
        o = [(h, -k), (h, k), (k, h), (-k, h), (-h, k), (-h, -k), (-k, -h), (k, -h)]
        return [Q(u + a, v, HOLE_EDGE + b - drop) for b, a in o]
    r = [ring(*q) for q in st]
    face = lambda p: Part.Face(Part.makePolygon(p + [p[0]]))
    fs = [face(r[0]), face(r[-1])]
    for a, b in zip(r, r[1:]):
        fs += [face([a[j], a[(j + 1) % 8], b[(j + 1) % 8], b[j]]) for j in range(8)]
    sol = Part.Solid(Part.Shell(fs))
    if sol.Volume < 0: sol.reverse()
    return sol

def peg_round(u):
    """Version d: a slim cone with an eased root and a rounded tip. It leans 0.3 degrees to the
    left so that its underside stays on the print bed; build() cuts a flat along it there,
    and a keel turns the steep underside into 45 degree flanks that print without curling."""
    r0, r1 = (d / 2 for d in D_PEG_D); F, L = D_FLARE, D_PEG_LEN
    k = math.atan((r0 - r1) / L)                                    # half angle of the cone
    a = math.radians(72); arc = lambda b: (r0 + F * (1 - math.cos(b)), -F * math.sin(b))
    at = lambda b: (r1 * math.cos(b), L - r1 + r1 * math.sin(b))      # the tip, a half ball
    pt = lambda p: V(p[0], 0, p[1])
    e = [Part.makeLine(pt((0, -T * 0.6)), pt((arc(a)[0], -T * 0.6))), Part.makeLine(pt((arc(a)[0], -T * 0.6)), pt(arc(a))),
         Part.Arc(pt(arc(a)), pt(arc(a / 2)), pt(arc(0))).toShape(), Part.makeLine(pt(arc(0)), pt(at(k))),
         Part.Arc(pt(at(k)), pt(at((k + math.pi / 2) / 2)), pt(at(math.pi / 2))).toShape(),
         Part.makeLine(pt((0, L)), pt((0, -T * 0.6)))]
    s_ = Part.Face(Part.Wire(e)).revolve(V(0, 0, 0), V(0, 0, 1), 360)
    s_ = Part.Solid(s_.Shells[0]) if s_.ShapeType != "Solid" else s_
    if s_.Volume < 0: s_.reverse()
    axis = (Q(0, 1) - Q(0, 0)) + V(-math.tan(k), 0, 0)
    s_.Placement = FreeCAD.Placement(Q(u, 0, HOLE_EDGE), FreeCAD.Rotation(V(0, 0, 1), axis))
    return s_.fuse(keel(u, k))

def keel(u, k):
    """Under a round pin: 45 degree flanks, tangent to it, down to the print bed."""
    def ring(v):
        r = (D_PEG_D[0] - (D_PEG_D[0] - D_PEG_D[1]) * v / D_PEG_LEN) / 2; c = HOLE_EDGE - v * math.tan(k); h = c - X0; q = r / math.sqrt(2)
        return [Q(u + a, v, x) for a, x in ((-(2 * q - h), X0), (2 * q - h, X0), (q, c - q), (0, c), (-q, c - q))]
    a, b = ring(-0.8), ring(D_PEG_LEN - D_PEG_D[1] / 2)
    face = lambda p: Part.Face(Part.makePolygon(p + [p[0]]))
    sol = Part.Solid(Part.Shell([face(a), face(b)] + [face([a[j], a[(j + 1) % 5], b[(j + 1) % 5], b[j]]) for j in range(5)]))
    if sol.Volume < 0: sol.reverse()
    return sol

def groove_round(u):
    a = math.radians(72); v, r = -D_FLARE * math.sin(a), D_PEG_D[0] / 2 + D_FLARE * (1 - math.cos(a))
    return Part.makeCone(r, r - v + .5, .5 - v, Q(u, v, HOLE_EDGE), Q(0, 1) - Q(0, 0))

def lying(shape, ref=None):
    r = shape.copy()
    r.rotate(V(0, 0, 0), V(0, 1, 0), -90)             # left face goes down to the bed
    b = lying_box(ref or shape)
    r.translate(V(-b.XMin, -b.YMin, -b.ZMin))
    return r

def pin_zone(solid):
    """Version d: the pins and the first 4 mm of their roots, a second part that the slicer fills solid."""
    left = X0 + 9.0
    return Part.makeCompound([solid.common(slab(X0 - 1, left, HOLES[i] - 6, HOLES[i] + 6, -4.0, PEG_LEN + 1)) for i in PEG_HOLES])

def lying_box(ref):
    r = ref.copy(); r.rotate(V(0, 0, 0), V(0, 1, 0), -90); b = r.BoundBox
    if peg is peg_round and abs(b.ZMax - X1) < 1e-3: b.ZMin = X0     # round pins: the kernel's box is a little too large
    return b

# ---------------------------------------------------------------- the analemma
def dots():
    """The cover: the sun over Seattle at 09:00 PST on the Monday of each ISO week of 2027.
    Same formula as cover.html. Returns (x, u, season) in page coordinates."""
    out, r = [], math.pi / 180
    for i in range(52):
        n = (1799082000 + 604800 * i) / 86400 - 10957.5             # 2027-01-04 17:00 UTC
        g = (357.528 + .9856003 * n) * r
        lon = 280.46 + .9856474 * n + 1.915 * math.sin(g) + .02 * math.sin(2 * g)
        l, e, p = lon * r, 23.439 * r, 47.6062 * r
        ra, dc = math.atan2(math.cos(e) * math.sin(l), math.cos(l)), math.asin(math.sin(e) * math.sin(l))
        H = (280.46062 + 360.98564737 * n - 122.3321) * r - ra
        al = math.asin(math.sin(p) * math.sin(dc) + math.cos(p) * math.cos(dc) * math.cos(H))
        az = math.atan2(-math.cos(dc) * math.sin(H), math.sin(dc) * math.cos(p) - math.cos(dc) * math.sin(p) * math.cos(H))
        out.append(((az / r % 360 - 124) * math.cos(al), al / r, int((lon + 90) % 360 // 90)))
    k = DOT * .0172 / .017                                            # degrees to mm, cover proportions
    mid = lambda a: (min(a) + max(a)) / 2
    mx, my = mid([o[0] for o in out]), mid([o[1] for o in out])
    return [(MARK_X + (x - mx) * k, MARK_U + (y - my) * k, q) for x, y, q in out]

def dots_c():
    """The same dots, nudged so neighbours either join or leave a printable web."""
    D = dots(); P_ = [list(d[:2]) for d in D]
    pairs = [(i, j, math.dist(D[i][:2], D[j][:2])) for i in range(52) for j in range(i)]
    for _ in range(4000):
        for i, j, d0 in pairs:
            if d0 > 6: continue
            a, b = P_[i], P_[j]; d = math.dist(a, b)
            want = min(d, C_MERGE) if 2.8 < d0 < 3.35 else max(d, C_APART) if d0 >= 3.35 else d
            if abs(want - d) < 1e-9: continue
            for q in (0, 1):
                e = (b[q] - a[q]) / d * (d - want) / 2; a[q] += e; b[q] -= e
    return [(a, b, d[2]) for (a, b), d in zip(P_, D)]

def disc(x, u, v0, v1):
    return Part.makeCylinder(DOT / 2, v1 - v0, Q(u, v0, x), Q(0, 1) - Q(0, 0))

def fuse(shapes):
    return shapes[0].multiFuse(shapes[1:]).removeSplitter() if len(shapes) > 1 else shapes[0]

def slab(x0, x1, u0, u1, v0, v1):
    p = [Q(u0, v0, x0), Q(u1, v0, x0), Q(u1, v1, x0), Q(u0, v1, x0)]
    return Part.Face(Part.makePolygon(p + [p[0]])).extrude(V(x1 - x0, 0, 0))

def version_b(solid):
    """Pockets INLAY deep and the four color bodies that fill them. Where dots of two
    seasons overlap the later one is on top, as on the cover."""
    D = dots(); parts = {}
    for q, name in enumerate(SEASONS):
        own = []
        for i, (x, u, k) in enumerate(D):
            if k != q: continue
            s_ = disc(x, u, -INLAY, 0)
            for X, U, K in D[i + 1:]:
                if K != q and math.hypot(X - x, U - u) < DOT: s_ = s_.cut(disc(X, U, -INLAY, 0))
            own.append(s_)
        parts[name] = fuse(own)
    body = solid.cut(fuse([disc(x, u, -INLAY, 1) for x, u, _ in D]))
    return body, parts

def card_box():
    D = dots(); m = DOT / 2 + 2.5
    return min(d[0] for d in D) - m, min(d[1] for d in D) - m, max(d[1] for d in D) + m

def version_b2(solid):
    """Holes through a thin web, a slot behind it that is open on the right, and a card
    whose season areas split halfway between the nearest dots of two colors."""
    from shapely.geometry import MultiPoint, Point, box
    from shapely.ops import voronoi_diagram, unary_union
    D = dots(); x0, u0, u1 = card_box()
    body = solid.cut(slab(x0 - CARD_GAP, X1 + 5, u0 - CARD_GAP, u1 + CARD_GAP, -WEB - SLOT, -WEB))
    body = body.cut(fuse([disc(x, u, -WEB - .3, 1) for x, u, _ in D]))
    rect = box(x0, u0, X1 - .3, u1)
    cells = voronoi_diagram(MultiPoint([d[:2] for d in D]), envelope=rect.buffer(20)).geoms
    parts = {}
    for q, name in enumerate(SEASONS):
        area = unary_union([p for p in cells if any(k == q and p.contains(Point(x, u)) for x, u, k in D)]).intersection(rect)
        solids = []
        for p in getattr(area, "geoms", [area]):
            pts = [Q(b, -WEB, a) for a, b in p.exterior.coords]
            solids.append(Part.Face(Part.makePolygon(pts)).extrude((Q(0, -CARD_FACE) - Q(0, 0))))
        if q == 0: solids.append(slab(x0, X1 - .3, u0, u1, -WEB - CARD, -WEB - CARD_FACE))
        parts[name] = fuse(solids)
    return body, parts

def rear(u, d, x):
    """Point on the rear face: u up that face, d into the plastic, x as usual."""
    a, b = Q(0, -T_FOLD), Q(BACK_H, -T_TOP)
    up = (b - a).normalize()
    return a + up * u + V(1, 0, 0).cross(up) * d + V(x, 0, 0)

def side_frame(side):
    """Cards and slots are drawn lying face down: X = minus the position the viewer of
    that side sees, Y up the face, Z into the plastic. This places them in the stand."""
    at = (lambda X, Y, Z: Q(Y, -Z, -X)) if side == "front" else (lambda X, Y, Z: rear(Y, Z, PAGE_W + X))
    o = at(0, 0, 0); ex, ey, ez = (at(*p) - o for p in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
    return FreeCAD.Placement(FreeCAD.Matrix(ex.x, ey.x, ez.x, o.x, ex.y, ey.y, ez.y, o.y, ex.z, ey.z, ez.z, o.z, 0, 0, 0, 1))

def prisms(g, z0, z1):
    """Shapely areas, given as their viewer sees them, as solids lying face down."""
    out = []
    for p in getattr(g, "geoms", [g]):
        if p.is_empty or p.geom_type != "Polygon" or p.area < 1e-4: continue
        w = [Part.makePolygon([V(-a, b, z0) for a, b in r.coords]) for r in [p.exterior] + list(p.interiors)]
        out.append(Part.Face(w, "Part::FaceMakerBullseye").extrude(V(0, 0, z1 - z0)))
    return out

def coaster_c():
    """The coaster in the plane, as its viewer sees it in the stand. Returns dots, outline,
    openings and color pads per season, and the lettering."""
    from shapely.geometry import MultiPoint, Point, Polygon, box
    from shapely.ops import voronoi_diagram, unary_union
    from shapely.affinity import affine_transform
    D = dots_c()
    x1 = X1 - .3; x0 = x1 - C_SIZE
    mid = (min(d[1] for d in D) + max(d[1] for d in D)) / 2
    u0, u1 = mid - C_SIZE / 2, mid + C_SIZE / 2
    cells = voronoi_diagram(MultiPoint([d[:2] for d in D]), envelope=box(-50, -50, 200, 260)).geoms
    own = lambda q: unary_union([p for p in cells if any(k == q and p.contains(Point(x, u)) for x, u, k in D)])
    round_ = lambda r: unary_union([Point(d[:2]).buffer(r, 16) for d in D])
    holes = [round_(DOT / 2).intersection(own(q)) for q in range(4)]
    pads = [round_(DOT / 2 + C_PAD).intersection(own(q)) for q in range(4)]
    text = []; data = json.load(open(os.path.join(HERE, "lettering.json")))
    for line, base in zip(LINES, (C_TEXT_AT[2], C_TEXT_AT[1])):
        for r in data[line]:
            text.append(affine_transform(Polygon(r[0], r[1:]), [C_TEXT_W, 0, 0, C_TEXT_W, x0 + C_TEXT_AT[0], u0 + base]))
    return D, rounded(x0, x1, u0, u1), holes, pads, unary_union(text)

def rounded(x0, x1, u0, u1, grow=0.0, key=C_KEY, corner=C_CORNER):
    """Rectangle with soft corners; the lower left one is large."""
    from shapely.geometry import Polygon
    pts = []
    for x, u, a, r in ((x0, u0, 180, key), (x1, u0, 270, corner), (x1, u1, 0, corner), (x0, u1, 90, corner)):
        cx, cy = x + (r if x == x0 else -r), u + (r if u == u0 else -r)
        pts += [(cx + r * math.cos(math.radians(a + k * 7.5)), cy + r * math.sin(math.radians(a + k * 7.5))) for k in range(13)]
    p = Polygon(pts)
    return p.buffer(grow, 12) if grow else p

def version_c(solid):
    """Two identical coasters, one behind each face. The figure is the right way round from
    either side: the front one goes in from the stand's right side, the rear one from its left.
    The lettering is behind plain wall, so it only shows once a coaster is out."""
    from shapely.geometry import box
    D, outline, holes, pads, text = coaster_c()
    x0, u0, x1, u1 = outline.bounds
    # coaster, face down in the plane z = 0
    steps = [(0, .2, -.4), (.2, .4, -.2), (.4, C_THICK - .4, 0), (C_THICK - .4, C_THICK - .2, -.2), (C_THICK - .2, C_THICK, -.4)]
    bone = fuse([q for a, b, g in steps for q in prisms(outline.buffer(g), a, b)])     # edges eased in 0.2 mm steps
    bone = bone.cut(fuse(prisms(text, -1, C_TEXT_D)))
    flat = {}
    for q, name in enumerate(SEASONS):
        a, b = C_COLOR[name]
        pad = fuse(prisms(pads[q], a, b))
        bone = bone.cut(pad).cut(fuse(prisms(holes[q], -1, a)))
        flat["coaster-" + name] = pad
    flat = {"coaster-bone": bone, **flat}
    # what each side takes out of the back
    lo, hi = C_PLAY
    hole = rounded(x0 - lo, x1, u0 - lo, u1 + hi).union(box(x1 - 20, u0 - lo, x1 + 8, u1 + hi))
    mouth = box(X1 - .6, u0 - lo - .3, X1 + 8, u1 + hi + .3)                           # eased mouth
    cut = prisms(hole, C_WEB, C_WEB + C_SLOT) + prisms(mouth, C_WEB - .3, C_WEB + C_SLOT + .3)
    cut += [Part.makeCylinder(DOT / 2, C_WEB + 1.3, V(-x, u, -1), V(0, 0, 1)) for x, u, _ in D]
    cut.append(Part.makeCylinder(C_NOTCH, C_BACK + 2, V(-X1, MARK_U, -1), V(0, 0, 1)))
    cut = fuse(cut); body, parts = solid, {}
    z = C_WEB + (C_SLOT - C_THICK) / 2
    for side in ("front", "rear"):
        place = side_frame(side); k = cut.copy(); k.Placement = place
        body = body.cut(k)
        for name, f in flat.items():
            p = f.copy(); p.Placement = place.multiply(FreeCAD.Placement(V(0, 0, z), FreeCAD.Rotation()))
            parts[side + "-" + name] = p
    for name, f in flat.items():                                                       # printed face up
        f = f.copy(); f.rotate(V(0, 0, 0), V(0, 1, 0), 180); f.translate(V(-x0, -u0, C_THICK)); flat[name] = f
    return body, parts, flat

def plate_d():
    """The color plate in the plane, as its viewer sees it: dots, outline, season areas, lettering."""
    from shapely.geometry import MultiPoint, Point, Polygon, box
    from shapely.ops import voronoi_diagram, unary_union
    from shapely.affinity import affine_transform
    D = dots_c()
    x0, x1 = min(d[0] for d in D) - D_MARGIN, X1 - .3
    u0, u1 = min(d[1] for d in D) - D_MARGIN, max(d[1] for d in D) + D_MARGIN
    outline = rounded(x0, x1, u0, u1, 0, D_KEY, D_CORNER)
    cells = voronoi_diagram(MultiPoint([d[:2] for d in D]), envelope=box(-50, -50, 200, 260)).geoms
    area = [unary_union([p for p in cells if any(k == q and p.contains(Point(x, u)) for x, u, k in D)]).intersection(outline) for q in range(4)]
    w, _, left, low, high = D_TEXT; data = json.load(open(os.path.join(HERE, "lettering.json")))
    text = unary_union([affine_transform(Polygon(q[0], q[1:]), [w, 0, 0, w, x0 + left, u0 + b])
                        for line, b in zip(LINES, (high, low)) for q in data[line]])
    return D, outline, area, text

def version_d(solid):
    """Two identical plates, one behind each face, as the coasters of version c. Each is four
    season areas, printed face down. Winter goes through the full thickness; the other three lie
    on a layer of summer, the lightest color, so nothing dark shines through."""
    from shapely.geometry import box
    from shapely.ops import unary_union
    D, outline, area, text = plate_d(); x0, u0, x1, u1 = outline.bounds
    flat = {}
    for q, name in enumerate(SEASONS):
        s_ = prisms(area[q].difference(text), 0, D_TEXT[1]) + prisms(area[q], D_TEXT[1], D_COLOR)
        if q == 0: s_ += prisms(area[0], D_COLOR, D_PLATE)
        if q == 2: s_ += prisms(outline.difference(area[0]), D_COLOR, D_PLATE)
        flat["plate-" + name] = fuse(s_)
    lo, hi = D_PLAY
    hole = rounded(x0 - lo, x1, u0 - lo, u1 + hi, 0, D_KEY, D_CORNER).union(box(x1 - 20, u0 - lo, x1 + 8, u1 + hi))
    mouth = box(X1 - .6, u0 - lo - .2, X1 + 8, u1 + hi + .2)
    cut = prisms(hole, D_WEB, D_WEB + D_SLOT) + prisms(mouth, D_WEB - .2, D_WEB + D_SLOT + .2)
    cut += [Part.makeCylinder(DOT / 2, D_WEB + 1.3, V(-x, u, -1), V(0, 0, 1)) for x, u, _ in D]
    cut.append(Part.makeCylinder(D_NOTCH, D_WEB + 1.3, V(-X1, MARK_U, -1), V(0, 0, 1)))
    cut = fuse(cut); body, parts = solid, {}
    for side in ("front", "rear"):
        place = side_frame(side); k = cut.copy(); k.Placement = place
        body = body.cut(k)
        for name, f in flat.items():
            p = f.copy(); p.Placement = place.multiply(FreeCAD.Placement(V(0, 0, D_WEB + (D_SLOT - D_PLATE) / 2), FreeCAD.Rotation()))
            parts[side + "-" + name] = p
    return body, parts, flat

def card_flat(shape):
    """Card as printed: front face down, seen mirrored on the bed, corner at the origin."""
    r = shape.copy(); x0, u0, u1 = card_box()
    r.translate(-Q(u0, -WEB, x0))
    r.rotate(V(0, 0, 0), V(1, 0, 0), LEAN - 90)                       # page upright -> lying, front down
    if r.BoundBox.ZMin < -1e-6: r.rotate(V(0, 0, 0), V(1, 0, 0), 180)
    return r

def stability(shape, extra=()):
    """Two-dimensional tipping about the front toe and the heel, and sideways."""
    ms = shape.Volume * DENSITY * FILL
    g = shape.CenterOfMass; cs = (-g.y, g.z, g.x)
    for p in [q for e in extra for q in e.Solids]:                   # coasters, PETG, printed nearly solid
        k = p.Volume * 1.28e-3 * .95; h = p.CenterOfMass
        cs = tuple((a * ms + b * k) / (ms + k) for a, b in zip(cs, (-h.y, h.z, h.x))); ms += k
    front, rear = outline["toe_f"][0] - EDGE, HEEL + EDGE
    sheet = PAGE_W * PAGE_H * GSM * 1e-6
    out = []
    for n in (SHEETS, SHEETS // 2, 30, 7, 1):
        mp = n * sheet; f, z = yz(PAGE_H / 2, STACK * n / SHEETS / 2)
        m = ms + mp
        F, Z, X = ((ms * a + mp * b) / m for a, b in zip(cs, (f, z, PAGE_W / 2)))
        top = yz(PAGE_H, STACK * n / SHEETS)[1]
        N = m * 9.81e-3
        out.append(dict(sheets=n, mass_g=round(m), cog_fwd=round(F, 1), cog_h=round(Z, 1),
            front_margin=round(front - F, 1), rear_margin=round(F - rear, 1),
            tip_front_deg=round(math.degrees(math.atan2(front - F, Z)), 1),
            tip_rear_deg=round(math.degrees(math.atan2(F - rear, Z)), 1),
            tip_side_deg=round(math.degrees(math.atan2(min(X - X0, X1 - X), Z)), 1),
            pull_top_N=round(N * (front - F) / top, 2), push_top_N=round(N * (F - rear) / top, 2)))
    return out

def write(out, stem, body, parts):
    import Import
    doc = FreeCAD.newDocument(stem.replace("-", "_")); objs = []
    for name, shape in [("body", body)] + list(parts.items()):
        assert shape.isValid(), name
        o = doc.addObject("Part::Feature", name); o.Label = "Calendar stand" if not parts else name; o.Shape = shape; objs.append(o)
    Import.export(objs, os.path.join(out, stem + ".step"))

def stl(shape, path):
    MeshPart.meshFromShape(Shape=shape, LinearDeflection=0.02, AngularDeflection=0.15).write(path)

def main():
    arg = [a for a in sys.argv[1:]]
    which = arg.pop(0) if arg and arg[0] in ("a", "b", "b2", "c", "d") else "a"
    out = arg[0] if arg else HERE
    if which == "c": setup_c()
    if which == "d": setup_d()
    S = build(); body, parts, stem, flat = S, {}, "stand", {}
    assert S.ShapeType == "Solid" and S.isValid(), "not one valid solid"
    if which == "b":  body, parts, stem = *version_b(S), "stand-b"
    if which == "b2": body, parts, stem = *version_b2(S), "stand-b2"
    if which == "c":  (body, parts, flat), stem = version_c(S), "stand-c"
    if which == "d":  (body, parts, flat), stem = version_d(S), "stand-d"
    assert len(body.Solids) == 1
    body = body.Solids[0]
    write(out, stem, body, parts)
    if not parts: stl(lying(S), os.path.join(out, "stand.stl"))
    else:
        if which in ("c", "d"):
            l = lying(S)                                 # same pins, back and ledge, without slots
            g = l.common(Part.makeBox(900, 900, C_GAUGE, V(-300, -300, 0))).removeSplitter()
            assert g.isValid() and len(g.Solids) == 1
            stl(g, os.path.join(out, stem + "-gauge.stl"))
        stl(lying(body, S), os.path.join(out, stem + "-body.stl"))
        for name, p in (flat or parts).items():
            stl(lying(p, S) if which == "b" else p if flat else card_flat(p), os.path.join(out, "%s-%s%s.stl" % (stem, "" if which == "b" else "" if flat else "card-", name)))
        for name, p in parts.items(): print("%-7s %.2f cm3" % (name, p.Volume / 1e3))
    b = S.BoundBox
    print("standing  %.1f wide  %.1f deep  %.1f high" % (X1 - X0, b.YLength, b.ZLength))
    print("on bed    %.1f x %.1f, %.1f high" % (b.ZLength, b.YLength, X1 - X0))
    print("volume    %.1f cm3; about %.0f g at %.0f %% fill" % (body.Volume / 1e3, body.Volume * DENSITY * FILL, FILL * 100))
    if which == "d": stl(lying(pin_zone(S), S), os.path.join(out, stem + "-pins.stl"))   # slice this part solid
    for r in stability(body, parts.values() if which in ("c", "d") else ()): print(json.dumps(r))

if __name__ == "__main__":
    main()
