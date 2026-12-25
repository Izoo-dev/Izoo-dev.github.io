// Heavy set-up is cut into steps, and each step waits for a good moment.
const REST = 140;        // ms without scrolling that count as a pause
const CLOSE = 0.5;       // screens away from the element: from here on there is no more waiting
const SLICE = 6;         // ms of work before the browser gets a turn
const SLOW = 3;          // pixels a frame

let scrolled = -1e4, y = 0;
addEventListener('scroll', () => {
  // The soft end of a glide moves less than this and hides a short stop well.
  if (Math.abs(scrollY - y) > SLOW) scrolled = performance.now();
  y = scrollY;
}, { passive: true });

const later = (ms = 0) => new Promise<void>((go) => setTimeout(go, ms));

/** Waits until the page stands still, or until the element is nearly on screen. */
export async function pause(el: Element) {
  await later();
  for (;;) {
    const r = el.getBoundingClientRect();
    const away = Math.max(r.top - innerHeight, -r.bottom);
    if (away < innerHeight * CLOSE || performance.now() - scrolled > REST) return;
    await later(60);
  }
}

/** For loops: gives the browser a turn whenever a slice of work is used up. */
export function slices() {
  let from = performance.now();
  return async () => {
    if (performance.now() - from < SLICE) return;
    await later();
    from = performance.now();
  };
}
