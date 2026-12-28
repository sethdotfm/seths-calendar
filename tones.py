"""How a chosen photo is cropped and toned. Shared by build-year.py (screen) and build-print.py (paper)."""
import numpy as np
from PIL import Image, ImageFilter


def retone(im, highlights=0, contrast=0):
    """Seth's touch-ups. highlights: darken bright areas but keep their fine detail. contrast: a gentle S-curve."""
    v = np.asarray(im.convert("L"), np.float32) / 255; lo, hi = np.percentile(v, (.2, 99.9)); v = ((v - lo) / (hi - lo)).clip(0, 1)
    if highlights:
        base = np.asarray(Image.fromarray((v * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(im.size[0] / 60)), np.float32) / 255
        t = ((base - .35) / .65).clip(0, 1); v = (base - highlights * .45 * t * t * (3 - 2 * t) + (v - base) * (1 + highlights * t)).clip(0, 1)
    if contrast: v = v * (1 - contrast) + contrast * v * v * (3 - 2 * v)
    return Image.fromarray((v * 255).astype("uint8")).convert("RGB")


def crop_for(i, p, picks, cal):
    """Seth's crop, or the suggested one, or a slightly tighter version of it that loses a torn edge."""
    crop = picks["crops"].get(i) or p.get("crop"); t = cal.get("tighter", {}).get(i); return t[1] if t and t[0] == crop else crop


def square(im, crop):
    w, h = im.size; s = min(w, h); x, y, z = (crop[0] * w, crop[1] * h, crop[2] * s) if crop else ((w - s) / 2, (h - s) / 2, s); return im.crop(tuple(map(round, (x, y, x + z, y + z))))
