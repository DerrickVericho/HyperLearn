// Mesin lab TypeScript, lalu aturan "done" untuk setiap lab TypeScript di modul. Padanannya untuk Solidity ada di lab.ts.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { jalankanLabTs } from '../src/mesin/lab-ts';

const LUAS = 'export let hitung = 0;\nexport function luas(p: number, l: number): number { hitung++; return p * l; }\n';

test('menjalankan tes sinkron dan async, dan memuat ulang kode untuk tiap tes', async () => {
  const tes = `import { hitung, luas } from './lab';
    import { keccak256 } from 'viem';
    import { privateKeyToAccount } from 'viem/accounts';
export function test_a() { luas(2, 3); if (hitung !== 1) throw new Error('hitung ' + hitung); }
export async function test_b() { await null; luas(2, 3); if (hitung !== 1) throw new Error('hitung ' + hitung); }
export function test_c() { throw new Error('field salah'); }
export function test_d() { if (keccak256('0x').length !== 66 || !privateKeyToAccount) throw new Error('viem'); }`;
  const h = await jalankanLabTs(LUAS, tes);
  expect(h.galat).toEqual([]);
  expect(h.tes).toEqual([
    { nama: 'test_a', lulus: true },
    { nama: 'test_b', lulus: true },
    { nama: 'test_c', lulus: false, sebab: 'field salah' },
    { nama: 'test_d', lulus: true },
  ]);
});

test('galat tipe menyebut baris kode pelajar, dan tes tidak dijalankan', async () => {
  const h = await jalankanLabTs('const a = 1;\nexport const b: string = a;', "import { b } from './lab';\nexport function test_a() { b; }");
  expect(h.terkompilasi).toBe(false);
  expect(h.galat[0].pesan).toMatch(/^Baris 2, kolom 14: Type 'number' is not assignable to type 'string'/);
});

const AKAR = 'src/modules';
const lab = readdirSync(AKAR).flatMap((m) => {
  const dasar = `${AKAR}/${m}/lab`;
  if (!existsSync(dasar)) return [];
  return readdirSync(dasar, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`${dasar}/${d.name}/tes.ts`)).map((d) => `${dasar}/${d.name}`);
});

for (const folder of lab) describe(folder, () => {
  const baca = (f: string) => readFileSync(`${folder}/${f}`, 'utf8');
  const jalan = (f: string) => jalankanLabTs(baca(f), baca('tes.ts'));
  const isi = readdirSync(folder);
  const salah = isi.filter((f) => f.startsWith('salah-'));

  test('kode awal lolos pemeriksaan tipe tetapi gagal tes', async () => {
    const h = await jalan('awal.ts');
    expect(h.galat).toEqual([]);
    expect(h.lulus).toBe(false);
  });
  test.each(['solusi.ts', ...isi.filter((f) => f.startsWith('benar-'))])('%s lulus semua tes', async (f) => {
    const h = await jalan(f);
    expect(h.galat).toEqual([]);
    expect(h.tes.filter((t) => !t.lulus)).toEqual([]);
  });
  test('punya minimal satu contoh jawaban salah', () => expect(salah.length).toBeGreaterThan(0));
  test.each(salah)('%s lolos pemeriksaan tipe dan tertangkap tes', async (f) => {
    const h = await jalan(f);
    expect(h.galat).toEqual([]);
    expect(h.lulus).toBe(false);
  });
});
