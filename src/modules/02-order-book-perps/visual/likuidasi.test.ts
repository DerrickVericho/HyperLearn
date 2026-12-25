import { describe, expect, it } from 'vitest';
import { buka, hargaBatas, hitung, kirimLikuidasi, RATE, RATE_BACKSTOP, type Arah, type Status } from './likuidasi';

/** Toleransi relatif 1e-6; angka di brief dibulatkan 6 desimal. */
const dekat = (a: number | null | undefined, b: number) => expect(Math.abs(a! - b)).toBeLessThanOrEqual(Math.max(1e-6 * Math.abs(b), 1e-9));

it.each<[string, Arah, number, number, number, number]>([
  ['LQ1 long 10x', 1, 10, 94.736842, 93.103448, 90],
  ['LQ2 short 10x', -1, 10, 104.761905, 106.451613, 110],
  ['LQ3 long 5x', 1, 5, 84.210526, 82.758621, 80],
  ['LQ3b short 3x', -1, 3, 126.984127, 129.032258, 133.333333],
])('%s', (_, arah, leverage, likuidasi, backstop, nol) => {
  const p = buka(arah, 100, 10, leverage);
  dekat(hargaBatas(p, RATE), likuidasi);
  dekat(hargaBatas(p, RATE_BACKSTOP), backstop);
  dekat(hargaBatas(p, 0), nol);
});
it('LQ3c long 1x tidak punya harga batas', () => {
  for (const r of [RATE, RATE_BACKSTOP, 0]) expect(hargaBatas(buka(1, 100, 10, 1), r)).toBeNull();
});

it.each<[Arah, number, number, number, number, Status]>([
  [1, 95, 50, 47.5, 31.666667, 'aman'],
  [1, 94, 40, 47, 31.333333, 'book'],
  [1, 93, 30, 46.5, 31, 'backstop'],
  [1, 89, -10, 44.5, 29.666667, 'adl'],
  [-1, 105, 50, 52.5, 35, 'book'],
  [-1, 107, 30, 53.5, 35.666667, 'backstop'],
])('LQ4 arah %i mark %i', (arah, mark, equity, maintenance, backstop, status) => {
  const h = hitung(buka(arah, 100, 10, 10), mark);
  dekat(h.equity, equity);
  dekat(h.maintenance, maintenance);
  dekat(h.backstop, backstop);
  expect(h.status).toBe(status);
});

describe('order likuidasi', () => {
  const kecil = buka(1, 100, 10, 10);
  const besar = buka(1, 100, 2000, 10);
  it('LQ5 posisi kecil', () => {
    const r = kirimLikuidasi(kecil, 94, 0.005, 1);
    expect([r.order, r.terisi, r.sebagian]).toEqual([10, 10, false]);
    dekat(r.hargaFill, 93.53);
    dekat(r.sisaMargin, 35.3);
  });
  it('LQ6 book tipis', () => {
    const r = kirimLikuidasi(kecil, 94, 0.005, 0.5);
    expect([r.terisi, r.posisi.ukuran, r.posisi.cooldown, r.sisaMargin]).toEqual([5, 5, true, undefined]);
    dekat(r.posisi.margin, 67.65);
    const h = hitung(r.posisi, 94);
    dekat(h.equity, 37.65);
    dekat(h.maintenance, 23.5);
    expect(h.status).toBe('aman');
  });
  it('LQ7 kondisi awal', () => {
    const h = hitung(besar, 94);
    dekat(besar.margin, 20_000);
    dekat(h.equity, 8_000);
    dekat(h.notional, 188_000);
    dekat(h.maintenance, 9_400);
    dekat(h.backstop, 6_266.666667);
  });
  it.each<[number, number, number, Status]>([[0, 94, 8000, 'aman'], [0.01, 93.06, 7624, 'aman'], [0.02, 92.12, 7248, 'book']])(
    'LQ7 slippage %f', (slippage, fill, equity, status) => {
      const r = kirimLikuidasi(besar, 94, slippage, 1);
      expect([r.order, r.posisi.ukuran, r.sebagian]).toEqual([400, 1600, true]);
      dekat(r.hargaFill, fill);
      const h = hitung(r.posisi, 94);
      dekat(h.equity, equity);
      dekat(h.maintenance, 7520);
      expect(h.status).toBe(status);
      if (slippage === 0) {
        dekat(r.posisi.margin, 17_600);
        dekat(hargaBatas(r.posisi, RATE), 93.684211);
      }
    });
  it('LQ8 cooldown', () => {
    const lanjut = kirimLikuidasi(besar, 94, 0.02, 1).posisi;
    dekat(hitung(lanjut, 94).notional, 150_400);
    const r = kirimLikuidasi(lanjut, 94, 0.02, 1);
    expect([r.order, r.sebagian]).toEqual([1600, false]);
    dekat(r.sisaMargin, 4240);
    expect(kirimLikuidasi({ ...lanjut, cooldown: false }, 94, 0.02, 1).order).toBe(320);
  });
  it('tanpa fill, cooldown tidak menyala', () => expect(kirimLikuidasi(besar, 94, 0, 0).posisi).toEqual(besar));
  it('slippage besar bisa membuat sisa margin negatif', () => expect(kirimLikuidasi(kecil, 94, 0.05, 1).sisaMargin).toBeLessThan(0));
  it('pembulatan lot tidak kehilangan 0.01', () => expect(kirimLikuidasi(buka(1, 100, 100, 10), 94, 0, 0.29).terisi).toBe(29));
});
