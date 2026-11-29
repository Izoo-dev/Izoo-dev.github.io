import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// GitHub Pages user site: https://<user>.github.io, so no `base` is needed.
export default defineConfig({
  site: 'https://izoo-dev.github.io',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  // Never inline scripts: the page CSP allows only same-origin script files (script-src 'self').
  vite: { build: { assetsInlineLimit: 0 } },
});
