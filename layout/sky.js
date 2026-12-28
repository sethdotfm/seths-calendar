// Sunrise, sunset (NOAA equations) and the Moon's phase (main terms of Meeus, ch. 47-48).
'use strict';
const PLACE = { name: 'Seattle', lat: 47.6062, lon: -122.3321, tz: 'America/Los_Angeles' };

const rad = Math.PI / 180;
function sunTimes(date, p = PLACE) {
  const day0 = Date.parse(date + 'T00:00:00Z');
  const solve = sign => {
    let ut = 720 - 4 * p.lon; // minutes UTC, start at solar noon and iterate
    for (let k = 0; k < 4; k++) {
      const T = ((day0 + ut * 6e4) / 864e5 + 2440587.5 - 2451545) / 36525;
      const L0 = 280.46646 + T * (36000.76983 + T * .0003032), M = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * .000042037;
      const C = Math.sin(M * rad) * (1.914602 - T * .004817) + Math.sin(2 * M * rad) * .019993 + Math.sin(3 * M * rad) * .000289;
      const om = 125.04 - 1934.136 * T, lam = L0 + C - .00569 - .00478 * Math.sin(om * rad), eps = 23.439291 - .0130042 * T + .00256 * Math.cos(om * rad);
      const dec = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad)), y = Math.tan(eps * rad / 2) ** 2;
      const eot = 4 / rad * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - .5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
      const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(p.lat * rad) * Math.cos(dec)) - Math.tan(p.lat * rad) * Math.tan(dec)) / rad;
      ut = 720 - 4 * p.lon - eot + sign * 4 * ha;
    }
    return new Date(day0 + ut * 6e4);
  };
  const f = t => new Intl.DateTimeFormat('en-GB', { timeZone: p.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(Math.round(t / 6e4) * 6e4));
  const rise = solve(-1), set = solve(1); return { rise: f(rise), set: f(set), riseAt: rise, setAt: set };
}

function moon(at) { // { lit: 0..1, waxing }
  const T = (at / 864e5 + 2440587.5 - 2451545) / 36525;
  const D = (297.8501921 + 445267.1114034 * T) * rad, M = (357.5291092 + 35999.0502909 * T) * rad, Mp = (134.9633964 + 477198.8675055 * T) * rad;
  const i = 180 - D / rad - 6.289 * Math.sin(Mp) + 2.1 * Math.sin(M) - 1.274 * Math.sin(2 * D - Mp) - .658 * Math.sin(2 * D) - .214 * Math.sin(2 * Mp) - .11 * Math.sin(D);
  return { lit: (1 + Math.cos(i * rad)) / 2, waxing: ((180 - i) % 360 + 360) % 360 < 180 };
}

const sunIcon = c => `<svg viewBox="0 0 20 20" class="ico"><path d="M2.4 14a7.6 7.6 0 0 1 15.2 0z" fill="${c}"/><path d="M0 15.4h20" stroke="#161616" stroke-width="1.1"/></svg>`;
function moonIcon({ lit, waxing }, light = "#fff") {
  const r = 7.6, k = r * Math.abs(1 - 2 * lit), s = waxing ? 1 : 0, bulge = lit > .5 ? s : 1 - s;
  return `<svg viewBox="0 0 20 20" class="ico"><circle cx="10" cy="10" r="${r + .55}" fill="#161616"/>${lit > .004 ? `<path d="M10 ${10 - r}A${r} ${r} 0 0 ${s} 10 ${10 + r}A${k} ${r} 0 0 ${bulge} 10 ${10 - r}Z" fill="${light}"/>` : ''}</svg>`;
}
