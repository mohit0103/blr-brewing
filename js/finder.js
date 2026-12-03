/** "Find your pint" quiz and the grain-to-glass scroll story. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function initQuiz() {
  const form = $('[data-quiz]'), cards = $$('.match-card[data-for]');
  if (!form || !cards.length) return;
  const pick = (animate) => {
    const v = form.elements.taste?.value;
    const best = cards.find((c) => c.dataset.for === v) || cards[0];
    if (!best.hidden) return;
    cards.forEach((c) => { c.hidden = c !== best; c.classList.remove('is-new'); });
    if (animate) { void best.offsetWidth; best.classList.add('is-new'); }
  };
  form.addEventListener('change', () => pick(true));
  form.addEventListener('submit', (e) => e.preventDefault());
  pick(false);
}

export function initBrewStory() {
  const steps = $$('[data-brew-step]'), icons = $$('[data-brew-ic]'), label = $('[data-brew-label]');
  if (!steps.length || !('IntersectionObserver' in window)) return;
  const set = (i) => {
    steps.forEach((s, j) => s.classList.toggle('is-on', j === i));
    icons.forEach((ic, j) => ic.classList.toggle('is-on', j === i));
    const t = $('h3', steps[i])?.textContent;
    if (label && t) label.textContent = t;
  };
  set(0);
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) set(steps.indexOf(e.target));
  }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => io.observe(s));
}
