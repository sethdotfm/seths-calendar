// Seth's Calendar: pictures of places that do not exist. No image model: erosion, ray tracing, optics, a tone curve.
// Every picture is fully determined by its date. Terrain is eroded on the CPU; all light is traced on the GPU.
'use strict';

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function makeNoise(R) {
  const p = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256), s = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = (R() * (i + 1)) | 0; [s[i], s[j]] = [s[j], s[i]]; }
  for (let i = 0; i < 512; i++) p[i] = s[i & 255];
  for (let i = 0; i < 256; i++) { const a = R() * TAU; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = yi & 255;
    const a = p[p[X] + Y], b = p[p[X + 1] + Y], c = p[p[X] + Y + 1], d = p[p[X + 1] + Y + 1];
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const n0 = gx[a] * fx + gy[a] * fy, n1 = gx[b] * (fx - 1) + gy[b] * fy, n2 = gx[c] * fx + gy[c] * (fy - 1), n3 = gx[d] * (fx - 1) + gy[d] * (fy - 1);
    return 1.5 * (n0 + (n1 - n0) * u + ((n2 + (n3 - n2) * u) - (n0 + (n1 - n0) * u)) * v);
  };
  const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; };
  const ridged = (x, y, o = 6) => { let s = 0, a = .5, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(n(x, y)); r *= r; s += a * r * w; w = clamp(r * 1.6); x = x * 2.05 + 31.7; y = y * 2.05 + 11.3; a *= .5; } return s; };
  const tx = () => { const d = new Float32Array(131072); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const g = p[p[x] + y], k = (y * 256 + x) * 2; d[k] = gx[g]; d[k + 1] = gy[g]; } return tex(gl0().RG32F, 256, 256, gl0().RG, d); };
  return { n, fbm, ridged, tex: tx };
}

const sample = (L, W, H, x, y) => { // bilinear, clamped
  x = clamp(x, 0, W - 1.001); y = clamp(y, 0, H - 1.001); const xi = x | 0, yi = y | 0, u = x - xi, v = y - yi, i = yi * W + xi;
  return (L[i] * (1 - u) + L[i + 1] * u) * (1 - v) + (L[i + W] * (1 - u) + L[i + W + 1] * u) * v;
};

// ---------- terrain ----------
function erode(h, N, R, drops) {
  const rad = 3, br = []; let ws = 0;
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const w = rad - Math.hypot(x, y); if (w > 0) { br.push([y * N + x, w]); ws += w; } }
  const bo = br.map(b => b[0]), bw = br.map(b => b[1] / ws);
  for (let k = 0; k < drops; k++) {
    let x = 5 + R() * (N - 11), y = 5 + R() * (N - 11), dx = 0, dy = 0, sp = 1, wa = 1, sed = 0;
    for (let s = 0; s < 42; s++) {
      const xi = x | 0, yi = y | 0, u = x - xi, v = y - yi, i = yi * N + xi, a = h[i], b = h[i + 1], c = h[i + N], d = h[i + N + 1];
      const gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u, h0 = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
      dx = dx * .05 - gx * .95; dy = dy * .05 - gy * .95;
      const l = Math.hypot(dx, dy); if (l < 1e-9) break; dx /= l; dy /= l; x += dx; y += dy;
      if (x < 5 || y < 5 || x > N - 6 || y > N - 6) break;
      const xj = x | 0, yj = y | 0, p = x - xj, q = y - yj, j = yj * N + xj;
      const dh = h[j] * (1 - p) * (1 - q) + h[j + 1] * p * (1 - q) + h[j + N] * (1 - p) * q + h[j + N + 1] * p * q - h0, cap = Math.max(-dh, .0004) * sp * wa * 5;
      if (sed > cap || dh > 0) {
        const m = dh > 0 ? Math.min(dh, sed) : (sed - cap) * .3; sed -= m;
        h[i] += m * (1 - u) * (1 - v); h[i + 1] += m * u * (1 - v); h[i + N] += m * (1 - u) * v; h[i + N + 1] += m * u * v;
      } else { const m = Math.min((cap - sed) * .3, -dh); for (let b2 = 0; b2 < bo.length; b2++) h[i + bo[b2]] -= m * bw[b2]; sed += m; }
      sp = Math.sqrt(Math.max(.01, sp * sp - dh * 4)); wa *= .985;
    }
  }
}

// ---------- GPU ----------
const f = x => { const s = (+x).toFixed(6); return x < 0 ? `(${s})` : s; };
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uG, uA, uB, uR; uniform vec2 uJ; uniform float uW, uTop; uniform int uS, uN; out vec4 O;
const float TAU = 6.28318530718, PI = 3.14159265359; uint seed;
float rnd() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; w = (w >> 22u) ^ w; return float(w) / 4294967296.; }
float sat(float x) { return clamp(x, 0., 1.); }
float S(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3. - 2. * t); }
vec2 gr(ivec2 i) { return texelFetch(uG, i & 255, 0).rg; }
float n2(vec2 p) { vec2 q = floor(p), a = p - q; ivec2 i = ivec2(q); vec2 u = a * a * a * (a * (a * 6. - 15.) + 10.);
  return 1.5 * mix(mix(dot(gr(i), a), dot(gr(i + ivec2(1, 0)), a - vec2(1, 0)), u.x), mix(dot(gr(i + ivec2(0, 1)), a - vec2(0, 1)), dot(gr(i + ivec2(1, 1)), a - 1.), u.x), u.y); }
