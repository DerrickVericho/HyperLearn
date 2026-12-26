import { defineConfig } from '@playwright/test';

// SITUS=http://localhost:4321 menguji dev server yang sedang berjalan, tanpa build.
// Berguna saat modul lain belum bisa di-build. npm run cek selalu memakai hasil build.
const situs = process.env.SITUS;

export default defineConfig({
  workers: 4, // pemeriksaan lain berjalan bersamaan, jadi jangan memakai semua inti
  testDir: 'tes',
  testMatch: '*.halaman.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 }, // compile pertama bisa lebih dari 5 detik saat pemeriksaan lain berjalan
  fullyParallel: true,
  // Memakai Edge yang sudah ada di Windows, jadi tidak perlu mengunduh browser.
  use: { baseURL: situs ?? 'http://localhost:4399', channel: 'msedge' },
  webServer: situs ? undefined : { command: 'npx astro preview --port 4399', url: 'http://localhost:4399', reuseExistingServer: false },
});
