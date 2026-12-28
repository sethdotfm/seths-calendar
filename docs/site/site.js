// Scrolling moves between twelve stops. The pages are WebGL sheets of paper; the stand and box are rendered frames.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const cv = $('#gl'), gl = !matchMedia('(prefers-reduced-motion: reduce)').matches && cv.getContext('webgl2', { antialias: true, alpha: false });
if (!gl) return; // the plain pictures stay

const LEAVES = ['cover', '0124', '0512', '0715', '1030', '1127'];
const COL = [[18, 89, 214], [23, 148, 74], [247, 138, 12], [200, 23, 43]];
// The sun over Seattle at 09:00 on each Monday of 2027: x, y on the cover picture, season. Same numbers as cover.html.
const DOTS = [[0.6921,0.8264,0],[0.6736,0.8187,0],[0.6533,0.8052,0],[0.6320,0.7859,0],[0.6100,0.7613,0],[0.5878,0.7318,0],[0.5657,0.6981,0],[0.5441,0.6607,0],[0.5230,0.6204,0],[0.5024,0.5781,0],[0.4825,0.5344,0],[0.4632,0.4902,1],[0.4443,0.4463,1],[0.4258,0.4036,1],[0.4077,0.3627,1],[0.3898,0.3245,1],[0.3722,0.2896,1],[0.3550,0.2585,1],[0.3382,0.2319,1],[0.3222,0.2100,1],[0.3071,0.1931,1],[0.2935,0.1812,1],[0.2817,0.1743,1],[0.2721,0.1722,1],[0.2654,0.1744,2],[0.2619,0.1807,2],[0.2621,0.1906,2],[0.2663,0.2037,2],[0.2746,0.2196,2],[0.2871,0.2380,2],[0.3039,0.2587,2],[0.3246,0.2814,2],[0.3490,0.3061,2],[0.3766,0.3325,2],[0.4070,0.3607,2],[0.4396,0.3904,2],[0.4738,0.4216,2],[0.5086,0.4541,2],[0.5436,0.4877,3],[0.5777,0.5222,3],[0.6102,0.5572,3],[0.6404,0.5923,3],[0.6675,0.6271,3],[0.6908,0.6611,3],[0.7098,0.6935,3],[0.7241,0.7240,3],[0.7336,0.7517,3],[0.7381,0.7760,3],[0.7377,0.7963,3],[0.7328,0.8121,3],[0.7237,0.8227,3],[0.7110,0.8278,0]];
const PW = 148, PH = 210, ART = [18, 66, 112], N = [.86, .51], R = 26, FAR = PW * N[0] + PH * N[1]; // millimeters

const VS = `#version 300 es
precision highp float;
in vec2 a; uniform vec4 rect; uniform vec2 view, centre, tilt, shift, N; uniform float S, C, R, z0, lift;
out vec2 p; out vec3 nor; out vec2 q;
void main() {
  q = a; p = rect.xy + a * rect.zw;
  float d = dot(p, N) - C; vec3 o = vec3(p, 0.), n = vec3(0., 0., 1.);
  if (d > 0.) { float t = min(d / R, 3.14159265); o.xy += N * (R * sin(t) - d - max(0., d - 3.14159265 * R)); o.z = R * (1. - cos(t)); n = vec3(-sin(t) * N, cos(t)); }
  o += n * lift; o.z += z0; o.xy += shift; nor = n;
  vec3 v = vec3(o.xy - centre, o.z);
  v.xz = mat2(cos(tilt.x), -sin(tilt.x), sin(tilt.x), cos(tilt.x)) * v.xz;
  v.yz = mat2(cos(tilt.y), -sin(tilt.y), sin(tilt.y), cos(tilt.y)) * v.yz;
  float w = 1. - v.z / 1100.;
  gl_Position = vec4(v.x * S * 2. / view.x, -v.y * S * 2. / view.y, -v.z / 700. * w, w);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 p, q; in vec3 nor; out vec4 c;
uniform sampler2D front, back, art, paper; uniform vec4 desk; uniform float room, wall[7], dim; uniform vec3 color; uniform vec4 artRect; uniform vec2 N; uniform float S, R, under, mode, blank, pen; uniform highp sampler2D ink;
void main() {
  if (mode > 2.5) { // the studio backdrop, fitted to the rendered frames so the two meet without a seam
    vec2 u = clamp(q * desk.xy + desk.zw, 0., 1.); float l = wall[0] + wall[1] * u.x + wall[2] * u.y + wall[3] * u.x * u.x + wall[4] * u.x * u.y + wall[5] * u.y * u.y + wall[6] * pow(u.y, 6.);
    c = vec4((vec3(l, l - 3.4, l - 11.4) + fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1.); return; }
  if (mode > 1.5) { // the soft shadow behind the pad
    vec2 e = abs(p - vec2(74., 105.)) - vec2(66., 97.); float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    c = vec4(0., 0., 0., .34 * color.r * pow(1. - smoothstep(-14., 26., d), 2.)); return; }
  vec3 L = normalize(vec3(-.45, -.55, 1.)), n = normalize(nor); bool face = n.z >= 0.;
  if (mode > .5) { float d = length(q - .5) * 2., aa = fwidth(d); if (!face) discard; c = vec4(color * (1. + .5 * (dot(n, L) - L.z)), 1. - smoothstep(1. - max(aa, .1) * 1.5, 1., d)); return; }
  float edge = 1.;
  for (int i = 0; i < 6; i++) { float y = i < 3 ? 32. + 19. * float(i) : 140. + 19. * float(i - 3), d = distance(p, vec2(5.5, y)) - 2.75; edge = min(edge, clamp(d * S * .8 + .5, 0., 1.)); }
  if (edge < .02) discard;
  vec2 uv = p / vec2(148., 210.); vec3 t = vec3(1.);
  if (blank < .5) {
    if (face) { t = texture(front, uv).rgb; vec2 u = (p - artRect.xy) / artRect.zw; if (artRect.z > 0. && u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) t = texture(art, u).rgb; }
    else { vec2 b = vec2(1. - uv.x, uv.y); t = texture(back, b).rgb;
      if (pen > 0.) { vec2 g = texelFetch(ink, ivec2(b * vec2(textureSize(ink, 0))), 0).gb * 255.; // red: the pencil. Green and blue: when the pen got there
        t = mix(t, vec3(.155, .155, .18), .84 * texture(ink, b).r * smoothstep(0., .0012, pen * 1.0015 - (g.x * 256. + g.y) / 65535.)); } }
  }
  float s = face ? dot(n, L) : dot(-n, L);
  float shade = .985 + .42 * (s - L.z) * (s < L.z ? 1. : .25);
  if (!face) shade -= .012;
  float d = dot(p, N) - under; // what the rolling leaf above keeps in shadow
  shade *= 1. - .42 * dim * exp(-max(d, 0.) / (R * 1.15)) * smoothstep(-90., 10., under);
  vec3 grain = texture(paper, p / 92. + (face ? 0. : .37)).rgb / vec3(.937, .929, .910); // the tooth of the sheet
  t *= mix(vec3(1.), grain, 1.15) * vec3(.992, .988, .976);
  c = vec4(t * shade * mix(vec3(1.), vec3(1., .996, .985), step(room, .999)) * room * (blank > .5 ? .93 : 1.), edge);
}`;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
const U = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; U[n] = gl.getUniformLocation(P, n); }
const GX = 70, GY = 100, V = [], I = [];
for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) V.push(x / GX, y / GY);
for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y * (GX + 1) + x; I.push(i, i + 1, i + GX + 1, i + 1, i + GX + 2, i + GX + 1); }
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...V, 0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
const at = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
const quad = V.length / 2, sheet = () => gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0), flat = () => gl.drawArrays(gl.TRIANGLE_STRIP, quad, 4);
gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
gl.uniform1i(U.front, 0); gl.uniform1i(U.back, 1); gl.uniform1i(U.art, 2); gl.uniform1i(U.paper, 3); gl.uniform1i(U.ink, 4); gl.uniform2f(U.N, ...N); gl.uniform1f(U.R, R);

