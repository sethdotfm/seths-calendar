// Small marble sounds, made on the spot: a knock as a move settles, a quiet roll while pages turn, and four slow notes over the opening.
// Browsers keep sound off until the visitor clicks, taps or presses a key.
const Marble = (() => {
  const STEP = [0, 3, 5, 7, 10, 12, 10, 7, 5, 3, 0, -2, -5], note = i => 330 * 2 ** (STEP[i % STEP.length] / 12); // a calm five-note scale, one note a stop: up through the seasons, then down to the end
  const END = STEP.length - 1, CHORD = [-12, 0, 3, 5, 7, 10, 12].map(s => 330 * 2 ** (s / 12)); // the last page plays the climb as one chord
  const CHIME = [392, 493.88, 587.33, 880]; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; // the same grain every time
  const noise = (ctx, s, f) => { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); f(d, ctx.sampleRate); return b; };
  function bench(ctx) { // everything passes a soft filter and a little room
    const out = ctx.createGain(), soft = ctx.createBiquadFilter(), room = ctx.createConvolver(), wet = ctx.createGain();
    soft.type = 'lowpass'; soft.frequency.value = 2400; soft.Q.value = .3; wet.gain.value = .35; out.gain.value = .8;
    seed = 7; room.buffer = noise(ctx, .9, (d, r) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((rnd() * 2 - 1) - y) * .25; d[i] = y * Math.exp(-i / r * 6.5); } });
    soft.connect(out); soft.connect(room); room.connect(wet); wet.connect(out); out.connect(ctx.destination);
    const grain = ctx.createBufferSource(), band = ctx.createBiquadFilter(), roll = ctx.createGain(); band.type = 'lowpass'; band.frequency.value = 520; roll.gain.value = 0; grain.loop = true;
    grain.buffer = noise(ctx, 3, (d, r) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((rnd() * 2 - 1) - y) * .06; d[i] = y * .9; } // a hum with small bumps in it, like a marble on wood
      for (let n = 0; n < 54; n++) { const at = Math.floor((n + rnd() * .5) / 55 * d.length), f = 200 + rnd() * 160, v = .22 + rnd() * .1; for (let i = 0; i < r * .05; i++) d[at + i] += v * Math.sin(i / r * f * 6.283) * Math.exp(-i / r * 90) * Math.min(1, i / r * 500); } });
    const hall = ctx.createConvolver(), far = ctx.createGain(); far.gain.value = .5; hall.buffer = noise(ctx, 3, (d, r) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((rnd() * 2 - 1) - y) * .18; d[i] = y * Math.min(1, i / r * 30) * Math.exp(-i / r * 2); } }); hall.connect(far); far.connect(out);
    const hush = ctx.createGain(); hush.gain.value = .0006; grain.connect(hush); hush.connect(out); // far too quiet to hear, but it keeps speakers from dozing off and swallowing the next sound
    grain.connect(band); band.connect(roll); roll.connect(soft); grain.start();
    const knock = (f, vol, len, t = ctx.currentTime + .015) => { for (const [k, v, l] of [[1, 1, 1], [2.71, .28, .45], [5.15, .08, .2]]) { const o = ctx.createOscillator(), g = ctx.createGain(), end = t + len * l;
      o.frequency.setValueAtTime(f * k * 1.05, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .03); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .004); g.gain.exponentialRampToValueAtTime(vol * v * .001, end); o.connect(g); g.connect(soft); o.start(t); o.stop(end + .02); } };
    const bell = (f, vol, t = ctx.currentTime + .02, to = null) => { for (const [k, v, l] of [[1, 1, 3.4], [2, .22, 2.2], [3.01, .06, 1.2]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .03); g.gain.setTargetAtTime(0, t + .03, l / 5); o.connect(g); if (to) g.connect(to); else { g.connect(soft); g.connect(hall); } o.start(t); o.stop(t + l + .5); } };
    const tape = () => { const g = ctx.createGain(); g.connect(soft); g.connect(hall); return g; }; // so that a whole tune can be faded out
    return { knock, roll, bell, tape, out };
  }
  let ctx = null, b = null, on = true, last = 0; try { on = localStorage.getItem('sound') !== 'off'; } catch {}
  const live = () => on && ctx && ctx.state === 'running';
  function wake() { if (!on) return; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); b = bench(ctx); ctx.onstatechange = () => api.changed(); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); }
  // The first click both unlocks the sound and asks for one, so a sound waits a moment for the unlocking.
  const play = f => { if (live()) return f(); if (!on || !ctx || document.hidden) return; const t = performance.now(); ctx.resume().then(() => { if (live() && performance.now() - t < 500) f(); }, () => {}); };
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume().catch(() => {}); });
  const api = { changed() {}, bench, note, CHIME, CHORD, wake, live, get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch {} if (on) wake(); else if (ctx) ctx.suspend(); return on; },
    stop(i) { play(() => { if (i < END) b.knock(note(i), .2, .45); else CHORD.forEach((f, k) => b.bell(f, .034, ctx.currentTime + .02 + k * .07)); }); }, // settling on a stop
    song(notes, wait, ready) { const asked = performance.now(); play(() => { const s = b.tape(), t = ctx.currentTime + Math.max(.02, wait - (performance.now() - asked) / 1000); for (const [f, at, v] of notes) b.bell(f, v, t + at, s); ready(() => { s.gain.setTargetAtTime(0, ctx.currentTime, .25); setTimeout(() => s.disconnect(), 2000); }); }); },
    wink() { if (live()) [1174.66, 1567.98].forEach((f, k) => b.bell(f, .015 - k * .004, ctx.currentTime + .03 + k * .13)); }, // the wiggle on the last page
    tick(i) { play(() => b.knock(note(i) * 2, .035, .12)); }, // passing a mark on the bar
    chime(k, wait = 0) { if (live()) { b.bell(CHIME[k], .06, ctx.currentTime + .02 + wait); if (k === 3) b.bell(CHIME[0] / 2, .05, ctx.currentTime + .02 + wait); } }, // one note a season
    roll(v) { if (!live()) return; v = Math.min(.055, v * .028); if (Math.abs(v - last) > .001 || !v && last) { last = v; b.roll.gain.setTargetAtTime(v, ctx.currentTime, v ? .06 : .1); } } };
  return api;
})();
