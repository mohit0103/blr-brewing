const $ = (s, r = document) => r.querySelector(s);

const OUTLET_PHONES = {
  whitefield: '+91 80 7117 4545', kanakapura: '+91 80 4716 2222', ecity: '+91 80 4710 8277', marathahalli: '+91 80 4749 3555',
  bellandur: '+91 80 4568 2209', hsr: '+91 80 6850 7771', yelahanka: '+91 80 4728 7774',
};
const MAIN_LINE = '+91 80 7117 4545';
const OCCASIONS = { casual: 'Just because', birthday: 'Birthday', party: 'Party', family: 'Family gathering', brunch: 'Private brunch', corporate: 'Corporate or team outing', hamilton: 'Hamilton private event' };

const isoToday = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const prettyDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const prettyTime = (t) => { const [h, m] = t.split(':').map(Number); return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`; };

/** Table-request form: validation, prefill from any "Book" button, and a confirmation with a reference. */
export function initBooking() {
  const form = $('[data-book]'), done = $('[data-book-done]');
  if (!form || !done) return;
  const f = form.elements;
  f.date.min = isoToday();
  if (!f.date.value) f.date.value = isoToday();

  // Any [data-reserve] link pre-fills the form with its brewpub and occasion
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-reserve]');
    if (!a) return;
    if (a.dataset.reserve) f.outlet.value = a.dataset.reserve;
    if (a.dataset.occasion) f.occasion.value = a.dataset.occasion;
    if (!done.hidden) { done.hidden = true; form.hidden = false; }
    // focus the first empty field once the smooth scroll has settled
    setTimeout(() => {
      const target = !f.outlet.value ? f.outlet : !f.time.value ? f.time : f.name;
      target.focus({ preventScroll: true });
    }, 650);
  });

  const rules = {
    outlet: (v) => v !== '',
    date: (v) => v !== '' && v >= isoToday(),
    time: (v) => {
      if (v === '') return false;
      if (f.date.value !== isoToday()) return true;
      const now = new Date(), [h, m] = v.split(':').map(Number);
      return h * 60 + m > now.getHours() * 60 + now.getMinutes() + 30;
    },
    name: (v) => v.trim().length >= 2,
    phone: (v) => /^(?:\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, '')),
  };
  const check = (name) => {
    const el = f[name], ok = rules[name](el.value), err = document.getElementById(`b-${name}-err`);
    el.setAttribute('aria-invalid', String(!ok));
    if (err) { err.hidden = ok; el.setAttribute('aria-describedby', err.id); }
    return ok;
  };
  f.date.addEventListener('change', () => { if (f.time.value) check('time'); });
  Object.keys(rules).forEach((n) => {
    f[n].addEventListener('blur', () => { if (f[n].value) check(n); });
    f[n].addEventListener('input', () => { if (f[n].getAttribute('aria-invalid') === 'true') check(n); });
    f[n].addEventListener('change', () => { if (f[n].getAttribute('aria-invalid') === 'true') check(n); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = Object.keys(rules).filter((n) => !check(n));
    if (bad.length) { f[bad[0]].focus(); return; }

    const outletName = f.outlet.selectedOptions[0].textContent;
    const phone = OUTLET_PHONES[f.outlet.value] || MAIN_LINE;
    const ref = 'BLR-' + f.outlet.value.slice(0, 3).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const guests = f.guests.value === '20+' ? '20 or more' : `${f.guests.value} guests`;
    const rows = [
      ['Reference', ref, 'ref'], ['Brewpub', `BLR ${outletName}`], ['When', `${prettyDate(f.date.value)}, ${prettyTime(f.time.value)}`],
      ['Party', guests], ['Occasion', OCCASIONS[f.occasion.value]], ['Name', f.name.value.trim()], ['Mobile', f.phone.value.trim()],
    ];
    const sum = $('[data-book-sum]', done);
    sum.replaceChildren(...rows.map(([k, v, cls]) => {
      const d = document.createElement('div'); if (cls) d.className = cls;
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      d.append(dt, dd); return d;
    }));
    const call = $('[data-book-call]', done);
    call.href = 'tel:' + phone.replace(/[^+\d]/g, '');
    call.textContent = OUTLET_PHONES[f.outlet.value] ? `Call BLR ${outletName}` : 'Call BLR Whitefield';
    $('[data-book-num]', done).textContent = phone;
    extras({ ref, outletName, addr: f.outlet.selectedOptions[0].dataset.addr || '', date: f.date.value, time: f.time.value, guests, phone });
    form.hidden = true; done.hidden = false; done.focus();
  });

  $('[data-book-again]', done).addEventListener('click', () => { done.hidden = true; form.hidden = false; f.outlet.focus(); });
}

/* ---------- after booking: share with the group, add to calendar ---------- */
const pad = (n) => String(n).padStart(2, '0');
// date + time are Bengaluru local (UTC+5:30); calendars want UTC
const toUtcStamp = (date, time, addMin = 0) => {
  const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi) - 330 * 60000 + addMin * 60000);
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00Z`;
};
const icsEsc = (v) => v.replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');

function extras({ ref, outletName, addr, date, time, guests, phone }) {
  const done = $('[data-book-done]');
  const title = `BLR Brewing Co. ${outletName}`;
  const when = `${prettyDate(date)}, ${prettyTime(time)}`;
  const details = `Table request ${ref} for ${guests}. Questions: ${phone}`;
  const start = toUtcStamp(date, time), end = toUtcStamp(date, time, 150);

  const wa = $('[data-book-wa]', done);
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(`Pints at ${title} \u{1F37B}\n${when}\n${addr}\nRef ${ref}`);
  const gcal = $('[data-book-gcal]', done);
  if (gcal) gcal.href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${start}/${end}`, details, location: addr, ctz: 'Asia/Kolkata' });
  const ics = $('[data-book-ics]', done);
  if (ics) ics.onclick = () => {
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BLR Brewing Co.//Booking//EN', 'BEGIN:VEVENT',
      `UID:${ref}@blrbrewing.com`, `DTSTAMP:${toUtcStamp(new Date().toISOString().slice(0, 10), new Date().toISOString().slice(11, 16), 330)}`,
      `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${icsEsc(title)}`, `LOCATION:${icsEsc(addr)}`, `DESCRIPTION:${icsEsc(details)}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `blr-${ref}.ics` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
}