let dirty = true;
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
function texture(src) {
  const t = gl.createTexture(), im = new Image();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  t.ready = new Promise(ok => { im.onload = async () => { await im.decode().catch(() => {}); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); dirty = true; ok(); }; im.onerror = ok; });
  im.src = 'site/' + src + '.webp'; return t;
}
const art = texture('cover-photo'), pages = LEAVES.map((n, i) => ({ front: texture(n), back: i && i < 5 ? texture(n + '-back') : null }));
const paper = texture('paper'); paper.ready.then(() => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, paper); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); gl.activeTexture(gl.TEXTURE0); });
const PRESS = '87888999887889987666678876555667877511167887654445555566777777789999887666665114456656666554567776541156655556554445555555666666565555541135688875444566666666789987667887666766511567887655566777765555666655555666541115677655455677777765114678888766566665567886544456899877788865114555678888887777776544555556677666541157898654455666777776555556555667899986113556666776655666556789888776655555666511456777888887765556789988788888887776654311566656666665'; // the pencil's pressure as it writes, 0 when lifted, evenly spaced over the note
const TOOTH = '58425317820495144105820684008503885200048852028404951069513531049613530038841000696202872083058325200057103896300710771048851072178402820017841541071288413812861441039525301884100188414531038851254215974007504832520005961055039614414951002873254106417840069720178400695145317841002830288512542038852028525301784018710017723420179622453118610683028723523961001883016974103873144217951082068304984100179621453149841061697314531039623531784100287206841441'; // the paper's grain, one to three short strokes for each word
let note = null, noted = false, pen = 0, rest = 0; // the handwriting on the diary side, and how much of it is written
const blankBack = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blankBack); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);


const root = document.documentElement; root.classList.add('live', 'gate'); history.scrollRestoration = 'manual'; // a reload starts with the opening
const track = $('#track'), stage = $('#stage'), says = $$('.say').map(el => ({ el, at: +el.dataset.at, side: el.dataset.side, words: $$('span', el) })), year = $('#year'), bar = $('.fill', year), tick = $('b', year), tip = $('output', year), mv = $('#move'), grain = $('.grain'), g2 = mv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, ramp = (x, a, b) => ease(clamp((x - a) / (b - a)));

// Stops: 0 mountain, 1 cover, 2 winter, 3 spring, 4 summer, 5 autumn, 6 its back, 7 stand, 8 rear, 9 stand and box, 10 box, 11 open box, 12 the end
const LAST = 11, SIDE = [0, -1, -1, -1, -1, -1, 1], TURN = 4; // which side the sheet is on at each stop; leaf TURN shows its back, then lies down again and becomes the sheet on the stand
for (let i = 0; i <= LAST; i++) { const s = document.createElement('i'); s.className = 'stop'; s.style.top = i / (LAST + 1) * 100 + '%'; track.append(s); }

