// The request gate: the rules of the sample server code, a real control desk, and a scene with
// weight. Without WebGL the rules, the counters and the answers still work.
import lottie, { type AnimationItem } from 'lottie-web/build/player/lottie_light';
import { content, type Lang } from '../data/content';
import { accepted, refused } from './verdict-marks';
import type { Scene } from './gate-scene';

const MAX_AMOUNT = 5, MAX_DISTANCE = 3;
const RATE = { requests: 3, window: 1000 };   // milliseconds
const AMOUNT = { low: -5, high: 20 };

export type Verdict = { ok: boolean; say: string };

export function gate(root: HTMLElement, calm: boolean) {
  const t = content[root.dataset.lang as Lang].gate;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const amountOut = $('[data-amount]'), slider = $<HTMLInputElement>('[data-distance]'), metres = $('[data-metres]');
  const verdict = $('[data-verdict]'), say = $('[data-say]'), stamp = $('[data-stamp]');
  const counters = { yes: $('[data-yes]'), no: $('[data-no]') };
  let amount = 1, yes = 0, no = 0, scene: Scene | undefined, drawn: AnimationItem | undefined;
  let recent: number[] = [];
  let early: Verdict[] | undefined = [];   // sent while the scene was still loading

  /** Same order as the Lua above: too fast, then the amount, then the distance. */
  const judge = (): Verdict => {
    const now = performance.now(), far = Number(slider.value);
    recent = recent.filter((at) => now - at < RATE.window);
    const fast = recent.length >= RATE.requests;
    recent.push(now);
    if (fast) return { ok: false, say: t.badRate };
    if (amount < 1) return { ok: false, say: t.badNegative(amount) };
    if (amount > MAX_AMOUNT) return { ok: false, say: t.badAmount(amount) };
    if (far > MAX_DISTANCE) return { ok: false, say: t.badDistance(slider.value) };
    return { ok: true, say: t.ok(amount) };
  };

  const show = (v: Verdict) => {
    const state = v.ok ? 'ok' : 'no';
    const same = verdict.dataset.state === state && say.textContent === v.say;
    verdict.dataset.state = state;
    say.textContent = v.say;
    if (same && drawn) return;
    drawn?.destroy();
    drawn = lottie.loadAnimation({ container: stamp, renderer: 'svg', loop: false, autoplay: !calm, animationData: v.ok ? accepted() : refused() });
    if (calm) drawn.goToAndStop(39, true);
  };
  const count = (ok: boolean) => {
    if (ok) counters.yes.textContent = String(++yes);
    else counters.no.textContent = String(++no);
  };

  const send = (times: number) => {
    for (let i = 0; i < times; i++) {
      const v = judge();
      if (scene) scene.launch(v);
      else if (early) early.push(v);
      else { show(v); count(v.ok); }
    }
  };

  const set = (n: number) => { amount = Math.min(AMOUNT.high, Math.max(AMOUNT.low, n)); amountOut.textContent = String(amount); };
  const hold = (button: HTMLElement, by: number) => {
    let wait = 0, every = 0;
    const stop = () => { clearTimeout(wait); clearInterval(every); };
    button.addEventListener('click', () => set(amount + by));
    button.addEventListener('pointerdown', () => { stop(); wait = window.setTimeout(() => { every = window.setInterval(() => set(amount + by), 80); }, 420); });
    for (const end of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(end, stop);
  };
  hold($('[data-less]'), -1);
  hold($('[data-more]'), 1);
  slider.addEventListener('input', () => { metres.textContent = slider.value; });
  $('[data-send]').addEventListener('click', () => send(1));
  $('[data-spam]').addEventListener('click', () => send(12));

  const box = $('[data-scene]');
  const ready = (s?: Scene) => {
    const held = early ?? [];
    early = undefined;
    scene = s;
    box.classList.toggle('is-flat', !s);
    for (const v of held) { if (s) s.launch(v); else { show(v); count(v.ok); } }
  };
  import('./gate-scene')
    .then((m) => m.create(box, box.querySelector('canvas')!, calm, { arrive: show, land: count }))
    .then(ready)
    .catch((e) => { console.warn('The 3D scene is not available, the rules still work.', e); ready(); });
}
