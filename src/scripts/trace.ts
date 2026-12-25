// The request on its way: one wire across five stations. On a wide screen the scroll drives it
// sideways; on a phone the same wire runs down the page.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

const WIDE = '(min-width: 1000px) and (min-height: 640px)';
const CORNER = 20;

export function trace(root: HTMLElement, calm: boolean, lenis?: Lenis) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const track = root.querySelector<HTMLElement>('[data-track]')!;
  const svg = root.querySelector<SVGSVGElement>('[data-wire]')!;
  const dead = svg.querySelector<SVGPathElement>('.dead')!, live = svg.querySelector<SVGPathElement>('.live')!;
  const pulse = svg.querySelector<SVGGElement>('[data-pulse]')!, halo = pulse.querySelector('circle')!;
  const floorEl = root.querySelector<HTMLElement>('[data-floor]')!;
  const key = root.querySelector<HTMLButtonElement>('[data-key]')!;
  const stations = [...root.querySelectorAll<HTMLElement>('.station:not(.intro)')];
  const rtl = document.documentElement.dir === 'rtl', dir = rtl ? -1 : 1;
  let film: ScrollTrigger | undefined;

  const wide = () => {
    root.classList.add('is-wide');
    const heads = stations.map((s) => s.querySelector('h3')!);
    heads.forEach((h) => h.classList.add('lit-line'));

    const box = track.getBoundingClientRect(), vw = stage.clientWidth;
    const rel = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, w: r.width, h: r.height };
    };
    const near = (r: { l: number; r: number }) => (rtl ? r.r : r.l);   // the edge the light meets first
  
    // Down from the key, along the floor of the first screen, then past every plate.
    const k = rel(key), foot = rel(root.querySelector('.intro-foot')!), kx = (k.l + k.r) / 2;
    const floor = Math.min(foot.b + 34, box.height - 24);
    const pts: [number, number][] = [[kx, k.b], [kx, floor - CORNER], [kx + dir * CORNER, floor]];
    const boxes = stations.map(rel), plates = stations.map((s) => rel(s.querySelector('[data-plate]')!));
    const level = stations.map((s, i) => (s.classList.contains('high') ? plates[i].b + 24 : plates[i].t - 24));
    let y = floor;
    stations.forEach((_, i) => {
      const end = near(boxes[i]) - dir * 22;            // the slope is over before the next plate begins
      pts.push([end - dir * Math.abs(level[i] - y), y], [end, level[i]]);
      y = level[i];
    });
    const W = box.width;
    pts.push([rtl ? vw * 0.3 : W - vw * 0.3, y]);
    const d = 'M' + pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L');
    dead.setAttribute('d', d);
    live.setAttribute('d', d);

    const codes = stations.map((s) => rel(s.querySelector('code')!)), titles = heads.map(rel);
    const plateEls = stations.map((s) => s.querySelector<HTMLElement>('[data-plate]')!), codeEls = stations.map((s) => s.querySelector<HTMLElement>('code')!);
    let at = -1;
    heads.forEach((h) => h.style.setProperty('--lit', '0'));
    const shine = () => {
      const x = Number(gsap.getProperty(pulse, 'x')), py = Number(gsap.getProperty(pulse, 'y')), shift = Number(gsap.getProperty(track, 'x'));
      floorEl.style.setProperty('--gx', `${(x + shift + (rtl ? vw - W : 0)).toFixed(0)}px`);
      floorEl.style.setProperty('--gy', `${py.toFixed(0)}px`);
      floorEl.style.setProperty('--bx', `${shift.toFixed(0)}px`);
      plates.forEach((p, i) => {
        if (x < p.l - 1100 || x > p.r + 1100) return;
        plateEls[i].style.setProperty('--px', `${(x - p.l).toFixed(0)}px`);
        plateEls[i].style.setProperty('--py', `${(py - p.t).toFixed(0)}px`);
        codeEls[i].style.setProperty('--lx', `${(x - codes[i].l).toFixed(0)}px`);
        codeEls[i].style.setProperty('--ly', `${(py - codes[i].t).toFixed(0)}px`);
        const t = titles[i];
        heads[i].style.setProperty('--lit', gsap.utils.clamp(0, 1, (dir * (x - near(t)) + 60) / Math.max(200, t.w * 0.8)).toFixed(3));
      });
      const now = plates.reduce((n, p, i) => (dir * (x - near(p)) > 0 ? i : n), -1);
      if (now > at) gsap.fromTo(halo, { attr: { r: 96 } }, { attr: { r: 46 }, duration: 0.7, ease: 'power3.out', overwrite: true });
      at = now;
    };

    // The stage is sticky, so the section only has to be as tall as the way is long.
    const dist = W - vw;
    root.style.height = `${Math.round(stage.clientHeight + dist * 0.92)}px`;
    const tl = gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: true, refreshPriority: 1, onUpdate: shine, onRefresh: shine },
    });
    tl.to(track, { x: -dir * dist }, 0)
      .fromTo(live, { drawSVG: '0%' }, { drawSVG: '100%' }, 0)
      .to(pulse, { motionPath: { path: d } }, 0);
    film = tl.scrollTrigger;
    shine();
    return () => {
      film = undefined;
      root.classList.remove('is-wide');
      root.style.height = '';
      heads.forEach((h) => { h.classList.remove('lit-line'); h.style.removeProperty('--lit'); });
    };
  };

  if (!calm) {
    const mm = gsap.matchMedia();
    let undo: (() => void) | undefined, ctx: gsap.Context | undefined, width = 0, height = 0;
    const drop = () => { ctx?.revert(); undo?.(); ctx = undo = undefined; };
    const make = () => { drop(); width = innerWidth; height = innerHeight; ctx = gsap.context(() => { undo = wide(); }); ScrollTrigger.sort(); ScrollTrigger.refresh(); };
    mm.add(WIDE, () => {
      make();
      let wait = 0;
      const again = () => { clearTimeout(wait); wait = window.setTimeout(() => { if (innerWidth !== width || innerHeight !== height) make(); }, 220); };
      addEventListener('resize', again);
      return () => { removeEventListener('resize', again); clearTimeout(wait); drop(); };
    });
    mm.add(`not all and ${WIDE}`, () => {
      gsap.fromTo(track, { '--run': 0 }, { '--run': 1, ease: 'none', scrollTrigger: { trigger: track, start: 'top 55%', end: 'bottom 60%', scrub: true } });
    });
  }

  const press = () => {
    key.classList.add('is-down');
    setTimeout(() => key.classList.remove('is-down'), 160);
    if (film && lenis) {
      const left = (film.end - scrollY) / (film.end - film.start);
      if (left > 0.02) lenis.scrollTo(film.end, { duration: Math.max(2, 17 * Math.min(1, left)), easing: (t) => t });
    } else stations[0].scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  key.addEventListener('click', press);
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest('input,textarea,[contenteditable]')) return;
    const r = key.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0 && r.right > 0 && r.left < innerWidth) press();
  });
}
