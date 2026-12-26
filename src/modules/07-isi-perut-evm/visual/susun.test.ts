import { expect, test } from 'vitest';
import { compile } from '../../../mesin/compiler';
import { solcNode } from '../../../mesin/solc-node';
import { GAS_PER_SLOT, geser, jumlahSlot, PALING_SEDIKIT, susun, VARIABEL, yangPindahSlot, type Variabel } from './susun';

const permutasi = <T,>(a: T[]): T[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => permutasi(a.toSpliced(i, 1)).map((p) => [x, ...p])));
const SEMUA = permutasi(VARIABEL);
const urut = (nama: string) => nama.split(' ').map((n) => VARIABEL.find((v) => v.nama === n)!);

test('letak di 120 urutan sama dengan storageLayout solc', async () => {
  const sumber = SEMUA.map((p, i) => `contract K${i} { ${p.map((v) => `${v.tipe} ${v.nama};`).join(' ')} }`).join('\n');
  const { berhasil, kontrak } = await compile(solcNode, { 'A.sol': `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.28;\n${sumber}` });
  expect(berhasil).toBe(true);
  expect(SEMUA).toHaveLength(120);
  SEMUA.forEach((p, i) => {
    const dariSolc = kontrak[`A.sol:K${i}`].tataLetak.storage.map((s) => [s.label, Number(s.slot), s.offset]);
    expect(susun(p).map((v) => [v.nama, v.slot, v.letak])).toEqual(dariSolc);
  });
}, 60_000);

test('contoh dari brief', () => {
  expect(jumlahSlot(VARIABEL)).toBe(5);
  expect(jumlahSlot(urut('aktif pemilik saldo bukaPada target'))).toBe(4);
  expect(jumlahSlot(urut('saldo target pemilik bukaPada aktif'))).toBe(3);
  expect(5 * GAS_PER_SLOT).toBe(110_500); // terukur 110.845
});

test('36 urutan memakai 3 slot, 72 memakai 4, 12 memakai 5', () => {
  const hitung: Record<number, number> = {};
  for (const p of SEMUA) hitung[jumlahSlot(p)] = (hitung[jumlahSlot(p)] ?? 0) + 1;
  expect(hitung).toEqual({ 3: 36, 4: 72, 5: 12 });
  expect(PALING_SEDIKIT).toBe(3);
});

test('geser menukar tetangga, berhenti di ujung, dan melaporkan yang pindah slot', () => {
  const nama = (u: Variabel[]) => u.map((v) => v.nama).join(' ');
  expect(nama(geser(VARIABEL, 'pemilik', -1))).toBe('aktif pemilik saldo target bukaPada');
  expect(geser(VARIABEL, 'aktif', -1)).toBe(VARIABEL);
  expect(geser(VARIABEL, 'bukaPada', 1)).toBe(VARIABEL);
  // pemilik naik: ia masuk ke slot 0 bersama aktif, dan semua di bawahnya maju satu slot, kecuali saldo.
  expect(yangPindahSlot(VARIABEL, geser(VARIABEL, 'pemilik', -1))).toEqual(['pemilik', 'target', 'bukaPada']);
});
