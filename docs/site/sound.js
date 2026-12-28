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
    // The stand and box: hollow plastic on a wooden desk. Each touch is a few short rings plus a breath of noise, a little brighter than the notes.
    const hard = ctx.createBiquadFilter(); hard.type = 'lowpass'; hard.frequency.value = 5200; hard.connect(out); const near = ctx.createGain(); near.gain.value = .5; hard.connect(near); near.connect(room);
    const slide = ctx.createGain(), mid = ctx.createBiquadFilter(), hiss = ctx.createBufferSource(); slide.gain.value = 0; mid.type = 'bandpass'; mid.frequency.value = 620; mid.Q.value = .8; hiss.loop = true;
    hiss.buffer = noise(ctx, 2, (d, r) => { for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * (.75 + .25 * Math.sin(i / r * 6.283 * 11)); }); hiss.connect(mid); mid.connect(slide); slide.connect(hard); hiss.start();
    // a soft pencil on a thick pad: a damped brush with only a little grain on top
    const pencil = ctx.createGain(), lead = ctx.createBiquadFilter(), pad = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(); pencil.gain.value = 0; for (const q of [lead, pad]) { q.type = 'lowpass'; q.frequency.value = 1250; q.Q.value = .5; } body.type = 'highpass'; body.frequency.value = 170; body.Q.value = .5; hiss.connect(lead); lead.connect(pad); pad.connect(body); body.connect(pencil); pencil.connect(hard);
    // and the tooth of the paper: tiny catches, heard through the wood of a desk
    const tooth = ctx.createGain(), specks = ctx.createBufferSource(), wood = ctx.createBiquadFilter(); tooth.gain.value = 0; wood.type = 'lowpass'; wood.frequency.value = 2400; specks.loop = true;
    specks.buffer = noise(ctx, 2.3, (d, r) => { for (let i = 0; i < d.length; i++) d[i] = rnd() < 1500 / r ? (rnd() < .5 ? 1 : -1) * -Math.log(1 - rnd() * .999) * .4 : 0; });
    for (const [f, v] of [[240, 1], [520, 1], [1150, .6], [2000, .12]]) { const p = ctx.createBiquadFilter(), g = ctx.createGain(); p.type = 'bandpass'; p.frequency.value = f; p.Q.value = 2.2; g.gain.value = v; specks.connect(p); p.connect(g); g.connect(wood); } wood.connect(tooth); tooth.connect(hard); specks.start();
    // the whole stand gliding off on felt feet: low and round, moving left and falling as it goes
    const glide = ctx.createGain(), felt = ctx.createBiquadFilter(), felt2 = ctx.createBiquadFilter(), side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); glide.gain.value = 0; for (const q of [felt, felt2]) { q.type = 'lowpass'; q.frequency.value = 420; q.Q.value = .9; }
    hiss.connect(felt); felt.connect(felt2); felt2.connect(glide); glide.connect(side); side.connect(out); side.connect(near);
    const ring = (t, f, vol, len) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f, t + .012); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .0015); g.gain.exponentialRampToValueAtTime(vol * .001, t + len); o.connect(g); g.connect(hard); o.start(t); o.stop(t + len + .02); };
    const puff = (t, f, vol, len, q = .9, rise = .001) => { const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss.buffer; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(vol * .001, t + rise + len); s.connect(p); p.connect(g); g.connect(hard); s.start(t); s.stop(t + rise + len + .02); };
    const swell = (t, f, vol, rise, len, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(vol * .001, t + rise + len); o.connect(g); g.connect(hard); o.start(t); o.stop(t + rise + len + .02); };
    const pat = (t, f, vol, len) => { swell(t, f, vol, .014, len); swell(t, f / 2, vol * .8, .018, len * 1.2); puff(t, 340, vol * .9, .05, .7, .012); };
    const drop = (t, f, vol, len) => { swell(t, f, vol, .028, len); swell(t, f * 2.01, vol * .16, .02, len * .4); };
    const TOUCH = {
      page(t) { puff(t, 1500, .07, .07, .7, .012); ring(t + .02, 410, .03, .07); }, // the page drops onto the pins
      // the two turns, five slow padded touches each, all within a fifth. To the back: felt on wood, stepping down. To the front: rounder and hollow, stepping back up.
      a0(t) { pat(t, 262, .05, .15); }, a1(t) { pat(t, 247, .05, .15); }, a2(t) { pat(t, 220, .052, .16); }, a3(t) { pat(t, 220, .052, .17); }, a4(t) { pat(t, 196, .068, .25); },
      b0(t) { drop(t, 220, .036, .26); }, b1(t) { drop(t, 247, .034, .26); }, b2(t) { drop(t, 262, .034, .28); }, b3(t) { drop(t, 262, .034, .3); }, b4(t) { drop(t, 294, .038, .5); },
      off(t) { puff(t, 2900, .2, .014); ring(t, 1680, .05, .03); ring(t + .034, 890, .07, .05); ring(t + .034, 215, .09, .13); puff(t + .034, 2100, .16, .022); puff(t + .06, 900, .05, .2, .8, .05); }, // the lid lets go: tick, pop, and a slide
      on(t) { puff(t, 1900, .1, .02); ring(t, 620, .04, .05); puff(t + .045, 2700, .24, .014); ring(t + .045, 1390, .06, .03); ring(t + .045, 172, .13, .15); ring(t + .045, 480, .05, .07); }, // and clicks home, lower
      down(t) { ring(t, 138, .13, .14); ring(t, 365, .05, .08); puff(t, 1000, .09, .03); ring(t + .075, 150, .045, .1); ring(t + .075, 420, .016, .05); }, // set down on the desk, with a small second touch
      lift(t) { puff(t, 780, .06, .12, .8, .03); ring(t, 300, .02, .06); } };
    const tape = () => { const g = ctx.createGain(); g.connect(soft); g.connect(hall); return g; }; // so that a whole tune can be faded out
    return { knock, roll, bell, tape, out, slide, TOUCH, glide, felt, felt2, side, pencil, lead, tooth };
  }
  let ctx = null, b = null, on = true, last = 0, slid = 0, gone = 0, wrote = 0; const recent = {}; try { on = localStorage.getItem('sound') !== 'off'; } catch {}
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
    wink() { if (live()) [587.33, 783.99].forEach((f, k) => b.bell(f, .008 - k * .002, ctx.currentTime + .03 + k * .13)); }, // the wiggle on the last page
    tick(i) { play(() => b.knock(note(i) * 2, .035, .12)); }, // passing a mark on the bar
    chime(k, wait = 0) { if (live()) { b.bell(CHIME[k], .06, ctx.currentTime + .02 + wait); if (k === 3) b.bell(CHIME[0] / 2, .05, ctx.currentTime + .02 + wait); } }, // one note a season
    touch(k) { if (!live() || ctx.currentTime - (recent[k] ?? -9) < .16) return; recent[k] = ctx.currentTime; b.TOUCH[k](ctx.currentTime + .012); }, // the stand and box
    glide(v, x) { if (!live()) return; v = Math.min(.32, v); if (!v && !gone) return; gone = v; const t = ctx.currentTime; b.glide.gain.setTargetAtTime(v, t, v ? .05 : .12); if (v) { for (const q of [b.felt, b.felt2]) q.frequency.setTargetAtTime(460 - 230 * x, t, .05); if (b.side.pan) b.side.pan.setTargetAtTime(-.85 * x, t, .05); } }, // x: how far it has gone, 0 to 1
    write(v, w = 0) { if (!live() || v + w * 99 === wrote) return; wrote = v + w * 99; const t = ctx.currentTime; b.tooth.gain.setTargetAtTime(w * .0285, t, .012); b.pencil.gain.setTargetAtTime(v * .0105, t, .03); if (v) b.lead.frequency.setTargetAtTime(1000 + 450 * v, t, .04); }, // how hard the pencil presses and how much the paper catches, 0 to 1
    slide(v) { if (!live()) return; v = Math.min(.05, v); if (Math.abs(v - slid) > .0008 || !v && slid) { slid = v; b.slide.gain.setTargetAtTime(v, ctx.currentTime, v ? .04 : .07); } },
    roll(v) { if (!live()) return; v = Math.min(.055, v * .028); if (Math.abs(v - last) > .001 || !v && last) { last = v; b.roll.gain.setTargetAtTime(v, ctx.currentTime, v ? .06 : .1); } } };
  return api;
})();
