import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { hitung, padaDetik, SKENARIO, type Kata, type Layar, type Skenario } from './siapa';
import { SiapaTahuApa, Tampilan } from './SiapaTahuApa';

test('tabel waktu', () => {
  expect(Object.values(SKENARIO).map((s) => [s.hash, s.blok, s.receipt, s.core, s.sumbu])).toEqual([
    [4.2, 5, 5.5, undefined, 30],
    [4.2, 5, 5.5, undefined, 30],
    [4.2, 21, 21.5, undefined, 30],
    [4.2, 52, 52.5, undefined, 60],
    [4.2, 5, 5.5, 8, 30],
  ]);
});

// Sel: kata akhir, detik muncul, lama menyesatkan ('akhir' = sampai akhir).
type Sel = [Kata, number, number | 'akhir'];
const TABEL: Record<Skenario, [Sel, Sel, Sel, Sel]> = {
  berhasil: [['Berhasil', 4.2, 0.8], ['Berhasil', 5.5, 0], ['Berhasil', 5.5, 0], ['Berhasil', 5.5, 0]],
  revert: [['Berhasil', 4.2, 'akhir'], ['Berhasil', 5.5, 'akhir'], ['Gagal', 5.5, 0], ['Gagal', 5.5, 0]],
  batal: [['Berhasil', 4.2, 'akhir'], ['Berhasil', 21.5, 'akhir'], ['Gagal', 21.5, 0], ['Gagal', 21.5, 0]],
  besar: [['Berhasil', 4.2, 47.8], ['Berhasil', 52.5, 0], ['Berhasil', 52.5, 0], ['Berhasil', 52.5, 0]],
  core: [['Berhasil', 4.2, 'akhir'], ['Berhasil', 5.5, 'akhir'], ['Berhasil', 5.5, 'akhir'], ['Gagal', 8, 0]],
};
const LAYARNYA: Layar[] = ['A', 'B', 'C', 'D'];
const sel = (s: Skenario, l: Layar, menyerah: boolean): Sel => {
  const h = hitung(s, l, menyerah);
  return [h.kata, h.muncul, h.sesat ? (h.sesat.lama ?? 'akhir') : 0];
};

test.each(Object.keys(TABEL) as Skenario[])('skenario %s', (s) => {
  expect(LAYARNYA.map((l) => sel(s, l, false))).toEqual(TABEL[s]);
});

test('menyerah hanya mengubah blok besar pada layar B, C, dan D', () => {
  for (const s of Object.keys(TABEL) as Skenario[]) {
    LAYARNYA.forEach((l, i) => {
      const kena = s === 'besar' && l !== 'A';
      expect(sel(s, l, true)).toEqual(kena ? ['Gagal', 34.2, 'akhir'] : TABEL[s][i]);
      expect(hitung(s, l, true).menyerahKena).toBe(kena);
    });
  }
});

test('yang diketahui pada satu detik', () => {
  const c = hitung('core', 'C', false);
  expect(padaDetik(c, 'core', 10)).toMatchObject({ layar: 'Berhasil', core: 'Aksi ditolak', sesat: true });
  expect(padaDetik(c, 'core', 4)).toMatchObject({ layar: undefined, sesat: false });
  expect(padaDetik(hitung('core', 'D', false), 'core', 6)).toMatchObject({ layar: 'Menunggu HyperCore', sesat: false });
  const a = hitung('besar', 'A', false);
  expect([4.2, 51.9, 52].map((t) => padaDetik(a, 'besar', t).sesat)).toEqual([true, true, false]);
  expect(padaDetik(hitung('besar', 'C', true), 'besar', 34.2).layar).toBe('Gagal');
});

test('sebelum menebak, garis waktu dan skenario lain tertutup', () => {
  const h = renderToStaticMarkup(createElement(SiapaTahuApa)).replace(/<fieldset class="v13-tebak">.*?<\/fieldset>/gs, '');
  for (const s of ['v15-garis', 'v15-ringkas', 'menyesatkan', 'Blok besar', 'Menunggu HyperCore', 'type="range"']) expect(h).not.toContain(s);
});

test('sesudah menebak, ringkasan dan kalimat menyerah tampil', () => {
  const buka = (skenario: Skenario, layar: Layar, menyerah: boolean) =>
    renderToStaticMarkup(createElement(Tampilan, { skenario, layar, menyerah, t: 10, tebakan: 0, ubah: () => {} }));
  expect(buka('besar', 'A', false)).toContain('menyesatkan selama 47,8 detik');
  expect(buka('besar', 'C', true)).toContain('bisa menyetor dua kali');
  expect(buka('besar', 'A', true)).not.toContain('bisa menyetor dua kali');
});
