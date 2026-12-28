"""The Moon at 4:49 pm in Hernandez, New Mexico, on November 1, 1941: 157 degrees from the Sun, 96% lit, rising.

    python moonrise.py folder out.webp      folder holds lroc_color_2k.jpg and ldem_16_uint.tif from NASA's CGI Moon Kit
"""
import sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None; M, OUT = sys.argv[1:3]; n = 3200
al = (np.asarray(Image.open(M + "/lroc_color_2k.jpg").convert("L"), np.float32) / 255) ** 2.2
ht = np.asarray(Image.open(M + "/ldem_16_uint.tif")).reshape(1440, 2, 2880, 2).astype(np.float32).mean((1, 3)) * .5 / 1737400  # half-metre steps, as a fraction of the radius


def samp(a, u, v):
    h, w = a.shape; x = (u * w - .5) % w; y = np.clip(v * h - .5, 0, h - 1.001); i = x.astype(int); j = y.astype(int); f = x - i; g = y - j; k = (i + 1) % w
    return (a[j, i] * (1 - f) + a[j, k] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, k] * f) * g


H, W = ht.shape; ang = 2 * np.pi / W; lat = (np.pi / 2 - (np.arange(H) + .5) * np.pi / H)[:, None]
gx = (np.roll(ht, -1, 1) - np.roll(ht, 1, 1)) / (2 * ang * np.maximum(np.cos(lat), .05)); gy = -np.gradient(ht, axis=0) / ang
yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); xx = (xx + .5) / n; yy = (yy + .5) / n
cx, cy, R, hz, el, th = .5, .4, .27, .8, np.radians(157.08), np.radians(31)  # place, size, horizon, angle from the Sun, lean of lunar north
qx = (xx - cx) / R; qy = (yy - cy) / R; d = np.hypot(qx, qy); r = np.minimum(d, .9995); k = np.where(d > r, r / np.maximum(d, 1e-6), 1); u = qx * k; v = -qy * k; c, s = np.cos(th), np.sin(th)
nx = c * u + s * v; ny = -s * u + c * v; nz = np.sqrt(np.maximum(1 - nx * nx - ny * ny, 1e-6)); L = np.array([np.sin(el), 0, -np.cos(el)])
lon = np.arctan2(nx, nz); la = np.arcsin(np.clip(ny, -1, 1)); U = lon / (2 * np.pi) + .5; V = .5 - la / np.pi; q = np.clip(nz * 2.2, 0, 1) * 1.7
P = np.stack([nx, ny, nz], -1); E = np.stack([np.cos(lon), 0 * lon, -np.sin(lon)], -1); N = np.stack([-np.sin(la) * np.sin(lon), np.cos(la), -np.sin(la) * np.cos(lon)], -1)
B = P - E * (samp(gx, U, V) * q)[..., None] - N * (samp(gy, U, V) * q)[..., None]; B /= np.linalg.norm(B, axis=-1, keepdims=True)
mu = np.maximum(B @ L, 0) * np.clip((P @ L + .06) / .09, 0, 1); w = np.clip(samp(al, U, V) * mu / (mu + nz + .02) * 2.4, 0, None); w = np.clip((w / (1 + .12 * w)) ** .5, 0, .97)
sky = .045 + .17 * np.clip(yy / hz, 0, 1) ** 2.2 + .10 * np.exp(-np.maximum(d - 1, 0) * 3) + np.random.default_rng(1941).normal(0, .006, (n, n)); m = np.clip((1 - d) * R * n + .5, 0, 1)
o = np.repeat((sky * (1 - m) + np.maximum(w, sky * .9) * m)[..., None], 3, 2); land = np.clip((yy - hz) * n + .5, 0, 1)[..., None]
Image.fromarray((255 * (o * (1 - land) + np.array([0xC8, 0x17, 0x2B]) / 255 * land)).clip(0, 255).astype("uint8")).save(OUT, quality=96)
