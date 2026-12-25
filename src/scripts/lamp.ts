// The lamp: mixes path-traced pictures of one scene, each lit from another place, so the light
// can stand anywhere. Raw WebGL2, one quad. It draws only when the light has moved.
import { slices } from './pause';

type Meta = {
  cols: number; rows: number; w: number; h: number; sw: number; sh: number;
  knee: number; fillGain: number; toGrid: number[];
};
export type Light = { u: number; v: number; power: number; all: number; shade: number; warm: number };

const VERT = `#version 300 es
out vec2 p;
void main(){ vec2 q = vec2((gl_VertexID<<1)&2, gl_VertexID&2); p = vec2(q.x, 1.-q.y); gl_Position = vec4(q*2.-1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 p; out vec4 o;
uniform sampler2D base; uniform sampler2DArray share;
uniform vec4 fit; uniform ivec4 idx; uniform vec4 w;
uniform float all, power, knee, fillGain, fillLayer, shade, warm; uniform vec2 px;
float hash(vec2 q){ vec3 a = fract(vec3(q.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float part(vec2 uv, int i){ float s = texture(share, vec3(uv, float(i))).r; return s*s; }
void main(){
  vec2 uv = p*fit.xy + fit.zw;
  vec3 e = pow(texture(base, uv).rgb, vec3(2.2));
  vec3 lit = knee*e/(1.-min(e, vec3(.992)));
  float s = w.x*part(uv, idx.x) + w.y*part(uv, idx.y) + w.z*part(uv, idx.z) + w.w*part(uv, idx.w);
  vec3 bulb = mix(vec3(1., .62, .30), vec3(1., .85, .66), warm);
  vec3 c = lit*(s*power*bulb + all*vec3(1., .93, .84) + part(uv, int(fillLayer))/fillGain*vec3(.9, .96, 1.));
  c *= 1. - shade*smoothstep(.50, .74, p.y);
  c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  c = mix(12.92*c, 1.055*pow(max(c, vec3(0.)), vec3(1./2.4))-.055, step(vec3(.0031308), c));
  o = vec4(c + (hash(gl_FragCoord.xy)-.5)*.014, 1.);
}`;

export class Lamp {
  readonly light: Light = { u: 0.34, v: 0.42, power: 1, all: 0, shade: 0, warm: 1 };
  ready = false;
  private gl: WebGL2RenderingContext | null;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private meta!: Meta;
  private frame = 0;
  private size = [0, 0];
  private view = { sx: 1, sy: 1, ox: 0, oy: 0 };
  private lost = false;

