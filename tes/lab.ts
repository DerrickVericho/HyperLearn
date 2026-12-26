// Aturan "done" untuk lab, berlaku otomatis bagi setiap modul.
// Dibagi ke sembilan file lab-N.test.ts, karena Vitest hanya menjalankan file yang berbeda secara bersamaan.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { jalankanLab } from '../src/mesin/lab';
import { solcNode } from '../src/mesin/solc-node';

const AKAR = 'src/modules';
// Satu modul boleh punya satu lab (lab/awal.sol) atau beberapa lab bertahap (lab/1-nama/awal.sol).
const lab = readdirSync(AKAR).flatMap((m) => {
  const dasar = `${AKAR}/${m}/lab`;
  if (!existsSync(dasar)) return [];
  if (existsSync(`${dasar}/tes.sol`)) return [dasar];
  return readdirSync(dasar, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`${dasar}/${d.name}/tes.sol`)).map((d) => `${dasar}/${d.name}`);
});

export const ujiLab = (bagian: number) => describe.each(lab.filter((_, i) => i % 9 === bagian))('%s', (folder) => {
  const baca = (f: string) => readFileSync(`${folder}/${f}`, 'utf8');
  const jalan = (f: string) => jalankanLab(solcNode, baca(f), baca('tes.sol'));
  const salah = readdirSync(folder).filter((f) => f.startsWith('salah-'));

  test('kode awal bisa di-compile tetapi gagal tes', async () => {
    const h = await jalan('awal.sol');
    expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
    expect(h.lulus).toBe(false);
  });

  // benar-*.sol: jawaban benar yang bentuknya berbeda. Menjaga supaya tes tidak terlalu ketat.
  test.each(['solusi.sol', ...readdirSync(folder).filter((f) => f.startsWith('benar-'))])('%s lulus semua tes', async (f) => {
    const h = await jalan(f);
    expect(h.tes.filter((t) => !t.lulus)).toEqual([]);
    expect(h.lulus).toBe(true);
  });

  test('punya minimal satu contoh jawaban salah', () => expect(salah.length).toBeGreaterThan(0));

  test.each(salah)('%s bisa di-compile dan tertangkap tes', async (f) => {
    const h = await jalan(f);
    expect(h.terkompilasi).toBe(true);
    expect(h.lulus).toBe(false);
  });
});
