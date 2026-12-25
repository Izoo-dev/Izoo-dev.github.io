// Work list: one row open at a time. Motion springs the height, anime.js draws the row's icon.
import { animate } from 'motion';
import { animate as draw, svg, stagger } from 'animejs';

export function work(root: HTMLElement, calm: boolean) {
  const rows = [...root.querySelectorAll<HTMLElement>('[data-row]')];
  const set = (row: HTMLElement, open: boolean) => {
    const button = row.querySelector('button')!, panel = row.querySelector<HTMLElement>('.panel')!;
    if (row.classList.contains('is-open') === open) return;
    const from = panel.getBoundingClientRect().height;
    row.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    panel.style.visibility = 'visible';
    const to = open ? panel.firstElementChild!.getBoundingClientRect().height : 0;
    const done = () => { panel.style.height = open ? 'auto' : ''; panel.style.visibility = ''; };
    if (calm) return done();
    animate(panel, { height: [`${from}px`, `${to}px`] }, { type: 'spring', visualDuration: 0.42, bounce: 0 }).then(() => {
      if (row.classList.contains('is-open') === open) done();
    });
    if (open) drawIcon(row);
  };
  const drawIcon = (row: HTMLElement) => {
    const line = svg.createDrawable(row.querySelectorAll<SVGPathElement>('.pic path'));
    draw(line, { draw: ['0 0', '0 1'], duration: 1100, delay: stagger(80, { start: 120 }), ease: 'inOut(3)' });
  };
  rows.forEach((row) => row.querySelector('button')!.addEventListener('click', () => {
    const open = !row.classList.contains('is-open');
    rows.forEach((r) => set(r, r === row && open));
  }));
  if (!calm) {
    const io = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return;
      io.disconnect();
      drawIcon(rows[0]);
    }, { threshold: 0.6 });
    io.observe(rows[0]);
  }
}

/** Buttons lean a few pixels towards a mouse and settle back with a spring. */
export function magnets(list: Iterable<HTMLElement>) {
  for (const el of list) {
    const go = (x: number, y: number) => animate(el, { x, y }, { type: 'spring', stiffness: 260, damping: 22 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      go(((e.clientX - r.left) / r.width - 0.5) * 14, ((e.clientY - r.top) / r.height - 0.5) * 9);
    });
    el.addEventListener('pointerleave', () => go(0, 0));
  }
}
