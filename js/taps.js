const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tap-list carousel: style filters, prev/next buttons, arrow keys and mouse drag. */
export function initTaps() {
  const track = document.querySelector('[data-beer-list]');
  if (!track) return;
  const cards = $$('.beer', track), chips = $$('.chip[data-family]');
  const prev = document.querySelector('[data-car-prev]'), next = document.querySelector('[data-car-next]');
  const empty = document.querySelector('[data-beer-empty]');

  const visible = () => cards.filter((c) => !c.hidden);
  const step = () => { const c = visible()[0]; return c ? c.getBoundingClientRect().width + 22 : 300; };
  const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduce() ? 'auto' : 'smooth' });
  const sync = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= max;
  };

  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  addEventListener('resize', sync);
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });

  chips.forEach((chip) => chip.addEventListener('click', () => {
    const fam = chip.dataset.family;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    let shown = 0;
    cards.forEach((c) => { const on = fam === 'all' || c.dataset.family === fam; c.hidden = !on; if (on) shown++; });
    if (empty) empty.hidden = shown > 0;
    track.scrollTo({ left: 0 });
    sync();
  }));

  // Drag to scroll with a mouse (touch already scrolls natively)
  let down = false, startX = 0, startLeft = 0, moved = 0;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = 0; startX = e.clientX; startLeft = track.scrollLeft;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
    if (moved > 4) { track.classList.add('is-drag'); track.scrollLeft = startLeft - dx; }
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (track.classList.contains('is-drag')) {
      track.classList.remove('is-drag');
      const w = step();
      track.scrollTo({ left: Math.round(track.scrollLeft / w) * w, behavior: reduce() ? 'auto' : 'smooth' });
    }
  });
  sync();
}
