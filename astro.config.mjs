import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Rapier's "compat" package carries its WebAssembly as a 3 MB string inside the script. This
// points it at the same file shipped next to that script, so it streams and compresses better.
const rapierFile = {
  name: 'rapier-wasm-file',
  enforce: 'pre',
  transform(code, id) {
    if (!/rapier2d-compat[\\/]dist[\\/]rapier\.mjs/.test(id)) return undefined;
    const inline = /[\w$]+\.toByteArray\("AGFzb[^"]+"\)\.buffer/;
    if (!inline.test(code)) throw new Error('rapier2d-compat changed how it stores its WebAssembly, see astro.config.mjs');
    return { code: `import wasmFile from './rapier_wasm2d_bg.wasm?url';\n${code.replace(inline, 'fetch(wasmFile)')}`, map: null };
  },
};

// GitHub Pages user site: https://<user>.github.io, so no `base` is needed.
export default defineConfig({
  site: 'https://izoo-dev.github.io',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  // Never inline scripts: the page CSP allows only same-origin script files (script-src 'self').
  vite: { build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 }, plugins: [rapierFile] },
});
