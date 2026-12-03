/** First-visit "pour": counts to 100 while a pint fills, then the curtain lifts. Once per session. */
export function initLoader() {
  const html = document.documentElement, el = document.querySelector('[data-loader]');
  if (!el || !html.classList.contains('is-loading')) return Promise.resolve();
  const count = el.querySelector('[data-loader-count]');
  const start = performance.now(), MIN = 1500, MAX = 3000;
  let loaded = document.readyState === 'complete';
  addEventListener('load', () => { loaded = true; }, { once: true });

  return new Promise((resolve) => {
    const tick = (now) => {
      const t = now - start;
      // ease towards 90% until the page has loaded, then run to 100
      const target = loaded || t > MAX ? 1 : 0.9;
      const p = Math.min(target, 1 - Math.pow(1 - Math.min(t / MIN, 1), 3));
      count.textContent = String(Math.round(p * 100));
      el.style.setProperty('--fill', `${(1 - p) * 122 + 8}px`);
      if (p >= 1) {
        try { sessionStorage.setItem('blr-poured', '1'); } catch (_) { /* private mode */ }
        setTimeout(() => {
          html.classList.add('is-lifting');
          el.classList.add('is-done');
          resolve();
          setTimeout(() => html.classList.remove('is-loading', 'is-lifting'), 950);
        }, 220);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
