import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { hitung, LAMA } from './putus';
import PerjalananTandaTangan, { Tampilan as Tanda } from './PerjalananTandaTangan';
import PutusDanPulih, { Tampilan as Putus } from './PutusDanPulih';
import { AKUN, barisBeda, bedaLangkah, susun, tandaDanPulihkan, type Salah } from './tandatangan';

// Tabel "Angka rujukan": kesalahan | awal dan akhir hash klien | alamat | langkah pertama yang berbeda
const TABEL: [Salah | undefined, string, string, string, number][] = [
  [undefined, '0x0fcbeda5', '2908', '0x14791697260E4c9A71f18484C9f997B308e59325', -1],
  ['urutan', '0x83b0df17', '8198', '0x33baCA9b3ea21805159F6e9C40c64A772976D6DC', 0],
  ['nol', '0xc52bc121', '53ac', '0xAFb4380B3CdbC01f3D6cf2a8400eA58ac363B0D2', 0],
  ['cloid', '0xa8d38bf3', '35c6', '0x1D19beb06EB0E5F294AAB192843D8C2d4C96e1B2', 0],
  ['nonce', '0x6aed7838', '1b32', '0x0Dfd5b9f061351Cc18162F92A0e23Cd5549E3ae6', 2],
  ['source', '0x0fcbeda5', '2908', '0x1568Dd64b29BdAd492D5534CE55884Ad5F360E94', 3],
  ['chain', '0x0fcbeda5', '2908', '0x011d3dfA273705D8558ccd407CBcc6F6b11a097a', 3],
  ['vault', '0x0fcbeda5', '2908', '0xDC1cFC10e9F75D672510910BCEfBf3B2Ccb93Bef', 2],
];

test.each(TABEL)('tanda tangan: %s', async (salah, awal, akhir, alamat, langkah) => {
  const data = susun(salah);
  expect(data.klien.hash.startsWith(awal) && data.klien.hash.endsWith(akhir)).toBe(true);
  expect((await tandaDanPulihkan(salah)).alamat).toBe(alamat);
  expect(bedaLangkah(data).indexOf(true)).toBe(langkah);
});

test('msgpack 78 byte, hash penuh, dan alamat kunci uji', () => {
  const { klien, server } = susun();
  const hex = klien.baris.map((b) => b.hex).join('');
  expect(hex).toBe('83a474797065a56f72646572a66f72646572739186a16104a162c3a170a6313637302e31a173a6302e30313437a172c2a17481a56c696d697481a3746966a3496f63a867726f7570696e67a26e61');
  expect(hex.length / 2).toBe(78);
  expect(klien.hash).toBe('0x0fcbeda5ae3c4950a548021552a4fea2226858c4453571bf3f24ba017eac2908');
  expect(server.hash).toBe(klien.hash);
  expect(AKUN.address).toBe(TABEL[0][3]);
});

test('baris yang ditandai berbeda', () => {
  const beda = (salah: Salah) => { const { klien, server } = susun(salah); return [...barisBeda(klien.baris, server.baris)]; };
  expect(beda('urutan')).toEqual(['s', 'p']);
  expect(beda('nol')).toEqual(['p']);
  expect(beda('cloid')).toEqual(['orders', 'c']);
  expect(beda('source')).toEqual([]);
});

// Kolom: D | terlewat | hilang snapshot saja | baris | halaman | ganda tanpa saring | hilang halaman pertama saja
const PUTUS = [
  [10, 10, 0, 11, 1, 31, 0],
  [30, 30, 0, 31, 1, 31, 0],
  [90, 90, 60, 91, 1, 31, 0],
  [600, 600, 570, 601, 1, 31, 0],
  [2500, 2500, 2470, 2502, 2, 32, 471],
] as const;

test.each(PUTUS)('putus %i detik', (d, terlewat, hilangSnapshot, baris, halaman, ganda, hilangSatu) => {
  const h = (isi: boolean, saring: boolean, lanjut: boolean) => hitung(d, { isi, saring, halaman: lanjut });
  expect(h(false, false, false)).toMatchObject({ terlewat, hilang: hilangSnapshot, ganda: Math.max(0, 30 - d) });
  expect(h(true, false, true)).toMatchObject({ baris, hilang: 0, ganda });
  expect(h(true, false, true).halaman).toHaveLength(halaman);
  expect(h(true, true, true)).toMatchObject({ hilang: 0, ganda: 0 });
  expect(h(true, false, false).hilang).toBe(hilangSatu);
  expect(h(true, true, false).ganda).toBe(0);
  for (const b of [h(true, true, false), h(false, true, false)]) {
    expect(b.blok.reduce((n, x) => n + x.jumlah, 0)).toBe(60 + d);
    expect(b.blok.reduce((n, x) => n + x.hilang, 0)).toBe(b.hilang);
  }
  expect(LAMA).toContain(d);
});

/* Markup: yang tertutup tidak boleh bocor. */

const tanpaTebak = (h: string) => h.replace(/<fieldset class="v13-tebak">.*?<\/fieldset>/gs, '');

test('sebelum menebak, hasil kedua visual tertutup', () => {
  const tanda = tanpaTebak(renderToStaticMarkup(createElement(PerjalananTandaTangan)));
  for (const s of ['does not exist', 'ditolak', '0x33ba']) expect(tanda).not.toContain(s);
  const putus = tanpaTebak(renderToStaticMarkup(createElement(PutusDanPulih)));
  for (const s of ['Hilang permanen</dt>', 'v14-kolom', 'Halaman REST']) expect(putus).not.toContain(s);
  expect(renderToStaticMarkup(createElement(Putus, { d: 90, isi: false, saring: false, halaman: false, tebakan: 0, ubah: () => {} }))).toContain('hilang 60');
});

test('hasil lama tidak dipakai untuk pilihan baru', async () => {
  const lama = { ...(await tandaDanPulihkan('urutan')), salah: 'urutan' as const };
  const h = renderToStaticMarkup(createElement(Tanda, { salah: 'nol', tebakan: 1, tanda: lama, ubah: () => {} }));
  expect(h).not.toContain(lama.alamat);
  expect(h).toContain('Menghitung...');
});
