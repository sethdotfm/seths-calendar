// Click "Happy new year.": Auld Lang Syne on the marble synth, with one firework for every note. Melody notes open as one ring, higher notes higher up; bass notes as two. The page turns to night for the show. The last note opens into the figure eight, the sign-off is written below it, and the dots drift off to become stars.
const party = (DOTS, COL) => {
  // [half steps from G, beats]; the tune fits the same five notes as the rest of the page
  const D = -5, E = -3, G = 0, A = 2, B = 4, HD = 7, HE = 9;
  const end = [[HD, 1.5], [B, .5], [B, 1], [G, 1], [A, 1.5], [G, .5], [A, 1], [B, 1], [G, 1.5], [E, .5], [E, 1], [D, 1], [G, 3]];
  const TUNE = [[D, 1], [G, 1.5], [G, .5], [G, 1], [B, 1], [A, 1.5], [G, .5], [A, 1], [B, 1], [G, 1.5], [G, .5], [B, 1], [HD, 1], [HE, 3], [HE, 1], ...end,
    [HE, 1], [HD, 1.5], [B, .5], [B, 1], [G, 1], [A, 1.5], [G, .5], [A, 1], [HE, 1], [HD, 1.5], [B, .5], [B, 1], [HD, 1], [HE, 3], [HE, 1], ...end];
  const BASS = [-12, -17, -12, -7, -12, -17, -15, -12], BEAT = .56, LEAD = .8, BARS = 16, LAST = LEAD + (1 + (BARS - 1) * 4) * BEAT; // the last note lands here
  const HOLD = 13, OVER = 18; // seconds after the last note: the dots start to leave, the page comes back
  const foot = document.querySelector('footer'), text = foot.querySelector('button'), cv = foot.querySelector('canvas'), g = cv.getContext('2d');
  const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3), pick = (a, b) => a + Math.random() * (b - a);
  const night = document.createElement('canvas'), n2 = night.getContext('2d'), tone = document.querySelector('meta[name=theme-color]'), day = tone.content; night.className = 'night'; night.setAttribute('aria-hidden', 'true'); foot.prepend(night);
  const LIT = COL.map(c => c.map(v => Math.round(v + (255 - v) * .22))); // a little brighter against the dark
  const STARS = Array.from({ length: 420 }, () => [Math.random(), Math.random(), Math.pow(Math.random(), 3), Math.random()]); // x, y, how bright, when it twinkles
  const star = (c, [x, y, b], a) => { c.fillStyle = `rgb(235 238 255 / ${a})`; c.beginPath(); c.arc(x * W, y * H, .45 + b * .85, 0, 7); c.fill(); };
  const sign = foot.querySelector('.sign'), lines = [...sign.children], S = v => { v = Math.min(1, Math.max(0, v)); return v * v * v * (v * (6 * v - 15) + 10); };
  const wipe = (el, on, off) => { const m = off > 0 ? `linear-gradient(90deg, transparent ${off * 130 - 30}%, #000 ${off * 130}%)` : on < 1 ? `linear-gradient(90deg, #000 ${on * 130 - 30}%, transparent ${on * 130}%)` : ''; if (el.mask !== m) { el.mask = m; el.style.webkitMaskImage = el.style.maskImage = m; } }; // written on and off, like the headlines
  let home = []; // the star each dot becomes
  let shots = [], t0 = 0, playing = false, hush = null, W, H, sky, count = 0; const words = text.parentNode;
  const size = () => { const k = Math.min(devicePixelRatio || 1, 2); W = foot.clientWidth; H = foot.clientHeight; const low = Math.max(24, H * .05); sky = H - words.offsetHeight - low; words.style.transform = `translateY(${H - low - words.offsetHeight - words.offsetTop}px)`; // the title waits below the show
    cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    night.width = W * k; night.height = H * k; n2.setTransform(k, 0, 0, k, 0, 0); count = Math.min(STARS.length, Math.round(W * H / 3400)); for (const s of STARS.slice(0, count)) star(n2, s, .1 + s[2] * .5);
    sign.style.bottom = low + 'px'; const free = STARS.slice(0, count).filter(s => s[1] < .8).sort((a, b) => b[2] - a[2]).slice(0, 70); home = DOTS.map(([x, y]) => { const px = .5 + (x - .5) * .9, d = s => (s[0] - px) ** 2 + (s[1] - y * .8) ** 2, i = free.reduce((b, s, j) => d(s) < d(free[b]) ? j : b, 0); return free.length ? free.splice(i, 1)[0] : [x, y * .8, .5]; }); };
  const shoot = at => { const c = Math.floor(pick(0, 4)); shots.push({ at, x: pick(.14, .86), y: pick(.24, .6), R: pick(.2, .27), turn: pick(0, 1), c, c2: (c + 1 + Math.floor(pick(0, 3))) % 4 }); };
  const TINT = { [D]: 0, [E]: 0, [G]: 1, [A]: 1, [B]: 2, [HD]: 3, [HE]: 3 }, single = (at, n, d, i) => shots.push({ at, x: .1 + .8 * ((i * .382) % 1), y: .78 - (n - D) / (HE - D) * .62, R: .07 + .03 * d, turn: pick(0, 1), c: TINT[n] });
  const dot = (x, y, r, c) => { if (r <= 0) return; g.fillStyle = `rgb(${LIT[c]})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function stop() { playing = false; shots = []; hush && hush(); hush = null; g.clearRect(0, 0, W, H); foot.classList.remove('show'); tone.content = day; words.style.transform = ''; wipe(words, 1, 0); lines.forEach(l => wipe(l, 1, 0)); }
  function draw() {
    if (!playing) return; if (document.hidden || foot.getBoundingClientRect().top > innerHeight * .5) return stop();
    const t = (performance.now() - t0) / 1000, m = Math.min(W, H), r = Math.max(3, m * .0075); g.clearRect(0, 0, W, H);
    const dark = Math.min(1, t / 2, (LAST + OVER - t) / 1.2); for (let i = 0; i < count; i += 9) { const s = STARS[i], a = Math.pow(Math.max(0, Math.sin(t * (.5 + s[3] * .6) + s[3] * 40)), 4) * .5 * dark; if (a > .01) star(g, s, a); } // a few stars twinkle
    shots = shots.filter(s => t < s.at + 2.2);
    for (const s of shots) { const u = t - s.at, x = s.x * W, y = s.y * sky; if (u < -.75) continue;
      if (u < 0) { const k = 1 + u / .75; for (let i = 0; i < 4; i++) dot(x, H + 20 - (H + 20 - y) * ease(k - i * .035), r * (1 - i * .22), s.c); continue; } // on the way up
      const go = 1 - Math.exp(-3.2 * u), fall = .05 * m * u * u, left = Math.sqrt(1 - u / 2.2);
      for (const [n, k, c] of s.c2 === undefined ? [[16, 1, s.c]] : [[24, 1, s.c], [13, .55, s.c2]]) for (let i = 0; i < n; i++) { const a = (i / n + s.turn) * Math.PI * 2; dot(x + Math.cos(a) * s.R * m * k * go, y + Math.sin(a) * s.R * m * k * go + fall, r * left, c); } }
    const f = t - LAST, cy = sky * .52, big = Math.min(sky * 1.42, W * 1.8); // the last note: one huge firework that opens into the figure eight, stays a while, and turns into stars dot by dot
    if (f > -1.1 && f < 0) { const k = 1 + f / 1.1; for (let i = 0; i < 9; i++) dot(W / 2, H + 30 - (H + 30 - cy) * ease(k - i * .03), r * 2.6 * (1 - i * .1), i % 4); }
    if (f >= 0) {
      const go = 1 - Math.exp(-3 * f), gone = f / 2.6; if (gone < 1) for (const [n, k] of [[52, .75], [40, .55], [28, .36]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; dot(W / 2 + Math.cos(a) * k * Math.max(W, sky) * go, cy + Math.sin(a) * k * Math.max(W, sky) * go + .05 * m * f * f, r * 1.8 * Math.sqrt(1 - gone), Math.floor(i / n * 4)); }
      const open = f < 1.2 ? 1 + 2.4 * Math.pow(f / 1.2 - 1, 3) + 1.4 * Math.pow(f / 1.2 - 1, 2) : 1; // a little past its size, then back
      DOTS.forEach(([x, y, c], i) => { const off = S((f - HOLD - i * .03) / 2.4), [sx, sy, b] = home[i], x0 = W / 2 + (x - .5) * big * open, y0 = cy + (y - .5) * big * open;
        g.fillStyle = `rgb(${LIT[c].map((v, j) => Math.round(v + ([235, 238, 255][j] - v) * off))} / ${1 - .5 * off})`.replace(/,/g, ' '); g.beginPath(); g.arc(x0 + (sx * W - x0) * off, y0 + (sy * H - y0) * off - Math.sin(off * Math.PI) * .05 * m, r * 1.9 + (.45 + b * .85 - r * 1.9) * off, 0, 7); g.fill(); });
      const bye = S((f - HOLD - 2.6) / 1); wipe(words, 1, S((f - 2.4) / .9)); wipe(lines[0], S((f - 3.1) / 1.6), bye); wipe(lines[1], S((f - 4.5) / 1.1), bye);
    }
    if (f > OVER) { stop(); words.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1400, easing: 'ease-in-out' }); foot.classList.add('again'); return; } requestAnimationFrame(draw);
  }
  const play = () => {
    if (playing) return shoot((performance.now() - t0) / 1000 + .75); // more clicks, more fireworks
    foot.classList.remove('again'); foot.classList.add('show'); lines.forEach(l => wipe(l, 0, 0)); tone.content = '#06070c'; size(); t0 = performance.now(); playing = true;
    const notes = []; let at = 0; TUNE.forEach(([n, d], i) => { notes.push([392 * 2 ** (n / 12), at * BEAT, .062]); if (i < TUNE.length - 1) single(LEAD + at * BEAT, n, d, i); at += d; }); for (let b = 0; b < BARS; b++) { notes.push([392 * 2 ** (BASS[b % 8] / 12), (1 + b * 4) * BEAT, .034]); if (b < BARS - 1) shoot(LEAD + (1 + b * 4) * BEAT); }
    Marble.song(notes, LEAD, f => { hush = f; if (!playing) f(); }); requestAnimationFrame(draw);
  };
  let found = false; new IntersectionObserver(([e]) => foot.classList.toggle('nudge', !found && e.isIntersecting), { threshold: .9 }).observe(words); // hints that the words can be clicked
  let nags = 0; for (const e of ['animationstart', 'animationiteration']) text.addEventListener(e, () => { if (!playing && nags < 2 && Marble.live()) { nags++; Marble.wink(); } }); // the first two shakes chime, the rest are silent
  text.addEventListener('click', () => { found = true; foot.classList.remove('nudge'); play(); }); foot.querySelector('#again').addEventListener('click', play);
  addEventListener('resize', () => { if (playing) size(); });
};
