import { describe, expect, it } from 'vitest';
import {
  bookLatihan, cekHarga, cekUkuran, dariL2, diDepan, jalankan, jalankanBlok, kategori, rataRata, REKAMAN, SKENARIO, sebutHasil,
  terbaik, tulisHarga, tulisNilai, tulisRata, tulisUkuran, urutKategori, type Aksi, type Book, type Hasil, type Sisi, type Tipe,
} from './book';

const order = (pemilik: string, tipe: Tipe, sisi: Sisi, ukuran: string, harga: string): Aksi => ({ jenis: 'order', pemilik, tipe, sisi, ukuran, harga });
const fill = (h: Hasil) => h.langkah.filter((l) => l.jenis === 'fill').map((l) => [l.id, l.ukuran / 100, l.harga / 1e4]);
const bbo = (b: Book) => (['beli', 'jual'] as const).map((s) => tulisHarga(terbaik(b, s)!));
const sisa = (b: Book, id: number) => (b.order.find((o) => o.id === id)?.sisa ?? 0) / 100;
const kode = (c: { tolak?: { kode: string } }) => c.tolak?.kode ?? 'valid';

describe('validasi', () => {
  it.each([
    ['T1', '68.822', 'valid'], ['T2', '68.8225', 'Tick'], ['T3', '68.8200', 'valid'],
    ['T4', '123.456', 'Tick'], ['T4', '123.45', 'valid'], ['T5', '123456', 'valid'], ['T5', '12345.6', 'Tick'],
    ['T6', '8.1234', 'valid'], ['T6', '8.12345', 'Tick'], ['T7', '0.12345', 'Tick'], ['T7', '0.1234', 'valid'],
  ])('%s harga %s: %s', (_, teks, hasil) => expect(kode(cekHarga(teks))).toBe(hasil));
  it('T3 sama dengan 68.82', () => expect(cekHarga('68.8200')).toEqual(cekHarga('68.82')));
  it.each([['T8', '0.005', 'Lot'], ['T8', '0.01', 'valid']])('%s ukuran %s: %s', (_, teks, hasil) => expect(kode(cekUkuran(teks))).toBe(hasil));
  it('T9 nilai minimum', () => {
    const kecil = jalankan(bookLatihan(), order('Kamu', 'GTC', 'beli', '0.14', '68.82')).hasil;
    expect(kecil.tolak?.kode).toBe('MinTradeNtl');
    expect(kecil.tolak?.pesan).toContain('9.6348');
    const cukup = jalankan(bookLatihan(), order('Kamu', 'GTC', 'beli', '0.15', '68.82')).hasil;
    expect(cukup.tolak).toBeUndefined();
    expect(tulisNilai(cukup.nilai)).toBe('10.323');
  });
  it.each(['', '0', '0.00', '-1', '68,82', '1e3', '.5', 'abc', '9999999999'])('format %j ditolak', (t) => {
    expect(kode(cekHarga(t))).toBe('Format');
    expect(kode(cekUkuran(t))).toBe('Format');
  });
  it('berhenti di aturan pertama: Format, Lot, Tick', () => {
    const k = (ukuran: string, harga: string) => jalankan(bookLatihan(), order('Kamu', 'GTC', 'beli', ukuran, harga)).hasil.tolak?.kode;
    expect(k('x', '68.8225')).toBe('Format');
    expect(k('0.005', '68.8225')).toBe('Lot');
    expect(k('0.01', '68.8225')).toBe('Tick');
  });
});

