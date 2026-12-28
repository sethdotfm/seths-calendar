// Small marble sounds, made on the spot: a soft knock when a stop settles, a low roll while pages turn, faint beads as the dots are drawn.
// Browsers keep sound off until the visitor clicks, taps or presses a key.
const Marble = (() => {
  const STEP = [0, 3, 5, 7, 10, 12, 10, 7, 5, 3, 5, 7, 12], note = i => 262 * 2 ** (STEP[i % STEP.length] / 12); // a calm five-note scale, one note a stop
  const noise = (ctx, s, f) => { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); f(d, ctx.sampleRate); return b; };
  function bench(ctx) { // everything passes a soft filter and a little room
    const out = ctx.createGain(), soft = ctx.createBiquadFilter(), room = ctx.createConvolver(), wet = ctx.createGain();
    soft.type = 'lowpass'; soft.frequency.value = 2400; soft.Q.value = .3; wet.gain.value = .35; out.gain.value = .8;
    room.buffer = noise(ctx, .9, (d, r) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((Math.random() * 2 - 1) - y) * .25; d[i] = y * Math.exp(-i / r * 6.5); } });
    soft.connect(out); soft.connect(room); room.connect(wet); wet.connect(out); out.connect(ctx.destination);
    const grain = ctx.createBufferSource(), band = ctx.createBiquadFilter(), roll = ctx.createGain(); band.type = 'lowpass'; band.frequency.value = 520; roll.gain.value = 0; grain.loop = true;
    grain.buffer = noise(ctx, 3, (d, r) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((Math.random() * 2 - 1) - y) * .06; d[i] = y * .9; } // a hum with small bumps in it, like a marble on wood
      for (let n = 0; n < 60; n++) { const at = Math.floor(Math.random() * (d.length - r * .05)), f = 180 + Math.random() * 260, v = .15 + Math.random() * .35; for (let i = 0; i < r * .05; i++) d[at + i] += v * Math.sin(i / r * f * 6.283) * Math.exp(-i / r * 90) * Math.min(1, i / r * 500); } });
    grain.connect(band); band.connect(roll); roll.connect(soft); grain.start();
    const knock = (f, vol, len, t = ctx.currentTime) => { for (const [k, v, l] of [[1, 1, 1], [2.71, .28, .45], [5.15, .08, .2]]) { const o = ctx.createOscillator(), g = ctx.createGain(), end = t + len * l;
      o.frequency.setValueAtTime(f * k * 1.05, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .03); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .004); g.gain.exponentialRampToValueAtTime(vol * v * .001, end); o.connect(g); g.connect(soft); o.start(t); o.stop(end + .02); } };
    return { knock, roll, out };
  }
  let ctx = null, b = null, on = true, last = 0; try { on = localStorage.getItem('sound') !== 'off'; } catch {}
  const live = () => on && ctx && ctx.state === 'running';
  function wake() { if (!on) return; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); b = bench(ctx); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); }
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume().catch(() => {}); });
  return { bench, note, get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch {} if (on) wake(); else if (ctx) ctx.suspend(); return on; },
    stop(i) { if (live()) b.knock(note(i), .2, .42); }, // settling on a stop
    tick(i) { if (live()) b.knock(note(i) * 2, .035, .12); }, // passing a mark on the bar
    bead(j) { if (live()) b.knock(note(j % 6) * 2 * (1 + j / 160), .022, .16); }, // a dot appearing
    roll(v) { if (!live()) return; v = Math.min(.16, v * .07); if (Math.abs(v - last) > .002 || !v && last) { last = v; b.roll.gain.setTargetAtTime(v, ctx.currentTime, v ? .05 : .09); } } };
})();