const NAMES = ['Seth’s Calendar', 'The cover', 'Winter', 'Spring', 'Summer', 'Autumn', 'The diary side', 'The stand', 'The back of the stand', 'The stand and the box', 'The box', 'The open box'], TINT = [2, 0, 0, 1, 2, 3, 3, 3, 3, 3, 0, 0];
const marks = NAMES.map((n, i) => { const u = document.createElement('u'); u.style.left = i / LAST * 100 + '%'; u.style.setProperty('--c', `rgb(${COL[TINT[i]]})`); year.insertBefore(u, tick); return u; }); let told = -1;

// The rendered camera move: PER frames from each stop to the next
const PER = 24, COUNT = PER * 5 + 1, SHEET = { l: { size: [1600, 900], box: [571.7, 126, 456.6, 648] }, p: { size: [900, 1600], box: [108, 314.7, 684, 970.6] } }; 
let set = '', files = [], frames = [], busy = [], shown = -1, sharp = {}, clear = 0;
function load(kind) {
  if (set === kind || !SHEET[kind]) return; frames.forEach(b => b && b.close()); set = kind; shown = -1; sharp = {}; busy = []; frames = Array(COUNT).fill(null); const mine = files = Array(COUNT).fill(null), order = [];
  for (const step of [PER, 6, 2, 1]) for (let i = 0; i < COUNT; i += step) if (!order.includes(i)) order.push(i); // stops first, then finer
  let at = 0; const next = () => { if (at >= order.length || files !== mine) return; const i = order[at++]; fetch(`site/move/${kind}${String(i).padStart(3, '0')}.webp`).then(q => q.ok ? q.blob() : null).then(b => { if (files !== mine || !b) return; mine[i] = b; dirty = true; }, () => {}).then(next); };
  for (let i = 0; i < 6; i++) next();
}
// All 121 files stay in memory packed, about 3 MB. Only the stops and the frames around the current one are unpacked, at 6 MB each.
let jobs = 0; function unpack(i) { if (frames[i] || busy[i] || !files[i] || jobs > 3) return; busy[i] = true; jobs++; const mine = files; createImageBitmap(files[i]).finally(() => { jobs--; }).then(b => { if (files !== mine) return b.close(); busy[i] = false; frames[i] = b; dirty = true; }, () => {}); }
function around(f) { for (let i = 0; i < COUNT; i += PER) unpack(i); for (let d = 0; d <= 12; d++) { unpack(f + d); unpack(f - d); } frames.forEach((b, i) => { if (b && i % PER && Math.abs(i - f) > 16) { b.close(); frames[i] = null; } }); }
function nearest(f) { for (let d = 0; d < COUNT; d++) { if (frames[f - d]) return f - d; if (frames[f + d]) return f + d; } return -1; }
function movie(f) { // whole frame, with its edges stretched over whatever is left of the screen
  const n = nearest(f); if (n < 0) return false;
  if (n !== shown) { shown = n; clear = 0; paint(frames[n]); if (n && n % PER === 0) dirty = true; if (sharp.n !== n) { if (sharp.im) sharp.im.close(); sharp = {}; } }
  else if (n && n % PER === 0 && clear < 1) { // at rest on a stop: fade to a still with twice the detail, where the screen can show it
    if (sharp.im) { clear = Math.min(1, clear + .07); g2.globalAlpha = clear < 1 ? .16 : 1; paint(sharp.im); g2.globalAlpha = 1; dirty = true; }
    else if (!sharp.n && place(...SHEET[set].size, mv.width, mv.height).k > 1.15) { const mine = sharp = { n }; fetch(`site/move/${set}${String(n).padStart(3, '0')}@2x.webp`).then(q => q.ok ? q.blob() : null).then(b => b && createImageBitmap(b)).then(b => { if (!b) return; if (sharp !== mine) return b.close(); mine.im = b; dirty = true; }, () => {}); }
  }
  return true;
}
function paint(im) {
  const [w, h] = SHEET[set].size, s = im.width / w, cw = mv.width, ch = mv.height, { k, x, y } = place(w, h, cw, ch);
  if (x > 0) { g2.drawImage(im, 0, 0, 2 * s, h * s, 0, y, x + 1, h * k); g2.drawImage(im, (w - 2) * s, 0, 2 * s, h * s, x + w * k - 1, y, cw - x - w * k + 1, h * k); }
  g2.drawImage(im, x, y, w * k, h * k);
  if (y > 0) { g2.drawImage(mv, 0, Math.ceil(y), cw, 2, 0, 0, cw, Math.ceil(y)); const b = Math.floor(y + h * k); g2.drawImage(mv, 0, b - 2, cw, 2, 0, b, cw, ch - b); }
}
const place = (w, h, cw, ch) => { const k = Math.min(cw / w, ch / h); return { k, x: w * k < cw ? cw - w * k : 0, y: ch - h * k }; }; // the item keeps right and low, the text gets the rest

