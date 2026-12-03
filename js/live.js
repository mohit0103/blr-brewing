/** Live info: "open now" from each brewpub's weekly hours (Bengaluru time) and near-me sorting. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function nowIST() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: DAYS.indexOf(parts.weekday), h: Number(parts.hour) + Number(parts.minute) / 60 };
}
export const fmtHour = (dec) => {
  const d = ((dec % 24) + 24) % 24, h = Math.floor(d), m = Math.round((d - h) * 60);
  if (h === 12 && m === 0) return '12 noon';
  if (h === 0 && m === 0) return 'midnight';
  const hh = h % 12 || 12;
  return `${hh}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
};
/** week: 7 [open, close] pairs (Sun..Sat) or one pair for every day; close > 24 runs past midnight. */
export function status(week, now = nowIST()) {
  const w = (i) => week[week.length === 7 ? (i + 7) % 7 : 0];
  const [o, c] = w(now.day), [, yc] = w(now.day - 1);
  if (now.h >= o && now.h < c) return { open: true, until: c };
  if (yc > 24 && now.h < yc - 24) return { open: true, until: yc };
  return { open: false, opens: now.h < o ? o : w(now.day + 1)[0], today: now.h < o };
}

export function initOpenNow() {
  const pubs = $$('.pub[data-week]');
  if (!pubs.length) return;
  const chip = $('[data-open-chip]');
  const paint = () => {
    let openCount = 0, latest = 0, opens = 12, today = true;
    pubs.forEach((p) => {
      let week; try { week = JSON.parse(p.dataset.week); } catch (_) { return; }
      const s = status(week), badge = $('[data-open-badge]', p);
      if (s.open) { openCount++; latest = Math.max(latest, s.until); } else { opens = s.opens; today = s.today; }
      if (!badge) return;
      badge.className = 'pub-open ' + (s.open ? 'is-open' : 'is-closed');
      badge.textContent = s.open ? `open till ${fmtHour(s.until)}` : `opens ${s.today ? '' : 'tomorrow '}${fmtHour(s.opens)}`;
    });
    if (chip) {
      chip.textContent = openCount
        ? `pouring now · ${openCount === pubs.length ? 'all ' + openCount : openCount + ' of ' + pubs.length} brewpubs open`
        : `taps open ${today ? 'today' : 'tomorrow'} at ${fmtHour(opens)}`;
      chip.closest('.hero-hi')?.classList.toggle('is-closed', !openCount);
    }
  };
  paint();
  setInterval(paint, 60_000);
}

const toRad = (d) => (d * Math.PI) / 180;
export function km(a, b) {
  const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function initNear() {
  const btn = $('[data-near]'), area = $('[data-near-area]'), list = $('.pub-list'), status = $('[data-plan-status]');
  if (!list || (!btn && !area)) return;
  const pubs = $$('.pub[data-lat]', list);
  const nameOf = (p) => ($('.pub-name', p)?.textContent || p.dataset.outlet).replace(/\b\w/g, (c) => c.toUpperCase()).replace('Hsr', 'HSR');

  const sortFrom = (here, label) => {
    const ranked = pubs.map((p) => ({ p, d: km(here, [Number(p.dataset.lat), Number(p.dataset.lon)]) })).sort((a, b) => a.d - b.d);
    // FLIP: animate the list into its new order
    const before = new Map(pubs.map((p) => [p, p.getBoundingClientRect().top]));
    ranked.forEach(({ p, d }) => {
      list.append(p);
      const k = $('[data-km]', p);
      if (k) k.textContent = d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(d < 10 ? 1 : 0)} km`;
    });
    const soon = $('.pub-soon', list);
    if (soon) list.append(soon); // "coming soon" always stays last
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pubs.forEach((p) => {
        const dy = before.get(p) - p.getBoundingClientRect().top;
        if (dy) p.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
      });
    }
    const best = ranked[0];
    if (status) status.textContent = `Closest to ${label}: ${nameOf(best.p)}, about ${best.d.toFixed(1)} km away.`;
    // clear any plan filter and open the nearest brewpub
    $$('[data-plan][aria-pressed="true"]').forEach((b) => b.click());
    if (status) status.textContent = `Closest to ${label}: ${nameOf(best.p)}, about ${best.d.toFixed(1)} km away.`;
    const b = $('.pub-btn', best.p);
    if (b && b.getAttribute('aria-expanded') !== 'true') b.click();
  };

  area?.addEventListener('change', () => {
    if (!area.value) return;
    const [la, lo] = area.value.split(',').map(Number);
    sortFrom([la, lo], area.selectedOptions[0].textContent);
  });

  btn?.addEventListener('click', () => {
    const fail = (msg) => { btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); if (status) status.textContent = msg; area?.focus(); };
    if (!('geolocation' in navigator)) return fail('Location isn’t available here. Pick your area instead.');
    btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
    if (status) status.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition(
      (pos) => { btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); if (area) area.value = ''; sortFrom([pos.coords.latitude, pos.coords.longitude], 'you'); },
      () => fail('We couldn’t get your location. Pick your area instead.'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  });
}
