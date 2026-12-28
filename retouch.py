"""Small repairs to finished renders, by picture. build-accents.py applies them before the color shape."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def ring(im):  # the reflection starts as wide as the sun is where it meets the water, then widens like its mirror image
    cx, cy, r, hz = .519, .4917, .19, .5795; n = im.size[0]; v = np.asarray(im).copy(); far = r + .014
    for y in range(round(hz * n), round((2 * hz - cy) * n)):
        m = 2 * hz - y / n; half = np.sqrt(max(0, r * r - (m - cy) ** 2))
        for side in (-1, 1):
            a = np.arange(int(half * n), int(far * n)); x = np.round(cx * n + side * a).astype(int); x2 = np.round(cx * n + side * (2 * far * n - a)).astype(int); ok = (x2 >= 0) & (x2 < n); v[y, x[ok]] = v[y, x2[ok]]
    return Image.fromarray(v)


def poster(im):  # finish one stripe that stopped short
    n = im.size[0]; q = lambda x, y: ((.72 + x / 3500) * n, (.25 + y / 3500) * n); v = np.asarray(im)
    black = Image.new("L", im.size); ImageDraw.Draw(black).polygon([q(392, 424), q(478, 338), q(486, 338), q(486, 446), q(392, 446)], fill=255)
    white = Image.new("L", im.size); ImageDraw.Draw(white).polygon([q(399.5, 420), q(472.5, 347), q(472.5, 450), q(399.5, 450)], fill=255)
    down = np.roll(v, -round(110 / 3500 * n), 0); right = np.roll(v, -round(100 / 3500 * n), 1)  # paper grain from the same stripe, ink grain from beside it
    ink = np.full_like(v, 13); out = np.where(np.asarray(black)[..., None] > 0, ink, v); return Image.fromarray(np.where(np.asarray(white)[..., None] > 0, down, out).astype("uint8"))


def streak(im):  # a faint light line ran down through the stripes
    im = poster(im); v = np.asarray(im, np.float32).copy(); n = im.size[0]; g = v.mean(2); a, b = round(2030 / 3200 * n), round(2110 / 3200 * n)
    paper = np.array([np.median(c[c > 190]) if (c > 190).any() else 236 for c in g[round(.18 * n):round(.45 * n), a:b].T]); gain = 236 / np.maximum(paper, 236)
    v[:round(.62 * n), a:b] *= gain[None, :, None]; return Image.fromarray(v.astype("uint8"))


def rain(im):  # green sky, exactly down to the waterline, which rolls a little
    n = im.size[0]; v = np.asarray(im.convert("RGB"), np.float32) / 255; g = v.mean(2); y0, y1 = round(.7485 * n), round(.7625 * n); w = max(3, n // 200)
    s = np.apply_along_axis(lambda r: np.convolve(np.pad(r, w, mode="edge"), np.ones(2 * w + 1) / (2 * w + 1), "valid"), 1, g[y0:y1]); k = max(2, n // 800)
    jump = np.abs(s[2 * k:] - s[:-2 * k]) - 0; edge = y0 + k + jump.argmax(0).astype(np.float32); m = n // 40
    edge = np.array([np.median(edge[max(0, x - m):x + m]) for x in range(n)]); edge = np.convolve(np.pad(edge, m, mode="edge"), np.ones(2 * m + 1) / (2 * m + 1), "valid")
    a = np.clip(edge[None] - np.arange(n)[:, None], 0, 1)[..., None]; ink = GREEN * np.clip(g * 1.25, 0, 1)[..., None]; return Image.fromarray((255 * (v * (1 - a) + ink * a)).clip(0, 255).astype("uint8"))


def dune(im):  # green light on the snow that fades out through the soft shadow edges, and stays off the sky
    n = im.size[0]; v = np.asarray(im.convert("RGB"), np.float32) / 255; g = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(n / 1600)), np.float32) / 255
    land = Image.new("L", im.size); ImageDraw.Draw(land).polygon([(x * n, y * n) for x, y in LAND], fill=255); land = np.asarray(land.filter(ImageFilter.GaussianBlur(n / 300)), np.float32) / 255
    s = .28; m = np.clip((g - .57) / .06, 0, 1) * (1 - land) * (np.arange(n) < .7 * n) + np.clip((g - s) / (.9 - s), 0, 1) * land; base = v * (1 - land[..., None]) + np.minimum(v, s) * land[..., None]
    m = m[..., None]; return Image.fromarray((255 * (base * (1 - m) + GREEN * m)).clip(0, 255).astype("uint8"))


def arch(im):  # green on the front faces only; each edge pixel mixes green with what is behind it
    n = im.size[0]; L = im.convert("L"); g = np.asarray(L, np.float32) / 255; k = 2 * max(2, n // 900) + 1; face = Image.fromarray(((g > .8) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(5))
    near = np.asarray(face.filter(ImageFilter.MaxFilter(k))) > 0; core = np.asarray(face.filter(ImageFilter.MinFilter(k))) > 0; back = np.asarray(L.filter(ImageFilter.MinFilter(k)), np.float32) / 255
    m = np.where(core, 1, np.where(near, np.clip((g - back) / np.maximum(.95 - back, .1), 0, 1), 0))[..., None]; v = np.asarray(im.convert("RGB"), np.float32) / 255; base = np.where(near[..., None], np.minimum(v, back[..., None]), v)
    return Image.fromarray((255 * (base * (1 - m) + GREEN * m)).clip(0, 255).astype("uint8"))


def knot(im):  # red only in the sun and its reflection
    n = im.size[0]; g = np.asarray(im.convert("L").convert("RGB")).copy(); v = np.asarray(im); a, b = round(.37 * n), round(.57 * n); y = round(.49 * n); g[y:, a:b] = v[y:, a:b]; return Image.fromarray(g)


GREEN = np.array([0x17, 0x94, 0x4A], np.float32) / 255
LAND = [(-.01, .407), (.2, .397), (.4, .33), (.5, .32), (.62, .385), (.8, .425), (.83, .45), (.83, .48), (.45, .56), (-.01, .92)]


def crisp(im):  # a blurred grey patch becomes black or white like everything around it
    v = np.asarray(im.convert("L"), np.float32) / 255; t = np.clip((v - .38) / .24, 0, 1); t = t * t * (3 - 2 * t); return Image.fromarray((v.min() * 255 + t * (v.max() - v.min()) * 255).astype("uint8")).convert("RGB")


def left(im):  # leave out a mirror seam at the right edge
    n = im.size[0]; k = round(.94 * n); y = (n - k) // 2; return im.crop((0, y, k, y + k)).resize((n, n), Image.LANCZOS)


def door(im):  # the blue in the water is a reflection: it ripples like the posts beside it, and fades toward us
    n = im.size[0]; v = np.asarray(im, np.float32) / 255; rng = np.random.default_rng(4); y = np.arange(n) / n; x = np.arange(n) / n
    def wave(scale):  # smooth noise, one value a row, finer near the door
        k = rng.normal(size=400); u = np.sqrt((y - .74).clip(0)) * scale; i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f); return k[i] * (1 - f) + k[i + 1] * f
    d = ((y - .755) / .245).clip(0, 1); lum = v.mean(2); slope = np.gradient(lum, axis=1) * n / 900
    lo = .3138 + (.6 * wave(130) + .5 * wave(310)) * (.0015 + .011 * d); hi = .4882 + (.6 * wave(130) + .5 * wave(310)) * (.0015 + .011 * d)
    gx = x[None] + (lum - .2) * .02 * d[:, None]; m = (((gx - lo[:, None]) * n / 3).clip(0, 1) * ((hi[:, None] - gx) * n / 3).clip(0, 1))
    base = .7665 + (x - .3138) / (.4882 - .3138) * (.7533 - .7665); m = m * ((y[:, None] - base[None]) * n).clip(0, 1) * (1 - d[:, None]) ** .8
    blue = np.array([0x12, 0x59, 0xD6]) / 255; tint = (lum / (.72 - .2 * d[:, None])).clip(0, 1)[..., None] * blue; return Image.fromarray((255 * (v * (1 - m[..., None]) + tint * m[..., None])).clip(0, 255).astype("uint8"))


FIX = {"knotShadow_593288": knot, "ring_109001": ring, "poster_247473": streak, "hiddenForm_1431120": crisp, "ghost_1391585": left}
AFTER = {"door_104025": door, "squall_352202": rain, "snowfield_794839": dune, "obelisk_360109": arch}  # these come after the color shape
