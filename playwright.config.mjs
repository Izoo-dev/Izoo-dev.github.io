import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build served by `astro preview`.
// Locally: CHROME_CHANNEL=chrome uses the installed Chrome instead of a downloaded browser.
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4321', trace: 'retain-on-failure' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI, timeout: 60_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: process.env.CHROME_CHANNEL } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: process.env.CHROME_CHANNEL } },
  ],
});
