// Entry point: progressive enhancement over fully server-rendered HTML.
import { initSmooth } from './smooth.js';
import { initLoader } from './loader.js';
import { initHeader, initMenu } from './nav.js';
import { initTaps } from './taps.js';
import { initOutlets } from './outlets.js';
import { initBooking } from './booking.js';
import { initMotion } from './motion.js';
import { initOpenNow, initNear } from './live.js';
import { initQuiz, initBrewStory } from './finder.js';
import { initDock } from './dock.js';
import { initReveals, initCounters, initMagnetic, initCursor, initMarquee, initScrollPint } from './fx.js';

const run = (fns) => {
  for (const fn of fns) {
    try { fn(); } catch (err) { console.error(`[blr] ${fn.name} failed`, err); }
  }
};

// Behaviour first, so everything works even if a motion library fails to load.
run([initHeader, initMenu, initTaps, initOutlets, initBooking, initOpenNow, initNear, initQuiz, initBrewStory, initScrollPint, initDock]);

// Motion once the deferred vendor scripts have run (module scripts execute after them, but be safe).
const motion = () => run([initSmooth, initMotion, initReveals, initCounters, initMagnetic, initCursor, initMarquee]);
initLoader().catch(() => {});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', motion, { once: true }); else motion();