const WALL = { l: [151.35, -12.53, 10.13, -3.21, -4.36, -25.9, 24.39], p: [146.46, -4.59, 4.21, 0.43, -2.91, -15.03, 23.25] }; // how the backdrop's light falls in each set
const reel = t => clamp((t - 6.5) / .5) * PER + clamp(t - 7, 0, 4) * PER, TOUCHES = [[.5, 'page', 'page'], [25.5, '', 'a0'], [27, 'a0', ''], [28.5, '', 'a1'], [31.5, 'a1', ''], [34, '', 'a2'], [38, 'a2', ''], [40.5, '', 'a3'], [43.5, 'a3', ''], [45, '', 'a4'], [46.5, 'a4', ''], [49.5, '', 'b0'], [51, 'b0', ''], [53, '', 'b1'], [55.5, 'b1', ''], [58, '', 'b2'], [61, 'b2', ''], [64.5, '', 'b3'], [66, 'b3', ''], [69, '', 'b4'], [69.5, 'b4', ''], [97.7, 'off', 'on'], [119.2, 'down', 'lift']]; // frame, sound going forward, sound going back
let W, H, dpr, tall, pos = null, mouse = [0, 0], tilt = [0, 0], born = null;
let low = 0; // how much of the stage a phone's toolbar can cover
function size() { // the exact height, not rounded: over twelve stops a rounding error adds up
  dpr = Math.min(devicePixelRatio || 1, 2); { const q = stage.getBoundingClientRect(); W = q.width; H = q.height; } tall = W / H < .85; low = Math.max(0, H - innerHeight); for (const c of [cv, mv]) { c.width = W * dpr; c.height = H * dpr; } gl.viewport(0, 0, cv.width, cv.height); shown = -1;
  if (pos > 2 || set) load(tall ? 'p' : 'l'); dirty = true;
}
const want = () => clamp(-track.getBoundingClientRect().top / H, 0, LAST + 1);

function draw(t, now) {
  const inFilm = t > 6.52, film = reel(t), over = ramp(t, 6.4, 6.52);
  if (t > 3.5) around(Math.round(film)); const got = over > 0 && movie(Math.round(film)); mv.style.visibility = got ? 'visible' : 'hidden'; mv.style.opacity = over;
  const box = !(inFilm && got) ? pages3d(t, now, frames[0] ? ramp(t, 6.05, 6.4) : 0) : null;
  const at = Math.round(clamp(t, 0, LAST)), part = clamp(t / LAST);
  bar.style.transform = `scaleX(${part})`; tick.style.left = part * 100 + '%'; year.style.setProperty('--c', `rgb(${COL[TINT[at]]})`); year.classList.toggle('light', t < .55); hush.classList.toggle('light', t < .55); marks.forEach((m, i) => m.classList.toggle('past', i <= t + .02));
  if (at !== told) { told = at; year.setAttribute('aria-valuenow', at + 1); year.setAttribute('aria-valuetext', NAMES[at]); }
  for (const s of says) words(s, t, box, now);
}

