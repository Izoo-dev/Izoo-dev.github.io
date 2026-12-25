import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = [
  { path: '/', lang: 'en', dir: 'ltr', other: '/ar/', h1: /I build the part players never see/ },
  { path: '/ar/', lang: 'ar', dir: 'rtl', other: '/', h1: /أبني الجزء اللي ما يشوفه اللاعب/ },
];
const sections = ['how', 'try', 'work', 'tools', 'contact'];

/** Runs down the whole page so that every lazy part loads. */
async function walk(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
  });
}

for (const { path, lang, dir, other, h1 } of pages) {
  test.describe(path, () => {
    test('loads every part without console errors or external requests', async ({ page, baseURL }) => {
      const errors = [], external = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(baseURL)) external.push(r.url()); });
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('html')).toHaveAttribute('dir', dir);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
      await walk(page);
      for (const id of sections) await expect(page.locator(`#${id}`)).toBeAttached();
      await expect(page.locator('[data-bench] canvas')).toHaveClass(/is-ready/);
      await expect(page.locator('[data-scene] canvas')).toHaveClass(/is-ready/, { timeout: 15_000 });
      await expect(page.locator('[data-tools] canvas')).toHaveClass(/is-ready/);
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
    });

    test('the light on the titles cuts no letter', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('.lit-line').first()).toBeAttached();
      const cut = await page.evaluate(() => {
        const pen = document.createElement('canvas').getContext('2d');
        return [...document.querySelectorAll('.lit-line')].filter((line) => {
          const s = getComputedStyle(line), top = parseFloat(s.paddingTop), h = line.offsetHeight;
          pen.font = s.font;
          const m = pen.measureText(line.textContent);
          const base = top + (h - top - parseFloat(s.paddingBottom) - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
          return base < m.actualBoundingBoxAscent || h - base < m.actualBoundingBoxDescent;
        }).map((line) => line.textContent);
      });
      expect(cut).toEqual([]);
    });

    test('has no horizontal overflow', async ({ page }) => {
      await page.goto(path);
      await walk(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });

    test('passes axe WCAG 2.2 AA checks', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await walk(page);
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });

    test('links to the other language', async ({ page }) => {
      await page.goto(path);
      await page.locator('header .lang').click();
      await expect(page).toHaveURL(new RegExp(`${other}$`));
    });
  });
}

test('the gate accepts, refuses by amount, by distance and by speed', async ({ page }) => {
  await page.goto('/');
  await page.locator('#try').scrollIntoViewIfNeeded();
  const say = page.locator('[data-say]'), send = page.locator('[data-send]');
  await expect(page.locator('[data-scene] canvas')).toHaveClass(/is-ready/, { timeout: 15_000 });
  await send.click();
  await expect(say).toHaveText('Accepted. 1 × water, paid.', { timeout: 8_000 });
  await expect(page.locator('[data-stamp] path').first()).toBeAttached();
  for (let i = 0; i < 5; i++) await page.locator('[data-more]').click();
  await send.click();
  await expect(say).toHaveText('Refused. You asked for 6, the limit is 5.', { timeout: 8_000 });
  await page.locator('[data-less]').click();
  await page.locator('[data-distance]').fill('12');
  await send.click();
  await expect(say).toHaveText('Refused. You are 12 m away, the limit is 3.', { timeout: 8_000 });
  await page.locator('[data-distance]').fill('2');
  await page.locator('[data-spam]').click();
  await expect(page.locator('[data-no]')).toHaveText('11', { timeout: 15_000 });
  await expect(page.locator('[data-yes]')).toHaveText('4');
});

test('one row of the work list is open at a time', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('#work button');
  await rows.nth(2).scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await rows.nth(2).click();
  await expect(rows.nth(2)).toHaveAttribute('aria-expanded', 'true');
  await expect(rows.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#work-2')).toBeVisible();
  await expect(page.locator('#work-0')).toBeHidden();
});

test('a plate shows what it stands for', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tools').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'MySQL' }).click();
  await expect(page.locator('[data-about="mysql"]')).toBeVisible();
  await expect(page.locator('[data-about="lua"]')).toBeHidden();
});

test('text is readable with reduced motion and without scripts', async ({ browser, baseURL }) => {
  for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }]) {
    const context = await browser.newContext({ baseURL, ...options });
    const page = await context.newPage();
    await page.goto('/');
    for (const title of await page.locator('h1, h2').all()) await expect(title).toBeVisible();
    await expect(page.locator('pre').first()).toBeVisible();
    await context.close();
  }
});

test('projects section stays hidden until a project is approved', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#projects')).toHaveCount(0);
});

test('SEO and social metadata are present', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{60,}/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://izoo-dev.github.io/');
  await expect(page.locator('link[hreflang="ar"]')).toHaveAttribute('href', 'https://izoo-dev.github.io/ar/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/);
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(ld['@type']).toBe('Person');
});

test('unknown URLs get the custom 404 page', async ({ page }) => {
  const res = await page.goto('/404.html');
  expect(res.status()).toBeLessThan(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing lit up here');
  await expect(page.getByRole('link', { name: 'Back to the main page' })).toHaveAttribute('href', '/');
});
