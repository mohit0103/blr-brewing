const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Header: solid after the hero, hides on scroll down, shows on scroll up, tracks the current section. */
export function initHeader() {
  const hdr = $('[data-hdr]');
  if (!hdr) return;
  let lastY = window.scrollY, ticking = false;
  const update = () => {
    const y = window.scrollY;
    hdr.classList.toggle('is-solid', y > 40);
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (goingDown && y > 480 && !document.body.classList.contains('menu-open')) hdr.classList.add('is-hidden');
    else if (goingUp || y < 480) hdr.classList.remove('is-hidden');
    lastY = y; ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  hdr.addEventListener('focusin', () => hdr.classList.remove('is-hidden'));
  update();

  // current-section highlighting
  const links = $$('.nav a');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const sectionObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const a = map.get(e.target.id);
      if (!a) continue;
      if (e.isIntersecting) { links.forEach((l) => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) sectionObserver.observe(s); });
}

/** Full-screen mobile menu with focus trap, Esc to close, and focus return. */
export function initMenu() {
  const menu = $('[data-menu]'), openBtn = $('[data-menu-open]');
  if (!menu || !openBtn) return;
  const closeBtn = $('[data-menu-close]', menu);
  let lastFocus = null;

  const focusables = () => $$('a, button', menu).filter((el) => !el.hidden);
  const open = () => {
    lastFocus = document.activeElement;
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => closeBtn.focus(), 60);
  };
  const close = (restore = true) => {
    menu.classList.remove('is-open');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    document.body.style.overflow = '';
    const done = () => { if (!menu.classList.contains('is-open')) menu.hidden = true; };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    reduce ? done() : setTimeout(done, 560);
    if (restore && lastFocus) lastFocus.focus();
  };
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) close(false); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') {
      const f = focusables(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  matchMedia('(min-width: 1081px)').addEventListener('change', (m) => { if (m.matches && !menu.hidden) close(false); });
}
