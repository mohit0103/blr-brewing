const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Brewpub accordion + map pins + "pick a plan" filter, all kept in sync. */
export function initOutlets() {
  const btns = $$('.pub-btn'), pins = $$('.m-pin'), items = $$('.pub[data-outlet]'), planBtns = $$('[data-plan]');
  const status = document.querySelector('[data-plan-status]');
  if (!btns.length) return;
  const nameOf = (id) => btns.find((b) => b.dataset.outlet === id)?.querySelector('.pub-name').textContent.replace(/\b\w/g, (c) => c.toUpperCase()).replace('Hsr', 'HSR') || id;
  const bodyOf = (b) => document.getElementById(b.getAttribute('aria-controls'));

  const open = (id, { scroll = false } = {}) => {
    btns.forEach((b) => {
      const on = b.dataset.outlet === id;
      b.setAttribute('aria-expanded', String(on));
      bodyOf(b).hidden = !on;
    });
    pins.forEach((p) => p.classList.toggle('is-on', p.dataset.outlet === id));
    if (scroll) items.find((i) => i.dataset.outlet === id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const close = (b) => {
    b.setAttribute('aria-expanded', 'false');
    bodyOf(b).hidden = true;
    pins.forEach((p) => { if (p.dataset.outlet === b.dataset.outlet) p.classList.remove('is-on'); });
  };

  btns.forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-expanded') === 'true') close(b); else open(b.dataset.outlet);
  }));

  pins.forEach((p) => {
    p.setAttribute('tabindex', '0');
    p.setAttribute('role', 'button');
    p.setAttribute('aria-label', 'Show BLR ' + nameOf(p.dataset.outlet));
    const act = () => open(p.dataset.outlet, { scroll: matchMedia('(min-width: 960px)').matches });
    p.addEventListener('click', act);
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });

  planBtns.forEach((pb) => pb.addEventListener('click', () => {
    const wasActive = pb.getAttribute('aria-pressed') === 'true';
    planBtns.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    if (wasActive) {
      items.forEach((i) => i.classList.remove('is-dim', 'is-match'));
      pins.forEach((p) => p.classList.remove('is-dim'));
      if (status) status.textContent = 'All seven brewpubs';
      return;
    }
    pb.setAttribute('aria-pressed', 'true');
    const ids = pb.dataset.outlets.split(' ');
    items.forEach((i) => { const m = ids.includes(i.dataset.outlet); i.classList.toggle('is-dim', !m); i.classList.toggle('is-match', m); });
    pins.forEach((p) => p.classList.toggle('is-dim', !ids.includes(p.dataset.outlet)));
    if (status) status.textContent = ids.length === 1 ? `Your pick: ${nameOf(ids[0])}.` : `${ids.length} brewpubs fit: ${ids.map(nameOf).join(', ')}.`;
    open(ids[0]);
  }));

  // Links elsewhere on the page that jump to a specific brewpub
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-outlet-link]');
    if (a) open(a.dataset.outletLink);
  });

  open(btns[0].dataset.outlet);
}
