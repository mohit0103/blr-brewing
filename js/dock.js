/** Mobile action dock: a yellow pill slides to the tapped item and follows the section you're in.
 *  "Call" opens a sheet of numbers (tap to call, or copy when the browser blocks phone links). */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function initDock() {
  const dock = $('[data-dock]'), ind = $('[data-dock-ind]');
  const sheet = $('[data-call-sheet]');
  if (!dock || !ind) return;
  const items = Object.fromEntries($$('[data-dock-item]', dock).map((a) => [a.dataset.dockItem, a]));
  let section = 'reserve', forced = null, lockUntil = 0;

  const move = () => {
    const key = forced || section, el = items[key];
    if (!el || !el.offsetWidth) return;
    ind.style.width = el.offsetWidth + 'px';
    ind.style.transform = `translateX(${el.offsetLeft}px)`;
    Object.entries(items).forEach(([k, a]) => (k === key ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    dock.classList.add('has-ind');
  };

  // Section-driven state: brewpubs while that section is in view, "book" everywhere else
  const watch = [['brewpubs', $('#brewpubs')], ['reserve', $('#reserve')]].filter(([, el]) => el);
  const visible = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      if (Date.now() < lockUntil) return;
      section = visible.has('brewpubs') ? 'brewpubs' : 'reserve';
      move();
    }, { rootMargin: '-35% 0px -35% 0px' });
    watch.forEach(([, el]) => io.observe(el));
  }

  dock.addEventListener('click', (e) => {
    const a = e.target.closest('[data-dock-item]');
    if (!a) return;
    const key = a.dataset.dockItem;
    if (key === 'call') { e.preventDefault(); openSheet(a); return; }
    section = key; lockUntil = Date.now() + 1600; // hold the pill while the page glides there
    move();
  });
  addEventListener('resize', move);
  requestAnimationFrame(move);

  /* ---------- call sheet ---------- */
  if (!sheet) return;
  let lastFocus = null;
  function openSheet(from) {
    lastFocus = from || document.activeElement;
    forced = 'call'; move();
    sheet.hidden = false;
    document.body.classList.add('sheet-open');
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    setTimeout(() => $('[data-tel-direct]', sheet)?.focus(), 80);
  }
  function closeSheet() {
    sheet.classList.remove('is-open');
    document.body.classList.remove('sheet-open');
    forced = null; move();
    setTimeout(() => { if (!sheet.classList.contains('is-open')) sheet.hidden = true; }, 450);
    lastFocus?.focus({ preventScroll: true });
  }
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-call-close]')) closeSheet(); });
  // "call your brewpub" buttons elsewhere on the page open the same sheet
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-call-open]'); if (b) { e.preventDefault(); openSheet(b); } });
  document.addEventListener('keydown', (e) => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
    if (e.key === 'Tab') {
      const f = $$('a, button', sheet), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Copy number, with a fallback for embeds where the clipboard API is blocked
  sheet.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const text = b.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
      const t = Object.assign(document.createElement('textarea'), { value: text });
      t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      t.remove();
    }
    b.textContent = ok ? 'copied' : text;
    b.classList.toggle('is-copied', ok);
    setTimeout(() => { b.textContent = 'copy'; b.classList.remove('is-copied'); }, 1800);
  });

  // Inside an embedded preview, phone links can't dial: route every tel: link to the sheet instead
  let framed = false;
  try { framed = window.self !== window.top; } catch (_) { framed = true; }
  if (framed) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="tel:"]');
      if (!a || a.hasAttribute('data-tel-direct') || a.closest('[data-dock]')) return;
      e.preventDefault();
      openSheet(a);
    });
  }
}
