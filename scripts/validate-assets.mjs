#!/usr/bin/env node
// Validates SVG assets for GitHub/browser safety and accessibility. No dependencies.
// Usage: node scripts/validate-assets.mjs [dir ...]   (default: assets)
// Fails on: scripts, event handlers, foreignObject, external references, missing viewBox,
// missing accessible name, unbalanced tags, files over 512 KB, missing reduced-motion guard
// for animated files.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dirs = process.argv.slice(2).length ? process.argv.slice(2) : ['assets'];
const MAX = 512 * 1024;
const files = [];
const walk = (d) => {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.svg')) files.push(p);
  }
};
dirs.forEach(walk);

function balanced(src) {
  const body = src.replace(/<!--[\s\S]*?-->/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<\?[\s\S]*?\?>/g, '');
  const stack = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, close, tag, , self] = m;
    if (self) continue;
    if (close) { if (stack.pop() !== tag) return false; } else stack.push(tag);
  }
  return stack.length === 0;
}

let failed = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const errors = [];
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(src)) errors.push('does not start with <svg>');
  if (/<script/i.test(src)) errors.push('contains <script>');
  if (/\son[a-z]+\s*=/i.test(src)) errors.push('contains an event handler attribute');
  if (/<foreignObject/i.test(src)) errors.push('contains <foreignObject>');
  if (/(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|javascript:)/i.test(src)) errors.push('references an external resource');
  if (/url\(\s*["']?(?:https?:|\/\/)/i.test(src)) errors.push('CSS references an external resource');
  if (/@import/i.test(src)) errors.push('uses @import');
  if (!/viewBox=/.test(src)) errors.push('missing viewBox');
  if (!/<title>[^<]+<\/title>/.test(src) && !/aria-label="[^"]+"/.test(src)) errors.push('missing <title> or aria-label');
  if (/@keyframes|<animate/i.test(src) && !/prefers-reduced-motion/.test(src)) errors.push('animated without a prefers-reduced-motion guard');
  // Embedded pictures are base64, where these letters can appear by chance.
  if (/NaN|undefined/.test(src.replace(/data:[^"')]+/g, ''))) errors.push('contains NaN/undefined (generator bug)');
  if (statSync(f).size > MAX) errors.push(`larger than ${MAX / 1024} KB`);
  if (!balanced(src)) errors.push('unbalanced tags');
  if (errors.length) { failed++; console.error(`FAIL ${relative(process.cwd(), f)}\n  - ${errors.join('\n  - ')}`); }
}
console.log(`${files.length - failed}/${files.length} SVG files passed.`);
process.exit(failed ? 1 : 0);
