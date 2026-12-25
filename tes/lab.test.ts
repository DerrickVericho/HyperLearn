// Aturan "done" untuk lab, berlaku otomatis bagi setiap modul.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { jalankanLab } from '../src/mesin/lab';
import { solcNode } from '../src/mesin/solc-node';

const AKAR = 'src/modules';
const modul = readdirSync(AKAR).filter((m) => existsSync(`${AKAR}/${m}/lab`));

describe.each(modul)('%s', (m) => {
  const baca = (f: string) => readFileSync(`${AKAR}/${m}/lab/${f}`, 'utf8');
  const jalan = (f: string) => jalankanLab(solcNode, baca(f), baca('tes.sol'));
  const salah = readdirSync(`${AKAR}/${m}/lab`).filter((f) => f.startsWith('salah-'));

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
