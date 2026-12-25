// The plates: the lamp stands over the plate you point at, tap or tab to.
import { Lamp, follow } from './lamp';

export async function tools(root: HTMLElement) {
  const table = root.querySelector<HTMLElement>('[data-table]')!;
  const canvas = table.querySelector('canvas')!;
  const buttons = [...table.querySelectorAll<HTMLButtonElement>('[data-tool]')];
  const about = [...root.querySelectorAll<HTMLElement>('[data-about]')];
  const tall = matchMedia('(max-width: 760px)').matches;
  const lamp = new Lamp(canvas, tall ? '/lamp/plates2' : '/lamp/plates5', [0.5, 0.5]);
  const first = lamp.light;
  first.u = tall ? 0.2 : 0.14;
  first.v = tall ? 0.1 : 0.3;
  let move: ReturnType<typeof follow> | undefined;

  const pick = (b: HTMLButtonElement) => {
    if (b.getAttribute('aria-pressed') !== 'true') {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      about.forEach((p) => { p.hidden = p.dataset.about !== b.dataset.tool; });
    }
  };
  const over = (b: HTMLElement) => {
    // The lamp hangs a little above and beside the plate, so the raised mark throws a shadow.
    const r = b.getBoundingClientRect(), t = table.getBoundingClientRect();
    move?.(...lamp.aim((r.left + r.width * 0.28 - t.left) / t.width, (r.top + r.height * 0.16 - t.top) / t.height));
  };
  buttons.forEach((b) => {
    b.addEventListener('click', () => { pick(b); over(b); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { pick(b); over(b); } });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(b); });
  });
  table.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = table.getBoundingClientRect();
    move?.(...lamp.aim((e.clientX - t.left) / t.width, (e.clientY - t.top) / t.height - 0.05));
  });
  if (!(await lamp.load())) return;
  move = follow(lamp, 0.14);
  const chosen = buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
  if (chosen && chosen !== buttons[0]) over(chosen);   // picked while the pictures were loading
  new ResizeObserver(() => lamp.resize()).observe(canvas);
}
