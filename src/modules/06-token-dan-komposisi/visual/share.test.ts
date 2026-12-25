import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Abi, Address } from 'viem';
import { compile } from '../../../mesin/compiler';
import { AKUN_CONTOH, Simulator } from '../../../mesin/evm';
import { CORE_BAWAAN } from '../../../mesin/lab';
import { solcNode } from '../../../mesin/solc-node';
import {
  AKHIR, cerita, daftarAksi, E18, hasilBagi, jalankan, kesimpulan, KIRIMAN, milik, nilai, persis, tanpaPemilik, whype,
  type Kiriman, type Rumus, type Skenario,
} from './share';

const RUMUS: Rumus[] = ['A', 'B', 'C'];
/** 15 kombinasi: skenario 1 tidak memakai kiriman. */
const SEMUA = RUMUS.flatMap((r) => [[r, 1, 0], ...KIRIMAN.map((d) => [r, 2, d])] as [Rumus, Skenario, Kiriman][]);
/** Isi vault, semua share, share Ani, share Budi, nilai Ani, nilai Budi. */
const tabel = (r: Rumus, s: Skenario, d: Kiriman) =>
  jalankan(r, s, d).slice(1).map((k) => [k.isi, k.semua, k.share.Ani, k.share.Budi, nilai(r, k, 'Ani'), nilai(r, k, 'Budi')]);

test('skenario 1 sama dengan brief', () => {
  const [S, T] = [10n * E18, 15n * E18];
  expect(tabel('A', 1, 0)).toEqual([
    [S, S, S, 0n, S, 0n], [T, S, S, 0n, T, 0n], [2n * T, 2n * S, S, S, T, T], [T, S, 0n, S, 0n, T], [0n, 0n, 0n, 0n, 0n, 0n],
  ]);
  for (const [r, kali, lebih] of [['B', 1n, 0n], ['C', 1000n, 333n]] as const) {
    const [a, b] = [S * kali, S * kali + lebih];
    expect(tabel(r, 1, 0)).toEqual([
      [S, a, a, 0n, S, 0n], [T, a, a, 0n, T - 1n, 0n], [2n * T, a + b, a, b, T - 1n, T - 1n], [T + 1n, b, 0n, b, 0n, T], [1n, 0n, 0n, 0n, 0n, 0n],
    ]);
  }
});

test('skenario 2 dengan kiriman 10 sama dengan brief', () => {
  const [D, I] = [10n * E18 + 1n, 20n * E18 + 1n];
  const nol = [0n, 0n, 0n, 0n, 0n];
  expect(tabel('A', 2, 10)).toEqual([[1n, 1n, 0n, 1n, 0n, 1n], [D, 1n, 0n, 1n, 0n, D], [I, 1n, 0n, 1n, 0n, I], [0n, ...nol], [0n, ...nol]]);
  const t = 6666666666666666667n;
  expect(tabel('B', 2, 10)).toEqual([
    [1n, 1n, 0n, 1n, 0n, 1n], [D, 1n, 0n, 1n, 0n, 5n * E18 + 1n], [I, 2n, 1n, 1n, t, t], [2n * t, 1n, 1n, 0n, t, 0n], [t, ...nol],
  ]);
  expect(tabel('C', 2, 10)).toEqual([
    [1n, 1000n, 0n, 1000n, 0n, 1n], [D, 1000n, 0n, 1000n, 0n, 5n * E18 + 1n],
    [I, 2999n, 1999n, 1000n, 9997499374843710928n, 5001250312578144536n],
    [14998749687421855465n, 1999n, 1999n, 0n, 9997499374843710929n, 0n], [5001250312578144536n, ...nol],
  ]);
});

test('hasil akhir skenario 2 sama dengan brief, dalam wei', () => {
  const akhir = RUMUS.flatMap((r) => KIRIMAN.map((d) => {
    const k = jalankan(r, 2, d);
    const ubah = (o: 'Ani' | 'Budi') => k[AKHIR].tangan[o] - k[0].tangan[o];
    return [r, d, ubah('Ani'), ubah('Budi'), k[AKHIR].isi];
  }));
  expect(akhir).toEqual([
    ['A', 0, 0n, 0n, 0n],
    ['A', 5, -2499999999999999999n, 2499999999999999999n, 0n],
    ['A', 10, -10000000000000000000n, 10000000000000000000n, 0n],
    ['A', 20, -10000000000000000000n, 10000000000000000000n, 0n],
    ['B', 0, 0n, 0n, 0n],
    ['B', 5, -999999999999999999n, -2000000000000000001n, 3000000000000000000n],
    ['B', 10, -3333333333333333333n, -3333333333333333334n, 6666666666666666667n],
    ['B', 20, -10000000000000000000n, -5000000000000000000n, 15000000000000000000n],
    ['C', 0, 0n, 0n, 0n],
    ['C', 5, -833472245374228n, -2499583263877312887n, 2500416736122687115n],
    ['C', 10, -2500625156289071n, -4998749687421855465n, 5001250312578144536n],
    ['C', 20, -6668889629876625n, -9996665555185061688n, 10003334444814938313n],
  ]);
});

