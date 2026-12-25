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
    // Astro menghapus atribut ssr setelah komponen interaktif selesai dimuat.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0, { timeout: 15_000 });
    await page.waitForLoadState('networkidle');
  });
}

test('lab: kode awal gagal, solusi lulus, kode tersimpan', async ({ page }) => {
  const solusi = readFileSync('src/modules/00-uji-mesin/lab/solusi.sol', 'utf8');
  await page.goto('/modul/00-uji-mesin/');
  const status = page.getByRole('region', { name: 'Lab kode' }).getByRole('status');
  const tombol = page.getByRole('button', { name: 'Jalankan tes' });
  await tombol.press('Enter');
  await expect(status).toContainText('0 dari 3 tes lulus');
  await expect(tombol).toBeFocused();

  await page.getByRole('button', { name: 'Buka petunjuk 1 dari 3' }).click();
  await expect(page.getByText('staticcall mengembalikan dua nilai')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buka petunjuk 2 dari 3' })).toBeVisible();

  const editor = page.getByRole('textbox', { name: 'Editor kode Solidity' });
  await editor.fill(solusi);
  await tombol.click();
  await expect(status).toContainText('3 dari 3 tes lulus');

  await page.reload();
  await expect(editor).toContainText('OracleGagal');

  await editor.fill('contract {');
  await tombol.click();
  await expect(status).toContainText('Kode belum bisa di-compile');
});

test('penjelajah: state, saldo, event, dan revert terlihat', async ({ page }) => {
  await page.goto('/modul/00-uji-mesin/');
  const p = page.getByRole('region', { name: 'Penjelajah Papan' });
  await p.getByRole('button', { name: 'Deploy Papan' }).press('Enter');
  await expect(p).toBeFocused(); // fokus keyboard tidak hilang bersama tombolnya
  await p.getByRole('radio', { name: 'Budi' }).check();
  await p.getByLabel('jumlah').fill('5');
  await p.getByLabel('kirim').fill('1.5');
  await p.getByRole('button', { name: 'tambah' }).click();
  await expect(p.getByRole('row', { name: 'skor[Budi] 5 berubah' })).toBeVisible();
  await expect(p.getByRole('row', { name: 'Papan 1.5 berubah' })).toBeVisible();
  await expect(p.getByRole('log')).toContainText('Event Tambah: siapa = Budi, jumlah = 5');

  await p.getByLabel('jumlah').fill('0');
  await p.getByRole('button', { name: 'tambah' }).click();
  await expect(p.getByRole('log')).toContainText('dibatalkan: jumlah harus lebih dari 0');

  await p.getByLabel('jumlah').fill('1.5');
  await p.getByRole('button', { name: 'tambah' }).click();
  await expect(p.getByRole('alert')).toContainText('bilangan bulat');
  await p.getByLabel('jumlah').fill('');
  await p.getByRole('button', { name: 'tambah' }).click();
  await expect(p.getByRole('alert')).toContainText('Isi jumlah dulu');
});

test('kuis, wawancara, dan tanda selesai', async ({ page }) => {
  await page.goto('/modul/00-uji-mesin/');
  await page.getByRole('radio', { name: 'Di mainnet HyperEVM' }).check();
  await expect(page.getByText('Belum tepat.')).toBeVisible();
  await page.getByRole('radio', { name: 'Di browser' }).check();
  await expect(page.getByText('Benar.', { exact: true })).toBeVisible();

  await page.getByLabel('Kenapa hasil staticcall').fill('x'.repeat(80));
  await page.getByRole('button', { name: 'Bandingkan jawaban' }).click();
  await expect(page.getByText('tidak otomatis revert')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Saya sudah paham modul ini' }).check();
  await page.goto('/');
  await expect(page.locator('[data-selesai]:visible')).toHaveAttribute('data-selesai', '00-uji-mesin');
});

test('dua penjelajah untuk kontrak yang sama tidak saling mengganggu', async ({ page }) => {
  await page.goto('/modul/04-solidity-untuk-python/');
  const semua = page.getByRole('region', { name: 'Penjelajah PapanPoin' });
  for (const i of [0, 1]) await semua.nth(i).getByRole('button', { name: 'Deploy PapanPoin' }).click();
  await expect(semua.nth(1).getByRole('radio', { name: 'Ani' })).toBeChecked();
  await expect(semua.nth(0).getByRole('radio', { name: 'Ani' })).toBeChecked();

  await semua.nth(0).getByRole('radio', { name: 'Budi' }).check();
  await semua.nth(0).getByRole('button', { name: 'musimBerikutnya' }).click();
  await expect(semua.nth(0).getByRole('log')).toContainText('dibatalkan: BukanPemilik(Budi)');
});
