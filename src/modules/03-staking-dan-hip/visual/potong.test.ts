import { expect, test } from 'vitest';
import { STAKE as STAKE_MODUL_1, TOTAL as TOTAL_MODUL_1 } from '../../01-peta-hyperliquid/visual/perjalanan';
import { diTengah, hitung, KASUS, POTONGAN, rataRata, sama, STAKE, TEBAKAN_BEBAS, TOTAL, urutkan, VALIDATOR, type IdKasus, type Potongan, type Suara } from './potong';

const s = (...n: Potongan[]) => Object.fromEntries(VALIDATOR.map((v, i) => [v, n[i]])) as Suara;
const SL2 = s(100, 50, 20, 0, 0);
const SL4 = s(100, 20, 20, 20, 20);

test('validatornya sama dengan modul 1', () => {
  expect([STAKE, TOTAL]).toEqual([STAKE_MODUL_1, TOTAL_MODUL_1]);
});

test.each([
  ['SL1', s(100, 0, 0, 0, 0), null, 0, 33.33, 0],
  ['SL2', SL2, null, 50, 48.89, 250_000],
  ['SL3', s(100, 100, 0, 0, 0), null, 100, 55.56, 500_000],
  ['SL4', SL4, null, 20, 46.67, 100_000],
  ['SL5', s(0, 100, 0, 100, 100), null, 0, 44.44, 0],
  ['SL6', s(0, 50, 50, 0, 0), null, 0, 22.22, 0],
  ['SL7', s(50, 50, 20, 0, 0), null, 50, 32.22, 250_000],
  ['SL8', SL2, 6, 50, 48.89, 250_000],
  ['SL9', SL2, 7, 50, 48.89, 0],
] as const)('%s', (_, suara, hariTarik, median, rata, dibakar) => {
  const h = hitung({ suara, hariTarik, patungan: false });
  expect(h).toMatchObject({ median, dibakar, rugiCitra: dibakar, rugiToken: 0, rasio: 1 });
  expect(rataRata(suara)).toBeCloseTo(rata, 2);
});

test('SL10: stake patungan', () => {
  expect(hitung({ suara: SL4, hariTarik: null, patungan: true })).toMatchObject({ median: 20, dibakar: 100_000, rugiCitra: 20_000, rugiToken: 80_000, rasio: 0.8 });
});

test('dari SL2, satu suara saja yang diubah', () => {
  const lewat = (hasil: Potongan) => VALIDATOR.flatMap((v) =>
    POTONGAN.filter((p) => p !== SL2[v] && diTengah({ ...SL2, [v]: p }).suara === hasil).map((p) => `${v}=${p}`));
  expect(lewat(100)).toEqual(['B=100', 'C=100']);
  expect(lewat(0)).toEqual(['A=0']);
});

test('median sama dengan definisinya untuk semua kombinasi suara', () => {
  for (let i = 0; i < 4 ** 5; i++) {
    const suara = s(...VALIDATOR.map((_, k) => POTONGAN[Math.floor(i / 4 ** k) % 4]));
    const definisi = POTONGAN.find((p) => 2 * VALIDATOR.filter((v) => suara[v] <= p).reduce((t, v) => t + STAKE[v], 0) > TOTAL);
    expect(diTengah(suara).suara).toBe(definisi);
    expect(urutkan(suara).reduce((t, b) => t + b.stake, 0)).toBe(TOTAL);
  }
});

test('jawaban setiap kasus ada di pilihannya', () => {
  const jawab = (id: IdKasus) => KASUS[id].jawaban(hitung(KASUS[id].setelan));
  expect(([1, 2, 3, 4] as const).map(jawab)).toEqual(['0', '250.000', 'Ya', 'Pemegang token']);
  for (const id of [1, 2, 3, 4] as const) expect(KASUS[id].pilihan).toContain(jawab(id));
  expect(TEBAKAN_BEBAS.pilihan).toEqual(['0', '100.000', '250.000', '500.000']);
  expect(sama(KASUS[2].setelan, KASUS[3].setelan)).toBe(false);
  expect(sama(KASUS[2].setelan, { ...KASUS[3].setelan, hariTarik: null })).toBe(true);
});
