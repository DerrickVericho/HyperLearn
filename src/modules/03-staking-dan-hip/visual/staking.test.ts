import { expect, test } from 'vitest';
import { cobaMisi, garisWaktu, jalankan, kejadianBerikutnya, MISI, tercepat, total, tulisJam, tulisLama, type Aksi, type IdMisi, type State } from './staking';

const cabut = (n: number, v: 'A' | 'B' = 'A'): Aksi => ({ jenis: 'cabut', n, v });
const delegasikan = (n: number, v: 'A' | 'B'): Aksi => ({ jenis: 'delegasikan', n, v });
const tarik = (n: number): Aksi => ({ jenis: 'tarik', n });
const maju = (jam: number): Aksi => ({ jenis: 'maju', jam });
const lompat: Aksi = { jenis: 'lompat' };

/** Jalankan berurutan. Setiap langkah juga memeriksa bahwa total HYPE tetap dan penolakan tidak mengubah state. */
function main(awal: State, ...aksi: Aksi[]) {
  const riwayat = [awal];
  let ditolak: string | undefined;
  for (const a of aksi) {
    const lama = riwayat.at(-1)!;
    const h = jalankan(lama, a);
    expect(total(h.state)).toBe(total(awal));
    if (h.ditolak) expect(h.state).toBe(lama);
    ditolak = h.ditolak && h.pesan;
    riwayat.push(h.state);
  }
  return { s: riwayat.at(-1)!, ditolak, riwayat };
}
const jamTercapai = (id: IdMisi, riwayat: State[]) => riwayat.find(MISI[id].tercapai)?.jam;

test('ST1: cabut lalu langsung tarik', () => {
  expect(main(MISI[1].awal, cabut(100), tarik(100), maju(167)).s).toMatchObject({ jam: 167, spot: 0 });
  const { riwayat } = main(MISI[1].awal, cabut(100), tarik(100), maju(167), maju(1));
  expect(riwayat.at(-1)).toMatchObject({ jam: 168, spot: 100, antrean: [] });
  expect(jamTercapai(1, riwayat)).toBe(tercepat(1, riwayat));
});

test('ST2: mencabut tidak memulai antrean tarik', () => {
  expect(main(MISI[1].awal, cabut(100), maju(168)).s).toMatchObject({ jam: 168, spot: 0, staking: 100 });
  const { s, riwayat } = main(MISI[1].awal, cabut(100), maju(168), tarik(100), lompat);
  expect(s).toMatchObject({ jam: 336, spot: 100 });
  expect(garisWaktu(riwayat)).toEqual({
    kunci: { A: [], B: [] }, diam: [{ dari: 0, sampai: 168, jumlah: 100 }], tarik: [{ dari: 168, sampai: 336, jumlah: 100 }],
  });
});

test('ST3: menambah delegasi mengunci ulang semuanya', () => {
  const m = MISI[2].awal;
  expect(main(m, delegasikan(10, 'A'), cabut(100)).ditolak).toContain('Hari 2, 00:00');
  expect(main(m, delegasikan(10, 'A'), maju(23), cabut(1)).ditolak).toBeDefined();
  const { s, riwayat } = main(m, delegasikan(10, 'A'), maju(24), cabut(100), tarik(100), lompat);
  expect(s).toMatchObject({ jam: 192, spot: 100, delegasi: { A: { jumlah: 10 } } });
  expect(jamTercapai(2, riwayat)).toBe(tercepat(2, riwayat));
});

test('ST4: menambah ke B tidak menyentuh A', () => {
  const { s, riwayat } = main(MISI[2].awal, delegasikan(10, 'B'), cabut(100), tarik(100), maju(168));
  expect(s).toMatchObject({ jam: 168, spot: 100 });
  expect(tercepat(2, riwayat)).toBe(168);
  const semua = main(MISI[2].awal, delegasikan(10, 'B'), cabut(100), tarik(100), maju(24), cabut(10, 'B'), tarik(10), lompat, lompat).s;
  expect(semua).toMatchObject({ jam: 192, spot: 110, delegasi: { A: null, B: null } });
});

