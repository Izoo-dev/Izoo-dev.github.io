// Bakes the room that the metal of the gate scene reflects, so no visitor has to compute it.
//   node scripts/bake-room.mjs        writes public/lamp/room.bin, read by src/scripts/room.ts
// Run it again after a change to the panels below or an update of three (it holds three's own
// prefiltered cube: one level for each roughness).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const three = path.join(site, 'node_modules/three/build');
const SIZE = Number(process.argv[2] ?? 64), OUT = process.argv[3] ?? path.join(site, 'public/lamp/room.bin');

const server = http.createServer((req, res) => {
  const name = path.basename(req.url ?? '');
  const js = /^three\.[\w.]+\.js$/.test(name);
  res.setHeader('content-type', js ? 'text/javascript' : 'text/html');
  res.end(js ? fs.readFileSync(path.join(three, name)) : '<!doctype html><title>bake</title>');
}).listen(0);
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${server.address().port}/`);
  const baked = await page.evaluate(async (size) => {
    const THREE = await import('/three.module.js');
    // A tungsten strip, a pale window far away, darkness.
    const room = new THREE.Scene();
    const panel = (w, h, color, power, p) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    room.background = new THREE.Color(0x060505);
    panel(9, 2.2, 0xffe2c0, 15, [-5, 8, 5]);
    panel(3, 9, 0xb9cbe0, 1.8, [11, 2, 4]);
    panel(7, 3.4, 0xffeedd, 2.2, [-3, 7, 12]);      // seen by the faces that look at the camera
    panel(16, 5, 0x9a8f84, 0.4, [0, -9, 6]);

    const renderer = new THREE.WebGLRenderer();
    const generator = new THREE.PMREMGenerator(renderer);
    generator._setSize = () => { generator._cubeSize = size; };   // three itself never goes under 256
    const target = generator.fromScene(room, 0.03);
    const levels = target.texture.mipmaps.length;

    // Read level by level. The renderer mirrors x for every cube that it did not draw itself, so the
    // cube is stored mirrored: faces +x and -x change places and every row runs backwards.
    const gl = renderer.getContext(), frame = gl.createFramebuffer(), out = [];
    const cube = renderer.properties.get(target.texture).__webglTexture;
    while (gl.getError());
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    for (const face of [1, 0, 2, 3, 4, 5]) {
      for (let level = 0; level < levels; level++) {
        const n = size >> level, half = new Uint16Array(n * n * 4);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, cube, level);
        gl.readPixels(0, 0, n, n, gl.RGBA, gl.HALF_FLOAT, half);
        const error = gl.getError();
        if (error) throw new Error(`reading face ${face}, level ${level} failed: ${error}`);
        for (let y = 0; y < n; y++) for (let x = n - 1; x >= 0; x--) out.push(half[(y * n + x) * 4], half[(y * n + x) * 4 + 1], half[(y * n + x) * 4 + 2]);
      }
    }
    return { levels, out };
  }, SIZE);
  if (!baked.out.some((v) => v > 0x3c00)) throw new Error('the baked room is dark');

  // Half floats of one colour lie next to each other, first all high bytes, then all low ones, each
  // as the difference to the one before: this is what gzip packs well.
  const texels = baked.out.length / 3, bytes = Buffer.alloc(baked.out.length * 2);
  for (const shift of [8, 0]) for (let c = 0; c < 3; c++) {
    const from = ((shift ? 0 : 3) + c) * texels;
    for (let i = 0, before = 0; i < texels; i++) {
      const v = (baked.out[i * 3 + c] >> shift) & 255;
      bytes[from + i] = v - before;
      before = v;
    }
  }
  const packed = gzipSync(bytes, { level: 9 });
  fs.writeFileSync(OUT, packed);
  console.log(`${OUT}: 6 faces of ${SIZE} px, ${baked.levels} levels, ${bytes.length} bytes, ${packed.length} packed`);
} finally {
  await browser.close();
  server.close();
}
