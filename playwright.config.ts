import { defineConfig } from '@playwright/test';

const local = 'http://localhost:8099';
export default defineConfig({
  testDir: './checks',
  testMatch: '**/*.spec.ts',
  workers: 2,
  timeout: 45000,
  expect: { timeout: 7000 },
  use: {
    baseURL: local,
    viewport: { width: 393, height: 759 },
    colorScheme: 'dark',
    isMobile: true,
    hasTouch: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'Chromium', use: { browserName: 'chromium' } },
    { name: 'WebKit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npx expo export --platform web --max-workers 2 && npx expo serve dist --port 8099',
    url: local,
    reuseExistingServer: process.env.SPY_REUSE_WEB === '1',
    timeout: 180000,
  },
});
