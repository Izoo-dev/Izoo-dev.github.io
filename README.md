<p align="center">
  <img src="./public/og.png" alt="IZOO developer portfolio" width="100%">
</p>

# izoo-dev.github.io

Source of the personal developer portfolio of **IZOO** (CX3 Development), served at <https://izoo-dev.github.io>.

## Stack

- [Astro](https://astro.build) static site, zero client framework; three small scripts (navigation, shell readout, reveal on scroll).
- Self-hosted fonts: Archivo and JetBrains Mono (SIL Open Font License 1.1).
- Icons: original CX3 line icons and [Simple Icons](https://simpleicons.org) brand marks (CC0-1.0).
- No analytics, no cookies, no third-party requests. A strict Content Security Policy allows same-origin resources only.

## Develop

```bash
npm ci
npm run dev          # http://localhost:4321
npm run build        # static output in dist/
npm test             # Playwright end-to-end + axe accessibility checks
```

`npm run data` refreshes `src/data/github.json` from GitHub's API. It reads **public data only**: private repositories and private contributions are excluded in code, and only aggregate numbers are stored.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: dependency audit, public-data refresh, SVG validation, build, link check, Playwright tests, then deployment to GitHub Pages and a smoke test of the live site. A weekly run keeps the activity section current.

## Projects section

The projects section and its navigation link only appear when `projects` in `src/data/site.ts` contains an approved entry.

## Content

All text, artwork and the CX3 identity are original work by IZOO. No license is granted for reuse of the design, artwork or copy.