float fbm(vec2 p, int o) { float s = 0., a = .5; for (int i = 0; i < o; i++) { s += a * n2(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }
float ridged(vec2 p, int o) { float s = 0., a = .5, w = 1.; for (int i = 0; i < o; i++) { float r = 1. - abs(n2(p)); r *= r; s += a * r * w; w = sat(r * 1.6); p = p * 2.05 + vec2(31.7, 11.3); a *= .5; } return s; }
float clouds(vec2 p, float id) { return S(-.02, .5, fbm(vec2(p.x * 2.4 + id + fbm(p * vec2(3, 4), 3) * .3, p.y * 4.4), 8)); }
struct Cam { float az, el, foc, hor, z, amb, key, haze, fog; };
float hf(sampler2D s, vec2 p) { return texture(s, p / 2048.).r; }
bool march(sampler2D s, vec3 o, vec3 d, out float t) {
  t = 60.; float a = t; for (int i = 0; i < 9000; i++) { vec3 p = o + d * t; float g = p.z - hf(s, p.xy);
    if (g < 0.) { float b = t; for (int k = 0; k < 7; k++) { float m = .5 * (a + b); vec3 q = o + d * m; if (q.z < hf(s, q.xy)) b = m; else a = m; } t = b; return true; }
    if (t > 2036. || (p.z > uTop && d.z >= 0.)) return false; a = t; t += max(.1 + t * .0003, g * .09); } return true; }
float shadow(sampler2D s, vec3 p, vec3 d) { float t = .6 + rnd(); for (int i = 0; i < 260; i++) { vec3 q = p + d * t; if (q.z > uTop || t > 700.) return 1.; float g = q.z - hf(s, q.xy); if (g < -.05) return 0.; t += max(.35 + t * .008, g * .5); } return 1.; }
float skyvis(sampler2D s, vec3 p) { float v = 0.; for (int k = 0; k < 3; k++) { float a = rnd() * TAU, m = 0., r = 1.5 + 2. * rnd(); vec2 c = vec2(cos(a), sin(a)); for (int i = 0; i < 6; i++) { m = max(m, (hf(s, p.xy + c * r) - p.z) / r); r *= 2.3; } v += 1. - m / sqrt(1. + m * m); } return v / 3.; }
float rock(sampler2D s, vec3 p, Cam c, bool low) {
  float e = .5, line = low ? 60. : 110.; vec3 n = normalize(vec3(hf(s, p.xy - vec2(e, 0)) - hf(s, p.xy + vec2(e, 0)), hf(s, p.xy - vec2(0, e)) - hf(s, p.xy + vec2(0, e)), 2. * e));
  vec3 w = abs(n); w /= w.x + w.y + w.z; float tx = fbm(p.yz / vec2(7, 9), 6) * w.x + fbm(p.xz / vec2(7, 9) + 31., 6) * w.y + fbm(p.xy / 7. + 63., 6) * w.z, up = n.z;
  float g = fbm(p.xy / 38., 4), snow = S(.42, .68, up + g * .3 + tx * .16) * S(line * .5, line * 1.4, p.z + g * 60.);
  float alb = mix(mix(.035 + .05 * sat(fbm(p.xy / 4., 4) + .3), .17 + g * .1 + tx * .12, S(line * .3, line, p.z)), .95, snow);
  float a = c.az + (rnd() - .5) * .03, l = c.el + (rnd() - .5) * .03; vec3 sd = vec3(cos(a) * cos(l), sin(a) * cos(l), sin(l)); float df = max(0., dot(n, sd) + tx * .25 * (1. - snow));
  if (df > 0.) df *= shadow(s, p + n * .25, sd); return alb * (df * c.key + c.amb * 2.2 * skyvis(s, p + n * .2) * (.4 + .6 * up)); }
bool land(sampler2D s, vec2 uv, Cam c, bool low, out float L) {
  vec3 o = vec3(1024, 2, c.z), d = vec3((uv.x - .5) / c.foc, 1, (c.hor - uv.y) / c.foc); float t; L = 0.; if (!march(s, o, d, t)) return false; vec3 p = o + d * t;
  float fg = sat(low ? exp(-max(0., p.z) / 26.) * S(1000., 1700., t) * .5 : exp(-max(0., p.z - 20.) / 48.) * S(300., 900., t) * sat(.55 + fbm(p.xy / vec2(260, 420), 5) * 1.3)), hz = (1. - exp(-t * t / 6.76e6)) * .35;
  L = mix(mix(rock(s, p, c, low), c.haze, hz), c.fog, fg); return true; }
`;
const MAIN = `
void main() { ivec2 px = ivec2(gl_FragCoord.xy); seed = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uS) * 26699u + 1u; rnd(); rnd(); vec3 c = shade(viewIn((vec2(px) + uJ) / uW)); O = vec4(min(c.x, MAXL), sat(c.y), sat(c.z), 1); }`;

let GL = null, NZ = null, VIEW = 'return p;'; // VIEW: how the frame sits on the scene
function gl0() {
  if (GL) return GL; const c = document.createElement('canvas'), g = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false }); if (!g) throw new Error('no GPU');
  for (const e of ['EXT_color_buffer_float', 'OES_texture_float_linear', 'EXT_float_blend']) if (!g.getExtension(e)) throw new Error(e); g.bindVertexArray(g.createVertexArray()); return GL = g;
}
function program(src) {
  const g = gl0(), p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'], [g.FRAGMENT_SHADER, src]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); g.useProgram(p); return p;
}
function tex(ifmt, w, h, fmt, data, lin) {
  const g = gl0(), t = g.createTexture(); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, g.FLOAT, data);
  for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, lin ? g.LINEAR : g.NEAREST); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return t;
}
const target = t => { const g = gl0(), b = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return b; };
function bind(p, texs) { const g = gl0(); Object.entries(texs).forEach(([n, t], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(p, n), i); }); }
function noiseTex(R) { // same gradients as the CPU noise, so both agree
  const p = Array.from({ length: 256 }, (_, i) => i), a = Array.from({ length: 256 }, () => R() * TAU), d = new Float32Array(256 * 256 * 2); for (let i = 255; i > 0; i--) { const j = (R() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const g = a[p[(p[x] + y) & 255]]; d[(y * 256 + x) * 2] = Math.cos(g); d[(y * 256 + x) * 2 + 1] = Math.sin(g); }
  return tex(gl0().RG32F, 256, 256, gl0().RG, d);
}
const CUBIC = `float cub(vec4 v, float t) { return v.y + .5 * t * (v.z - v.x + t * (2. * v.x - 5. * v.y + 4. * v.z - v.w + t * (3. * (v.y - v.z) + v.w - v.x))); }
float bic(vec2 p) { vec2 q = floor(p), u = p - q; vec4 r; for (int j = 0; j < 4; j++) { vec4 v; for (int i = 0; i < 4; i++) v[i] = texelFetch(uA, clamp(ivec2(q) + ivec2(i - 1, j - 1), ivec2(0), textureSize(uA, 0) - 1), 0).r; r[j] = cub(v, u.x); } return cub(r, u.y); }`;
function bake(g0, n, N, body) { // height map -> finer height map, with small-scale detail added
  const g = gl0(), out = tex(g.R32F, N, N, g.RED, null, true), p = program(HEAD + CUBIC + `\nvoid main() { vec2 X = gl_FragCoord.xy / ${f(N)}; float b = bic(X * ${f(n)} - .5); ${body} }`), fb = target(out);
  bind(p, { uG: NZ, uA: tex(g.R32F, n, n, g.RED, g0) }); g.viewport(0, 0, N, N); g.disable(g.BLEND); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); g.deleteFramebuffer(fb); return out;
}
// Traces a scene with n samples per pixel. Returns luminance, solid accent mask and accent tint mask.
function trace(W, body, n, texs = {}, o = {}) {
  const g = gl0(), t = tex(g.RGBA32F, W, W, g.RGBA, null), p = program(HEAD + body + `\nvec2 viewIn(vec2 p) { ${VIEW} }` + MAIN.replace('MAXL', f(o.max || 1.3))), fb = target(t), T = 512, U = k => g.getUniformLocation(p, k);
  bind(p, { uG: NZ, ...texs }); g.uniform1f(U('uW'), W); g.uniform1f(U('uTop'), o.top || 0); g.viewport(0, 0, W, W); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.enable(g.SCISSOR_TEST);
  for (let s = 0; s < n; s++) { g.uniform1i(U('uS'), s); g.uniform2f(U('uJ'), (s * .7548776662 + .5) % 1, (s * .5698402910 + .5) % 1); for (let y = 0; y < W; y += T) for (let x = 0; x < W; x += T) { g.scissor(x, y, T, T); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } }
  g.disable(g.SCISSOR_TEST); g.disable(g.BLEND); const L = new Float32Array(W * W), sun = new Float32Array(W * W), tint = new Float32Array(W * W), h = 256, b = new Float32Array(W * h * 4);
  for (let y = 0; y < W; y += h) { const m = Math.min(h, W - y); g.readPixels(0, y, W, m, g.RGBA, g.FLOAT, b); for (let i = 0, k = y * W; i < W * m; i++, k++) { L[k] = b[i * 4] / n; sun[k] = b[i * 4 + 1] / n; tint[k] = b[i * 4 + 2] / n; } }
  if (g.getError()) throw new Error('GPU error'); g.deleteFramebuffer(fb); g.deleteTexture(t); return { L, sun, tint };
}

// A mountain range, 2048 units square, two height samples per unit.
function range(R, low = false, tall = 1) {
  const nz = makeNoise(R), n = 1024, q = 3.2 + R() * 1.2, peak = .36 + R() * .28, Z = (low ? 520 : 760) * tall, g = new Float32Array(n * n); let top = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, wx = nz.fbm(u * 3, v * 3, 3) * .35, wy = nz.fbm(u * 3 + 40, v * 3 + 7, 3) * .35, env = low ? smooth(.62, .86, v) * .5 : smooth(.4, .8, v + nz.fbm(u * 4, 3, 3) * .22);
    g[y * n + x] = env * (low ? 1 : .58 + .42 * Math.exp(-Math.pow((u - peak) / .16, 2))) * nz.ridged(u * q + wx, v * q + wy, 7) + .05 * nz.fbm(u * 5, v * 5, 4);
  }
  erode(g, n, R, low ? 150000 : 260000); for (const v of g) top = Math.max(top, v);
  return { h: bake(g, n, 4096, `vec2 P = X * 2048.; float e = sat(b * 3.); O = vec4(b * ${f(Z)} + e * (2.6 * fbm(P / 13., 6) + 1.1 * (ridged(P / 9. + 5., 4) - .5)) + (1. - e) * 1.6 * fbm(P / 7., 4));`), top: top * Z + 6 };
}
const cam = c => `Cam(${[c.az, c.el, c.foc ?? 1.02, c.hor, c.z ?? 95, c.amb ?? .055, c.key ?? 1.25, c.haze ?? .3, c.fog ?? .62].map(x => typeof x === 'string' ? x : f(x)).join(', ')})`;

// ---------- scenes: (W, R, n) -> { L, sun, tint } ----------

// A valley whose sky is another valley.
function fold(W, R, n) {
  const a = R() < .5, A = range(R), B = range(R), c = s => cam({ az: s ? -.45 : Math.PI + .45, el: .34, hor: .9, fog: .8, haze: .75, amb: .08 }), sx = .5 + (R() - .5) * .16;
  return trace(W, `vec3 shade(vec2 p) { float c = (p.x - .5) * (p.x - .5) * .62, L; if (land(uA, vec2(p.x, p.y + c), ${c(a)}, false, L)) return vec3(L, 0, 0); if (land(uB, vec2(p.x, 1. - p.y + c), ${c(!a)}, false, L)) return vec3(L * .8, 0, 0);
    float d = length(p - vec2(${f(sx)}, .5)); return vec3(.5 + .55 * exp(-d * 4.5) + .3 * fbm(p * vec2(3, 16), 6), step(d, .052), 0); }`, n, { uA: A.h, uB: B.h }, { top: Math.max(A.top, B.top) });
}

const STAR = `float hs(int a, int b, int c) { uint t = uint(a) * 374761393u + uint(b) * 668265263u + uint(c) * 1274126177u; t = (t ^ (t >> 13)) * 1103515245u; return float(t ^ (t >> 16)) / 4294967296.; }
float star(vec2 a, float cells, float size) { vec2 x = a * cells; ivec2 X = ivec2(floor(x)); float s = 0.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 q = X + ivec2(i, j); if (hs(q.x, q.y, 3) > .42) continue; float m = pow(hs(q.x, q.y, 4), 7.), r = length(vec2(q) + vec2(hs(q.x, q.y, 1), hs(q.x, q.y, 2)) - x) / cells, w = r / (size * (.7 + 1.1 * m)); s += (.12 + 1.3 * m) * exp(-w * w); }
  float w = (a.y - .35 * a.x - .1) / .35, k = sat(.5 + fbm(a * 3., 5)); return s + .1 * k * k * exp(-w * w); }`;

// A black hole over a mountain range. Light paths are integrated through curved space (Schwarzschild).
function blackHole(W, R, n) {
  const T = range(R, true), inc = .13 + R() * .05, roll = (R() < .5 ? -1 : 1) * (.2 + R() * .12), id = R() * 50, D = 24;
  const r = trace(W, STAR + `vec3 shade(vec2 uv) { float L; if (uv.y > .75 && land(uA, uv, ${cam({ az: 1.2, el: .16, foc: 1.25, hor: 1, z: 78, fog: .05, haze: .012, amb: .012, key: .9 })}, true, L)) return vec3(L, 0, 0);
    vec2 a = (uv - vec2(.5, .43)) / vec2(1.22, -1.22); a = vec2(a.x * ${f(Math.cos(roll))} - a.y * ${f(Math.sin(roll))}, a.x * ${f(Math.sin(roll))} + a.y * ${f(Math.cos(roll))}); float ci = ${f(Math.cos(inc))}, si = ${f(Math.sin(inc))};
    vec3 p = vec3(0, ${D}. * si, -${D}. * ci), v = normalize(vec3(a.x, a.y * ci - si, a.y * si + ci)), h = cross(p, v); float h2 = dot(h, h), acc = 0., tr = 1., js = .75 + .5 * rnd(); bool gone = false;
    for (int s = 0; s < 900; s++) { float r2 = dot(p, p), r = sqrt(r2); if (r < 1.005) { gone = true; break; } if (r > 27. && dot(p, v) > 0.) break; float dt = clamp(.028 * (r - .75), .005, .6) * js; v -= p * 1.5 * h2 / (r2 * r2 * r) * dt; vec3 o = p; p += v * dt;
      if (o.y * p.y < 0.) { vec3 q = mix(o, p, o.y / (o.y - p.y)); float R = length(q.xz); if (R > 2.7 && R < 9.5) { float an = atan(q.z, q.x) + 5.5 / sqrt(R); vec2 c = vec2(cos(an), sin(an)); float st = fbm(vec2(R * 3.4 + ${f(id)} + c.x * 1.2, c.y * 1.5 + 4.), 5) + .6 * fbm(vec2(R * 9. + ${f(id)} + c.y * 1.5, c.x * 1.6 + 9.), 5);
        float den = S(2.7, 3.2, R) * S(9.5, 5., R) * sat(.6 + st * 1.6), be = sqrt(.5 / R), dop = pow(1. / (1. - be * (q.z * v.x - q.x * v.z) / R), 2.2); acc += tr * den * pow(3. / R, 1.6) * .8 * dop; tr *= 1. - .8 * den; } } }
    if (!gone) { v = normalize(v); acc += tr * star(vec2(atan(v.x, v.z), asin(clamp(v.y, -1., 1.))), 46., .0015); } return vec3(acc, 0, 0); }`, n, { uA: T.h }, { top: T.top, max: 2.5 });
  bloom(r.L, W, .35); return { L: r.L };
}
function bloom(L, W, k) {
  const q = Math.max(2, Math.round(W / 176)), w = Math.floor(W / q); let B = new Float32Array(w * w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) s += Math.max(0, L[(y * q + j) * W + x * q + i] - .5); B[y * w + x] = s / (q * q); }
  for (let t = 0; t < 3; t++) for (const [st, on] of [[1, w], [w, 1]]) { const C = new Float32Array(B.length); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let s = 0; for (let e = -5; e <= 5; e++) { const m = i + e; if (m >= 0 && m < w) s += B[j * on + m * st]; } C[j * on + i * st] = s / 11; } B = C; }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) L[y * W + x] += k * sample(B, w, w, x / q - .5, y / q - .5);
}

// One figure, one enormous sun, and water that will not hold its reflection still.
function giantSun(W, R, n) {
  const id = R() * 90, sx = .5 + (R() - .5) * .1, fx = sx + (R() < .5 ? -1 : 1) * .085, wv = Array.from({ length: 7 }, (_, i) => { const a = -1.57 + (R() - .5) * 1.4, k = 3.5 * Math.pow(1.52, i); return `vec4(${[Math.cos(a) * k, Math.sin(a) * k, R() * TAU, .16 / Math.pow(1.36, i)].map(f)})`; });
  return trace(W, `const vec4 WV[7] = vec4[7](${wv}); const float hy = .62, fy = .67;
  vec2 sky(vec2 p) { float d = length(p - vec2(${f(sx)}, hy - .13)), b = S(.02, .3, fbm(vec2(p.x * 1.6 + ${f(id)}, p.y * 24.), 7)) * S(.12, .42, p.y); return vec2(.03 + .3 * S(0., hy, p.y) + .5 * exp(-max(0., d - .31) * 9.) + b * .2, step(d, .31) * (1. - .8 * b)); }
  float man(vec2 p) { float y = (fy - p.y) / .3; if (y < 0. || y > 1.02) return 0.; float x = ((p.x - ${f(fx)}) / .3 - (n2(vec2(floor(y * 19.) * 3.7, ${f(id)})) * .2 + sin(y * 7. + ${f(id)}) * .03) * S(0., .25, y)) * 2.4;
    float w = y > .8 ? .035 : y > .42 ? mix(.1, .125, S(.42, .78, y)) * S(.86, .76, y) + .03 : mix(.075, .115, y / .42), g = y < .4 ? .018 - abs(x + .004) : -1.; return step(min(length(vec2(x, (y - .92) * .85)) - .062, y < .86 ? max(abs(x) - w, g) : 9.), 0.); }
  vec3 shade(vec2 p) { vec2 s; if (p.y < hy) s = sky(p); else { float e = (p.y - hy) * 2.2, dp = 1. / (.05 + e * 1.35); vec2 q = vec2((p.x - .5) * dp * 2., dp * 2.3), w = q + .7 * vec2(fbm(q * 1.1, 3), fbm(q * 1.1 + vec2(50, 0), 3)), g = vec2(0);
      for (int k = 0; k < 7; k++) g += cos(dot(w, WV[k].xy) + WV[k].z) * WV[k].w * (k > 3 ? S(0., .12, e) : 1.) * WV[k].xy; float am = .008 + .115 * S(0., .55, e); s = sky(vec2(p.x + g.x * am * .55, clamp(hy - (p.y - hy) * 1.12 + g.y * am, 0., hy - .0001))); float dk = mix(.95, .5, S(0., .6, e)), m = p.y > fy ? man(vec2(p.x + g.x * am * .3, 2. * fy - p.y + g.y * am * .12)) : 0.;
      s = vec2(s.x * dk * (1. - .92 * m), s.y * (1. - m) * S(.95, .35, 1. - dk)); }
    float b = p.y > fy - .003 && p.y < fy + .006 ? step(abs(p.x - ${f(fx)}) / (.055 + .02 * n2(vec2(p.x * 60., 3))) + abs(p.y - fy - .001) / .006, 1.) : 0.; return vec3(s * (1. - max(man(p), b)), 0); }`, n);
}

// The mountain through reeded glass that thickens from left to right.
function reeded(W, R, n) {
  const T = range(R), id = R() * 50, sx = .6 + R() * .06, C = cam({ az: R() < .5 ? -.45 : Math.PI + .45, el: .36, hor: .84 });
  return trace(W, `vec3 shade(vec2 p) { float q = p.x * 30., k = floor(q), t = (q - k) * 2. - 1., s = S(.12, .8, (k + .5) / 30.), c = (k + .5) / 30., x = c + (p.x - c) * (1. + s * 9.5) + (rnd() - .5) * s * .009, sh = 1. - s * .42 * pow(abs(t), 3.), h = (t + .55) / .12, sp = s * .16 * exp(-h * h), L, m = 0.; x = 1. - abs(1. - abs(x)); vec2 u = vec2(x, p.y);
    if (!land(uA, u, ${C}, false, L)) { float d = length(u - vec2(${f(sx)}, .3)); m = step(d, .165); L = .05 + .3 * S(.1, .6, u.y) + clouds(u, ${f(id)}) * .6 * S(0., .5, u.y) + .16 * exp(-max(0., d - .165) * 12.); } return vec3(L * sh + sp * (.2 + L), m * (.55 + .45 * sh), 0); }`, n, { uA: T.h }, { top: T.top });
}

// Layered rock as a lit relief. at(p) gives (layer coordinate, detail scale).
const relief = (R, at) => { const id = R() * 100; return `${at}
  float ring(float t, float q, float k) { return n2(vec2(cos(t * TAU) * q + ${f(id)} + k * 13., sin(t * TAU) * q + ${f(id * .7)})); }
  vec2 layer(vec2 p) { vec2 a = at(p); float t = a.x + fbm(p * 9., 4) * .016 * min(1., a.y * 1.5), l1 = ring(t, 1.6, 0.), l2 = ring(t, 5.2, 1.), l3 = ring(t, 16., 2.), l4 = ring(t, 40., 3.); return vec2(((sqrt(l1 * l1 + .0004) * 26. + l2 * 8. + l3 * 3.2 + l4 * 1.1) * a.y + fbm(p * 45., 6) * 5. * min(1., a.y)) / 1300., clamp(.5 + l1 * .8 + l2 * .42 + l3 * .2, .05, 1.)); }
  float strata(vec2 p) { const float e = .0004; vec2 a = layer(p); vec2 g = vec2(a.x - layer(p + vec2(e, 0)).x, a.x - layer(p + vec2(0, e)).x) / e; return a.y * (.05 + 1.1 * max(0., (g.x * ${f(R() < .5 ? .55 : -.55)} - g.y * .62 + .52) / sqrt(dot(g, g) + 1.))); }`; };

// A solid glass sphere resting on folded strata.
function lens(W, R, n) {
  const id = R() * 100, tilt = (R() - .5) * .9, v = [2.4, -2].map(k => `vec3(${f(R())}, ${f(R() * .8)}, ${f(k)})`), cx = .46 + R() * .12;
  return trace(W, relief(R, `const vec3 VX[2] = vec3[2](${v}); vec2 at(vec2 p) { for (int i = 0; i < 2; i++) { vec2 d = p - VX[i].xy; float g = VX[i].z * exp(-dot(d, d) / .045), c = cos(g), s = sin(g); p = VX[i].xy + vec2(d.x * c - d.y * s, d.x * s + d.y * c); } return vec2(p.y * .8 + p.x * ${f(tilt * .6)} + fbm(vec2(p.x * 1.5 + ${f(id)}, p.y * 1.5), 3) * .55, 1); }`) + `
  vec3 shade(vec2 p) { vec2 c = vec2(${f(cx)}, .5), q = (p - c) / .27; float d = length(q); if (d >= 1.) { float a = length(q - vec2(.5, .62)) / .3; return vec3(strata(p) * (1. - .8 * S(1.32, .82, length(q - vec2(.16, .2)))) * (1. + 2.6 * exp(-a * a)), 0, 0); }
    float z = sqrt(1. - d * d), k = 1.05 - 2.15 * pow(z, .8), w = (q.x + q.y) * .7, L = strata(c + q * .27 * k * 1.25) * (.5 + .75 * S(-.6, .9, w)) * (1. - .75 * S(.86, 1., d)) + .5 * pow(1. - z, 3.) * S(.2, -.9, w); return vec3(L * 1.25 + .05 + 1.3 * S(.17, .05, length((q + vec2(.4, .5)) * vec2(.8, 1))), 0, 1); }`, n);
}

// A staircase of rock with no top or bottom: strata wound on a logarithmic spiral.
function spiral(W, R, n) {
  const cx = .5 + (R() - .5) * .16, dir = R() < .5 ? 2 : -2;
  return trace(W, relief(R, `vec2 at(vec2 p) { vec2 d = p - vec2(${f(cx)}, .5); float r = length(d) + 1e-5; return vec2(.36 * log(r) + ${f(dir)} * atan(d.y, d.x) / TAU + fbm(p * 2.2, 3) * .16 * min(1., r * 4.), min(1.5, r * 5.)); }`) + `vec3 shade(vec2 p) { float r = length(p - vec2(${f(cx)}, .5)); return vec3(strata(p) * S(.004, .16, r) * .95 + .05 * S(0., .02, r), 0, 0); }`, n);
}

// One mountain, one day: each strip is a later hour.
function hours(W, R, n) {
  const T = range(R), id = R() * 50;
  return trace(W, `vec3 shade(vec2 p) { float k = min(8., floor(p.x * 9.)), q = k / 8., e = sin(q * PI), day = S(.02, .8, e), L; if (land(uA, p, ${cam({ az: 'mix(-PI - .3, .3, q)', el: '.06 + .8 * e', hor: .86, amb: '.02 + .09 * day', key: '.12 + 1.2 * day', haze: '.04 + .3 * day', fog: '.06 + .6 * day' })}, false, L)) return vec3(L, 0, 0);
    return vec3(.012 + day * (.1 + .55 * S(0., .6, p.y)) + clouds(vec2(p.x + q * .4, p.y), ${f(id)}) * (.05 + .5 * day), k > 0. && k < 8. ? step(length(p - vec2((k + .5) / 9., .6 - .45 * e)), .036) : 0., 0); }`, n, { uA: T.h }, { top: T.top });
}

// Ray marching over a distance function map(p).
const MARCH = (k, near) => `float hit(vec3 o, vec3 d, float far) { float t = .002; for (int i = 0; i < 600; i++) { float h = map(o + d * t); if (h < ${near} + t * .00008) return t; t += h * ${f(k)}; if (t > far) return -1.; } return -1.; }
vec3 nrm(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e)); }
float occ(vec3 p, vec3 n) { float a = 1.; for (int k = 1; k < 7; k++) { float e = .035 * float(k * k); a -= max(0., e - map(p + n * e)) / e * .14; } return clamp(a, .08, 1.); }`;

// Gates that turn as they recede, on a polished floor.
function gates(W, R, n) {
  const tw = (R() < .5 ? -1 : 1) * (.05 + R() * .03);
  return trace(W, `vec2 loc(vec3 p) { float a = ${f(tw)} * (p.z + sqrt(p.z * p.z + 9.)) * .5, c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
  float box(vec3 q) { return length(max(q, 0.)) + min(0., max(q.x, max(q.y, q.z))) - .02; }
  vec2 parts(vec3 p) { vec2 l = loc(p); float X = abs(l.x), z = abs(p.z - round(p.z / 2.6) * 2.6) - .28; return vec2(min(box(vec3(X - 2.1, abs(l.y - 2.3) - .2, z)), box(vec3(abs(X - 1.9) - .2, abs(l.y - .3) - 2.05, z))), box(vec3(X - 2.9, abs(l.y + 1.75) - .06, -1.))); }
  float map(vec3 p) { vec2 q = parts(p); return min(q.x, q.y) * .7; }` + MARCH(.95, '.0003') + `
  vec3 shade(vec2 uv) { vec3 o = vec3(0, .1, -4.4), d = normalize(vec3((uv.x - .5) / .82, -(uv.y - .5) / .82, 1)); float w = 1., L = 0., M = 0.;
    for (int b = 0; b < 2; b++) { float g0 = length(d.xy / max(.05, d.z)), glow = .06 + .95 * exp(-g0 * 3.4), disc = step(g0, .1), t = hit(o, d, 110.); if (t < 0.) { L += w * (glow + .12 * fbm(d.xy * vec2(5, 16), 6)); M += w * disc; break; }
      vec3 p = o + d * t, n = nrm(p, .0008 + t * .0001); vec2 q = parts(p), l = loc(p); bool fl = q.y < q.x; if (fl) { float A = ${f(tw)} * (p.z + sqrt(p.z * p.z + 9.)) * .5; n = vec3(sin(A), cos(A), 0); } float fg = 1. - exp(-pow(max(0., t - 3.) / 24., 1.3)), ao = occ(p, n), a = abs(n.z) > .5 ? 0. : 1.;
      vec2 g = fl ? vec2(l.x * 9., p.z * .7) : l.y > 2.08 ? vec2((a > .5 ? p.z : l.y) * 11., l.x * .8) : vec2((a > .5 ? p.z : l.x) * 11., l.y * .8); float wood = fbm(g, 6) * .42 + fbm(g * vec2(5, 2) + 9., 4) * .16;
      float l0 = (max(0., n.z) * .9 + max(0., -dot(n.xy, p.xy)) / (length(p.xy) + .4) * .62 + max(0., n.y) * .12 + .045) * (.66 + wood) * ao; float ct = S(.004, .06, max(q.x, q.y)); l0 *= ct; float fr = fl && b == 0 ? .14 + .6 * pow(1. - abs(dot(d, n)), 3.) : 0.;
      L += w * mix(l0 * (fr > 0. ? .5 : 1.), glow, fg); M += w * disc * S(.6, .93, fg); if (fr == 0.) break; w *= fr * (1. - fg) * ct; vec2 r = vec2(rnd(), rnd()) - .5; d = normalize(reflect(d, normalize(n + vec3(r.x, 0, r.y) * .02))); o = p + n * .004; }
    return vec3(L, M, 0); }`, n);
}

// A Moebius ring standing in the sea.
function ring(W, R, n) {
  const id = R() * 60, tr = R() * TAU, yaw = (R() - .5) * .9;
  return trace(W, `float map(vec3 p) { float cy = ${f(Math.cos(yaw))}, sy = ${f(Math.sin(yaw))}; vec3 q = vec3(p.x * cy - p.z * sy, p.y - 1.35, p.x * sy + p.z * cy); float a = atan(q.y, q.x) * 1.5 + ${f(tr)}, r = length(q.xy) - 2., c = cos(a), s = sin(a); return length(max(vec2(0), abs(vec2(r * c - q.z * s, r * s + q.z * c)) - vec2(.5, .045))) - .035; }` + MARCH(.5, '.0004') + `
  vec2 sky(vec3 d) { float h = max(0., d.y), a = length(d.xy - vec2(0, .055)), c = S(0., .4, fbm(vec2(d.x * 3. + ${f(id)}, d.y * 22.), 7)); return vec2(.05 + .55 * exp(-h * 5.) + .5 * exp(-a * 5.) + c * .28 * S(0., .12, h), step(a, .12) * (1. - .7 * c * S(.02, .1, h))); }
  vec2 body(vec3 p, vec3 d) { vec3 n = nrm(p, .001), r = reflect(d, n), sd = normalize(vec3(-.6, .7, -.5) + (vec3(rnd(), rnd(), rnd()) - .5) * .12); float k = .62 + .5 * fbm(vec2(p.x * 5., p.y * 5. + p.z * 3.), 7), df = max(0., dot(n, sd)); if (df > 0. && hit(p + n * .01, sd, 9.) > 0.) df = 0.; return vec2((.055 * occ(p, n) + .75 * pow(df, 1.3) + .25 * S(.55, .95, r.y) * occ(p, n)) * k * (.55 + .45 * S(0., .12, p.y)), 0); }
  vec3 shade(vec2 uv) { vec3 o = vec3(0, 1.05, -7.4), d = normalize(vec3((uv.x - .5) / 1.18, (.6 - uv.y) / 1.18, 1)); float tw = d.y < -1e-4 ? -o.y / d.y : 1e4, t = hit(o, d, min(tw, 20.)); if (t > 0.) return vec3(body(o + d * t, d), 0); if (tw > 9999.) return vec3(sky(d), 0);
    vec3 p = o + d * tw; float ft = min(1., 14. / tw), q = fbm(p.xz * .8, 3) * .6, e = .02; vec2 s = vec2(1.5, 1.9); float w0 = fbm(p.xz * s + q, 6), wx = fbm((p.xz + vec2(e, 0)) * s + q, 6), wz = fbm((p.xz + vec2(0, e)) * s + q, 6); vec3 n = normalize(vec3((w0 - wx) / e * .06 * ft, 1, (w0 - wz) / e * .085 * ft)), r = reflect(d, n); r.y = abs(r.y) + .001;
    float t2 = hit(p + vec3(0, .003, 0), r, 20.); vec2 c = t2 > 0. ? body(p + r * t2, r) : sky(r); float fr = mix(.45, 1., pow(1. - min(1., -d.y * 1.6), 3.)); return vec3(c.x * fr + .01, c.y * S(.2, .7, fr), 0); }`, n);
}

// Two strands that never meet, cast in dark chrome.
function knot(W, R, n) {
  const k = 1.5 + (R() * 2 | 0), th = .35 + R() * .5, id = R() * 40;
  return trace(W, `float map(vec3 p) { float c = ${f(Math.cos(th))}, s = ${f(Math.sin(th))}; p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); float a = atan(p.z, p.x) * ${f(k)}, r = length(p.xz) - 1.55; c = cos(a); s = sin(a); return (length(vec2(abs(r * c - p.y * s) - .52, r * s + p.y * c)) - .33) * .8; }` + MARCH(.75, '.0004') + `
  float env(vec3 r) { return .03 + .5 * S(-.1, .1, sin(r.y * 7. + r.x * 2.2 + fbm(vec2(r.x * 2. + ${f(id)}, r.y * 2.), 2) * 1.6)) * S(-.6, .5, r.y - .6 * r.x) + 1.1 * S(.45, .75, r.y); }
  vec3 shade(vec2 uv) { vec3 o = vec3(0, .35, -6.6), d = normalize(vec3((uv.x - .5) / 1.05, (.5 - uv.y) / 1.05, 1)); float t = hit(o, d, 14.);
    if (t > 0.) { float w = 1.5, L = 0.; for (int b = 0; b < 5; b++) { vec3 p = o + d * t, n = nrm(p, .001); w *= .35 + .65 * pow(1. - abs(dot(d, n)), 2.); d = reflect(d, n); o = p + n * .006; t = hit(o, d, 8.); if (t < 0.) { L = w * env(d); break; } } return vec3(L, 0, 0); }
    vec2 v = uv - .5; float tf = d.y < -.001 ? (-2.35 - o.y) / d.y : 1e4, z = o.z + d.z * tf, l = .3 + .3 * S(.6, -.4, v.y + .35 * v.x); bool fl = z < 5.4;
    if (fl) { vec3 p = o + d * tf; float a = 0.; vec3 sd = normalize(vec3(-.25, 1, -.2) + (vec3(rnd(), rnd(), rnd()) - .5) * .9); if (hit(p + vec3(0, .01, 0), sd, 9.) > 0.) a = 1.; l = mix(l, .42, .5) * (1. - .8 * a) * (1. - .25 * exp(-dot(p.xz, p.xz) * .3)); vec3 r = reflect(d, normalize(vec3((rnd() - .5) * .03, 1, (rnd() - .5) * .03))); if (hit(p + vec3(0, .01, 0), r, 9.) > 0.) l *= .72; }
    return vec3(l, fl ? 0. : step(length(v - vec2(.02, -.02)), .4), 0); }`, n);
}

// A range folded six ways into a crystal.
function crystal(W, R, n) {
  const T = range(R), id = R() * 40, rot = R() * .5;
  return trace(W, `vec3 shade(vec2 uv) { vec2 v = uv - .5; float r = length(v), g = PI / 3., t = atan(v.y, v.x) + ${f(rot)}; t -= floor(t / g) * g; t = min(t, g - t); vec2 p = vec2(1. - abs(1. - (.52 + r * sin(t) * 1.6)), abs(.93 - r * cos(t) * 1.6)); float L; if (!land(uA, p, ${cam({ az: -.5, el: .4, hor: .74, key: 1.4, amb: .08 })}, false, L)) L = .03 + .28 * p.y + .6 * clouds(p, ${f(id)}) * S(0., .3, p.y); return vec3(L * S(.76, .42, r), 0, 0); }`, n, { uA: T.h }, { top: T.top });
}

// From above: rivers finding the sea. The land is carved by the water that crosses it.
function delta(W, R, n) {
  const nz = makeNoise(R), ox = R() * 40, bay = R() * 9; let N = 512, g = null, par, acc, ord, lev;
  const coast = u => .79 + .075 * nz.fbm(u * 2.6 + bay, 4, 6) + .03 * Math.cos((u - .5) * 5);
  const step = (dt, up) => {
    const n = N, M = n * n; par = new Int32Array(M).fill(-2); acc = new Float32Array(M).fill(1); lev = new Float64Array(M); ord = new Int32Array(M); let cnt = 0, m = 0; const hk = new Float64Array(M + 9), hv = new Int32Array(M + 9);
    const push = (k, v) => { let i = m++; while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (y / n > coast(x / n)) { par[i] = -1; g[i] = 0; if (y && (y - 1) / n <= coast(x / n) || (x && y / n <= coast((x - 1) / n)) || (x < n - 1 && y / n <= coast((x + 1) / n))) push(0, i); } }
    while (m) { const k = hk[0], i = hv[0], k1 = hk[--m], v1 = hv[m]; if (m) { let j = 0; for (;;) { let c = 2 * j + 1; if (c >= m) break; if (c + 1 < m && hk[c + 1] < hk[c]) c++; if (hk[c] >= k1) break; hk[j] = hk[c]; hv[j] = hv[c]; j = c; } hk[j] = k1; hv[j] = v1; }
      const x = i % n, y = (i / n) | 0; lev[i] = k; ord[cnt++] = i; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const j = Y * n + X; if (par[j] !== -2) continue; par[j] = i; push(Math.max(k + 1e-4, g[j]), j); } }
    for (let q = 0; q < cnt; q++) { const i = ord[q]; if (par[i] < 0) continue; const x = i % n, y = (i / n) | 0; let best = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const j = Y * n + X; if (lev[j] >= lev[i]) continue; const s = (g[i] - g[j]) / (a && b ? 1.414 : 1) * (.6 + .8 * (Math.imul(i * 8 + a * 3 + b, 2654435761) >>> 0) / 4294967296); if (s > best) { best = s; par[i] = j; } } }
    for (let q = cnt - 1; q >= 0; q--) { const i = ord[q]; if (par[i] >= 0) acc[par[i]] += acc[i]; }
    for (let q = 0; q < cnt; q++) { const i = ord[q], p = par[i]; if (p < 0) continue; const x = (i % n) / n, y = ((i / n) | 0) / n, U = up * smooth(0, .3, coast(x) - y) * (.35 + 1.1 * clamp(.5 + 1.3 * nz.fbm(x * 3 + ox, y * 3, 4))) + up * .04, F = dt * Math.sqrt(acc[i]), d = (i % n !== p % n && ((i / n) | 0) !== ((p / n) | 0)) ? 1.414 : 1; g[i] = Math.min((g[i] + U + F / d * g[p]) / (1 + F / d), g[p] + 2048 / n * .95 * d * (.8 + .4 * clamp(.5 + nz.fbm(x * 40, y * 40, 2)))); }
    const c = g.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (par[i] >= 0) g[i] = c[i] + .05 * (c[i - 1] + c[i + 1] + c[i - n] + c[i + n] - 4 * c[i]); }
  };
  g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = 3 + 14 * (nz.fbm((i % N) / N * 6, i / N / N * 6, 6) + .5) + R() * 3; for (let k = 0; k < 60; k++) step(.11, 7);
  const o = g, N0 = N; N = 1024; g = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) g[y * N + x] = sample(o, N0, N0, x / 2 - .25, y / 2 - .25) + R() * .6; for (let k = 0; k < 16; k++) step(.11, 5);
  // channels, smoothed along their own course
  const px = new Float32Array(N * N), py = new Float32Array(N * N), kid = new Int32Array(N * N).fill(-1), riv = [...ord].filter(i => par[i] >= 0 && acc[i] > 700), jit = i => (Math.imul(i, 2654435761) >>> 0) / 4294967296 - .5; for (let i = 0; i < N * N; i++) { px[i] = i % N + jit(i); py[i] = ((i / N) | 0) + jit(i + 77777); }
  for (const i of riv) { const p = par[i]; if (kid[p] < 0 || acc[i] > acc[kid[p]]) kid[p] = i; } for (let s = 0; s < 9; s++) { const X = px.slice(), Y = py.slice(); for (const i of riv) { const p = par[i], c = kid[i]; if (c < 0) continue; px[i] = .5 * X[i] + .25 * (X[p] + X[c]); py[i] = .5 * Y[i] + .25 * (Y[p] + Y[c]); } }
  const Q = 4096, cv = document.createElement('canvas'); cv.width = cv.height = Q; const c = cv.getContext('2d'), z = Q / N; c.lineCap = 'round'; c.strokeStyle = '#fff'; c.fillRect(0, 0, Q, Q);
  for (const i of riv) { const p = par[i], q = kid[i], mx = (px[i] + px[p]) / 2, my = (py[i] + py[p]) / 2, ax = q < 0 ? px[i] : (px[i] + px[q]) / 2, ay = q < 0 ? py[i] : (py[i] + py[q]) / 2; c.lineWidth = z * Math.min(5.5, .25 + Math.sqrt(acc[i] - 700) * .0105); c.beginPath(); c.moveTo((ax + .5) * z, (ay + .5) * z); c.quadraticCurveTo((px[i] + .5) * z, (py[i] + .5) * z, (mx + .5) * z, (my + .5) * z); c.stroke(); }
  const G = gl0(), rt = G.createTexture(); G.activeTexture(G.TEXTURE7); G.bindTexture(G.TEXTURE_2D, rt); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, cv); for (const k of [G.TEXTURE_MIN_FILTER, G.TEXTURE_MAG_FILTER]) G.texParameteri(G.TEXTURE_2D, k, G.LINEAR); for (const k of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T]) G.texParameteri(G.TEXTURE_2D, k, G.CLAMP_TO_EDGE);
  const mo = riv.filter(i => par[par[i]] === -1).sort((a, b) => acc[b] - acc[a]).slice(0, 8).map(i => `vec3(${f(px[i] / N)}, ${f(py[i] / N)}, ${f(Math.sqrt(acc[i]) / N)})`); let top = 0; for (const v of g) top = Math.max(top, v); const Z = 1;
  const h = bake(g, N, Q, `vec2 P = X * 2048.; float e = sat(b / 14.); O = vec4(b * ${f(Z)} + e * (2.2 * fbm(P / 12., 6) + 1.2 * (ridged(P / 9., 4) - .5)));`);
  let cst = `float coast(float u) { return .79 + .075 * fbm(vec2(u * 2.6 + ${f(bay)}, 4), 6) + .03 * cos((u - .5) * 5.); }`; const keep = NZ; NZ = nz.tex(); 
  const r = trace(W, cst + `const vec3 MO[${mo.length}] = vec3[${mo.length}](${mo}); vec3 shade(vec2 uv) { vec2 X = vec2(.08) + uv * .84; X.y += .07; float sh = (coast(X.x) - X.y);
    vec2 P = X * 2048.; float z = hf(uA, P), e = .55; vec3 n = normalize(vec3(hf(uA, P - vec2(e, 0)) - hf(uA, P + vec2(e, 0)), hf(uA, P - vec2(0, e)) - hf(uA, P + vec2(0, e)), 2. * e)), sd = normalize(vec3(-.62 + (rnd() - .5) * .05, -.5 + (rnd() - .5) * .05, .52)); 
    if (sh > 0.) { float g = fbm(P / 30., 6), alb = mix(.24, .9, S(${f(top * .2)}, ${f(top * .7)}, z + g * 70.)) * (1. + .5 * g), df = max(0., dot(n, sd)); if (df > 0.) df *= shadow(uA, vec3(P, z) + n * .3, sd); float r = texture(uR, X).r; return vec3(alb * (df * 1.15 + .13 * skyvis(uA, vec3(P, z + .2))), r, 0); }
    float fan = 0.; for (int i = 0; i < ${mo.length}; i++) { vec2 d = (X - MO[i].xy) * vec2(1.1, .75); float w = length(d + .035 * vec2(fbm(X * 9. + float(i) * 7., 6), fbm(X * 9. + 40. + float(i), 6))) / (.02 + MO[i].z * .2); fan = max(fan, exp(-pow(w, 1.5))); }
    float sw = fbm(vec2(X.x * 7., X.y * 26. + fbm(X * 5., 3) * 3.), 7); fan = sat(fan * (.9 + .7 * fbm(X * 22. + fbm(X * 8., 4) * 2., 6))); return vec3(.02 + .05 * sat(sw + .1) + .25 * fan, 0, S(0., .12, fan)); }`, n, { uA: h, uR: rt }, { top: top + 6 }); NZ = keep; return r;
}

// Several stones thrown at once.
function ripples(W, R, n) {
  const id = R() * 50, src = Array.from({ length: 6 }, () => [(R() - .5) * 2.6, .7 + R() * 2.6, 13 + R() * 16, R() * TAU, .6 + R() * .6]);
  return trace(W, `float h(vec2 p) { float s = fbm(p * 1.4, 3) * .05, d; ${src.map(([a, b, k, p, m]) => `d = sqrt(dot(p - vec2(${f(a)}, ${f(b)}), p - vec2(${f(a)}, ${f(b)})) + .012); s += ${f(m * 9 / k * .16)} * cos(d * ${f(k)} - ${f(p)}) * exp(-d * .85) / (1. + d);`).join(' ')} return s; }
  vec3 shade(vec2 q) { float u = q.x - .5, dp = 1. / (.36 + q.y * .8), e = .003; vec2 p = vec2(u * dp * 1.7, dp * 1.7 - .8), g = vec2(h(p + vec2(e, 0)) - h(p - vec2(e, 0)), h(p + vec2(0, e)) - h(p - vec2(0, e))) / (2. * e), s = vec2(u, q.y * .95) + g * .42; float d = length(s - vec2(.02, .46)), c = S(-.05, .4, fbm(vec2(s.x * 2. + ${f(id)}, s.y * 3.), 5));
    return vec3(.03 + .5 * S(1.1, 0., s.y) * (.35 + c) + .35 * exp(-max(0., d - .2) * 7.) + .25 * sat(g.y * 1.2), 0, 0); }`, n);
}

// The last seconds of arrival: a slit-scan corridor of light.
function slitScan(W, R, n) {
  const id = R() * 90, tilt = (R() - .5) * .9;
  return trace(W, `vec3 shade(vec2 p) { p -= .5; float r = length(p), t = ${f(tilt)} + .5 * exp(-r * 4.), c = cos(t), s = sin(t), u = p.x * c - p.y * s, v = p.x * s + p.y * c, d = abs(v) + .0012, z = log(d) * 1.2, k = v > 0. ? 40. : 0., w = u / (d + .05), id = ${f(id)};
    float l = pow(sat(.5 + fbm(vec2(w * 3.1 + k + id, z * .8), 5) * 1.1 + n2(vec2(w * 17. + k, z * 1.7 + id)) * .35), 3.) * (.5 + .9 * S(-.1, .4, n2(vec2(w * 60. + k, z * 3.)))); return vec3(l * (.25 + S(0., .3, d) * S(1.35, .15, r)) * 1.5 + .9 * exp(-d * 60.) + .5 * exp(-r * 9.), 0, v < 0. ? 1. : 0.); }`, n);
}

// Totality above the mountains.
function eclipse(W, R, n) {
  const T = range(R), id = R() * 60, st = R() * TAU, dia = -.9 + R() * .6, pr = Array.from({ length: 5 }, () => `vec3(${f(R() * TAU)}, ${f(.05 + R() * .1)}, ${f(.014 + R() * .022)})`);
  const r = trace(W, `const vec3 PR[5] = vec3[5](${pr}); vec3 shade(vec2 p) { float L; if (p.y > .5 && land(uA, p, ${cam({ az: 1.6, el: .3, hor: 1.06, z: 150, fog: .3, haze: .12, amb: .03, key: .5 })}, false, L)) return vec3(L, 0, 0);
    vec2 q = p - vec2(.5, .36); float d = length(q), a = atan(q.y, q.x), x = d - .15; if (x < 0.) return vec3(.004, 0, 0); vec2 c = q / d; float y = fbm(c * 3.2 + vec2(${f(id)}, d * .8), 6), ray = .5 + y * 1.5 + .25 * fbm(c * 22. + d, 4), wing = .45 + .55 * pow(abs(cos(a - ${f(st)})), 3.);
    float m = S(.0042, .0026, x + .0005 * fbm(c * 40., 3)); for (int i = 0; i < 5; i++) { float w = (mod(a - PR[i].x + PI, TAU) - PI) / PR[i].y, h = PR[i].z * max(0., 1. - w * w) * (.85 + .7 * fbm(c * 26. + float(i) * 5. + x * 30., 3)); m = max(m, S(h, h * .7, x + .003 * fbm(p * 60., 4))); }
    float dm = length(q - .15 * vec2(${f(Math.cos(dia))}, ${f(Math.sin(dia))})), fl = exp(-dm / .012) * 2. + exp(-dm / .045) * .5; return vec3(.02 + 1.1 * exp(-x / .035) + max(0., ray) * wing * .75 * exp(-x / .13) + fl + .06 * p.y, m * (1. - sat(fl)), 0); }`, n, { uA: T.h }, { top: T.top, max: 1.6 }); return r;
}

// The mountain, with its pixels sorted by brightness until it runs.
function melt(W, R, n) {
  const T = range(R), id = R() * 40, sx = .36 + R() * .1, nz = makeNoise(R), o = trace(W, `vec3 shade(vec2 p) { float L; if (land(uA, p, ${cam({ az: Math.PI + .45, el: .36, hor: .7 })}, false, L)) return vec3(L, 0, 1); return vec3(.04 + .3 * p.y + .55 * clouds(p, ${f(id)}), step(length(p - vec2(${f(sx)}, .26)), .14), 0); }`, n, { uA: T.h }, { top: T.top });
  const land = o.tint, disc = o.sun.slice(), B = 420, at = c => Math.round(c * W / B); delete o.tint;
  for (let c = 0; c < B; c++) {
    const x = at(c), x1 = at(c + 1), u = c / B, k = smooth(-.12, .3, nz.fbm(u * 5, 3, 3) + (u - .42) * .9 + (R() - .5) * .22); if (k <= .02) continue; let t = 0; while (t < W && land[t * W + x] < .5) t++;
    let y = Math.max(0, (t - (R() * .16 + .02) * W * k) | 0); while (y < W) { const len = Math.min(W - y, Math.max(8, (.06 + R() * .75 * k) * W | 0)), run = new Float32Array(len); for (let j = 0; j < len; j++) run[j] = o.L[(y + j) * W + x]; run.sort(); for (let j = 0; j < len; j++) for (let e = x; e < x1; e++) o.L[(y + j) * W + e] = run[len - 1 - j]; y += len; }
  }
  o.sun = disc; for (let c = 0; c < B; c++) { const x = at(c), x1 = at(c + 1), dx = (x + x1) / 2 / W - sx; if (Math.abs(dx) > .136 || R() < .2) continue; const y0 = .26, y1 = .26 + Math.sqrt(.14 * .14 - dx * dx) + .01 + Math.pow(R(), 1.7) * .62 * smooth(-.16, .1, dx); for (let y = y0 * W | 0; y < Math.min(W, y1 * W); y++) for (let e = x; e < x1; e++) o.sun[y * W + e] = 1; }
  return o;
}

// The cover: a year of noons. The suns themselves are drawn on top, see cover().
function noons(W, R, n) {
  const T = range(R), id = R() * 50; return trace(W, `vec3 shade(vec2 p) { float L; if (land(uA, p, ${cam({ az: -.45, el: .36, hor: 1.08, amb: .05 })}, false, L)) return vec3(L, 0, 0); return vec3(.03 + .2 * S(.1, 1., p.y) + .34 * clouds(p, ${f(id)}) * S(.35, .95, p.y), 0, 0); }`, n, { uA: T.h }, { top: T.top });
}

// ---------- darkroom ----------
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function grain(W, R) { // film grain with a fixed size on paper, no interpolation grid
  let a = new Float32Array(W * W); for (let i = 0; i < a.length; i++) a[i] = R() + R() + R() - 1.5; const s = W / 1700; for (const st of [1, W]) { const b = new Float32Array(a.length), k = Math.min(.25, s * .13); for (let i = st; i < a.length - st; i++) b[i] = a[i] * (1 - 2 * k) + k * (a[i - st] + a[i + st]); a = b; } return a;
}
function develop({ L, sun, tint }, W, R, o, SUN) {
  const n = W * W, smp = new Float32Array(Math.ceil(n / 23)); for (let i = 0, k = 0; i < n; i += 23) smp[k++] = L[i]; smp.sort();
  const lo = smp[smp.length * .01 | 0], hi = smp[smp.length * (o.hi || .993) | 0], med = clamp((smp[smp.length >> 1] - lo) / (hi - lo), .02, .9), gam = clamp(Math.log(o.mid || .34) / Math.log(med), .36, 1.25), px = new Uint8ClampedArray(n * 4), gr = grain(W, R);
  for (let i = 0; i < n; i++) {
    let t = Math.pow(clamp((L[i] - lo) / (hi - lo)), gam); t = lerp(t, t * t * (3 - 2 * t), .5); const g = gr[i] * .045 * (.35 + 2.4 * t * (1 - t)), c = 9 + 241 * clamp(t + g), m = sun ? clamp(sun[i]) : 0, T = tint ? clamp(tint[i]) : 0, v = c / 255;
    for (let k = 0; k < 3; k++) { let q = lerp(c, SUN[k] * (1 + g * .8), m); if (T) q = lerp(q, v < .62 ? SUN[k] * v / .62 : lerp(SUN[k], 255, (v - .62) / .38), T); px[i * 4 + k] = q; } px[i * 4 + 3] = 255;
  }
  return new ImageData(px, W, W);
}

const SCENES = { // [function, tone, samples per pixel]
  fold: [fold, { mid: .4 }, 32], blackHole: [blackHole, { mid: .1, hi: .996 }, 24], giantSun: [giantSun, { mid: .3 }, 32], reeded: [reeded, { mid: .3 }, 48], lens: [lens, { mid: .34 }, 24], hours: [hours, { mid: .32 }, 32], spiral: [spiral, { mid: .32 }, 24],
  gates: [gates, { mid: .3 }, 48], ring: [ring, { mid: .3 }, 48], knot: [knot, { mid: .34 }, 64], crystal: [crystal, { mid: .3 }, 40], delta: [delta, { mid: .3 }, 32], ripples: [ripples, { mid: .3 }, 24], slitScan: [slitScan, { mid: .2 }, 24], eclipse: [eclipse, { mid: .16 }, 32], melt: [melt, { mid: .32 }, 32], noons: [noons, { mid: .2 }, 32]
};
// Scenes with a fixed composition get a different framing for every pool seed. The first sixteen, seeded by date, keep the original one.
const FRAME = { fold: 0, reeded: 0, delta: 0, gates: 0, ring: 0, giantSun: 0, knot: 0, lens: 1, spiral: 1, crystal: 1, slitScan: 1, ripples: 1, blackHole: 1 };
function framing(name, seed) {
  if (!(name in FRAME) || seed > 1e7) return 'return p;'; const r = rng(seed * 31 + 7), free = FRAME[name], z = free ? .55 + r() * .8 : .5 + r() * .45, a = free ? r() * TAU : 0, m = free ? .24 : (1 - z) / 2, x = .5 + (r() * 2 - 1) * m, y = .5 + (r() * 2 - 1) * m, c = Math.cos(a) * z, s = Math.sin(a) * z, k = r() < .5 ? -1 : 1;
  return `p -= .5; p.x *= ${f(k)}; return vec2(${f(x)}, ${f(y)}) + mat2(${f(c)}, ${f(s)}, ${f(-s)}, ${f(c)}) * p;`;
}
function scene(name, date, W, accent = '#F78A0C', q = 1) {
  const R = rng(+date.replace(/-/g, '')), [fn, o, n] = SCENES[name]; VIEW = framing(name, +date.replace(/-/g, '')); NZ = noiseTex(R); const r = fn(W, R, Math.max(4, Math.round(n * q)));
  const c = document.createElement('canvas'); c.width = c.height = W; c.getContext('2d').putImageData(develop(r, W, R, o, hex(accent)), 0, 0); return c;
}
