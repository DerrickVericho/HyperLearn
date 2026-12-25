/* Order book mini untuk HYPE perp (szDecimals 2). Fungsi murni, tanpa React.
   Harga disimpan sebagai integer x 10^4 dan ukuran x 10^2, jadi match tidak memakai pecahan. */

export type Sisi = 'beli' | 'jual';
export type Tipe = 'ALO' | 'GTC' | 'IOC';
export type Kode = 'Format' | 'Lot' | 'Tick' | 'MinTradeNtl' | 'BadAloPx' | 'IocCancel' | 'MissingOrder';

export interface Order {
  /** Naik terus, sekaligus menjadi urutan waktu. */
  id: number;
  pemilik: string;
  sisi: Sisi;
  harga: number;
  sisa: number;
  /** Jumlah order di level snapshot. Hilang setelah level terisi sebagian, karena jumlah barunya tidak diketahui. */
  n?: number;
}
export interface Book { order: Order[]; idBerikutnya: number }

export type Aksi =
  | { jenis: 'order'; pemilik: string; sisi: Sisi; harga: string; ukuran: string; tipe: Tipe }
  | { jenis: 'cancel'; pemilik: string; id: number }
  | { jenis: 'leverage'; pemilik: string };

export interface Tolak { kode: Kode; pesan: string }
/** Satu order antre yang tersentuh: terisi, atau dibatalkan karena pemiliknya sama. */
export interface Langkah { jenis: 'fill' | 'batal-sendiri'; id: number; pemilik: string; harga: number; ukuran: number }
export interface Hasil {
  aksi: Aksi;
  tolak?: Tolak;
  langkah: Langkah[];
  diminta: number;
  terisi: number;
  /** Total harga x ukuran, integer x 10^6. */
  nilai: bigint;
  antre?: { id: number; harga: number; sisa: number; diDepan: number };
  dibatalkan: number;
}

type Cek = { nilai: number; tolak?: undefined } | { tolak: Tolak };

/** Pisahkan string desimal positif dan buang nol yang tidak berarti. Dibatasi 9 digit supaya integer tetap tepat. */
function uraikan(teks: string, nama = 'Angka'): { bulat: string; pecahan: string } | Tolak {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(teks.trim());
  if (!m || !/[1-9]/.test(teks)) return { kode: 'Format', pesan: `${nama} harus angka positif. Pakai titik untuk desimal, misalnya 68.82.` };
  const bulat = m[1].replace(/^0+(?=\d)/, '');
  if (bulat.length > 9) return { kode: 'Format', pesan: `${nama} terlalu besar untuk simulasi ini.` };
  return { bulat, pecahan: (m[2] ?? '').replace(/0+$/, '') };
}
const keInteger = (bulat: string, pecahan: string, desimal: number) => Number(bulat + pecahan.padEnd(desimal, '0'));

export function cekUkuran(teks: string): Cek {
  const u = uraikan(teks, 'Ukuran');
  if ('kode' in u) return { tolak: u };
  if (u.pecahan.length > 2) return { tolak: { kode: 'Lot', pesan: `Ukuran punya ${u.pecahan.length} desimal. HYPE maksimal 2.` } };
  return { nilai: keInteger(u.bulat, u.pecahan, 2) };
}

export function cekHarga(teks: string): Cek {
  const u = uraikan(teks, 'Harga');
  if ('kode' in u) return { tolak: u };
  const penting = (u.bulat + u.pecahan).replace(/^0+/, '').length;
  if (u.pecahan.length > 4) return { tolak: { kode: 'Tick', pesan: `Harga punya ${u.pecahan.length} desimal. HYPE maksimal 4.` } };
  if (u.pecahan && penting > 5) return { tolak: { kode: 'Tick', pesan: `Harga punya ${penting} angka penting. Maksimal 5, kecuali bilangan bulat.` } };
  return { nilai: keInteger(u.bulat, u.pecahan, 4) };
}

const lawan = (s: Sisi): Sisi => (s === 'beli' ? 'jual' : 'beli');
/** Order satu sisi, dari harga terbaik, lalu id terkecil. */
const antrean = (order: Order[], sisi: Sisi) =>
  order.filter((o) => o.sisi === sisi).sort((a, b) => (sisi === 'beli' ? b.harga - a.harga : a.harga - b.harga) || a.id - b.id);

