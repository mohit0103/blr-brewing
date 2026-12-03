/** Smooth scrolling (Lenis) driven by the GSAP ticker so ScrollTrigger stays in lockstep. */
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const state = { lenis: null };

const headerOffset = () => -(document.querySelector('[data-hdr]')?.offsetHeight || 72) + 1;

export function scrollToTarget(target, { immediate = false } = {}) {
  if (state.lenis) state.lenis.scrollTo(target, { offset: target === 0 ? 0 : headerOffset(), duration: immediate ? 0 : 1.3, immediate });
  else if (target === 0) scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  else target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' });
}

export function initSmooth() {
  const g = window.gsap, ST = window.ScrollTrigger;
  if (g && ST) g.registerPlugin(ST);
  if (reduceMotion() || !window.Lenis) return;

  const lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1, touchMultiplier: 1.2 });
  state.lenis = lenis;
  if (g && ST) {
    lenis.on('scroll', ST.update);
    g.ticker.add((t) => lenis.raf(t * 1000));
    g.ticker.lagSmoothing(0);
  } else {
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  // In-page links glide instead of jumping; focus moves to the target for keyboard users.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const t = id && document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    lenis.start();
    scrollToTarget(t);
    if (!t.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  // Freeze while the mobile menu is open
  new MutationObserver(() => {
    /menu-open|sheet-open/.test(document.body.className) ? lenis.stop() : lenis.start();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
