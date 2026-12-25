import { expect, test as dasar } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

// Setiap tes gagal kalau halaman menulis error ke console.
const test = dasar.extend<{ tanpaError: void }>({
  tanpaError: [
    async ({ page }, use) => {
      const galat: string[] = [];
      page.on('console', (m) => m.type() === 'error' && galat.push(m.text()));
      page.on('pageerror', (e) => galat.push(String(e)));
      await use();
      expect(galat).toEqual([]);
    },
    { auto: true },
  ],
});

const modul = readdirSync('src/modules');

test('halaman depan menautkan semua modul', async ({ page }) => {
  await page.goto('/');
  for (const m of modul) await expect(page.locator(`a[href="/modul/${m}/"]`)).toBeVisible();
});

for (const m of modul) {
  test(`modul ${m} terbuka`, async ({ page }) => {
    await page.goto(`/modul/${m}/`);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
  });
}

test('lab: kode awal gagal, solusi lulus, kode tersimpan', async ({ page }) => {
  const solusi = readFileSync('src/modules/00-uji-mesin/lab/solusi.sol', 'utf8');
  await page.goto('/modul/00-uji-mesin/');
  const tombol = page.getByRole('button', { name: 'Jalankan tes' });
  await tombol.click();
  await expect(page.getByRole('status')).toContainText('0 dari 3 tes lulus');

  await page.getByRole('button', { name: 'Buka petunjuk 1 dari 3' }).click();
  await expect(page.getByText('staticcall mengembalikan dua nilai')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buka petunjuk 2 dari 3' })).toBeVisible();

  const editor = page.getByRole('textbox', { name: 'Editor kode Solidity' });
  await editor.fill(solusi);
  await tombol.click();
  await expect(page.getByRole('status')).toContainText('3 dari 3 tes lulus');

  await page.reload();
  await expect(editor).toContainText('OracleGagal');

  await editor.fill('contract {');
  await tombol.click();
  await expect(page.getByRole('status')).toContainText('Kode belum bisa di-compile');
});