export interface Level { harga: number; order: Order[] }
export function level(order: Order[], sisi: Sisi): Level[] {
  const hasil: Level[] = [];
  for (const o of antrean(order, sisi)) {
    const akhir = hasil.at(-1);
    if (akhir?.harga === o.harga) akhir.order.push(o);
    else hasil.push({ harga: o.harga, order: [o] });
  }
  return hasil;
}
export const jumlah = (order: Order[]) => order.reduce((t, o) => t + o.sisa, 0);
export const terbaik = (book: Book, sisi: Sisi): number | undefined => antrean(book.order, sisi)[0]?.harga;
export const diDepan = (book: Book, o: Order) =>
  jumlah(book.order.filter((x) => x.sisi === o.sisi && x.harga === o.harga && x.id < o.id));

/** Kurangi order antre sesuai langkah. Order yang habis tetap ada dengan sisa 0 supaya animasi bisa menampilkannya. */
export function terapkan(order: Order[], langkah: Langkah[]): Order[] {
  return order.map((o) => {
    const l = langkah.find((x) => x.id === o.id);
    return l ? { ...o, sisa: o.sisa - l.ukuran, n: undefined } : o;
  });
}

export function jalankan(book: Book, aksi: Aksi): { book: Book; hasil: Hasil } {
  const hasil: Hasil = { aksi, langkah: [], diminta: 0, terisi: 0, nilai: 0n, dibatalkan: 0 };
  const tolak = (t: Tolak) => ({ book, hasil: { ...hasil, tolak: t } });

  if (aksi.jenis === 'leverage') return { book, hasil };
  if (aksi.jenis === 'cancel') {
    if (!book.order.some((o) => o.id === aksi.id && o.pemilik === aksi.pemilik))
      return tolak({ kode: 'MissingOrder', pesan: `#${aksi.id} sudah tidak antre, atau bukan milik ${aksi.pemilik}.` });
    return { book: { ...book, order: book.order.filter((o) => o.id !== aksi.id) }, hasil };
  }

  const { pemilik, sisi, tipe } = aksi;
  const h = cekHarga(aksi.harga);
  const u = cekUkuran(aksi.ukuran);
  for (const kode of ['Format', 'Lot', 'Tick'])
    for (const c of [h, u]) if (c.tolak?.kode === kode) return tolak(c.tolak);
  if (h.tolak || u.tolak) throw new Error('tidak terjangkau');
  const [harga, ukuran] = [h.nilai, u.nilai];
  if (harga * ukuran < 10_000_000)
    return tolak({ kode: 'MinTradeNtl', pesan: `Nilai order $${tulisNilai(BigInt(harga) * BigInt(ukuran))}. Minimal $10.` });

  const menyeberang = (p: number) => (sisi === 'beli' ? harga >= p : harga <= p);
  const depan = terbaik(book, lawan(sisi));
  if (tipe === 'ALO' && depan !== undefined && menyeberang(depan)) {
    const tulis = (s: Sisi) => { const p = terbaik(book, s); return p === undefined ? 'kosong' : tulisHarga(p); };
    return tolak({ kode: 'BadAloPx', pesan: `Order ini akan langsung match. Best bid ${tulis('beli')}, best ask ${tulis('jual')}.` });
  }

  let sisa = ukuran;
  for (const o of antrean(book.order, lawan(sisi))) {
    if (sisa === 0 || !menyeberang(o.harga)) break;
    const sendiri = o.pemilik === pemilik;
    const ambil = sendiri ? o.sisa : Math.min(sisa, o.sisa);
    hasil.langkah.push({ jenis: sendiri ? 'batal-sendiri' : 'fill', id: o.id, pemilik: o.pemilik, harga: o.harga, ukuran: ambil });
    if (sendiri) continue;
    sisa -= ambil;
    hasil.nilai += BigInt(o.harga) * BigInt(ambil);
  }
  hasil.diminta = ukuran;
  hasil.terisi = ukuran - sisa;
  const baru: Book = { ...book, order: terapkan(book.order, hasil.langkah).filter((o) => o.sisa > 0) };

  if (tipe === 'IOC') {
    hasil.dibatalkan = sisa;
    if (hasil.terisi === 0) hasil.tolak = { kode: 'IocCancel', pesan: 'Tidak ada order lawan di harga itu, jadi seluruh order dibatalkan.' };
  } else if (sisa > 0) {
    const o: Order = { id: baru.idBerikutnya++, pemilik, sisi, harga, sisa };
    baru.order.push(o);
    hasil.antre = { id: o.id, harga, sisa, diDepan: diDepan(baru, o) };
  }
  return { book: baru, hasil };
}

