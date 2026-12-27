import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { DiManaUangnya, Tampilan as Uang } from './DiManaUangnya';
import { untungRugi } from './format';
import { hitung } from './harga';
import { HargaMana, Tampilan as Harga } from './HargaMana';
import { akibat, keadaan, nilaiVault, type Cara } from './uang';

const CARA: Cara[] = ['benar', 'lupa', 'ditambah'];
const bulat = (x: number) => Math.round(x * 1e4) / 1e4 + 0;

describe('DiManaUangnya', () => {
  // langkah, EVM, di jalan, Core, benar, lupa, ditambah, tertunda
  test.each([
    [0, 1000, 0, 0, 1000, 1000, 1000, false],
    [1, 600, 400, 0, 1000, 600, 1000, true],
    [2, 600, 0, 400, 1000, 1000, 1400, true],
    [3, 600, 0, 400, 1000, 1000, 1000, false],
    [4, 600, 0, 400, 1000, 1000, 1200, true],
    [5, 600, 200, 200, 1000, 800, 1000, true],
    [6, 800, 0, 200, 1000, 1000, 1200, true],
    [7, 800, 0, 200, 1000, 1000, 1000, false],
  ])('langkah %i', (n, evm, jalan, core, benar, lupa, ditambah, tertunda) => {
    const k = keadaan(n);
    expect([k.evm, k.jalan, k.core]).toEqual([evm, jalan, core]);
    expect(CARA.map((c) => nilaiVault(c, n))).toEqual([benar, lupa, ditambah]);
    expect(k.tertunda > 0).toBe(tertunda);
  });

  test.each([[5, 1200], [6, 1200], [7, 1000]])('penarikan gagal diam-diam, langkah %i', (n, ditambah) => {
    expect(keadaan(n, true)).toMatchObject({ evm: 600, jalan: 0, core: 400 });
    expect(CARA.map((c) => nilaiVault(c, n, true))).toEqual([1000, 1000, ditambah]);
  });

  // terbaca, share Budi, nilai akhir, untung Budi, Citra, selisih Ani
  test.each([
    [600, 166.6667, 157.1429, 57.1429, 60, 40],
    [800, 125, 122.2222, 22.2222, 80, 20],
    [1000, 100, 100, 0, 100, 0],
    [1200, 83.3333, 84.6154, -15.3846, 120, -20],
    [1400, 71.4286, 73.3333, -26.6667, 140, -40],
  ])('terbaca %i', (terbaca, ...harapan) => {
    expect(Object.values(akibat(terbaca)).map(bulat)).toEqual(harapan);
  });

  const layar = (k: Partial<Parameters<typeof Uang>[0]>) =>
    renderToStaticMarkup(createElement(Uang, { langkah: 1, cara: 'lupa', gagal: false, tutup: false, ubah: () => {}, ...k }));

  test('akibat langkah 1 tertutup sampai menebak', () => {
    for (const cara of CARA) {
      const html = layar({ cara });
      expect(html).toContain('Akibatnya masih tertutup');
      expect(html).not.toMatch(/157,1429|166,6667|Share untuk Budi|untung 5|Ditolak/);
    }
    expect(layar({ tebakan: 1 })).toContain('untung 57,1429');
    expect(layar({ tebakan: 0, tutup: true })).toContain('Ditolak:');
    expect(renderToStaticMarkup(createElement(DiManaUangnya))).toContain('Langkah 0 dari 7');
  });
});

describe('HargaMana', () => {
  const pasang = (r: { penyetor: number; penarik: number }) => [bulat(r.penyetor), bulat(r.penarik)];

  // g%, d%, V, oracle saja, tengah buku, [rendah, tinggi, penyetor, penarik] dua sisi (null = berhenti)
  test.each([
    [0, 0, 1000, [0, 0], [0, 0], [999.9286, 1000.0714, -0.0357, -0.0357]],
    [-1, 0, 1005.0505, [2.5253, -2.5253], [0, 0], [1000, 1005.1234, -0.0364, -2.5253]],
    [1, 0, 995.0495, [-2.4752, 2.4752], [0, 0], [994.9795, 1000, -2.4752, -0.035]],
    [0, 1.5, 1000, [0, 0], [3.7083, -3.6946], [992.5415, 1000, 0, -3.7292]],
    [0, -1.5, 1000, [0, 0], [-3.7927, 3.8071], [1000, 1007.6878, -3.8292, 0]],
    [-1, 1, 1005.0505, [2.5253, -2.5253], [2.5002, -2.5003], [999.9786, 1000.1215, 2.4644, -2.536]],
    [1, -1, 995.0495, [-2.4752, 2.4752], [-2.5002, 2.5003], [999.9786, 1000.1215, -2.5358, 2.4645]],
    [1.5, 1.5, 992.6108, [-3.6946, 3.6946], [3.6669, -3.64], null],
    [-1.5, -1.5, 1007.6142, [3.8071, -3.8071], [-3.8357, 3.8651], null],
  ])('g %f%%, d %f%%', (g, d, v, oracle, tengah, dua) => {
    const h = hitung(g / 100, d / 100);
    expect(bulat(h.wajar)).toBe(v);
    expect(pasang(h.oracle)).toEqual(oracle);
    expect(pasang(h.tengah)).toEqual(tengah);
    expect(h.berhenti).toBe(dua === null);
    expect(h.dua && [bulat(h.dua.rendah), bulat(h.dua.tinggi), ...pasang(h.dua)]).toEqual(dua);
  });

  const layar = (k: Partial<Parameters<typeof Harga>[0]>) =>
    renderToStaticMarkup(createElement(Harga, { g: -10, d: 0, ubah: () => {}, ...k }));

  test('hasil tertutup sampai menebak', () => {
    const awal = renderToStaticMarkup(createElement(HargaMana));
    expect(awal).not.toMatch(/untung [0-9]|rugi [0-9]|2,5253|1\.005|Nilai wajar|sepakat/);
    expect(awal.match(/type="range"[^>]*disabled/g)).toHaveLength(2);
    expect(layar({ tebakan: 0 })).toContain('untung 2,5253');
    expect(layar({ tebakan: 0, g: 15, d: 15 })).toContain('Berhenti.');
  });

  test('kata untung dan rugi', () => {
    expect([untungRugi(-0.00001), untungRugi(2.5), untungRugi(-0.0357)]).toEqual(['impas', 'untung 2,5', 'rugi 0,0357']);
  });
});