// Large type beside whatever is on show. The title fades. Every other headline is written on in one stroke through all its lines, gathering speed and slowing again, and wiped off the same way.
function words(s, t, box, now) {
  const { el, at, side, words: B } = s, d = Math.abs(t - at), hide = () => { s.live = false; if (s.seen) { s.seen = false; el.style.visibility = 'hidden'; } };
  if (!at) { const o = born === null ? 0 : ramp(now - born, 700, 1700) * (1 - ramp(d, .04, .34)); if (o <= 0) return hide(); el.style.opacity = o; }
  else { if (!s.live) { if (d > (at === 10 && t < at ? .24 : .36)) return hide(); s.live = true; s.gone = s.rung = s.far = false; s.off = 0; s.last = d; s.now = now; s.t = now - arrive < 50 ? -220 : 0; }
    const dt = now - s.now; s.now = now; s.t += dt; if (d < .05 || d > s.last + 1e-4) s.gone = true; s.last = d;
    const was = s.off; s.off = clamp(s.off + (s.gone && d > .05 ? dt : -dt) / 360); if (s.off !== was) dirty = true; if (s.off >= 1 || d > .9) return hide(); }
  if (!s.seen) { s.seen = true; el.style.visibility = 'visible'; }
  const pad = Math.max(24, W * .04), rows = B.length, measure = () => { if (s.fs !== fs) { s.fs = fs; el.style.fontSize = fs + 'px'; s.wide = B.map(b => b.offsetWidth); } }; let x, y, room, fs;
  if (side === 'hero') { fs = Math.min(H * .175, (W - 2 * pad) / 4.1); x = pad; y = H - low - Math.max(pad, 64) - rows * fs * 1.08; }
  else if (tall) { fs = Math.min(H * .083, (W - 2 * pad) / 4.9); x = pad; const top = box ? box.y : H - place(900, 1600, W, H).k * 1600 * .64; y = Math.max(H * .05, top - rows * fs * 1.08 - fs * .45); }
  else { const gap = Math.max(24, W * .045), l = side === 'item' ? pad : side === 'left' ? pad : box ? box.x + box.w + gap : W / 2, e = side === 'item' ? W - place(1600, 900, W, H).k * 1600 * .62 : side === 'left' ? (box ? box.x : W / 2) - gap : W - pad;
    room = e - l; fs = Math.min(H * .185, room / (rows > 1 ? 4.5 : 3.95)); measure(); x = side === 'left' ? Math.max(pad, e - Math.max(...s.wide)) : l; y = H * .5 - rows * fs * 1.08 / 2; }
  measure(); el.style.transform = `translate(${x}px,${y}px)`;
  if (!at) return;
  const S = v => v * v * v * (v * (6 * v - 15) + 10), px = v => Math.round(v * 10) / 10, soft = fs * .9, all = s.wide.reduce((a, b) => a + b, 0) + soft, u = clamp(s.t / clamp(420 + 95 * all / fs, 750, 1350)), head = S(u) * all, tail = S(s.off) * all; let a = 0;
  if (u < 1) dirty = true;
  // the stop's note lands as the first letter shows; coming back before the words have left rings it again on settling
  if (!s.rung) { if (head > fs * .3 && !(s.gone && d > .05)) { s.rung = true; Marble.stop(at); } } else if (d > .2 && s.gone) s.far = true; else if (s.far && d < .06) { s.far = false; Marble.stop(at); }
  B.forEach((b, i) => { const w = s.wide[i], h = u < 1 ? px(head - a) : 1e5, k = px(tail - a); a += w; // only the line under the pen is touched
    const m = h <= 0 || k >= w + soft ? 'linear-gradient(transparent,transparent)' : h >= w + soft && k <= 0 ? 'none' : `linear-gradient(90deg,transparent ${k - soft}px,#000 ${k}px,#000 ${Math.max(k, h - soft)}px,transparent ${Math.max(k, h)}px)`;
    if (b.mask !== m) { b.mask = m; b.style.webkitMaskImage = b.style.maskImage = m; } });
}
// One pulse draws the dots, eases off as it closes the figure, and goes on around it
const FAST = 1 / 36, SLOW = 52 / 7000, RUN = 1200, EASE = 1700, pulse = s => { s -= 560; if (s < RUN) return s * FAST; const u = Math.min(s - RUN, EASE); return RUN * FAST + u * FAST + (SLOW - FAST) * u * u / EASE / 2 + Math.max(0, s - RUN - EASE) * SLOW; };
const BORN = DOTS.map((_, j) => { let s = 560; while (pulse(s) < j) s += 2; return s - 250; }); // each dot starts to open just before the pulse reaches it
// Browsers allow sound only after a click, tap or key, so until then the button asks for one
const hush = document.getElementById('sound'), say = () => { const s = !Marble.on ? 'Sound off' : Marble.live() ? 'Sound on' : matchMedia('(hover: hover)').matches ? 'Click for sound' : 'Tap for sound'; if (hush.textContent !== s) { hush.textContent = s; hush.setAttribute('aria-pressed', s === 'Sound on'); } };
let asking = false; for (const e of ['pointerdown', 'keydown']) hush.addEventListener(e, () => { asking = / for /.test(hush.textContent); });
hush.addEventListener('click', () => { if (!asking) Marble.toggle(); asking = false; say(); }); Marble.changed = say; Marble.wake(); say();
let stopped = -1, moved = false, rung = 0, was = 0, ready = false, dead = false, replay = false, arrive = -1e9;