/* Mode satu blok */

/** 1: tanpa GTC atau IOC. 2: cancel. 3: GTC atau IOC. */
export const kategori = (a: Aksi): 1 | 2 | 3 => (a.jenis === 'cancel' ? 2 : a.jenis === 'order' && a.tipe !== 'ALO' ? 3 : 1);
/** Indeks aksi menurut kategori. Array.sort stabil, jadi urutan datang bertahan di dalam kategori. */
export const urutKategori = (aksi: Aksi[]): number[] => aksi.map((_, i) => i).sort((a, b) => kategori(aksi[a]) - kategori(aksi[b]));

export function jalankanBlok(book: Book, aksi: Aksi[]): { book: Book; hasil: Hasil[] } {
  const hasil: Hasil[] = [];
  for (const a of aksi) {
    const r = jalankan(book, a);
    book = r.book;
    hasil.push(r.hasil);
  }
  return { book, hasil };
}

/* Data awal */

const LATIHAN: [string, Sisi, number, number][] = [
  ['Ana', 'jual', 688200, 500], ['Budi', 'jual', 688200, 300], ['Citra', 'jual', 688300, 1000], ['Dewi', 'jual', 688500, 2000],
  ['Eka', 'beli', 688000, 400], ['Fajar', 'beli', 688000, 600], ['Gita', 'beli', 687900, 800], ['Hadi', 'beli', 687700, 1500],
];
export const bookLatihan = (): Book => ({
  order: LATIHAN.map(([pemilik, sisi, harga, sisa], i) => ({ id: i + 1, pemilik, sisi, harga, sisa })),
  idBerikutnya: 9,
});

const order = (pemilik: string, tipe: Tipe, sisi: Sisi, ukuran: string, harga: string): Aksi => ({ jenis: 'order', pemilik, tipe, sisi, ukuran, harga });
const cancel = (pemilik: string, id: number): Aksi => ({ jenis: 'cancel', pemilik, id });
export const SKENARIO: { nama: string; book: () => Book; aksi: Aksi[] }[] = [
  {
    nama: 'Quote basi',
    book: () => jalankan(bookLatihan(), order('Kamu', 'ALO', 'jual', '5', '68.81')).book,
    aksi: [order('Tara', 'IOC', 'beli', '10', '68.82'), cancel('Kamu', 9), order('Kamu', 'ALO', 'jual', '5', '68.84')],
  },
  {
    nama: 'Cancel dan ALO',
    book: bookLatihan,
    aksi: [cancel('Ana', 1), cancel('Budi', 2), order('Kamu', 'ALO', 'beli', '3', '68.82')],
  },
  {
    nama: 'GTC kehilangan antrean',
    book: bookLatihan,
    aksi: [order('Kamu', 'GTC', 'beli', '2', '68.81'), order('Kiki', 'ALO', 'beli', '2', '68.81'), order('Tara', 'IOC', 'jual', '3', '68.81')],
  },
];

/* Snapshot l2Book */

/** Rekaman API l2Book HYPE, 2026-12-25 14:51:13 UTC, 5 level teratas per sisi. */
export const REKAMAN = {
  time: Date.UTC(2026, 11, 25, 14, 51, 13),
  levels: [
    [['68.827', '4.53', 1], ['68.826', '12.3', 3], ['68.825', '0.18', 1], ['68.824', '5.81', 1], ['68.823', '0.18', 1]],
    [['68.828', '142.97', 3], ['68.829', '183.17', 3], ['68.83', '86.71', 2], ['68.832', '17.01', 2], ['68.834', '117.65', 2]],
  ].map((s) => s.map(([px, sz, n]) => ({ px, sz, n }))),
};

