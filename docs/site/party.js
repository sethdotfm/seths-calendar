// Click "Happy new year.": fireworks in the four season colors, and Auld Lang Syne on the marble synth.
const party = (DOTS, COL) => {
  // [half steps from G, beats]; the tune fits the same five notes as the rest of the page
  const D = -5, E = -3, G = 0, A = 2, B = 4, HD = 7, HE = 9;
  const end = [[HD, 1.5], [B, .5], [B, 1], [G, 1], [A, 1.5], [G, .5], [A, 1], [B, 1], [G, 1.5], [E, .5], [E, 1], [D, 1], [G, 3]];
  const TUNE = [[D, 1], [G, 1.5], [G, .5], [G, 1], [B, 1], [A, 1.5], [G, .5], [A, 1], [B, 1], [G, 1.5], [G, .5], [B, 1], [HD, 1], [HE, 3], [HE, 1], ...end,
    [HE, 1], [HD, 1.5], [B, .5], [B, 1], [G, 1], [A, 1.5], [G, .5], [A, 1], [HE, 1], [HD, 1.5], [B, .5], [B, 1], [HD, 1], [HE, 3], [HE, 1], ...end];
  const BASS = [-12, -17, -12, -7, -12, -17, -15, -12], BEAT = .56, LEAD = .8, BARS = 16, LAST = LEAD + (1 + (BARS - 1) * 4) * BEAT; // the last note lands here
  const foot = document.querySelector('footer'), text = foot.querySelector('button'), cv = foot.querySelector('canvas'), g = cv.getContext('2d');
  const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3), pick = (a, b) => a + Math.random() * (b - a);
  let shots = [], t0 = 0, playing = false, hush = null, W, H;
  const size = () => { const k = Math.min(devicePixelRatio || 1, 2); W = foot.clientWidth; H = foot.clientHeight; cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); };
  const shoot = at => { const c = Math.floor(pick(0, 4)); shots.push({ at, x: pick(.12, .88), y: pick(.14, .4), R: pick(.16, .26), turn: pick(0, 1), c, c2: (c + 1 + Math.floor(pick(0, 3))) % 4 }); };
  const dot = (x, y, r, c) => { if (r <= 0) return; g.fillStyle = `rgb(${COL[c]})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function stop() { playing = false; shots = []; hush && hush(); hush = null; g.clearRect(0, 0, W, H); }
  function draw() {
    if (!playing) return; if (document.hidden || foot.getBoundingClientRect().top > innerHeight * .5) return stop();
    const t = (performance.now() - t0) / 1000, m = Math.min(W, H), r = Math.max(3, m * .0075); g.clearRect(0, 0, W, H);
    shots = shots.filter(s => t < s.at + 2.2);
    for (const s of shots) { const u = t - s.at, x = s.x * W, y = s.y * H; if (u < -.75) continue;
      if (u < 0) { const k = 1 + u / .75; for (let i = 0; i < 4; i++) dot(x, H + 20 - (H + 20 - y) * ease(k - i * .035), r * (1 - i * .22), s.c); continue; } // on the way up
      const go = 1 - Math.exp(-3.2 * u), fall = .05 * m * u * u, left = Math.sqrt(1 - u / 2.2);
      for (const [n, k, c] of [[24, 1, s.c], [13, .55, s.c2]]) for (let i = 0; i < n; i++) { const a = (i / n + s.turn) * Math.PI * 2; dot(x + Math.cos(a) * s.R * m * k * go, y + Math.sin(a) * s.R * m * k * go + fall, r * left, c); } }
    const f = t - LAST; // the last one opens into the figure eight from the cover, then goes out dot by dot
    if (f > 0) { const go = ease(f / 1.4), s = H * 1.02; DOTS.forEach(([x, y, c], i) => dot(W / 2 + (x - .5) * s * go, H / 2 + (y - .5) * s * go, r * 1.15 * Math.min(1, f * 5) * (1 - ease((f - 5 - i * .045) / .5)), c)); }
    if (f > 8.2) return stop(); requestAnimationFrame(draw);
  }
  text.addEventListener('click', () => {
    if (playing) return shoot((performance.now() - t0) / 1000 + .75); // more clicks, more fireworks
    size(); t0 = performance.now(); playing = true; for (let b = 0; b < BARS; b++) { if (b) shoot(LEAD + (1 + b * 4 - 4) * BEAT); if (b % 4 === 3) shoot(LEAD + (3 + b * 4) * BEAT); } shoot(LEAD);
    const notes = []; let at = 0; for (const [n, d] of TUNE) { notes.push([392 * 2 ** (n / 12), at * BEAT, .062]); at += d; } for (let b = 0; b < BARS; b++) notes.push([392 * 2 ** (BASS[b % 8] / 12), (1 + b * 4) * BEAT, .034]);
    Marble.song(notes, LEAD, f => { hush = f; if (!playing) f(); }); requestAnimationFrame(draw);
  });
  addEventListener('resize', () => { if (playing) size(); });
};