function pages3d(t, now, join) {
  const hz = ramp(t, .04, .96), wide = W >= H * .85;
  let i, f; if (t < 1) { i = 0; f = 0; } else if (t < 5) { i = Math.floor(t - 1); f = t - 1 - i; } else { i = TURN; f = t < 6 ? (t - 5) / 2 : .5 * (1 - ramp(t, 6, 6.36)); }
  const turn = i === TURN && f > 0, Rn = turn ? 14 : R, Nn = turn ? [1, 0] : N, held = turn ? ramp(f, .03, .5) * (1 - ramp(f, .5, .93)) : 0;
  const pw = wide ? Math.min(H * .74 / PH, W * .36 / PW) : Math.min(W * .78 / PW, H * .58 / PH), full = Math.max(W, H) / ART[2] * 1.04;
  let S = full * Math.pow(pw / full, hz), n = Math.floor(clamp(t, 0, 5)), sideX = t >= 6 ? SIDE[6] : mix(SIDE[n], SIDE[n + 1], ease(t - n));
  let px = wide ? W * .5 + sideX * W * .2 : W * .5, py = wide ? H * .49 : H * .92 - PH * pw / 2 - 18; // where the sheet's middle goes
  const start = SHEET[tall ? 'p' : 'l']; if (join > 0 && start) { const q = place(...start.size, W, H), a = start.box; S = mix(S, a[3] * q.k / PH, join); px = mix(px, q.x + (a[0] + a[2] / 2) * q.k, join); py = mix(py, q.y + (a[1] + a[3] / 2) * q.k, join); }
  const away = held * 192; // to the turned leaf
  px = mix(W / 2, px, ramp(hz, .3, 1)); py = mix(H / 2, py, ramp(hz, .3, 1)); const artY = mix(ART[1] + ART[2] / 2, PH / 2, ramp(hz, .3, 1));
  const cx = PW / 2 - away - (px - W / 2) / S, cy = artY - (py - H / 2) / S, live = hz * (1 - join);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(U.view, W, H); gl.uniform1f(U.S, S); gl.uniform2f(U.N, ...Nn); gl.uniform1f(U.R, Rn);
  const rect = (x, y, w, h) => gl.uniform4f(U.rect, x, y, w, h), base = (C, z, sx, sy, lift) => { gl.uniform1f(U.C, C); gl.uniform1f(U.z0, z); gl.uniform2f(U.shift, sx, sy); gl.uniform1f(U.lift, lift); };
  gl.uniform4f(U.artRect, 0, 0, 0, 0); gl.disable(gl.DEPTH_TEST);
  const film = SHEET[tall ? 'p' : 'l'], fit = film ? place(...film.size, W, H) : null, fw = fit && film.size[0] * fit.k, fh = fit && film.size[1] * fit.k;
  gl.uniform1fv(U['wall[0]'], WALL[tall ? 'p' : 'l']); gl.uniform1f(U.room, mix(1, .939, hz)); grain.style.opacity = hz; // the light in the rendered room
  gl.uniform2f(U.tilt, 0, 0); gl.uniform2f(U.centre, 0, 0); gl.uniform1f(U.mode, 3); gl.uniform4f(U.desk, ...(fit ? [W / fw, H / fh, -fit.x / fw, -fit.y / fh] : [1, 1, 0, 0])); rect(-W / S / 2, -H / S / 2, W / S, H / S); base(1e4, 0, 0, 0, 0); if (hz > 0) flat();
  gl.uniform2f(U.centre, cx, cy); gl.uniform2f(U.tilt, tilt[0] * live, tilt[1] * live);
  const flatC = (turn ? PW : FAR) + 1, off = -px / S * .64 - 24; // just past the edge of the screen
  const roll = turn ? (f < .5 ? mix(flatC, -45, ramp(f, .02, .47)) : mix(-45, -90 - W / S * .75, Math.pow(clamp((f - .5) / .48), 1.7))) : f > 0 ? mix(flatC, off, Math.pow(clamp((f - .03) / .95), 1.7)) : flatC;
  gl.uniform1f(U.mode, 2); gl.uniform3f(U.color, live, 0, 0); rect(-30, -30, PW + 60, PH + 60); base(1e4, -8, 5, 9, 0); flat();
  if (held > 0) { gl.uniform3f(U.color, held * .8, 0, 0); base(1e4, -8, 2 * roll + Math.PI * Rn - PW + 5, 9, 0); flat(); } // and behind the turned leaf
  gl.enable(gl.DEPTH_TEST); gl.uniform1f(U.mode, 0); gl.uniform1f(U.under, -1e4); rect(0, 0, PW, PH);
  gl.uniform1f(U.blank, 1); const thick = (1 - .175 * (i + f)) * (1 - join); for (let j = 8; j > 0; j--) { base(1e4, -j * (.02 + .8 * thick), j * .32 * thick, j * .32 * thick, 0); flat(); } // the stack thins evenly as leaves go
  gl.uniform1f(U.blank, 0);
  const grow = mix(Math.min(1, H * .74 / (.66 * ART[2] * full), W * .8 / (.48 * ART[2] * full)), 1, hz); // on wide screens the whole figure still fits
  const dots = (C, z) => { gl.uniform1f(U.mode, 1); base(C, z, 0, 0, .25); gl.depthMask(false);
    DOTS.forEach(([x0, y0, s], j) => { const x = .5 + (x0 - .5) * grow, y = .5 + (y0 - .5) * grow, a = born === null ? 0 : clamp((now - born - BORN[j]) / 480), pop = a <= 0 ? 0 : 1 + 2.2 * Math.pow(a - 1, 3) + 1.2 * Math.pow(a - 1, 2);
const head = pulse(now - born), round = head % 52, gap = head < 48 ? Math.abs(j - head) : Math.min(Math.abs(j - round), 52 - Math.abs(j - round)), sun = Math.exp(-gap * gap / 3) * (1 - hz);
      const r = .0085 * ART[2] * 1.05 * Math.sqrt(grow) * Math.max(0, pop) * (1 + .75 * sun); if (r <= 0) return; gl.uniform3f(U.color, ...COL[s].map(c => mix(c, 255, sun * .22) / 255)); rect(ART[0] + x * ART[2] - r, ART[1] + y * ART[2] - r, 2 * r, 2 * r); flat(); });
    gl.depthMask(true); };
  const leaf = (n, C, z, under) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pages[n].back || blankBack); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, art); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pages[n].front);
    gl.uniform1f(U.mode, 0); gl.uniform1f(U.under, under); rect(0, 0, PW, PH); base(C, z, 0, 0, 0);
    if (n === TURN && pen > 0) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, note); gl.activeTexture(gl.TEXTURE0); } gl.uniform1f(U.pen, n === TURN ? pen : 0);
    if (!n) gl.uniform4f(U.artRect, ART[0], ART[1], ART[2], ART[2]); sheet(); gl.uniform4f(U.artRect, 0, 0, 0, 0); if (!n) dots(C, z); };
  gl.uniform1f(U.dim, ramp(f, .03, .14)); if (i < LEAVES.length - 1) leaf(i + 1, 1e4, .4 * f, roll); // the shadow below grows as the leaf lifts
  leaf(i, f > 0 ? roll : 1e4, .4, -1e4);
  return { x: px - PW * S / 2, y: py - PH * S / 2, w: PW * S, h: PH * S };
}

// Nothing starts until someone comes in by the button or the Enter key, which is also what lets the browser play sound
let entered = false; const gate = document.getElementById('gate'), foot = document.querySelector('footer'); foot.inert = true; const sound = $('#with', gate), tell = () => sound.setAttribute('aria-checked', Marble.on); tell();
sound.addEventListener('click', e => { e.stopPropagation(); Marble.toggle(); tell(); say(); });
function enter() { if (entered) return; entered = true; foot.inert = false; root.classList.remove('gate'); if (document.activeElement) document.activeElement.blur(); Marble.wake(); say(); }
gate.addEventListener('click', enter); addEventListener('keydown', e => { if (e.key === 'Enter' && !entered && !dead && !e.repeat) { e.preventDefault(); enter(); } });
addEventListener('scroll', () => { if (!entered && !dead && scrollY) scrollTo(0, 0); });