/** Ubah jawaban l2Book menjadi book. Melempar error kalau bentuknya tidak masuk akal. */
export function dariL2(data: unknown): { book: Book; waktu: number } {
  const { levels, time } = (data ?? {}) as { levels?: unknown; time?: unknown };
  if (!Array.isArray(levels) || levels.length !== 2 || !levels.every((s) => Array.isArray(s) && s.length > 0) || typeof time !== 'number')
    throw new Error('jawaban API tidak lengkap');
  let id = 1;
  const baca = (sisi: Sisi, daftar: { px: unknown; sz: unknown; n: unknown }[]): Order[] =>
    daftar.map((l) => {
      const px = uraikan(String(l?.px));
      const sz = uraikan(String(l?.sz));
      if ('kode' in px || 'kode' in sz || px.pecahan.length > 4 || sz.pecahan.length > 2) throw new Error('harga atau ukuran dari API tidak valid');
      return { id: id++, pemilik: 'Pasar', sisi, harga: keInteger(px.bulat, px.pecahan, 4), sisa: keInteger(sz.bulat, sz.pecahan, 2), n: Number(l.n) };
    });
  const book: Book = { order: [...baca('jual', levels[1]), ...baca('beli', levels[0])], idBerikutnya: 0 };
  book.idBerikutnya = id;
  if (terbaik(book, 'beli')! >= terbaik(book, 'jual')!) throw new Error('best bid tidak lebih rendah dari best ask');
  return { book, waktu: time };
}

/* Penulisan angka dan kalimat */

function tulisInteger(x: bigint, desimal: number, minimal: number): string {
  const s = String(x).padStart(desimal + 1, '0');
  const pecahan = s.slice(-desimal).replace(/0+$/, '').padEnd(minimal, '0');
  return s.slice(0, -desimal) + (pecahan && `.${pecahan}`);
}
export const tulisHarga = (h: number, minimal = 2) => tulisInteger(BigInt(h), 4, minimal);
export const tulisUkuran = (u: number) => tulisInteger(BigInt(u), 2, 0);
/** Nilai persis. Jangan dibulatkan di sini: $9.996 akan terbaca memenuhi minimum $10. */
export const tulisNilai = (n: bigint) => tulisInteger(n, 6, 2);
export const rataRata = (h: Hasil) => Number(h.nilai) / h.terisi / 1e4;
export const tulisRata = (h: Hasil) => tulisInteger(BigInt(Math.round(rataRata(h) * 1e6)), 6, 2);

export function sebutAksi(a: Aksi): string {
  if (a.jenis === 'cancel') return `${a.pemilik} cancel #${a.id}`;
  if (a.jenis === 'leverage') return `${a.pemilik} ubah leverage`;
  return `${a.pemilik} ${a.tipe} ${a.sisi} ${a.ukuran} di ${a.harga}`;
}

/** Kalimat hasil satu aksi, dipakai di kartu blok dan riwayat. */
export function sebutHasil(h: Hasil): string[] {
  const { aksi } = h;
  const kalimat = h.langkah.filter((l) => l.jenis === 'batal-sendiri').map((l) => `#${l.id} milik sendiri dibatalkan tanpa fill.`);
  if (h.tolak) return [...kalimat, `${h.tolak.kode}. ${h.tolak.pesan}`];
  if (aksi.jenis === 'cancel') return [`Berhasil. #${aksi.id} keluar dari antrean.`];
  if (aksi.jenis === 'leverage') return ['Berhasil. Book tidak berubah.'];
  const fill = h.langkah.filter((l) => l.jenis === 'fill');
  if (fill.length) {
    kalimat.push(`Terisi ${tulisUkuran(h.terisi)}: ${fill.map((l) => `${tulisUkuran(l.ukuran)} dari #${l.id} ${l.pemilik} di ${tulisHarga(l.harga)}`).join(', ')}.`);
    kalimat.push(`Rata-rata ${tulisRata(h)}.`);
  }
  if (h.antre) kalimat.push(`${fill.length ? 'Sisa ' : ''}${tulisUkuran(h.antre.sisa)} antre sebagai #${h.antre.id} di ${tulisHarga(h.antre.harga)}.`);
  if (h.dibatalkan) kalimat.push(`Sisa ${tulisUkuran(h.dibatalkan)} dibatalkan.`);
  return kalimat;
}