  /** focus: the part of the picture that stays in view when the frame is cropped. */
  constructor(private canvas: HTMLCanvasElement, private url: string, private focus: [number, number], private maxRatio = 1.5) {
    this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; canvas.classList.remove('is-ready'); });
  }

  async load(): Promise<boolean> {
    const gl = this.gl;
    if (!gl) return false;
    // The driver builds the program while the pictures travel.
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);

    this.meta = await (await fetch(`${this.url}/set.json`)).json();
    const m = this.meta;
    const picture = async (name: string) =>
      createImageBitmap(await (await fetch(`${this.url}/${name}`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const count = m.cols * m.rows;
    const names = [...Array(count).keys()].map((i) => `r${String(i).padStart(2, '0')}.webp`).concat('fill.webp');
    const [base, ...shares] = await Promise.all([picture('base.avif'), ...names.map(picture)]);
    while (parallel && !this.lost && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) await new Promise((go) => setTimeout(go, 8));
    if (this.lost) return false;
    const turn = slices();
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    for (const n of ['base', 'share', 'fit', 'idx', 'w', 'all', 'power', 'knee', 'fillGain', 'fillLayer', 'shade', 'warm']) this.loc[n] = gl.getUniformLocation(prog, n);
    gl.bindVertexArray(gl.createVertexArray());

    const setup = (target: number) => {
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    setup(gl.TEXTURE_2D);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, base);
    base.close();
    await turn();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    setup(gl.TEXTURE_2D_ARRAY);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, m.sw, m.sh, count + 1);
    for (const [i, img] of shares.entries()) {
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, m.sw, m.sh, 1, gl.RED, gl.UNSIGNED_BYTE, img);
      img.close();
      await turn();
    }
    if (this.lost) return false;
    gl.uniform1i(this.loc.base, 0);
    gl.uniform1i(this.loc.share, 1);
    gl.uniform1f(this.loc.knee, m.knee);
    gl.uniform1f(this.loc.fillGain, m.fillGain);
    gl.uniform1f(this.loc.fillLayer, count);
    this.ready = true;
    this.resize();
    this.draw();
    this.canvas.classList.add('is-ready');
    return true;
  }

  resize() {
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    if (!cw || !ch || !this.meta) return;
    const ratio = Math.min(devicePixelRatio || 1, this.maxRatio);
    this.size = [Math.round(cw * ratio), Math.round(ch * ratio)];
    this.canvas.width = this.size[0];
    this.canvas.height = this.size[1];
    // object-fit: cover, around the focus point
    const frame = cw / ch, pic = this.meta.w / this.meta.h;
    const sx = Math.min(1, frame / pic), sy = Math.min(1, pic / frame);
    this.view = { sx, sy, ox: (1 - sx) * this.focus[0], oy: (1 - sy) * this.focus[1] };
    this.invalidate();
  }

  /** Point on the canvas (0..1) to a lamp position over the plate. */
  aim(x: number, y: number): [number, number] {
    const h = this.meta?.toGrid;
    if (!h) return [this.light.u, this.light.v];
    const px = x * this.view.sx + this.view.ox, py = y * this.view.sy + this.view.oy;
    const d = h[6] * px + h[7] * py + h[8];
    const c = (n: number) => Math.min(1, Math.max(0, n));
    return [c((h[0] * px + h[1] * py + h[2]) / d), c((h[3] * px + h[4] * py + h[5]) / d)];
  }

  invalidate = () => {
    if (!this.frame && this.ready) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); });
  };

  private draw() {
    const gl = this.gl;
    if (!gl || this.lost || !this.size[0]) return;
    const { cols, rows } = this.meta, l = this.light;
    const x = Math.min(1, Math.max(0, l.u)) * (cols - 1), y = Math.min(1, Math.max(0, l.v)) * (rows - 1);
    const i = Math.min(Math.floor(x), cols - 2), j = Math.min(Math.floor(y), rows - 2);
    const fx = x - i, fy = y - j, a = j * cols + i;
    gl.viewport(0, 0, this.size[0], this.size[1]);
    gl.uniform4f(this.loc.fit, this.view.sx, this.view.sy, this.view.ox, this.view.oy);
    gl.uniform4i(this.loc.idx, a, a + 1, a + cols, a + cols + 1);
    gl.uniform4f(this.loc.w, (1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy);
    gl.uniform1f(this.loc.power, l.power);
    gl.uniform1f(this.loc.all, l.all);
    gl.uniform1f(this.loc.shade, l.shade);
    gl.uniform1f(this.loc.warm, l.warm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.ready = false;
  }
}

/** A lamp hanging on a hand: follows a goal, a little late, and stops the loop when it arrives. */
export function follow(lamp: Lamp, lag = 0.16) {
  let gu = lamp.light.u, gv = lamp.light.v, raf = 0, last = 0;
  const step = (t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    const k = 1 - Math.exp(-dt / lag);
    lamp.light.u += (gu - lamp.light.u) * k;
    lamp.light.v += (gv - lamp.light.v) * k;
    lamp.invalidate();
    raf = Math.abs(gu - lamp.light.u) + Math.abs(gv - lamp.light.v) > 0.0008 ? requestAnimationFrame(step) : 0;
  };
  return (u: number, v: number) => {
    gu = u; gv = v;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  };
}
