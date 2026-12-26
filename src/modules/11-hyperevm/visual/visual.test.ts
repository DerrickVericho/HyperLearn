import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import BiayaDeploy from './BiayaDeploy';
import DuaMempool from './DuaMempool';
import { BATAS_KECIL, perkiraan, RESI } from './biaya';
import { jadwal, kirim } from './mempool';

const bulat = (tulisan: string) => Number(tulisan.replaceAll('.', ''));
const baris = (tabel: string) => tabel.trim().split('\n').map((b) => b.trim().split(/\s+/));

test('dua mempool: tabel brief', () => {
  for (const [detik, gas, flag, masuk, menunggu, blok] of baris(`
    10 21.000 mati 11 1 1012
    10 5.200.000 menyala 60 50 1062
    10 21.000 menyala 60 50 1062
    59 21.000 mati 60 1 1061
    59 21.000 menyala 60 1 1062
    0 21.000 menyala 60 60 1062
    30 2.999.999 mati 31 1 1032
    30 3.000.000 mati 31 1 1032
    30 3.000.001 mati - - -
    30 30.000.001 menyala - - -`)) {
    const h = kirim(Number(detik), bulat(gas), flag === 'menyala');
    if (masuk === '-') expect(h.muat, gas).toBe(false);
    else expect(h).toMatchObject({ muat: true, masuk: Number(masuk), menunggu: Number(menunggu), blok: Number(blok) });
  }
});

test('jadwal: di detik yang sama, blok kecil dulu lalu blok besar, nomornya berurutan', () => {
  const ringkas = (s: number) => jadwal(s).map((b) => `${b.detik}${b.jenis[0]}${b.nomor}+${b.lompat}`);
  expect(ringkas(10)).toEqual(['10k1011+0', '11k1012+0', '60k1061+48', '60b1062+0']);
  expect(ringkas(59)).toEqual(['59k1060+0', '60k1061+0', '60b1062+0']);
  expect(ringkas(0)).toEqual(['0k1000+0', '0b1001+0', '1k1002+0', '60k1061+58', '60b1062+0']);
});

test('gas deploy: tabel brief', () => {
  for (const [runtime, initcode, nol, gas, limit] of baris(`
    500 639 51 167.652 217.947
    1.296 1.435 114 338.882 440.546
    3.000 3.139 251 705.410 917.033
    5.000 5.139 411 1.135.614 1.476.298
    8.000 8.139 651 1.780.922 2.315.198
    10.000 10.139 811 2.211.126 2.874.463
    10.400 10.539 843 2.297.168 2.986.318
    10.500 10.639 851 2.318.678 3.014.281
    12.000 12.139 971 2.641.332 3.433.731
    13.600 13.739 1.099 2.985.496 3.881.144
    13.700 13.839 1.107 3.007.006 3.909.107
    14.000 14.139 1.131 3.071.536 3.992.996
    18.000 18.139 1.451 3.931.946 5.111.529
    24.576 24.715 1.977 5.346.462 6.950.400`)) {
    expect(perkiraan(bulat(runtime))).toMatchObject({ initcode: bulat(initcode), nol: bulat(nol), total: bulat(gas), limit: bulat(limit) });
  }
});

test('titik lewat batas blok kecil', () => {
  expect(perkiraan(13_667).total).toBeLessThanOrEqual(BATAS_KECIL);
  expect(perkiraan(13_668).total).toBeGreaterThan(BATAS_KECIL);
  expect(perkiraan(10_448).limit).toBeLessThanOrEqual(BATAS_KECIL);
  expect(perkiraan(10_449).limit).toBeGreaterThan(BATAS_KECIL);
});

test('resi deploy asli', () => {
  expect(RESI.bagian).toEqual({ dasar: 21_000, create: 32_000, calldata: 355_812, kata: 1_486, simpan: 4_743_000, konstruktor: 5_604 });
  expect(RESI).toMatchObject({ total: 5_158_902, limit: 5_201_013 });
});

test('BiayaDeploy: jawaban tidak ada di mana pun sebelum menebak', () => {
  const html = renderToStaticMarkup(createElement(BiayaDeploy));
  for (const bocor of ['3.433.731', '3433731', '1,3', '130', 'Gas limit', 'Muat', 'muat', 'Tidak masuk.', 'Resi', '5.158.902', '5.201.013', '10.448', '13.667', 'v11-b-limit'])
    expect(html, bocor).not.toContain(bocor);
  expect(html).toMatch(/<input[^>]*type="range"[^>]*disabled/);
  const sesudah = renderToStaticMarkup(createElement(BiayaDeploy, { awalTebak: 0 }));
  for (const ada of ['meleset', '3.433.731', 'Tidak muat di blok kecil', 'dibandingkan dengan batas blok', 'Resi deploy asli'])
    expect(sesudah, ada).toContain(ada);
});

test('DuaMempool: hasil tertutup dan flag terkunci mati sebelum menebak', () => {
  const html = renderToStaticMarkup(createElement(DuaMempool));
  for (const bocor of ['Masuk di', 'menunggu', 'Flag melekat', 'sekecil apa pun', 'Transaksimu', 'menyala</b>'])
    expect(html, bocor).not.toContain(bocor);
  const sakelar = html.match(/<input[^>]*role="switch"[^>]*>/)![0];
  expect(sakelar).toContain('disabled');
  expect(sakelar).not.toContain('checked');
  expect(renderToStaticMarkup(createElement(DuaMempool, { awalTebak: 1 }))).toContain('Masuk di detik 60');
});
