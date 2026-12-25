// The accepted and refused marks as Lottie data: a cut-corner frame that draws itself, then the
// tick or the cross. Written by hand, 52 px, 40 frames at 60 per second.
type Pt = [number, number];

const path = (pts: Pt[], closed = false) => ({
  ty: 'sh', ks: { a: 0, k: { c: closed, v: pts, i: pts.map(() => [0, 0]), o: pts.map(() => [0, 0]) } },
});
const ease = { i: { x: [0.3], y: [1] }, o: { x: [0.5], y: [0] } };
const drawn = (from: number, to: number) => ({
  ty: 'tm', s: { a: 0, k: 0 }, o: { a: 0, k: 0 }, m: 1,
  e: { a: 1, k: [{ t: from, s: [0], ...ease }, { t: to, s: [100] }] },
});
const stroke = (color: number[], width: number) => ({ ty: 'st', c: { a: 0, k: [...color, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: width }, lc: 1, lj: 1, ml: 10 });
// A new object every time: Lottie skips a part it has already seen.
const still = () => ({ ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } });
const group = (shape: object, from: number, to: number, color: number[], width: number) => ({ ty: 'gr', it: [shape, drawn(from, to), stroke(color, width), still()] });

const frame: Pt[] = [[14, 3], [38, 3], [49, 14], [49, 38], [38, 49], [14, 49], [3, 38], [3, 14]];

function mark(color: number[], strokes: Pt[][], shake: boolean) {
  const x = shake
    ? { a: 1, k: [[16, 26], [20, 21], [24, 31], [28, 24], [33, 26]].map(([t, v]) => ({ t, s: [v, 26, 0], i: { x: 0.4, y: 1 }, o: { x: 0.6, y: 0 } })) }
    : { a: 0, k: [26, 26, 0] };
  return {
    v: '5.7.0', fr: 60, ip: 0, op: 40, w: 52, h: 52, nm: 'mark', ddd: 0, assets: [],
    layers: [{
      ddd: 0, ind: 1, ty: 4, nm: 'm', sr: 1, ip: 0, op: 40, st: 0, bm: 0, ao: 0,
      ks: { o: { a: 0, k: 100 }, r: { a: 0, k: 0 }, p: x, a: { a: 0, k: [26, 26, 0] }, s: { a: 0, k: [100, 100, 100] } },
      shapes: [group(path(frame, true), 0, 18, color, 2.5), ...strokes.map((s, i) => group(path(s), 12 + i * 6, 26 + i * 6, color, 4))],
    }],
  };
}

export const accepted = () => mark([0.435, 0.69, 1], [[[15, 27], [23, 35], [38, 18]]], false);
export const refused = () => mark([1, 0.56, 0.44], [[[17, 17], [35, 35]], [[35, 17], [17, 35]]], true);
