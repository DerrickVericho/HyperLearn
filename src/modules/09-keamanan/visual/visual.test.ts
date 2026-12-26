import { expect, test } from 'vitest';
import sumber from '../contoh/CallStack.sol?raw';
import { angka, bacaAngka, geser, type Atur } from './harga';
import { jejak, kode, VERSI, type Langkah } from './tumpukan';

const diReceive = (l: Langkah[]) => l.find((x) => x.tumpukan.at(-1) === 'Budi: receive()')!;
const percobaan = (l: Langkah[]) => l.flatMap((x) => (x.coba ? [x.coba.masuk ? `${x.coba.pintu} masuk` : `${x.coba.pintu} ${x.coba.alasan}`] : []));

test.each([
  ['satu', 2, ['withdrawAll() locked', 'join() masuk', 'transfer() masuk']],
  ['dua', 2, ['withdrawAll() locked', 'join() masuk', 'transfer() locked']],
  ['catat', 0, ['withdrawAll() locked', 'join() save 2 HYPE first', 'transfer() locked']],
] as const)('versi %s: keadaan di receive() dan hasil tiga percobaan', (versi, catatan, hasil) => {
  const l = jejak(versi);
  const r = diReceive(l);
  expect([r.bank, r.budi, r.catatan.budi, r.kunci]).toEqual([4, 2, catatan, true]);
  expect(percobaan(l)).toEqual(hasil);
});

test('akhir tiap versi', () => {
  const akhir = (v: 'satu' | 'dua' | 'catat') => jejak(v).at(-1)!;
  const satu = jejak('satu');
  expect(satu.at(-2)!.catatan.rekan).toBe(2);
  expect([akhir('satu').bank, akhir('satu').catatan.ani]).toEqual([2, 4]);
  for (const v of ['dua', 'catat'] as const) expect([akhir(v).bank, akhir(v).catatan]).toEqual([4, { ani: 4, budi: 0, rekan: 0 }]);
  expect([akhir('dua').anggota, akhir('catat').anggota]).toEqual([true, false]);
});

test('tanpa kunci: isi bank 6, 4, 2, 0 dan kontrak Budi 0, 2, 4, 6', () => {
  const l = jejak('tanpa');
  expect([...new Set(l.map((x) => x.bank))]).toEqual([6, 4, 2, 0]);
  expect([...new Set(l.map((x) => x.budi))]).toEqual([0, 2, 4, 6]);
  expect(l.every((x) => x.catatan.ani === 4)).toBe(true);
  expect(percobaan(l)).toEqual(['withdrawAll() masuk', 'withdrawAll() masuk']);
});

test('setiap baris aktif ada di kode, dan kodenya sama dengan CallStack.sol', () => {
  for (const [v] of VERSI) {
    const baris = kode(v).flatMap(([, b]) => b);
    for (const l of jejak(v)) expect(baris.some((b) => b.id === l.baris), `${v} ${l.baris}`).toBe(true);
    if (v === 'tanpa') continue; // versi pembanding tidak ada di CallStack.sol
    for (const b of baris) expect(sumber).toContain(b.teks.trim());
  }
});

const baris = (jual: number, besar: 1 | 10) => {
  const h = geser({ jual, besar, sumber: 'toko' });
  return [angka(h.diterima), angka(h.hargaToko, 3), angka(h.dariMeja), angka(h.untung)];
};

test('toko asli sama dengan tabel di brief', () => {
  expect(baris(0, 1)).toEqual(['0', '40', '4.000', '0']);
  expect(baris(10_000, 1)).toEqual(['200', '62,5', '6.250', '2.250']);
  expect(baris(20_000, 1)).toEqual(['333,33', '90', '9.000', '5.000']);
  expect(baris(40_000, 1)).toEqual(['500', '160', '16.000', '12.000']);
});

test('toko 10 kali sama dengan tabel di brief', () => {
  expect(baris(10_000, 10)).toEqual(['243,9', '42,025', '4.202,5', '202,5']);
  expect(baris(20_000, 10)).toEqual(['476,19', '44,1', '4.410', '410']);
  expect(baris(40_000, 10)).toEqual(['909,09', '48,4', '4.840', '840']);
});

test('harga terpasang: selalu 4.000 dan untung 0, dan rumus uji silang cocok', () => {
  for (const jual of [0, 10_000, 20_000, 40_000]) {
    for (const besar of [1, 10] as const) {
      const a: Atur = { jual, besar, sumber: 'terpasang' };
      expect([geser(a).dariMeja, geser(a).untung]).toEqual([4000, 0]);
      expect(geser(a).hargaToko).toBeCloseTo(40 * (1 + jual / (40_000 * besar)) ** 2, 9);
    }
  }
});

test('tebakan dibaca dengan koma desimal', () => {
  expect(['2.250', '2250', '202,5', ' 0 '].map(bacaAngka)).toEqual([2250, 2250, 202.5, 0]);
  expect(['', '202.5', '-1', 'abc'].map(bacaAngka)).toEqual([undefined, undefined, undefined, undefined]);
});
