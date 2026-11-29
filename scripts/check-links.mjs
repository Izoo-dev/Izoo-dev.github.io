#!/usr/bin/env node
// Checks links in Markdown/HTML files. No dependencies.
// Relative links must resolve to files on disk. External links must answer below 400;
// 401/403/429 are reported as warnings because some sites refuse automated requests.
// Usage: node scripts/check-links.mjs [--offline] [--root <site-dir>] [--allow <url-prefix>]... <file ...>
//   --root  resolve root-absolute links (/favicon.svg) against this directory (a built site)
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const argv = process.argv.slice(2);
const offline = argv.includes('--offline');
const allow = argv.flatMap((a, i) => (a === '--allow' ? [argv[i + 1]] : []));
const siteRoot = argv.includes('--root') ? resolve(argv[argv.indexOf('--root') + 1]) : null;
const files = argv.filter((a, i) => !a.startsWith('--') && !['--allow', '--root'].includes(argv[i - 1]));
const links = new Map();
for (const f of files) {
  const src = readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const found = [
    ...[...src.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]),
    ...[...src.matchAll(/(?:href|src|srcset)="([^"]+)"/g)].map((m) => m[1]),
  ];
  for (const raw of found) {
    const url = raw.split(' ')[0];
    if (url.startsWith('#') || url.startsWith('mailto:')) continue;
    if (!links.has(url)) links.set(url, new Set());
    links.get(url).add(f);
  }
}

let errors = 0, warnings = 0;
for (const [url, from] of links) {
  const where = [...from].join(', ');
  if (/^https?:\/\//.test(url)) {
    if (offline) continue;
    if (allow.some((p) => url.startsWith(p))) { console.log(`skip  ${url} (allow-listed)`); continue; }
    try {
      let res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'cx3-link-check' } });
      if (res.status === 405 || res.status === 404) res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'cx3-link-check' } });
      if (res.status < 400) console.log(`ok    ${res.status} ${url}`);
      else if ([401, 403, 429].includes(res.status)) { warnings++; console.warn(`warn  ${res.status} ${url} (${where})`); }
      else { errors++; console.error(`FAIL  ${res.status} ${url} (${where})`); }
    } catch (e) { errors++; console.error(`FAIL  ${url}: ${e.cause?.code || e.message} (${where})`); }
  } else {
    const clean = url.split('#')[0].split('?')[0];
    const target = (f) => {
      if (clean.startsWith('/') && siteRoot) { const p = resolve(siteRoot, '.' + clean); return clean.endsWith('/') ? resolve(p, 'index.html') : p; }
      return resolve(dirname(f), clean);
    };
    const missing = clean === '' ? [] : [...from].filter((f) => !existsSync(target(f)));
    if (missing.length) { errors++; console.error(`FAIL  missing file ${url} (${missing.join(', ')})`); }
    else console.log(`ok    file ${url}`);
  }
}
console.log(`\n${links.size} links, ${errors} errors, ${warnings} warnings.`);
process.exit(errors ? 1 : 0);
