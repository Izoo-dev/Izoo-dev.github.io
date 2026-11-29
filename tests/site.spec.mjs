import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('home', () => {
  test('renders every section without console errors or external requests', async ({ page, baseURL }) => {
    const errors = [];
    const external = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) external.push(r.url()); });
    await page.goto('/');
    await expect(page).toHaveTitle(/IZOO/);
    for (const id of ['about', 'skills', 'experience', 'activity', 'contact']) await expect(page.locator(`#${id}`)).toBeAttached();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/IZOO/);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('has no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('projects section stays hidden until a project is approved', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#projects')).toHaveCount(0);
    await expect(page.locator('a[href="#projects"]')).toHaveCount(0);
  });

  test('SEO and social metadata are present', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{60,}/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://izoo-dev.github.io/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/);
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(ld['@type']).toBe('Person');
  });

  test('passes axe WCAG 2.2 AA checks', async ({ page }) => {
    await page.goto('/');
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('shell commands print their output', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'contact' }).click();
    await expect(page.locator('[data-out]')).toContainText('discord.gg/cx3', { timeout: 5000 });
  });

  test('content is visible with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const hidden = await page.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity !== '1').length);
    expect(hidden).toBe(0);
  });
});

test('mobile menu opens and closes with Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  const btn = page.getByRole('button', { name: 'Menu' });
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
});

test('unknown URLs get the custom 404 page', async ({ page }) => {
  const res = await page.goto('/404.html');
  expect(res.status()).toBeLessThan(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Nothing lives at this address/);
  await expect(page.getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute('href', '/');
});
