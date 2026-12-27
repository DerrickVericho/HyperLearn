import { expect, test } from 'vitest';
import { BUKTI, LOWONGAN, buktiUntuk, hitung, langkahBerikutnya, status, type Profil } from './peta';

const kosong: Profil = { punya: [], software: 0, web3: 0, gelar: false };
const tiga: Profil = { ...kosong, punya: ['pinjaman', 'gateway', 'vault'] };
const semua: Profil = { ...kosong, punya: BUKTI.map((b) => b.id) };
const angka = (id: string, p: Profil) => Object.values(hitung(LOWONGAN.find((l) => l.id === id)!, p));

test('tiga portofolio: ada, bisa dibuat, di luar', () => {
  expect(LOWONGAN.map((l) => [l.id, ...angka(l.id, tiga)])).toEqual([
    ['cow', 1, 4, 0], ['gauntlet', 4, 2, 1], ['dune', 1, 5, 1], ['paxos', 1, 1, 3], ['ondo', 2, 1, 4], ['oz', 2, 3, 0],
  ]);
});

test('bukti yang paling banyak menutup celah', () => {
  expect(langkahBerikutnya(tiga).map((x) => [x.bukti.id, x.menutup])).toEqual([
    ['tinjauan', 7], ['readme', 6], ['data', 5], ['ai', 4], ['fastapi', 2],
  ]);
  expect(langkahBerikutnya(semua)).toEqual([]);
});

test('semua bukti tidak menghapus syarat di luar portofolio', () => {
  expect(angka('ondo', semua)).toEqual([3, 0, 4]);
  expect(angka('ondo', { ...semua, software: 5, gelar: true })).toEqual([5, 0, 2]);
});

test('tahun dihitung per bidang, batasnya ikut lulus', () => {
  const s = { teks: '', tahun: 3, bidang: 'web3' as const };
  expect(status(s, { ...kosong, software: 10 })).toBe('di-luar');
  expect(status(s, { ...kosong, web3: 3 })).toBe('ada');
});

test('bukti yang mendukung satu syarat', () => {
  expect(buktiUntuk({ teks: '', tanda: ['solidity'] }, tiga).map((b) => b.id)).toEqual(['pinjaman', 'vault']);
});
