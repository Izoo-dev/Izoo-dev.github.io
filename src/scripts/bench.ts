// The bench behind the first and the last screen: the visitor holds the lamp, the scroll carries
// it away, and at the end the room lights come on.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Lamp, follow } from './lamp';

gsap.registerPlugin(ScrollTrigger);

const SHADE = 0.84;       // darkens the plate behind the text at the bottom
const ROOM = 0.15;        // strength of "every lamp on"

export async function bench(root: HTMLElement, calm: boolean) {
  const inner = root.querySelector<HTMLElement>('[data-bench-in]')!;
  const canvas = root.querySelector('canvas')!;
  const hero = document.querySelector<HTMLElement>('[data-hero]')!;
  const contact = document.querySelector<HTMLElement>('[data-contact]')!;
  const hint = document.querySelector<HTMLElement>('[data-hint]');
  const tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
  root.addEventListener('animationend', () => root.classList.add('is-open'), { once: true });

  // The picture is only on duty while the first or the last screen is in view.
  const near = new Set<Element>();
  const watch = new IntersectionObserver((seen) => {
    for (const s of seen) near[s.isIntersecting ? 'add' : 'delete'](s.target);
    root.classList.toggle('is-off', near.size === 0);
  }, { rootMargin: '40% 0px' });
  watch.observe(hero);
  watch.observe(contact);

  const lamp = new Lamp(canvas, tall ? '/lamp/stack' : '/lamp/row', [0.5, tall ? 0.2 : 0.3]);
  const light = lamp.light;
  const shade = tall ? 0 : SHADE;
  light.shade = shade;
  if (tall) { light.u = 0.3; light.v = 0.3; }
  if (!(await lamp.load())) return;
  new ResizeObserver(() => lamp.resize()).observe(canvas);

  const go = follow(lamp, calm ? 0.02 : 0.17);
  let held = false;
  const hold = (e: PointerEvent) => {
    if (!near.size) return;
    if (!held) { held = true; hint?.classList.add('is-done'); show?.kill(); }
    const r = canvas.getBoundingClientRect();
    go(...lamp.aim((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
  };
  addEventListener('pointermove', hold, { passive: true });
  hero.addEventListener('pointerdown', hold);

  // One pass over the name, so it is clear that the light can move.
  let show: gsap.core.Timeline | undefined;
  if (!calm) {
    const at = { u: light.u, v: light.v };
    const move = () => go(at.u, at.v);
    show = gsap.timeline({ delay: 1.1, onUpdate: move });
    if (tall) show.to(at, { u: 0.8, v: 0.62, duration: 1.7, ease: 'sine.inOut' }).to(at, { u: 0.34, v: 0.4, duration: 1.6, ease: 'sine.inOut' });
    else show.to(at, { u: 0.86, v: 0.62, duration: 1.8, ease: 'sine.inOut' }).to(at, { u: 0.4, v: 0.5, duration: 1.7, ease: 'sine.inOut' });

    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 20%', scrub: true, onUpdate: lamp.invalidate } })
      .to(light, { power: 0.1 }, 0)
      .to(inner, { yPercent: -9, scale: 1.05 }, 0);
  }

  // Lights on.
  const on = { power: 0.55, all: ROOM, warm: 1, shade: tall ? 0 : 0.7 };
  if (calm) {
    ScrollTrigger.create({ trigger: contact, start: 'top 60%', onToggle: (s) => { Object.assign(light, s.isActive ? on : { power: 1, all: 0, shade }); lamp.invalidate(); } });
    return;
  }
  const lights = gsap.timeline({ paused: true, onUpdate: lamp.invalidate })
    .set(inner, { yPercent: 0, immediateRender: false }, 0)
    .fromTo(light, { all: 0, warm: 0, power: 0.12 }, { all: ROOM * 0.28, warm: 0.2, power: 0.2, duration: 0.5, ease: 'power1.in', immediateRender: false }, 0)
    .to(light, { all: ROOM, warm: 1, power: on.power, duration: 1.9, ease: 'power2.out' }, 0.5)
    .to(light, { shade: on.shade, duration: 1.4 }, 0.5)
    .fromTo(inner, { scale: 1.07 }, { scale: 1, duration: 2.6, ease: 'power3.out', immediateRender: false }, 0);
  const lines = contact.querySelectorAll('h2 .l');
  gsap.set(lines, { opacity: 0.12 });
  lights.to(lines, { opacity: 1, duration: 1.1, stagger: 0.35, ease: 'power2.out' }, 0.25);
  ScrollTrigger.create({
    trigger: contact, start: 'top 45%',
    onEnter: () => lights.play(0),
    onLeaveBack: () => { lights.pause(0); Object.assign(light, { all: 0, warm: 1, power: 0.1, shade }); lamp.invalidate(); },
  });
}
