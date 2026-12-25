import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tes',
  testMatch: '*.halaman.ts',
  timeout: 30_000,
  fullyParallel: true,
  // Memakai Edge yang sudah ada di Windows, jadi tidak perlu mengunduh browser.
  use: { baseURL: 'http://localhost:4399', channel: 'msedge' },
  webServer: { command: 'npx astro preview --port 4399', url: 'http://localhost:4399', reuseExistingServer: false },
});
