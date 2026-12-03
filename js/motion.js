/** Scroll-linked motion: hand-drawn squiggles draw on, and the hero photo cards drift apart as you scroll. */
export function initMotion() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  const draws = document.querySelectorAll('.squiggle');
  draws.forEach((d) => d.setAttribute('data-draw', ''));
  const drawObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); drawObserver.unobserve(e.target); } });
  }, { threshold: 0.6 });
  draws.forEach((d) => drawObserver.observe(d));

  const stack = document.querySelector('[data-stack]');
  if (!stack) return;
  const cards = [...stack.querySelectorAll('.card-photo')];
  const speeds = [-0.08, 0.05, -0.14];
  let raf = 0;
  const paint = () => {
    raf = 0;
    const y = Math.min(scrollY, innerHeight);
    cards.forEach((c, i) => { c.style.translate = `0 ${(y * speeds[i]).toFixed(1)}px`; });
  };
  addEventListener('scroll', () => { if (!raf && scrollY < innerHeight * 1.2) raf = requestAnimationFrame(paint); }, { passive: true });
}
