import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import KurvaPool from './KurvaPool';
import LpVsSimpan from './LpVsSimpan';
import PosisiPinjaman from './PosisiPinjaman';
import { BATAS_SEBELUM_TEBAK, swap, titikKurva } from './kurva';
import { dariPosisi, kePosisi, LANGKAH, posisiLp } from './lp';
import { HARGA_LIKUIDASI, HARGA_MACET, likuidasi } from './pinjaman';

/** Toleransi setengah angka terakhir yang ditulis di brief. */
function cocok(nilai: number, tulisan: string) {
  const desimal = tulisan.split(',')[1]?.length ?? 0;
  const harap = Number(tulisan.replaceAll('.', '').replace(',', '.'));
  expect(Math.abs(nilai - harap), `${nilai} vs ${tulisan}`).toBeLessThanOrEqual(0.5 * 10 ** -desimal + 1e-9);
}
const baris = (tabel: string) => tabel.trim().split('\n').map((b) => b.trim().split(/\s+/));

test('swap tanpa fee: tabel brief', () => {
  for (const [jual, keluar, rata, sesudah, dampak] of baris(`
    100 2,4938 40,1 40,2002 0,249
    1000 24,3902 41 42,025 2,439
    5000 111,1111 45 50,625 11,111
    10000 200 50 62,5 20
    20000 333,3333 60 90 33,333
    40000 500 80 160 50`)) {
    const s = swap(Number(jual), false);
    cocok(s.keluar, keluar);
    cocok(s.rataRata, rata);
    cocok(s.hargaSesudah, sesudah);
    cocok(s.dampak, dampak);
    cocok(s.k, '40.000.000');
  }
});

test('swap dengan fee 0,3%: tabel brief', () => {
  for (const [jual, keluar, rata, sesudah, selisih, k] of baris(`
    1000 24,3189 41,1204 42,0219 2,725 40.002.927
    10000 199,5197 50,1204 62,4625 20,192 40.024.014
    20000 332,6660 60,1204 89,9100 33,467 40.040.040
    40000 499,2489 80,1204 159,7600 50,075 40.060.090`)) {
    const s = swap(Number(jual), true);
    cocok(s.keluar, keluar);
    cocok(s.rataRata, rata);
    cocok(s.hargaSesudah, sesudah);
    cocok(s.dampak, selisih);
    cocok(s.k, k);
  }
});

test('LP dibanding disimpan: tabel brief', () => {
  for (const [m, harga, hype, usdc, lp, simpan, selisih] of baris(`
    0.25 10 2.000 20.000 40.000 50.000 -20,000
    0.5 20 1.414,21 28.284,27 56.568,54 60.000 -5,719
    0.8 32 1.118,03 35.777,09 71.554,18 72.000 -0,619
    1 40 1.000 40.000 80.000 80.000 0
    1.25 50 894,43 44.721,36 89.442,72 90.000 -0,619
    1.5 60 816,50 48.989,79 97.979,59 100.000 -2,020
    2 80 707,11 56.568,54 113.137,08 120.000 -5,719
    3 120 577,35 69.282,03 138.564,06 160.000 -13,397
    4 160 500 80.000 160.000 200.000 -20,000
    5 200 447,21 89.442,72 178.885,44 240.000 -25,464`)) {
    const p = posisiLp(Number(m));
    cocok(p.harga, harga);
    cocok(p.hype, hype);
    cocok(p.usdc, usdc);
    cocok(p.lp, lp);
    cocok(p.simpan, simpan);
    cocok(p.selisih, selisih);
  }
  cocok(posisiLp(2).feeImpas, '6.862,92');
});

test('penggeser logaritma mencakup 0,25x sampai 5x dan tidak macet', () => {
  expect([dariPosisi(0), dariPosisi(LANGKAH)]).toEqual([0.25, expect.closeTo(5, 9)]);
  for (let p = 0; p <= LANGKAH; p++) expect(kePosisi(dariPosisi(p))).toBe(p);
});

test('posisi sehat di 40, 36, 33, dan tepat 32', () => {
  for (const [harga, hf] of baris(`
    40 1,25
    36 1,125
    33 1,03125
    32 1`)) {
    const l = likuidasi(Number(harga));
    cocok(l.hf, hf);
    expect([l.bisa, l.dibayar, l.diambil, l.untung, l.macet]).toEqual([false, 0, 0, 0, 0]);
  }
  expect([HARGA_LIKUIDASI, HARGA_MACET]).toEqual([32, 25.92]);
});