function frame(now) {
  if (dead) return; requestAnimationFrame(frame); if (!ready || document.hidden) return; if (!entered) { if (dirty) { dirty = false; draw(0, now); } return; } if (born === null) born = now; step(now);
  const w = want(); if (pos === null) pos = w; const before = pos; pos += (w - pos) * (glide ? .5 : .12); if (Math.abs(w - pos) < .0005) pos = w;
  if (pos > .5 || now - born > 2500) load(tall ? 'p' : 'l');
  if (pos > 2) replay = true; else if (replay && pos < .01) { replay = false; born = now; } // back at the start: the dots come in again
  if (w > .01 || glide || drag) still = now; hint.classList.toggle('on', now - Math.max(born, still) > 5000);
  // sounds follow what is on screen
  const near = Math.round(pos); if (stopped < 0) stopped = near; else if (Math.abs(pos - near) > .2) moved = true; else if ((moved || near !== stopped) && Math.abs(pos - near) < .06) { stopped = near; moved = false; if (near < 1 || near > LAST) Marble.stop(near); } // the other stops ring with their words
  const pace = Math.abs(pos - before) / Math.max(8, now - was) * 1000, solid = pos > 6.5 && frames[0], took = now - was; was = now;
  Marble.roll(pos > .9 && pos < LAST && !solid ? pace : 0); // pages roll
  const f0 = reel(before), f1 = reel(pos); Marble.slide(solid && pos < LAST && f1 > 97.7 && f1 < 103 ? pace * .02 : 0); // the lid slides off
  Marble.glide(solid ? pace * .16 * ramp(f1, 72, 76) * (1 - ramp(f1, 81, 90)) : 0, clamp((f1 - 73) / 12)); // the stand leaves to the left, or comes back
  if (frames[0]) for (const [f, ahead, back] of TOUCHES) { const k = f0 < f && f1 >= f ? ahead : f0 > f && f1 <= f ? back : ''; if (k) Marble.touch(k); }
  // four slow notes over the opening. If sound was still locked, they come with the first click or tap instead
  const age = now - born; if (age < 500) rung = 0;
  if (pos > .5) rung = 4; else if (rung < 4 && Marble.live()) { if (!rung && age > 1500) { for (let k = 0; k < 4; k++) Marble.chime(k, k * .85); rung = 4; } else if (age > 600 + rung * 850) Marble.chime(rung++); }
  // the diary page is written once, after the headline; from then on it stays written
  if (pos > 1 && !note) { note = texture('1030-note'); note.ready.then(() => { noted = true; }); }
  let press = 0, tooth = 0; if (pos < 5.02 || pos > 6.5) { if (pen) pen = 1; rest = 0; } else if (noted && Math.abs(pos - 6) < .05 && pen < 1) { const dt = Math.min(250, took); rest += dt; if (rest > 900) { pen = Math.min(1, pen + dt / 15000); dirty = true; if (pen < 1) { const k = Math.floor(pen * PRESS.length); press = PRESS[k] / 9; tooth = TOOTH[k] / 9; } } } Marble.write(press, tooth);
  let moving = pos !== before; for (const i of [0, 1]) { const d = mouse[i] - tilt[i]; if (Math.abs(d) > 1e-4) { tilt[i] += d * .07; if (pos < 6.5) moving = true; } }
  if (moving || dirty || now - arrive < 1300 || now - born < 3500 || pos < 1) { dirty = false; draw(pos, now); }
}

