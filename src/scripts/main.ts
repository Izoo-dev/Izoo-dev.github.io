// Entry point. Only what the first screen needs is loaded here; each section brings its own
// libraries when it comes near.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { bench } from './bench';
import { titles } from './titles';
import { trace } from './trace';

(window as unknown as { __izoo: boolean }).__izoo = true;
document.documentElement.classList.add('js');
gsap.registerPlugin(ScrollTrigger);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | undefined;
if (!calm && mouse) {
  lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.lagSmoothing(0);
  // Lenis only gets frames while something scrolls, so a page that is being read costs nothing.
  let quiet = 0, awake = false;
  const run = (time: number) => {
    lenis!.raf(time * 1000);
    quiet = lenis!.isScrolling ? 0 : quiet + 1;
    if (quiet > 40) { gsap.ticker.remove(run); awake = false; }
  };
  const wake = () => {
    quiet = 0;
    if (awake) return;
    awake = true;
    lenis!.time = gsap.ticker.time * 1000;
    gsap.ticker.add(run);
  };
  wake();
  for (const type of ['wheel', 'keydown', 'pointerdown', 'scroll']) addEventListener(type, wake, { passive: true, capture: true });
  // Near targets glide, far ones jump: nobody should have to watch the whole page go by.
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const goal = link && document.getElementById(link.hash.slice(1));
    if (!goal || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const far = Math.abs(goal.getBoundingClientRect().top) > innerHeight * 2.5;
    if (far) return;
    e.preventDefault();
    history.pushState(null, '', link.hash);
    wake();
    lenis!.scrollTo(goal, { duration: 1.2, onComplete: () => { goal.tabIndex = -1; goal.focus({ preventScroll: true }); } });
  });
}

/** Runs once, a little before the element is on screen. */
function near(selector: string, load: (el: HTMLElement) => unknown, margin = '900px') {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  const io = new IntersectionObserver((seen) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    io.disconnect();
    load(el);
  }, { rootMargin: `${margin} 0px` });
  io.observe(el);
}

const benchEl = document.querySelector<HTMLElement>('[data-bench]');
if (benchEl) bench(benchEl, calm);

const traceEl = document.querySelector<HTMLElement>('[data-trace]');
document.fonts.ready.then(() => {
  if (traceEl) trace(traceEl, calm, lenis);
  titles(calm);
  ScrollTrigger.refresh();
});

// Its scene is built step by step in the pauses while the story above is read: early, but never
// while the page opens, so the first scroll starts it.
let opened = false;
const openGate = async (el: HTMLElement) => {
  if (opened) return;
  opened = true;
  (await import('./gate')).gate(el, calm);
};
near('[data-gate]', openGate, '600px');
addEventListener('scroll', () => near('[data-gate]', openGate, '4200px'), { passive: true, once: true });
near('[data-work]', async (el) => {
  const m = await import('./work');
  m.work(el, calm);
  if (!calm && mouse) m.magnets(document.querySelectorAll<HTMLElement>('[data-magnet]'));
}, '1800px');
near('[data-tools]', async (el) => (await import('./tools')).tools(el));
