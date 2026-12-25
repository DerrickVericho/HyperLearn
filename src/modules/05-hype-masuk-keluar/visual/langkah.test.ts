import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { compile } from '../../../mesin/compiler';
import { AKUN_CONTOH, Simulator } from '../../../mesin/evm';
import { CORE_BAWAAN } from '../../../mesin/lab';
import { solcNode } from '../../../mesin/solc-node';
import { AKHIR, BARIS_CALL, BARIS_TRY, jumlahCatatan, KODE, kurang, LANGKAH, tumpukan, type Versi } from './langkah';

const SUMBER = readFileSync(new URL('../contoh/TarikBerulang.sol', import.meta.url), 'utf8');
const HYPE = 10n ** 18n;
const VERSI: Versi[] = ['A', 'B'];
const ringkas = (v: Versi) => LANGKAH[v].map((s) => [s.kedalaman, s.isiCelengan, s.tanganBudi, s.catatanBudi, s.catatanAni]);

test('langkah sama dengan tabel di brief', () => {
  expect(ringkas('A')).toEqual([
    [0, 3, 0, 1, 2], [1, 3, 0, 1, 2], [2, 2, 1, 1, 2], [3, 2, 1, 1, 2], [4, 1, 2, 1, 2],
    [5, 1, 2, 1, 2], [6, 0, 3, 1, 2], [6, 0, 3, 1, 2], [5, 0, 3, 0, 2], [1, 0, 3, 0, 2],
  ]);
  expect(ringkas('B')).toEqual([
    [0, 3, 0, 1, 2], [1, 3, 0, 1, 2], [1, 3, 0, 0, 2], [2, 2, 1, 0, 2], [3, 2, 1, 0, 2], [2, 2, 1, 0, 2], [1, 2, 1, 0, 2],
  ]);
});

test.each(VERSI)('versi %s: HYPE tidak bertambah atau hilang di langkah mana pun', (v) => {
  for (const s of LANGKAH[v]) expect(s.isiCelengan + s.tanganBudi).toBe(3);
});

test('isi celengan lebih kecil dari catatan mulai langkah 2 di versi A, dan tidak pernah di versi B', () => {
  expect(LANGKAH.A.map(kurang)).toEqual(LANGKAH.A.map((_, i) => i >= 2));
  expect([LANGKAH.A[2].isiCelengan, jumlahCatatan(LANGKAH.A[2])]).toEqual([2, 3]);
  expect(LANGKAH.B.some(kurang)).toBe(false);
});

test.each(VERSI)('versi %s: hasil akhir sama dengan kontrak contoh di simulator', async (v) => {
  const h = await compile(solcNode, { 'T.sol': SUMBER });
  expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
  const K = h.kontrak[`T.sol:Celengan${v}`];
  const P = h.kontrak['T.sol:Penarik'];
  const { Ani, Budi } = AKUN_CONTOH;
  const sim = await Simulator.buat(CORE_BAWAAN);
  const celengan = await sim.deploy(K);
  const penarik = await sim.deploy(P, [celengan], 0n, Budi);
  expect((await sim.panggil(celengan, K.abi, 'setor', [], { dari: Ani, nilai: 2n * HYPE })).berhasil).toBe(true);
  expect((await sim.panggil(penarik, P.abi, 'mulai', [], { dari: Budi, nilai: HYPE })).berhasil).toBe(true);
  const catatan = async (a: string) => (await sim.panggil(celengan, K.abi, 'saldo', [a])).nilai as bigint;

  const akhir = LANGKAH[v].at(-1)!;
  expect([await sim.saldo(celengan), await sim.saldo(penarik), await catatan(penarik), await catatan(Ani)])
    .toEqual([akhir.isiCelengan, akhir.tanganBudi, akhir.catatanBudi, akhir.catatanAni].map((n) => BigInt(n) * HYPE));
  expect([akhir.isiCelengan, akhir.tanganBudi, akhir.catatanBudi, akhir.catatanAni]).toEqual(v === 'A' ? [0, 3, 0, 2] : [2, 1, 0, 2]);
});

test('kode yang ditampilkan sama dengan kontrak contoh, dan baris tunggunya benar', () => {
  const rapat = (s: string) => s.replace(/\s+/g, ' ');
  const [, a, b, budi] = SUMBER.split(/^contract /m);
  for (const [sumber, kode] of [[a, KODE.A], [b, KODE.B], [budi, KODE.budi]] as const) expect(rapat(sumber)).toContain(rapat(kode.join('\n')));
  for (const v of VERSI) expect(KODE[v][BARIS_CALL[v] - 1]).toContain('.call{value');
  expect(KODE.budi[BARIS_TRY - 1]).toContain('try ');
});

test('tumpukan bergantian dari luar ke dalam', () => {
  expect(tumpukan('A', 5).map((p) => p.nama)).toEqual(['tarikSemua() ke-1', 'receive() ke-1', 'tarikSemua() ke-2', 'receive() ke-2', 'tarikSemua() ke-3']);
  expect(tumpukan('B', 3).map((p) => p.rincian)).toEqual(['jumlah = 1', '', 'jumlah = 0']);
});

test('penilaian versi hanya ada di teks langkah terakhir', () => {
  const nilai = /aman|rentan|reentrancy/i;
  for (const v of VERSI) {
    for (const s of LANGKAH[v]) expect(`${s.aksi} ${s.hasil} ${s.status}`).not.toMatch(nilai);
    expect(AKHIR[v]).toMatch(nilai);
  }
});