describe('mode biasa', () => {
  it('OB1 prioritas waktu', () => {
    const { book, hasil } = jalankan(bookLatihan(), order('Kamu', 'GTC', 'beli', '6', '68.82'));
    expect(fill(hasil)).toEqual([[1, 5, 68.82], [2, 1, 68.82]]);
    expect(tulisNilai(hasil.nilai)).toBe('412.92');
    expect(sisa(book, 2)).toBe(2);
    expect(hasil.antre).toBeUndefined();
    expect(hasil.dibatalkan).toBe(0);
  });
  it('OB2 sisa GTC antre', () => {
    const { book, hasil } = jalankan(bookLatihan(), order('Kamu', 'GTC', 'beli', '20', '68.83'));
    expect(fill(hasil)).toEqual([[1, 5, 68.82], [2, 3, 68.82], [3, 10, 68.83]]);
    expect([hasil.terisi / 100, tulisNilai(hasil.nilai), tulisRata(hasil)]).toEqual([18, '1238.86', '68.825556']);
    expect(hasil.antre).toEqual({ id: 9, harga: 688300, sisa: 200, diDepan: 0 });
    expect(bbo(book)).toEqual(['68.83', '68.85']);
  });
  it('OB3 sisa IOC batal', () => {
    const { book, hasil } = jalankan(bookLatihan(), order('Kamu', 'IOC', 'jual', '30', '68.79'));
    expect(fill(hasil)).toEqual([[5, 4, 68.8], [6, 6, 68.8], [7, 8, 68.79]]);
    expect([hasil.terisi / 100, tulisNilai(hasil.nilai), tulisRata(hasil), hasil.dibatalkan / 100]).toEqual([18, '1238.32', '68.795556', 12]);
    expect(hasil.antre).toBeUndefined();
    expect(bbo(book)).toEqual(['68.77', '68.82']);
  });
  it('OB4 ALO di best ask ditolak', () => {
    const awal = bookLatihan();
    const a = jalankan(awal, order('Kamu', 'ALO', 'beli', '2', '68.82'));
    expect(a.hasil.tolak?.kode).toBe('BadAloPx');
    expect(a.hasil.tolak?.pesan).toMatch(/68\.80.*68\.82/);
    expect(a.book).toEqual(bookLatihan());
    const b = jalankan(a.book, order('Kamu', 'ALO', 'beli', '2', '68.81'));
    expect(b.hasil.antre?.id).toBe(9);
    expect(bbo(b.book)[0]).toBe('68.81');
  });
  it('OB5 IocCancel', () => {
    const { book, hasil } = jalankan(bookLatihan(), order('Kamu', 'IOC', 'beli', '1', '68.81'));
    expect(hasil.tolak?.kode).toBe('IocCancel');
    expect(hasil.langkah).toEqual([]);
    expect(book).toEqual(bookLatihan());
  });
  it('OB6 posisi antrean', () => {
    const a = jalankan(bookLatihan(), order('Kamu', 'ALO', 'beli', '2', '68.80'));
    expect(a.hasil.antre?.diDepan).toBe(1000);
    const b = jalankan(a.book, order('Tara', 'GTC', 'jual', '11', '68.80'));
    expect(fill(b.hasil)).toEqual([[5, 4, 68.8], [6, 6, 68.8], [9, 1, 68.8]]);
    const milikku = b.book.order.find((o) => o.id === 9)!;
    expect([milikku.sisa, diDepan(b.book, milikku)]).toEqual([100, 0]);
  });
  it('OB7 order sendiri dibatalkan', () => {
    const a = jalankan(bookLatihan(), order('Kamu', 'ALO', 'jual', '5', '68.81'));
    const { book, hasil } = jalankan(a.book, order('Kamu', 'GTC', 'beli', '6', '68.82'));
    expect(hasil.langkah[0]).toMatchObject({ jenis: 'batal-sendiri', id: 9 });
    expect(fill(hasil)).toEqual([[1, 5, 68.82], [2, 1, 68.82]]);
    expect([sisa(book, 9), sisa(book, 2)]).toEqual([0, 2]);
  });
  it('cancel hanya untuk order antre milik pengirim', () => {
    const c = (pemilik: string, id: number) => jalankan(bookLatihan(), { jenis: 'cancel', pemilik, id });
    expect(c('Kamu', 1).hasil.tolak?.kode).toBe('MissingOrder');
    expect(c('Ana', 99).hasil.tolak?.kode).toBe('MissingOrder');
    expect(sisa(c('Ana', 1).book, 1)).toBe(0);
  });
  it('book masukan tidak ikut berubah', () => {
    const awal = bookLatihan();
    jalankan(awal, order('Kamu', 'GTC', 'beli', '20', '68.83'));
    expect(awal).toEqual(bookLatihan());
  });
});

