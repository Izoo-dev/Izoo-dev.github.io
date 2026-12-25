<p align="center">
  <img src="./public/og.png" alt="IZOO developer portfolio" width="100%">
</p>

# izoo-dev.github.io

Source of the personal developer portfolio of **IZOO** (CX3 Development), served at <https://izoo-dev.github.io>.

## The idea

Players never see the server side. The visitor holds the only lamp and finds the work in the dark; at the end the lights come on. The direction is written down in `docs/design/dna.json`.

## Stack

- [Astro](https://astro.build) static site in English (`/`) and Arabic (`/ar/`), no client framework.
- The name and the tool plates are path-traced in Blender once per lamp position. A small WebGL2 shader mixes those pictures, so the light can stand anywhere. Without WebGL2 a still picture stays.
- GSAP (ScrollTrigger, SplitText, DrawSVG, MotionPath) and Lenis for the scrolled story, Three.js and Rapier for the request gate, Motion and anime.js for the work list, Lottie for the verdict marks. Everything below the first screen loads when it comes near.
- Self-hosted fonts: Barlow, Barlow Semi Condensed, Noto Kufi Arabic and JetBrains Mono (SIL Open Font License 1.1).
- Icons: original CX3 line icons and [Simple Icons](https://simpleicons.org) brand marks (CC0-1.0).
- No analytics, no cookies, no third-party requests. A strict Content Security Policy allows same-origin resources only.
- `prefers-reduced-motion` gets the same content without the film.

## Develop

```bash
npm ci
npm run dev          # http://localhost:4321
npm run build        # static output in dist/
npm test             # Playwright end-to-end + axe accessibility checks
```

`node scripts/bake-room.mjs` writes `public/lamp/room.bin`, the prefiltered room that the metal of the request gate reflects. Run it again after an update of three or a change to the panels in that script.

`npm run data` refreshes `src/data/github.json` from GitHub's API. It reads **public data only**: private repositories and private contributions are excluded in code, and only aggregate numbers are stored.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: dependency audit, public-data refresh, SVG validation, build, link check, Playwright tests, then deployment to GitHub Pages and a smoke test of the live site. A weekly run keeps the activity section current.

## Projects section

The projects section and its navigation link only appear when `projects` in `src/data/content.ts` contains an approved entry.

## Content

All text, renders, artwork and the CX3 identity are original work by IZOO. No license is granted for reuse of the design, artwork or copy.