// One turn of the wheel, or one key, goes to the next stop. Touch screens use the browser's own snapping.
const hint = document.getElementById('hint'); let still = 0; hint.addEventListener('click', () => next(1));
let glide = null, lastWheel = 0, lastSize = 0, settle = 0;
const top = i => track.offsetTop + i * H, here = () => (scrollY - track.offsetTop) / H;
const snap = on => { root.style.scrollSnapType = on ? '' : 'none'; }; // the browser's own snapping must not fight ours
let later = 0; const reading = dir => foot.offsetHeight > innerHeight + 1 && scrollY >= top(LAST + 1) - 1 && (dir > 0 || scrollY > top(LAST + 1) + 1); // a footer taller than the window scrolls as usual
function go(i) { if (dead || !entered) return; clearTimeout(later); later = 0; i = clamp(i, 0, LAST + 1); const from = scrollY, to = Math.min(top(i), root.scrollHeight - innerHeight); if (Math.abs(to - from) < 1) return snap(true); snap(false); glide = { from, to, i, t0: performance.now(), ms: (from < H * .9 && i > 0 ? 2300 : 1100) + 350 * Math.min(2, Math.abs(to - from) / H) }; }
function step(now) { if (!glide) return; const u = clamp((now - glide.t0) / glide.ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2; scrollTo(0, mix(glide.from, glide.to, e)); if (u === 1) { glide = null; snap(true); } }
// A far jump skips what lies between: the old view dissolves into the new one
const veil = document.createElement('canvas'); veil.className = 'veil'; stage.insertBefore(veil, says[0].el); const gv = veil.getContext('2d');
function jump(i) {
  if (dead || !entered) return; clearTimeout(later); later = 0;
  const far = Math.abs(i - here()); if (far < 1.3 || born === null) return go(i);
  const stop = Math.min(i, LAST), now = performance.now(), away = here() > LAST + .5; glide = null; snap(false); veil.width = cv.width; veil.height = cv.height;
  if (away) { gv.fillStyle = '#97938b'; gv.fillRect(0, 0, veil.width, veil.height); }
  else { draw(pos, now); gv.drawImage(cv, 0, 0); if (mv.style.visibility === 'visible') { gv.globalAlpha = +mv.style.opacity; gv.drawImage(mv, 0, 0); gv.globalAlpha = 1; }
    for (const { el } of says) if (el.style.visibility === 'visible') { const g = el.cloneNode(true); g.setAttribute('aria-hidden', 'true'); stage.append(g); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove(); } }
  veil.getAnimations().forEach(a => a.cancel()); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  scrollTo(0, top(stop)); pos = stop; replay = false; arrive = now; moved = true; if (!stop) born = now; draw(pos, now); dirty = true;
  if (i > LAST) later = setTimeout(() => go(i), 500); else snap(true);
}
const next = dir => { const at = glide ? glide.i : here(); go(dir > 0 ? Math.floor(at + .02) + 1 : Math.ceil(at - .02) - 1); };
if (matchMedia('(hover: hover)').matches) {
  addEventListener('pointermove', e => { mouse = [(e.clientX / W - .5) * .22, (e.clientY / H - .5) * -.16]; }, { passive: true });
  addEventListener('wheel', e => { if (dead || e.ctrlKey || !e.deltaY || reading(e.deltaY)) return; e.preventDefault(); const now = performance.now(), s = Math.abs(e.deltaY), fresh = now - lastWheel > 140 || s > lastSize * 1.4 + 4; lastWheel = now; lastSize = s; if (!glide && fresh) next(Math.sign(e.deltaY)); }, { passive: false });
  addEventListener('scroll', () => { clearTimeout(settle); if (!glide && !dead) settle = setTimeout(() => { if (!glide && !down && !drag && !later && !reading(-1)) go(Math.round(here())); }, 260); }, { passive: true });
}
// The bar: click a stop, or drag to scrub; letting go settles on the nearest stop
let drag = null; const along = e => { const q = year.getBoundingClientRect(); return clamp((e.clientX - q.left) / q.width) * LAST; };
const label = v => { const i = Math.round(v), w = year.clientWidth; if (year.classList.contains('tip') && tip.textContent !== NAMES[i]) Marble.tick(i); tip.textContent = NAMES[i]; tip.style.left = clamp(i / LAST * w - tip.offsetWidth / 2, 0, w - tip.offsetWidth) + 'px'; year.classList.add('tip'); marks.forEach((m, j) => m.classList.toggle('near', j === i)); };
const quiet = () => { year.classList.remove('tip', 'drag'); marks.forEach(m => m.classList.remove('near')); };
year.addEventListener('pointerdown', e => { if (e.button) return; year.setPointerCapture(e.pointerId); drag = { x: e.clientX, moved: false }; label(along(e)); });
year.addEventListener('pointermove', e => { const v = along(e); if (drag && (drag.moved || Math.abs(e.clientX - drag.x) > 4)) { drag.moved = true; glide = null; clearTimeout(later); later = 0; snap(false); year.classList.add('drag'); scrollTo(0, top(v)); } if (drag || e.pointerType === 'mouse') label(v); });
const release = e => { if (!drag) return; const v = along(e), moved = drag.moved; drag = null; quiet(); (moved ? go : jump)(Math.round(v)); };
year.addEventListener('pointerup', release); year.addEventListener('pointercancel', release); year.addEventListener('pointerleave', () => { if (!drag) quiet(); });
year.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); next(d); } });
let down = false; addEventListener('pointerdown', () => { down = true; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { down = false; dispatchEvent(new Event('scroll')); });
addEventListener('touchstart', () => { if (glide) { glide = null; snap(true); } }, { passive: true }); // a finger always wins
addEventListener('keydown', e => { if (dead || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('a, button') && e.key === ' ') return; const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (e.key === 'Home') { e.preventDefault(); jump(0); } else if (e.key === 'End') { e.preventDefault(); jump(LAST + 1); } else if (d && !reading(d)) { e.preventDefault(); if (!e.repeat || !glide) next(d); } });
addEventListener('resize', () => { if (dead || Math.abs(stage.getBoundingClientRect().width - W) < .05 && Math.abs(stage.getBoundingClientRect().height - H) < .05 && Math.min(devicePixelRatio || 1, 2) === dpr) return; const at = Math.round(here()); size(); if (!glide) scrollTo(0, top(at)); }); size();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; foot.inert = false; root.classList.remove('gate'); glide = null; clearTimeout(settle); clearTimeout(later); later = 0; snap(true); Marble.roll(0); root.classList.remove('live'); scrollTo(0, 0); }); // the plain pictures take over
Promise.race([Promise.all([art.ready, pages[0].front.ready, document.fonts.load('700 40px Saira').catch(() => {})]), new Promise(r => setTimeout(r, 4000))]).then(() => { const now = performance.now(); size(); for (const t of [1.5, 5.4, 5.8, 0]) pages3d(t, now, 0); gl.finish(); ready = true; }); // draws every kind of turn once, unseen, so the first scroll doesn't stutter
requestAnimationFrame(frame); party(DOTS, COL);
})();
