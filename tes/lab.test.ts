// Aturan "done" untuk lab, berlaku otomatis bagi setiap modul.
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
  return readdirSync(dasar, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `${dasar}/${d.name}`);
});

describe.each(lab)('%s', (folder) => {
  const baca = (f: string) => readFileSync(`${folder}/${f}`, 'utf8');
  const jalan = (f: string) => jalankanLab(solcNode, baca(f), baca('tes.sol'));
  const salah = readdirSync(folder).filter((f) => f.startsWith('salah-'));

  test('kode awal bisa di-compile tetapi gagal tes', async () => {
    const h = await jalan('awal.sol');
    expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
    expect(h.lulus).toBe(false);
  });

  test('solusi lulus semua tes', async () => {
    expect((await jalan('solusi.sol')).tes.filter((t) => !t.lulus)).toEqual([]);
  });

  test('punya minimal satu contoh jawaban salah', () => expect(salah.length).toBeGreaterThan(0));

  test.each(salah)('%s bisa di-compile dan tertangkap tes', async (f) => {
    const h = await jalan(f);
    expect(h.terkompilasi).toBe(true);
    expect(h.lulus).toBe(false);
  });
});
