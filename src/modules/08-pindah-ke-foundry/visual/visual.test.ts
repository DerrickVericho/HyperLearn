import { expect, test } from 'vitest';
import { DERET, jalankan, kecilkanDeret, rentang, SEMUA, tersisa } from './deret';
import { ACAK, gagal, kecilkanAngka, tersimpan } from './pengecilan';

test('masukan acak: hanya yang ketiga gagal', () => {
  expect(ACAK.map((x) => [x, tersimpan(x), gagal(x)])).toEqual([[12, 12, false], [201, 201, false], [300, 44, true]]);
});

test('pengecilan dari 300 sama dengan tabel di brief', () => {
  expect(kecilkanAngka(300).map((p) => [p.cara, p.dicoba, tersimpan(p.dicoba), p.gagal ? `simpan ${p.terkecil}` : 'lulus'])).toEqual([
    ['coba 0', 0, 0, 'lulus'],
    ['coba 1', 1, 1, 'lulus'],
    ['hapus bit 256', 44, 44, 'lulus'],
    ['hapus bit 32', 268, 12, 'simpan 268'],
    ['hapus bit 256', 12, 12, 'lulus'],
    ['hapus bit 8', 260, 4, 'simpan 260'],
    ['hapus bit 256', 4, 4, 'lulus'],
    ['hapus bit 4', 256, 0, 'simpan 256'],
    ...[128, 192, 224, 240, 248, 252, 254, 255].map((x) => ['cari di tengah', x, x, 'lulus']),
  ]);
});

test('awal 365 butuh 19 percobaan, 256 butuh 10, dan semua awal berakhir di 256', () => {
  expect(kecilkanAngka(365).map((p) => p.dicoba)).toEqual([0, 1, 109, 301, 45, 269, 13, 261, 5, 257, 256, 128, 192, 224, 240, 248, 252, 254, 255]);
  expect(kecilkanAngka(256).map((p) => p.dicoba)).toEqual([0, 1, 128, 192, 224, 240, 248, 252, 254, 255]);
  for (let awal = 256; awal <= 365; awal++) expect(kecilkanAngka(awal).at(-1)!.terkecil).toBe(256);
});

test('dua belas panggilan sama dengan tabel di brief', () => {
  const { gagal, baris } = jalankan(SEMUA);
  expect(gagal).toBe(true);
  expect(baris.map((b) => `${b.saldo.join('/')} ${b.kontrak} ${b.handler}`)).toEqual([
    '0/4/0 1 1', '0/4/0 1 1', '5/4/0 2 2', '5/3/0 2 2', '5/3/2 3 3', '3/3/2 3 3',
    '3/3/2 3 3', '0/3/2 3 3', '0/6/2 3 3', '0/6/0 3 3', '0/6/0 3 3', '6/6/0 4 3',
  ]);
});

test('pengecilan deret sama dengan tabel di brief', () => {
  const jejak = kecilkanDeret();
  expect(jejak.map((p) => [rentang(p.buang), rentang(p.sisa), p.gagal])).toEqual([
    ['1-6', '7-12', false],
    ['7-12', '1-6', false],
    ['1-3', '4-12', false],
    ['4-6', '1-3, 7-12', true],
    ['7-9', '1-3, 10-12', false],
    ['10-12', '1-3, 7-9', false],
    ['1', '2, 3, 7-12', true],
    ['2', '3, 7-12', true],
    ['3', '7-12', false],
    ['7', '3, 8-12', true],
    ['8', '3, 9-12', false],
    ['9', '3, 8, 10-12', true],
    ['10', '3, 8, 11, 12', true],
    ['11', '3, 8, 12', true],
    ['12', '3, 8', false],
    ['3', '8, 12', false],
    ['8', '3, 12', false],
  ]);
  expect(tersisa(jejak.at(-1)!)).toEqual([3, 8, 12]);
});

test('hanya satu tebakan tiga panggilan yang mengulang kegagalan', () => {
  const tiga = SEMUA.flatMap((a) => SEMUA.filter((b) => b > a).flatMap((b) => SEMUA.filter((c) => c > b).map((c) => [a, b, c])));
  expect(tiga).toHaveLength(220);
  expect(tiga.filter((t) => jalankan(t).gagal)).toEqual([[3, 8, 12]]);
  expect(DERET).toHaveLength(12);
});