test('likuidasi: tabel brief', () => {
  for (const [harga, hf, dibayar, diambil, kembali, nilaiKembali, untung, macet] of baris(`
    31 0,96875 2.400 83,6129 16,3871 508,00 192 0
    28 0,875 2.400 92,5714 7,4286 208,00 192 0
    26 0,8125 2.400 99,6923 0,3077 8,00 192 0
    25.92 0,81 2.400 100 0 0 192 0
    25 0,78125 2.314,8148 100 0 0 185,19 85,1852
    24 0,75 2.222,2222 100 0 0 177,78 177,7778
    22 0,6875 2.037,0370 100 0 0 162,96 362,9630
    20 0,625 1.851,8519 100 0 0 148,15 548,1481`)) {
    const l = likuidasi(Number(harga));
    expect(l.bisa).toBe(true);
    cocok(l.hf, hf);
    cocok(l.dibayar, dibayar);
    cocok(l.diambil, diambil);
    cocok(l.kembali, kembali);
    cocok(l.kembaliNilai, nilaiKembali);
    cocok(l.untung, untung);
    cocok(l.macet, macet);
  }
});

/** Semua yang bisa dibaca sebelum menebak: teks, label aria, dan nilai penggeser. Pilihan tebakan dibuang. */
function terbaca(html: string) {
  return html
    .replace(/<fieldset[\s\S]*?<\/fieldset>/g, (f) => f.match(/<legend>.*?<\/legend>/)![0])
    .replace(/ (id|for|name|style|class|points|d|x1|x2|y1|y2|viewBox)="[^"]*"/g, '')
    .replace(/<!-- -->/g, '');
}
const angkaUtuh = (n: string) => new RegExp(`(?<![\\d.,])${n}(?![\\d]|[.,]\\d)`);
function tidakBocor(html: string, angka: string[], frasa: RegExp) {
  const t = terbaca(html);
  for (const n of angka) expect(t, n).not.toMatch(angkaUtuh(n));
  expect(t).not.toMatch(frasa);
}

test('KurvaPool: jawaban 40.000 CLUB tertutup, penggeser dan kurva berhenti di 10.000', () => {
  const html = renderToStaticMarkup(createElement(KurvaPool));
  tidakBocor(html, ['500', '160', '80', '50%', '499,2489'], /Tepat|Meleset/);
  expect(html).toContain(`max="${BATAS_SEBELUM_TEBAK}"`);
  const ujung = titikKurva(BATAS_SEBELUM_TEBAK).at(-1)!;
  expect([ujung.club, ujung.hype]).toEqual([50_000, 800]);
  // Titik terakhir polyline ada di seperempat lebar (50.000 dari 40.000 sampai 80.000).
  expect(html.match(/points="([^"]*)"/)![1].split(' ').at(-1)!.split(',')[0]).toBe('25');
});

test('LpVsSimpan: perbandingan di 2x tertutup', () => {
  const html = renderToStaticMarkup(createElement(LpVsSimpan));
  tidakBocor(html, ['5,719', '113.137,08', '120.000', '6.862,92', '707,11'], /miskin|kaya|impas|arbitrase|Tepat|Meleset/i);
  expect(html).toMatch(/type="range"[^>]*disabled/);
});

test('PosisiPinjaman: batas likuidasi dan penanggung tertutup, juga di antara dua tebakan', () => {
  const tertutup = ['32', '25,92', '3.200', '177,7778'];
  const html = renderToStaticMarkup(createElement(PosisiPinjaman));
  tidakBocor(html, [...tertutup, '24'], /health|sehat|macet|penyetor yang|Garis putus|Tepat|Meleset|menanggung/i);
  expect(html).not.toContain('<u ');
  const antara = renderToStaticMarkup(createElement(PosisiPinjaman, { awalA: 0 }));
  tidakBocor(antara, tertutup, /health|sehat|macet|penyetor yang|Garis putus|Tepat|Meleset/i);
  expect(antara).not.toContain('<u ');
  expect(antara).toMatch(/type="range"[^>]*disabled/);
});
