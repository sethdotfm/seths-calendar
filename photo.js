// Black and white the way a darkroom does it: a colour filter, one tone curve for the whole frame, an optional
// graduated filter over the sky, paper grain. No masks and no sharpening, so nothing can leave a halo.
'use strict';
function printPhoto(im, o) {
  const W = o.px || 2646, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  const [x, y, s] = o.crop; g.drawImage(im, x, y, s, s, 0, 0, W, W); const I = g.getImageData(0, 0, W, W), d = I.data, n = W * W, F = o.filter || [.6, .32, .08];
  let a = 1; const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let gr = new Float32Array(n); for (let i = 0; i < n; i++) gr[i] = R() + R() + R() - 1.5; for (const st of [1, W]) { const b = gr.slice(); for (let i = st; i < n - st; i++) b[i] = .6 * gr[i] + .2 * (gr[i - st] + gr[i + st]); gr = b; }
  // monotone cubic through the curve's points
  const P = o.curve || [[0, 0], [.5, .5], [1, 1]], m = P.map((p, i) => { if (!i || i === P.length - 1) { const j = i ? i - 1 : 0; return (P[j + 1][1] - P[j][1]) / (P[j + 1][0] - P[j][0]); } const A = (p[1] - P[i - 1][1]) / (p[0] - P[i - 1][0]), B = (P[i + 1][1] - p[1]) / (P[i + 1][0] - p[0]); return 2 * A * B / (A + B); });
  const lut = Float32Array.from({ length: 4096 }, (_, k) => { const v = k / 4095; let i = 0; while (i < P.length - 2 && v > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (v - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; });
  const G = o.grad; // [y at left edge, y at right edge, softness, darkest]: a graduated filter tilted along the horizon
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const q = j * W + i, k = q * 4; let v = lut[Math.min(4095, (F[0] * d[k] + F[1] * d[k + 1] + F[2] * d[k + 2]) / 255 * 4095 | 0)];
    if (G) { const e = G[0] + (G[1] - G[0]) * i / W, t = Math.min(1, Math.max(0, (e - j / W) / G[2])); v *= 1 - (1 - G[3]) * t * t * (3 - 2 * t); }
    v += gr[q] * .04 * (.35 + 2.4 * v * (1 - v)); d[k] = d[k + 1] = d[k + 2] = 9 + 241 * Math.min(1, Math.max(0, v)); }
  g.putImageData(I, 0, 0); return c;
}
const PHOTOS = { // crop: [x, y, size] in source pixels
  cover: { src: 'enchantments.jpg', crop: [450, 0, 1000], filter: [.72, .28, 0], curve: [[0, 0], [.1, .05], [.3, .3], [.6, .64], [.78, .7], [.97, .96], [1, 1]], grad: [.38, .66, .45, .3] },
  sethSummer: { src: 'seth-summer.jpg', crop: [40, 440, 1400], filter: [1.05, .05, -.1], curve: [[0, 0], [.2, .1], [.45, .36], [.75, .72], [.92, .96], [1, 1]], grad: [.5, .5, .5, .5] },
  sethSpring: { src: 'seth-spring.jpg', crop: [180, 0, 1500], filter: [.95, .15, -.1], curve: [[0, 0], [.12, .08], [.35, .33], [.65, .68], [.9, .95], [1, 1]] },
  sethAutumn: { src: 'seth-autumn.jpg', crop: [0, 110, 1500], filter: [.6, .4, 0], curve: [[0, 0], [.12, .05], [.35, .34], [.6, .68], [.85, .82], [1, 1]], grad: [.4, .25, .5, .6] },
  sethWinter: { src: 'seth-winter.jpg', crop: [0, 420, 1500], filter: [.6, .4, 0], curve: [[0, 0], [.12, .05], [.35, .32], [.6, .66], [.85, .88], [1, 1]], grad: [.3, .3, .4, .5] },
};

// Photographs by others are only cropped to a square: no tone curve, no grain. RAW: [file, centre x, centre y, share of the short side kept]
function cropPhoto(im, r, px = 2646) {
  const [, cx = .5, cy = .5, k = .94] = r, w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h) * k, m = (Math.min(w, h) - s) / 2, at = (c, n) => Math.min(n - m - s, Math.max(m, c * n - s / 2));
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, at(cx, w), at(cy, h), s, s, 0, 0, px, px); return c;
}
const RAW = { photo_earthrise: ['nasa-earthrise.jpg'] };
for (const id of 'E18 E10 E07 G09 G10 H07 H14 E13 G02 E19 E24 H17 E02 H19 D01 F13 F24 G08 H16 C01 H13 E05 E11 E23 E16 F03 G01 E06'.split(' ')) RAW['photo_adams_' + id] = [`adams/${id}.jpg`];
Object.assign(RAW, { // crops chosen by eye
  photo_adams_E18: ['adams/E18.jpg', .5, .3],
});