test('ST5: ganti validator tidak lewat antrean tarik', () => {
  const { s, riwayat } = main(MISI[3].awal, cabut(100), delegasikan(100, 'B'));
  expect(s).toMatchObject({ jam: 0, delegasi: { A: null, B: { jumlah: 100, terkunciSampai: 24 } } });
  expect(jamTercapai(3, riwayat)).toBe(tercepat(3, riwayat));
  expect(main(s, cabut(100, 'B')).ditolak).toBeDefined();
  expect(main(s, maju(23), cabut(100, 'B')).ditolak).toBeDefined();
  expect(main(s, maju(24), cabut(100, 'B')).ditolak).toBeUndefined();
});

test('ST6: penarikan keenam ditolak', () => {
  const penuh = main(MISI[4].awal, tarik(10), tarik(50));
  expect(penuh.ditolak).toContain('Hari 1, 20:00');
  const { s } = main(penuh.s, lompat, tarik(50), lompat, lompat, lompat, lompat);
  expect(s).toMatchObject({ jam: 168, spot: 50 });
  expect(main(s, lompat).s).toMatchObject({ jam: 188, spot: 100, antrean: [] });
});

test('ST7: satu penarikan besar lebih cepat', () => {
  const { s, riwayat } = main(MISI[4].awal, tarik(60), maju(168));
  expect(s).toMatchObject({ jam: 168, spot: 100, antrean: [] });
  expect(jamTercapai(4, riwayat)).toBe(tercepat(4, riwayat));
});

test('lompat tanpa kejadian tersisa tidak mengubah jam', () => {
  const h = jalankan(MISI[1].awal, lompat);
  expect(h.state).toBe(MISI[1].awal);
  expect(kejadianBerikutnya(h.state)).toBeUndefined();
});

test('jumlah yang tidak masuk akal atau melebihi isi ditolak', () => {
  for (const n of [0, -1, 1.5, NaN]) expect(main(MISI[1].awal, cabut(n)).ditolak).toContain('bilangan bulat');
  for (const a of [cabut(101), cabut(1, 'B'), tarik(1), delegasikan(1, 'A'), { jenis: 'setor', n: 1 } as const]) expect(main(MISI[1].awal, a).ditolak).toBeDefined();
  expect(main({ ...MISI[1].awal, spot: 5 }, { jenis: 'setor', n: 5 }).s).toMatchObject({ spot: 0, staking: 5 });
});

test('misi 2 wajib dimulai dengan mendelegasikan 10', () => {
  const r = [MISI[2].awal];
  for (const a of [cabut(100), lompat, maju(1), delegasikan(5, 'A'), delegasikan(10, 'B')]) expect(cobaMisi(2, r, a, false)).toMatchObject({ state: r[0], ditolak: true });
  expect(cobaMisi(2, r, delegasikan(10, 'A'), false).ditolak).toBeUndefined();
  expect(cobaMisi(2, r, delegasikan(10, 'B'), true).ditolak).toBeUndefined();
});

test('garis waktu menyambung kunci yang diperpanjang', () => {
  const { riwayat } = main({ ...MISI[2].awal, staking: 20 }, delegasikan(10, 'A'), maju(10), delegasikan(10, 'A'), maju(100));
  expect(garisWaktu(riwayat).kunci.A).toEqual([{ dari: 0, sampai: 34, jumlah: 120 }]);
  expect(garisWaktu([MISI[4].awal]).tarik.map((t) => [t.dari, t.sampai])).toEqual([[0, 20], [0, 44], [0, 92], [0, 140]]);
});

test('penulisan waktu', () => {
  expect([0, 23, 24, 168, 188].map(tulisJam)).toEqual(['Hari 1, 00:00', 'Hari 1, 23:00', 'Hari 2, 00:00', 'Hari 8, 00:00', 'Hari 8, 20:00']);
  expect([0, 5, 168, 188].map(tulisLama)).toEqual(['langsung', '5 jam', '7 hari', '7 hari 20 jam']);
});
