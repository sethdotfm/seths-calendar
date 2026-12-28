// Special-day notes: "title|smaller second line". US and Washington rules are computed; sources: 5 U.S.C. 6103, RCW 1.16.050, 15 U.S.C. 260a. Equinox and solstice times: NAOJ, in Seattle time.
'use strict';
function notesFor(Y) {
  const p = n => String(n).padStart(2, '0'), out = {}, add = (m, d, t) => (out[`${Y}-${p(m)}-${p(d)}`] ??= []).push(t);
  const wd = (m, d) => new Date(Date.UTC(Y, m - 1, d)).getUTCDay(), nth = (m, w, n) => 1 + (w - wd(m, 1) + 7) % 7 + (n - 1) * 7, last = (m, w) => { const e = new Date(Date.UTC(Y, m, 0)).getUTCDate(); return e - (wd(m, e) - w + 7) % 7; };
  const fixed = (m, d, t) => { add(m, d, t); const w = wd(m, d); if (w === 6 && d > 1) add(m, d - 1, t + '|Observed'); if (w === 0) add(m, d + 1, t + '|Observed'); };
  fixed(1, 1, 'New Year’s Day'); add(1, nth(1, 1, 3), 'Martin Luther King Jr. Day'); add(2, nth(2, 1, 3), 'Presidents’ Day'); add(5, last(5, 1), 'Memorial Day');
  fixed(6, 19, 'Juneteenth'); fixed(7, 4, 'Independence Day'); add(9, nth(9, 1, 1), 'Labor Day'); add(10, nth(10, 1, 2), 'Indigenous Peoples’ Day'); fixed(11, 11, 'Veterans Day');
  add(11, nth(11, 4, 4), 'Thanksgiving'); add(11, nth(11, 4, 4) + 1, 'Native American Heritage Day'); fixed(12, 25, 'Christmas Day');
  add(3, nth(3, 0, 2), 'Daylight saving begins|02:00 becomes 03:00'); add(11, nth(11, 0, 1), 'Daylight saving ends|02:00 becomes 01:00');
  add(1, 27, 'Holocaust Remembrance Day|Auschwitz liberated, 1945');
  if (Y === 2027) { add(2, 6, 'Lunar New Year|Year of the Goat'); add(3, 20, 'Spring equinox|At 13:25'); add(4, 22, 'Earth Day'); add(6, 21, 'Summer solstice|At 07:11'); add(8, 2, 'Total solar eclipse|Longest over Egypt'); add(9, 22, 'Autumn equinox|At 23:02'); add(12, 21, 'Winter solstice|At 18:42'); }
  return out;
}
