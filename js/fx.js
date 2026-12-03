/** Motion layer: headline reveals, image parallax, staggered entrances, counters, magnetic buttons,
 *  follow-cursor, scroll-velocity marquee, scroll-pint progress and the mobile action dock. */
import { reduceMotion, state, scrollToTarget } from './smooth.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

export function initReveals() {
  const g = window.gsap, ST = window.ScrollTrigger;
  if (reduceMotion() || !g || !ST) return;

  // Headlines rise line by line out of a mask
  if (window.SplitText) {
    g.registerPlugin(window.SplitText);
    $$('main h2:not(.sr)').forEach((h) => {
      window.SplitText.create(h, {
        type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
        onSplit: (self) => g.from(self.lines, {
          yPercent: 105, rotate: 3, duration: 1.05, ease: 'expo.out', stagger: 0.09,
          scrollTrigger: { trigger: h, start: 'top 88%', once: true },
        }),
      });
    });
  }

  // Cards and tiles drift up in staggered batches (CSS `translate` so hover transforms still work)
  const groups = ['.sticker', '.beer', '.tile', '.pub', '.ticket', '.journal-list > li', '.qa', '.brew-step', '.quiz-q', '.jungle-facts > li', '.ham-list > li'];
  groups.forEach((sel) => {
    const els = $$(sel);
    if (!els.length) return;
    els.forEach((el) => el.classList.add('rv'));
    ST.batch(els, {
      start: 'top 94%', once: true,
      onEnter: (batch) => batch.forEach((el, i) => { el.style.transitionDelay = `${i * 70}ms`; el.classList.add('rv-in'); setTimeout(() => { el.style.transitionDelay = ''; el.classList.remove('rv', 'rv-in'); }, 1200 + i * 70); }),
    });
  });

  // Big photos: clip open, then slow parallax inside their frame
  $$('.jungle-main, .ham-arch, .on-photo, .journal-list figure').forEach((f) => {
    const img = f.querySelector('img');
    g.fromTo(f, { clipPath: 'inset(12% 8% 12% 8% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.4, ease: 'expo.out', clearProps: 'clipPath', scrollTrigger: { trigger: f, start: 'top 88%', once: true } });
    if (img) g.fromTo(img, { scale: 1.18, yPercent: -4 }, { scale: 1.06, yPercent: 4, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Footer wordmark rises as you reach the bottom
  const mark = $('.ftr-word');
  if (mark) g.from(mark, { yPercent: 60, opacity: 0, ease: 'none', scrollTrigger: { trigger: mark, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });

  // Fonts and lazy images change layout: recalc triggers once things settle
  document.fonts?.ready.then(() => ST.refresh());
  addEventListener('load', () => ST.refresh(), { once: true });
}

export function initCounters() {
  const els = $$('[data-count]');
  if (!els.length || reduceMotion() || !('IntersectionObserver' in window)) return;
  const fmt = new Intl.NumberFormat('en-IN');
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target, end = Number(el.dataset.count), t0 = performance.now(), dur = 1400;
    el.style.minWidth = el.offsetWidth + 'px';
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - p, 4)));
      el.textContent = fmt.format(v) + (p >= 1 && el.dataset.suffix ? el.dataset.suffix : '');
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

export function initMagnetic() {
  const g = window.gsap;
  if (!g || reduceMotion() || !finePointer()) return;
  $$('[data-magnetic], .btn-sun, .round').forEach((el) => {
    const x = g.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }), y = g.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.28);
      y((e.clientY - r.top - r.height / 2) * 0.38);
    });
    el.addEventListener('pointerleave', () => { g.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, .4)' }); });
  });

  // Gentle 3D tilt on the quiz match card
  $$('.match-card').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      g.to(c, { rotateY: px * 10, rotateX: -py * 10, rotate: -2, transformPerspective: 900, duration: 0.5, ease: 'power3.out' });
    });
    c.addEventListener('pointerleave', () => g.to(c, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'elastic.out(1, .5)' }));
  });
}

export function initCursor() {
  const g = window.gsap, cur = $('[data-cursor]'), label = $('[data-cursor-label]');
  if (!g || !cur || reduceMotion() || !finePointer()) return;
  document.documentElement.classList.add('has-cursor');
  const x = g.quickTo(cur, 'x', { duration: 0.35, ease: 'power3.out' }), y = g.quickTo(cur, 'y', { duration: 0.35, ease: 'power3.out' });
  const LABELS = [['#beer-track', 'drag'], ['.journal-list a', 'read'], ['.tile', 'yum'], ['.m-pin', 'go'], ['.match-card', 'cheers']];
  const DARK = '.jungle, .ham, .ftr, .match-dark, .loader';
  let last = null;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x(e.clientX); y(e.clientY);
    cur.classList.add('is-visible');
    const t = e.target;
    if (t === last) return;
    last = t;
    const lab = LABELS.find(([s]) => t.closest?.(s));
    cur.classList.toggle('is-label', !!lab);
    label.textContent = lab ? lab[1] : '';
    cur.classList.toggle('is-link', !lab && !!t.closest?.('a, button, label, summary, select, input, textarea, [role=button]'));
    cur.classList.toggle('is-dark', !!t.closest?.(DARK));
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('is-visible'));
  addEventListener('pointerdown', () => g.to(cur, { scale: 0.8, duration: 0.15 }));
  addEventListener('pointerup', () => g.to(cur, { scale: 1, duration: 0.5, ease: 'elastic.out(1, .4)' }));
}

export function initMarquee() {
  if (reduceMotion()) return;
  const tracks = $$('.marquee-track');
  const anims = tracks.flatMap((t) => t.getAnimations ? t.getAnimations() : []);
  if (!anims.length) return;
  let lastY = scrollY, rate = 1, dir = 1;
  const loop = () => {
    const y = scrollY, v = y - lastY;
    lastY = y;
    if (Math.abs(v) > 0.5) dir = v > 0 ? 1 : -1;
    const target = dir * Math.min(1 + Math.abs(v) * 0.18, 7);
    rate += (target - rate) * 0.08;
    anims.forEach((a) => { a.playbackRate = rate; });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export function initScrollPint() {
  const btn = $('[data-scroll-pint]'), dock = $('[data-dock]');
  const hero = $('.hero'), reserve = $('#reserve');
  let reserveVisible = false;
  if (reserve && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { reserveVisible = e.isIntersecting; paint(); }, { threshold: 0.15 }).observe(reserve);
  }
  let ticking = false;
  function paint() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? scrollY / max : 0;
    const past = scrollY > (hero ? hero.offsetHeight * 0.75 : 600);
    if (btn) { btn.style.setProperty('--p', p.toFixed(3)); btn.classList.toggle('is-on', past); }
    if (dock) dock.classList.toggle('is-on', past);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener('resize', paint);
  paint();
  btn?.addEventListener('click', () => {
    scrollToTarget(0);
    const first = $('.skip') || $('[data-hdr] a');
    setTimeout(() => first?.focus({ preventScroll: true }), state.lenis ? 900 : 300);
  });
}
