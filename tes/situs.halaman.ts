import { expect, test as dasar } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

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

// Folder yang baru berisi brief belum punya halaman.
const modul = readdirSync('src/modules').filter((m) => existsSync(`src/modules/${m}/pelajaran.mdx`));

test('halaman depan menautkan semua modul', async ({ page }) => {
  await page.goto('/');
  for (const m of modul) await expect(page.locator(`a[href="/modul/${m}/"]`)).toBeVisible();
});

for (const m of modul) {
  test(`modul ${m} terbuka`, async ({ page }) => {
    await page.goto(`/modul/${m}/`);
    await expect(page.locator('h1')).toBeVisible();
    // Di GitHub Pages situsnya ada di /HyperLearn/, jadi tautan yang diawali / akan rusak.
    await expect(page.locator('main a[href^="/"]')).toHaveCount(0);
    // Astro menghapus atribut ssr setelah komponen interaktif selesai dimuat.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0, { timeout: 15_000 });
    await page.waitForLoadState('networkidle');
  });
}

test('lab: kode awal gagal, solusi lulus, kode tersimpan', async ({ page }) => {
  const solusi = readFileSync('src/modules/00-uji-mesin/lab/solusi.sol', 'utf8');
  await page.goto('/modul/00-uji-mesin/');
  // Halaman ini punya dua lab, dan urutan munculnya berubah-ubah, jadi jangan memakai first().
  const lab = page.getByRole('region', { name: 'Lab kode' }).filter({ has: page.getByRole('textbox', { name: 'Editor kode Solidity' }) });
  const [status, tombol] = [lab.getByRole('status'), lab.getByRole('button', { name: 'Jalankan tes' })];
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

test('lab TypeScript: gagal, galat tipe, lulus, dan loop tanpa akhir dihentikan', async ({ page }) => {
  await page.goto('/modul/00-uji-mesin/');
  const lab = page.getByRole('region', { name: 'Lab kode' }).nth(1);
  const [status, tombol] = [lab.getByRole('status'), lab.getByRole('button', { name: 'Jalankan tes' })];
  const editor = lab.getByRole('textbox', { name: 'Editor kode TypeScript' });
  await tombol.click();
  await expect(status).toContainText('0 dari 1 tes lulus', { timeout: 15_000 });
  await editor.fill('export function notional(px: string, sz: string): number { return px; }');
  await tombol.click();
  await expect(status).toContainText("Type 'string' is not assignable to type 'number'");
  await editor.fill('export function notional(px: string, sz: string): number { for (;;); }');
  await tombol.click();
  await expect(status).toContainText('Dihentikan sesudah 10 detik di test_notional', { timeout: 15_000 });
  await editor.fill(readFileSync('src/modules/00-uji-mesin/lab/ts/solusi.ts', 'utf8'));
  await tombol.click();
  await expect(status).toContainText('1 dari 1 tes lulus', { timeout: 15_000 });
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
  await expect(semua).toHaveCount(2); // urutan muncul tidak tentu, jadi nth() baru bisa dipercaya setelah keduanya ada
  for (const i of [0, 1]) await semua.nth(i).getByRole('button', { name: 'Deploy PapanPoin' }).click();
  await expect(semua.nth(1).getByRole('radio', { name: 'Ani' })).toBeChecked();
  await expect(semua.nth(0).getByRole('radio', { name: 'Ani' })).toBeChecked();

  await semua.nth(0).getByRole('radio', { name: 'Budi' }).check();
  await semua.nth(0).getByRole('button', { name: 'musimBerikutnya' }).click();
  await expect(semua.nth(0).getByRole('log')).toContainText('dibatalkan: BukanPemilik(Budi)');
});

test('order book: pesan gagal hilang, formulir kembali, dan daftar order menunggu animasi', async ({ page }) => {
  await page.route('https://api.hyperliquid.xyz/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await page.goto('/modul/02-order-book-perps/');
  const s = page.getByRole('region', { name: 'Simulasi order book' });
  await s.getByRole('button', { name: 'Muat book HYPE asli' }).click();
  await expect(s.getByRole('alert')).toContainText('gagal dimuat');

  await s.getByRole('radio', { name: 'ALO' }).check();
  await s.getByRole('textbox', { name: 'Ukuran' }).fill('2');
  await s.getByRole('textbox', { name: 'Harga' }).fill('68.80');
  await s.getByRole('button', { name: 'Kirim order' }).click();
  await expect(s.getByRole('alert')).toHaveCount(0);
  await expect(s.getByText('Di depanmu: 10 HYPE')).toBeVisible();

  await s.getByRole('radio', { name: 'Tara' }).check();
  await s.getByRole('radio', { name: 'Jual' }).check();
  await s.getByRole('radio', { name: 'GTC' }).check();
  await s.getByRole('textbox', { name: 'Ukuran' }).fill('11');
  await s.getByRole('button', { name: 'Kirim order' }).click();
  await expect(s.getByText('Mencocokkan order')).toBeVisible();
  await expect(s.getByText('Di depanmu: 10 HYPE')).toBeVisible();
  await expect(s.getByText('Paling depan di harga ini')).toBeVisible();

  await s.getByRole('button', { name: 'Reset book latihan' }).click();
  await expect(s.getByRole('radio', { name: 'Kamu' })).toBeChecked();

  const blok = page.getByRole('region', { name: 'Simulasi satu blok' });
  await blok.getByRole('textbox', { name: 'Ukuran' }).fill('1,5');
  await blok.getByRole('button', { name: 'Tambah ke blok' }).click();
  await expect(blok.getByRole('alert')).toContainText('angka positif');
});

test('kontrak penerima HYPE: satuan, waktu, dan tombol tes tetap terlihat', async ({ page }) => {
  await page.goto('/modul/05-hype-masuk-keluar/');
  const p = page.getByRole('region', { name: 'Penjelajah HypeJar' });
  await p.getByRole('button', { name: 'Deploy HypeJar' }).click();
  const isi = (tombol: string) => p.locator('form').filter({ has: page.getByRole('button', { name: tombol, exact: true }) });
  const jalankan = async (tombol: string, nilai: string) => {
    await isi(tombol).getByRole('textbox').fill(nilai);
    await isi(tombol).getByRole('button').click();
  };
  const riwayat = p.getByRole('log');
  await jalankan('Kirim HYPE langsung', '3 ether');
  await expect(riwayat).toContainText('Ani mengirim 3 HYPE langsung berhasil');
  await jalankan('kunci', '7 days');
  await expect(riwayat).toContainText('bukaPada = 1798761600');
  await jalankan('tarik', '-2');
  await expect(p.getByRole('alert')).toContainText('tidak boleh negatif');
  await jalankan('Majukan waktu', '-5');
  await expect(p.getByRole('alert')).toContainText('hanya bisa maju');
  await jalankan('Majukan waktu', '7 days');
  await expect(p.getByText('Waktu blok: 1798761600')).toBeVisible();
  await jalankan('tarikSebagaiWhype', '1 ether');
  await expect(p.getByRole('row', { name: 'Ani 9997 1 berubah' })).toBeVisible();
  await jalankan('setor', '20000');
  await expect(riwayat).toContainText('saldo HYPE pengirim tidak cukup');

  const semuaLab = page.getByRole('region', { name: 'Lab kode' });
  await expect(semuaLab).toHaveCount(3);
  const lab = semuaLab.last();
  await lab.locator('.lab-editor').evaluate((e) => e.scrollIntoView({ block: 'end' })); // sampai akhir file
  await expect(lab.getByRole('button', { name: 'Jalankan tes' })).toBeInViewport();
});

test('penjelajah: jawaban lab terlipat, dan hasil terlihat dari tombol paling bawah', async ({ page }) => {
  await page.goto('/modul/06-token-dan-komposisi/');
  const p = page.getByRole('region', { name: 'Penjelajah HypeJar' });
  await expect(p.getByText('contract HypeJar')).toBeHidden();
  await p.getByRole('button', { name: 'Deploy HypeJar' }).click();
  await expect(p.getByRole('button', { name: 'approve', exact: true })).toBeHidden(); // di "fungsi lain"
  const kirim = p.locator('form').filter({ has: page.getByRole('button', { name: 'Kirim HYPE langsung' }) });
  await kirim.getByRole('textbox').fill('15');
  await kirim.getByRole('button').click();
  await expect(p.locator('.terakhir')).toContainText('15 HYPE langsung berhasil. Berubah: _balances[Ani]');
  await expect(p.locator('.terakhir')).toBeInViewport();
  await expect(p.getByRole('radio', { name: 'Budi' })).toBeInViewport();
});

test('kuis: tombol panah berpindah tanpa menjawab', async ({ page }) => {
  await page.goto('/modul/01-peta-hyperliquid/');
  const soal = page.getByRole('group', { name: /Saldo Ani 100/ });
  await soal.getByRole('radio').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(soal.getByRole('radio').nth(2)).toBeChecked();
  await expect(soal.getByRole('status')).toHaveText('Tekan Enter untuk memeriksa pilihan ini.');
  await page.keyboard.press('Enter');
  await expect(soal.getByRole('status')).toContainText('Benar.');
  await soal.getByText('Jam di laptop Ani').click();
  await expect(soal.getByRole('status')).toContainText('Belum tepat.');
});

test('perjalanan aksi: lompat, tertahan, lalu Ulangi menyalakan validator', async ({ page }) => {
  await page.goto('/modul/01-peta-hyperliquid/');
  const s = page.getByRole('region', { name: 'Simulasi perjalanan satu aksi' });
  await s.getByRole('checkbox', { name: /Validator A/ }).uncheck();
  await s.getByRole('button', { name: 'Lompat ke L1' }).click();
  await expect(s.getByText('Tertahan', { exact: true })).toBeVisible();
  await s.getByRole('button', { name: 'Ulangi' }).click();
  await expect(s.getByRole('checkbox', { name: /Validator A/ })).toBeChecked();
  await s.getByRole('button', { name: 'Lompat ke L1' }).click();
  await expect(s.getByRole('heading', { name: /Langkah 5 dari 7/ })).toBeVisible();
});

test('penelusur: tebakan menahan maju, kartu dan storage ikut bergerak', async ({ page }) => {
  await page.goto('/modul/00-uji-mesin/');
  const p = page.getByRole('region', { name: 'Penelusur Loket' });
  const maju = p.getByRole('button', { name: 'Maju', exact: true });
  await p.getByRole('button', { name: 'Jalankan tambah' }).first().click();
  await expect(maju).toBeFocused();
  await p.getByRole('button', { name: 'Ke akhir' }).click(); // berhenti di depan tebakan
  await expect(p.getByText('8 dari 12: Baca argumen')).toBeVisible();
  await expect(maju).toHaveAttribute('aria-disabled', 'true');
  await p.getByRole('radio', { name: '0', exact: true }).check();
  await p.getByRole('button', { name: 'Periksa tebakan' }).click();
  await expect(p.getByText('Belum pernah ada yang menulis di sana.')).toBeVisible();
  await expect(maju).toBeFocused();
  await maju.press('ArrowRight');
  await expect(p.getByText('9 dari 12: SLOAD')).toBeVisible();
  await expect(p.locator('mark')).toHaveText('total += jumlah');
  await p.getByRole('button', { name: 'Ke akhir' }).click();
  await expect(p.getByText('Total 22.419 gas')).toBeVisible();

  // Panggilan kedua memakai storage yang sama, dan argumennya boleh diganti.
  await p.getByRole('textbox').nth(1).fill('10');
  await p.getByRole('button', { name: 'Jalankan tambah' }).nth(1).click();
  await expect(p.getByText('Ani memanggil tambah(10).')).toBeVisible();
  await p.getByRole('button', { name: 'Ke akhir' }).click();
  await expect(p.getByText('0x11 (17)')).toBeVisible();
  await p.getByRole('checkbox', { name: 'Semua langkah' }).check();
  await expect(p.getByText('94 dari 94: STOP')).toBeVisible();

  // Di luar urutan pelajaran, tebakan hilang dan alasannya tertulis. Mulai dari nol mengembalikan isian.
  await p.getByRole('button', { name: 'Jalankan tambah' }).first().click();
  await expect(p.getByText('Tebakan hanya muncul kalau')).toBeVisible();
  await p.getByRole('button', { name: 'Mulai dari nol' }).click();
  await expect(p.getByRole('textbox').nth(1)).toHaveValue('5');
  await expect(p.getByRole('button', { name: 'Jalankan tambah' }).first()).toBeFocused();
});