test.each(SEMUA)('rumus %s, skenario %s, kiriman %s: uang tidak bertambah atau hilang', (r, s, d) => {
  const daftar = jalankan(r, s, d);
  const jumlah = (k: (typeof daftar)[0]) => k.isi + k.tangan.Ani + k.tangan.Budi + k.tangan.Citra;
  for (const k of daftar) {
    expect(jumlah(k)).toBe(jumlah(daftar[0]));
    expect(nilai(r, k, 'Ani') + nilai(r, k, 'Budi')).toBeLessThanOrEqual(k.isi);
    // Batang di layar: semua potongannya berjumlah sama dengan uang yang ada.
    expect(milik(r, k, 'Ani') + milik(r, k, 'Budi') + milik(r, k, 'Citra') + tanpaPemilik(r, k)).toBe(jumlah(k));
  }
});

test('model sama dengan kontrak contoh di setiap langkah', async () => {
  const h = await compile(solcNode, { 'A.sol': readFileSync(new URL('../contoh/HitungShare.sol', import.meta.url), 'utf8') });
  expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
  const A = AKUN_CONTOH;
  const tk = h.kontrak['A.sol:TokenUji'];
  for (const [r, s, d] of SEMUA) {
    const vk = h.kontrak[`A.sol:Vault${r}`];
    const sim = await Simulator.buat(CORE_BAWAAN);
    const t = await sim.deploy(tk);
    const v = await sim.deploy(vk, [t]);
    const baca = async (al: Address, abi: Abi, fn: string, a: unknown[] = []) => (await sim.panggil(al, abi, fn, a)).nilai as bigint;
    const daftar = jalankan(r, s, d);
    for (const o of ['Ani', 'Budi', 'Citra'] as const) {
      await sim.panggil(t, tk.abi, 'cetak', [A[o], daftar[0].tangan[o]]);
      await sim.panggil(t, tk.abi, 'approve', [v, 100n * E18], { dari: A[o] });
    }
    for (const [i, a] of daftarAksi(s, d).entries()) {
      const dari = A[a.siapa];
      const hasil = a.jenis === 'setor' ? await sim.panggil(v, vk.abi, 'deposit', [a.jumlah, dari], { dari })
        : a.jenis === 'kirim' ? await sim.panggil(t, tk.abi, 'transfer', [v, a.jumlah], { dari })
        : await sim.panggil(v, vk.abi, 'redeem', [await baca(v, vk.abi, 'balanceOf', [dari]), dari, dari], { dari });
      expect(hasil.berhasil).toBe(true);
      const k = daftar[i + 1];
      const saldo = (o: 'Ani' | 'Budi' | 'Citra') => baca(t, tk.abi, 'balanceOf', [A[o]]);
      const share = (o: 'Ani' | 'Budi') => baca(v, vk.abi, 'balanceOf', [A[o]]);
      expect([k.isi, k.semua, k.share.Ani, k.share.Budi, k.tangan.Ani, k.tangan.Budi, k.tangan.Citra, nilai(r, k, 'Ani'), nilai(r, k, 'Budi')]).toEqual([
        await baca(t, tk.abi, 'balanceOf', [v]), await baca(v, vk.abi, 'totalSupply'), await share('Ani'), await share('Budi'),
        await saldo('Ani'), await saldo('Budi'), await saldo('Citra'),
        await baca(v, vk.abi, 'convertToAssets', [k.share.Ani]), await baca(v, vk.abi, 'convertToAssets', [k.share.Budi]),
      ]);
    }
  }
}, 120_000);

test('rumus C butuh kiriman sekitar 20.000 WHYPE supaya Ani mendapat 0 share', () => {
  // Hitungan yang sama dengan langkah 3, dengan kiriman yang tidak ada di pilihan.
  const dapat = (d: bigint) => (10n * E18 * 2000n) / (d * E18 + 2n);
  expect([dapat(19_999n), dapat(20_000n)]).toEqual([1n, 0n]);
});

test('angka di layar tidak menghilangkan jumlah kecil', () => {
  expect([0n, 1n, 1500n, 833472245374228n, E18, 15n * E18 - 1n, 6666666666666666667n].map(whype))
    .toEqual(['0 WHYPE', '1 wei', '1.500 wei', '0,0008 WHYPE', '1 WHYPE', '15 WHYPE', '6,6667 WHYPE']);
  expect([0n, 1999n, 10n * E18, 10n ** 22n + 333n, 14998749687421855465n].map(persis))
    .toEqual(['0', '1.999', '10 × 10¹⁸', '10.000 × 10¹⁸ + 333', '14.998.749.687.421.855.465']);
  expect(hasilBagi(jalankan('A', 2, 10)[3].hitungan!)).toBe('0,9999…');
  expect(hasilBagi(jalankan('B', 2, 10)[3].hitungan!)).toBe('1,9999…');
  expect(hasilBagi(jalankan('A', 1, 0)[3].hitungan!)).toBe('10 × 10¹⁸');
  expect(hasilBagi(jalankan('B', 2, 10)[5].hitungan!)).toBe('6.666.666.666.666.666.667,5');
  expect(hasilBagi(jalankan('B', 1, 0)[3].hitungan!)).toBe('10 × 10¹⁸ + 0,3333…');
  expect(hasilBagi(jalankan('C', 1, 0)[3].hitungan!)).toBe('10.000 × 10¹⁸ + 333,3333…');
});

test('penilaian hanya ada di teks langkah terakhir', () => {
  const nilaian = /serang|aman|korban|rugi|untung|inflasi|OpenZeppelin/i;
  for (const [r, s, d] of SEMUA) {
    for (let i = 0; i <= AKHIR; i++) expect(cerita(r, s, d, i)).not.toMatch(nilaian);
    if (s === 2 && d) expect(kesimpulan(r, s, d)).toMatch(nilaian);
  }
});
