"""Simple accent shapes over a finished picture, with smooth edges at any size.

shape: disc [x, y, r] or [x, y, rx, ry, tilt]; ring [x, y, r, width]; half [x, y, r, angle];
       bar [x, y, w, h, tilt]; poly [[x, y], ...]. Everything is a fraction of the picture; tilts are degrees.
mode:  flat, ink, glow, behind, under, lit (see put). clip: a second shape that limits the first, like a doorway.
"""
import math
import numpy as np
from PIL import Image, ImageFilter

C = dict(winter='1259D6', spring='17944A', summer='F78A0C', autumn='C8172B')
hexc = lambda h: np.array([int(h[k:k + 2], 16) for k in (0, 2, 4)], np.float32) / 255


def dist(n, sh, a):
    """Distance in pixels inside the shape's edge (negative outside), so one pixel of the edge blends evenly."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); x = (x + .5) / n; y = (y + .5) / n
    if sh == 'poly':
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(a, a[1:] + a[:1])); s = 1 if area > 0 else -1; d = np.full((n, n), 1e9, np.float32)
        for p, q in zip(a, a[1:] + a[:1]):  # corners in order, bulging outwards only
            u, v = q[0] - p[0], q[1] - p[1]; d = np.minimum(d, s * (u * (y - p[1]) - v * (x - p[0])) / math.hypot(u, v))
        return d * n
    x -= a[0]; y -= a[1]
    if sh == 'bar':
        t = math.radians(a[4]); c, s = math.cos(t), math.sin(t)
        return np.minimum(a[2] / 2 - abs(x * c + y * s), a[3] / 2 - abs(y * c - x * s)) * n
    if sh == 'disc' and len(a) == 5:
        t = math.radians(a[4]); c, s = math.cos(t), math.sin(t); u, v = (x * c + y * s) / a[2], (y * c - x * s) / a[3]
        f = np.hypot(u, v); return (1 - f) * f / np.maximum(np.hypot(u / a[2], v / a[3]), 1e-6) * n
    f = np.hypot(x, y); d = a[2] - f
    if sh == 'ring': d = np.minimum(d, f - (a[2] - a[3]))
    if sh == 'half': t = math.radians(a[3]); d = np.minimum(d, y * math.cos(t) - x * math.sin(t))
    return d * n


mask = lambda n, sh, a: np.clip(dist(n, sh, a) + .5, 0, 1)


def put(im, season, sh, a, mode, t=.5, clip=None):
    im = im.convert('RGB'); n = im.size[0]; v = np.asarray(im, np.float32) / 255; m = mask(n, sh, a); c = hexc(C[season])
    if clip: m = m * mask(n, *clip)
    # Deciding what is light or dark on a slightly softened copy keeps film grain from chewing up the edge.
    soft = lambda: np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(n / 700)), np.float32) / 255
    L = v.mean(2)
    if mode in ('ink', 'lit'): o = c * np.clip(L * 1.25, 0, 1)[..., None]                       # prints on the lights, blacks stay black
    elif mode == 'glow': o = c + (1 - c) * (np.clip((L - t) / (1 - t), 0, 1) ** 1.4)[..., None]  # fills the darks, lights stay white
    else: o = np.broadcast_to(c, v.shape)                                                       # solid
    if mode in ('behind', 'lit'): m = m * np.clip((soft() - t) / .06 + .5, 0, 1)                 # only the light parts
    if mode == 'under': m = m * np.clip((t - soft()) / .08 + .5, 0, 1)                           # only the dark parts
    m = m[..., None]; return Image.fromarray((255 * (v * (1 - m) + o * m)).clip(0, 255).astype('uint8'))
