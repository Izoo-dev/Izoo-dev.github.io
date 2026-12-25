// The room that the metal of the gate scene reflects. scripts/bake-room.mjs prefiltered it, so
// nothing is computed here: the file is unpacked and handed to three as a finished cube.
import { CompressedCubeTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three';

const SIZE = 64, LEVELS = 4;   // as printed by the script

export async function room(url = '/lamp/room.bin') {
  const file = await fetch(url);
  if (!file.ok || !file.body) throw new Error(`${url}: ${file.status}`);
  const packed = new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const texels = packed.length / 6, one = DataUtils.toHalfFloat(1);

  // High bytes of red, green and blue, then their low bytes, each stored as a difference.
  const all = new Uint16Array(texels * 4);
  for (let part = 0; part < 6; part++) {
    const shift = part < 3 ? 8 : 0;
    for (let i = 0, v = 0, from = part * texels, to = part % 3; i < texels; i++, to += 4) {
      v = (v + packed[from + i]) & 255;
      all[to] |= v << shift;
    }
  }
  for (let i = 3; i < all.length; i += 4) all[i] = one;

  let at = 0;
  const faces = Array.from({ length: 6 }, () => ({
    width: SIZE, height: SIZE,
    mipmaps: Array.from({ length: LEVELS }, (_, level) => {
      const n = SIZE >> level, data = all.subarray(at, at += n * n * 4);
      return { data, width: n, height: n };
    }),
  }));
  if (at !== all.length) throw new Error('room.bin does not have the expected size, see scripts/bake-room.mjs');

  // "Compressed" is three's only kind of cube that brings its own levels; the pixels are plain RGBA.
  const cube = new CompressedCubeTexture(faces as never, RGBAFormat as never, HalfFloatType);
  cube.magFilter = LinearFilter;
  cube.minFilter = LinearMipmapLinearFilter;
  (cube as unknown as { isPMREMTexture: boolean }).isPMREMTexture = true;
  cube.needsUpdate = true;
  return cube;
}