describe('mode satu blok', () => {
  const duaUrutan = (i: number) => {
    const { book, aksi } = SKENARIO[i];
    const urut = urutKategori(aksi);
    return { urut, datang: jalankanBlok(book(), aksi), hl: jalankanBlok(book(), urut.map((j) => aksi[j])) };
  };
  it('kategori', () => {
    expect([order('A', 'ALO', 'beli', '1', '1'), { jenis: 'leverage', pemilik: 'A' } as Aksi, { jenis: 'cancel', pemilik: 'A', id: 1 } as Aksi,
      order('A', 'GTC', 'beli', '1', '1'), order('A', 'IOC', 'beli', '1', '1')].map(kategori)).toEqual([1, 1, 2, 3, 3]);
  });
  it('BL1 quote basi', () => {
    const { urut, datang, hl } = duaUrutan(0);
    expect(urut).toEqual([2, 1, 0]);
    expect(fill(datang.hasil[0])).toEqual([[9, 5, 68.81], [1, 5, 68.82]]);
    expect(rataRata(datang.hasil[0])).toBeCloseTo(68.815, 9);
    expect(datang.hasil[1].tolak?.kode).toBe('MissingOrder');
    expect(datang.hasil[2].antre).toMatchObject({ id: 10, harga: 688400 });
    expect(bbo(datang.book)).toEqual(['68.80', '68.82']);

    expect(hl.hasil[0].antre).toMatchObject({ id: 10, harga: 688400 });
    expect(hl.hasil[1].tolak).toBeUndefined();
    expect(fill(hl.hasil[2])).toEqual([[1, 5, 68.82], [2, 3, 68.82]]);
    expect([hl.hasil[2].terisi, hl.hasil[2].dibatalkan]).toEqual([800, 200]);
    expect(bbo(hl.book)).toEqual(['68.80', '68.83']);
  });
  it('BL2 ALO jalan sebelum cancel', () => {
    const { urut, datang, hl } = duaUrutan(1);
    expect(urut).toEqual([2, 0, 1]);
    expect(datang.hasil[2].antre?.id).toBe(9);
    expect(bbo(datang.book)).toEqual(['68.82', '68.83']);
    expect(hl.hasil[0].tolak?.kode).toBe('BadAloPx');
    expect(hl.hasil[0].tolak?.pesan).toMatch(/68\.80.*68\.82/);
    expect(bbo(hl.book)).toEqual(['68.80', '68.83']);
  });
  it('BL3 GTC kehilangan antrean', () => {
    const { datang, hl } = duaUrutan(2);
    const siapa = (h: Hasil) => h.langkah.map((l) => [l.pemilik, l.ukuran / 100]);
    const di6881 = (b: Book) => b.order.filter((o) => o.harga === 688100).map((o) => [o.pemilik, o.sisa / 100]);
    expect(siapa(datang.hasil[2])).toEqual([['Kamu', 2], ['Kiki', 1]]);
    expect(di6881(datang.book)).toEqual([['Kiki', 1]]);
    expect(siapa(hl.hasil[2])).toEqual([['Kiki', 2], ['Kamu', 1]]);
    expect(di6881(hl.book)).toEqual([['Kamu', 1]]);
  });
});

describe('snapshot', () => {
  it('SN1', () => {
    const { book: awal, waktu } = dariL2(REKAMAN);
    expect(new Date(waktu).toISOString()).toBe('2026-12-25T14:51:13.000Z');
    expect(awal.order.map((o) => o.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(bbo(awal)).toEqual(['68.827', '68.828']);
    const { book, hasil } = jalankan(awal, order('Kamu', 'IOC', 'beli', '200', '68.829'));
    expect(fill(hasil)).toEqual([[1, 142.97, 68.828], [2, 57.03, 68.829]]);
    expect([tulisNilai(hasil.nilai), tulisRata(hasil)]).toEqual(['13765.65703', '68.828285']);
    expect(sisa(book, 2)).toBe(126.14);
  });
  it('jawaban yang rusak ditolak', () => {
    const l = (px: string, sz = '1') => [{ px, sz, n: 1 }];
    for (const data of [null, {}, { time: 1, levels: [[], l('2')] }, { time: 1, levels: [l('2'), l('2')] }, { time: 1, levels: [l('1', '-1'), l('2')] }, { time: 1, levels: [[null], l('2')] }])
      expect(() => dariL2(data)).toThrow();
  });
});

it('penulisan angka', () => {
  expect([tulisHarga(688000), tulisHarga(688280), tulisUkuran(14297), tulisUkuran(1230), tulisUkuran(18)]).toEqual(['68.80', '68.828', '142.97', '12.3', '0.18']);
  const { hasil } = jalankan(bookLatihan(), order('Kamu', 'GTC', 'beli', '20', '68.83'));
  expect(sebutHasil(hasil).join(' ')).toBe('Terisi 18: 5 dari #1 Ana di 68.82, 3 dari #2 Budi di 68.82, 10 dari #3 Citra di 68.83. Rata-rata 68.825556. Sisa 2 antre sebagai #9 di 68.83.');
});
