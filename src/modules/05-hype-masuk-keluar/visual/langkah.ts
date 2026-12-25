/** Tabel langkah visual "tarik berulang". Angkanya dicocokkan dengan contoh/TarikBerulang.sol di langkah.test.ts. */
export type Versi = 'A' | 'B';

export interface Keadaan {
  /** Banyaknya panggilan yang belum selesai. Ganjil: tarikSemua() di celengan. Genap: receive() di kontrak Budi. */
  kedalaman: number;
  /** HYPE yang benar-benar dipegang. */
  isiCelengan: number;
  tanganBudi: number;
  /** Isi mapping `saldo` di celengan. */
  catatanBudi: number;
  catatanAni: number;
}

/** Nomor baris yang ditandai, mulai dari 1. */
export interface Sorotan { celengan?: number[]; budi?: number[] }

export interface Langkah extends Keadaan {
  /** Yang mulai terjadi. Boleh terbaca sebelum animasi selesai, jadi tidak menyebut hasilnya. */
  aksi: string;
  /** Hasilnya, baru ditampilkan setelah animasi selesai. */
  hasil: string;
  /** Keadaan panggilan terdalam setelah langkah ini. */
  status: string;
  /** Baris yang bekerja selama animasi, lalu baris tempat kode berada sesudahnya. */
  selama: Sorotan;
  sesudah: Sorotan;
}

export const KODE: Record<Versi | 'budi', string[]> = {
  A: [
    'function tarikSemua() external {',
    '    uint256 jumlah = saldo[msg.sender];',
    '    require(jumlah > 0, "saldo nol");',
    '    (bool ok, ) = msg.sender.call{value: jumlah}("");',
    '    require(ok, "kirim gagal");',
    '    saldo[msg.sender] = 0;',
    '}',
  ],
  B: [
    'function tarikSemua() external {',
    '    uint256 jumlah = saldo[msg.sender];',
    '    require(jumlah > 0, "saldo nol");',
    '    saldo[msg.sender] = 0;',
    '    (bool ok, ) = msg.sender.call{value: jumlah}("");',
    '    require(ok, "kirim gagal");',
    '}',
  ],
  budi: [
    'receive() external payable {',
    '    if (address(kontrakCelengan).balance >= msg.value) {',
    '        try kontrakCelengan.tarikSemua() {} catch {}',
    '    }',
    '}',
  ],
};

/** Baris tempat sebuah panggilan menunggu panggilan di dalamnya. */
export const BARIS_CALL: Record<Versi, number> = { A: 4, B: 5 };
export const BARIS_TRY = 3;

const k = (kedalaman: number, isiCelengan: number, tanganBudi: number, catatanBudi: number): Keadaan =>
  ({ kedalaman, isiCelengan, tanganBudi, catatanBudi, catatanAni: 2 });

const AWAL: Langkah = {
  ...k(0, 3, 0, 1),
  aksi: 'Keadaan awal. Ani sudah menyetor 2 HYPE, dan kontrak Budi 1 HYPE.',
  hasil: 'Tebak dulu berapa HYPE yang dibawa Budi, lalu tekan Maju.',
  status: '', selama: {}, sesudah: {},
};
const PANGGILAN_PERTAMA: Langkah = {
  ...k(1, 3, 0, 1),
  aksi: 'Kontrak Budi memanggil `tarikSemua()`.',
  hasil: '`jumlah` diisi dari catatan Budi, yaitu 1. Pemeriksaan `jumlah > 0` lolos.',
  status: 'lolos pemeriksaan', selama: { celengan: [1] }, sesudah: { celengan: [2, 3] },
};

export const LANGKAH: Record<Versi, Langkah[]> = {
  A: [
    AWAL,
    PANGGILAN_PERTAMA,
    {
      ...k(2, 2, 1, 1),
      aksi: 'Celengan mengirim 1 HYPE ke kontrak Budi.',
      hasil: '`receive()` milik Budi langsung berjalan. Panggilan pertama belum selesai: ia menunggu di baris `call`.',
      status: 'baru menerima 1 HYPE', selama: { celengan: [4] }, sesudah: { budi: [1] },
    },
    {
      ...k(3, 2, 1, 1),
      aksi: 'Isi celengan 2, masih cukup untuk 1 HYPE lagi. `receive()` memanggil `tarikSemua()` lagi.',
      hasil: 'Catatan Budi masih 1, jadi `jumlah` kembali 1 dan pemeriksaannya lolos.',
      status: 'lolos pemeriksaan', selama: { budi: [2, 3] }, sesudah: { celengan: [2, 3] },
    },
    {
      ...k(4, 1, 2, 1),
      aksi: 'Celengan mengirim 1 HYPE lagi.',
      hasil: '`receive()` berjalan untuk kedua kalinya. Catatan Budi tetap 1.',
      status: 'baru menerima 1 HYPE', selama: { celengan: [4] }, sesudah: { budi: [1] },
    },
    {
      ...k(5, 1, 2, 1),
      aksi: 'Isi celengan 1, masih cukup. `receive()` memanggil `tarikSemua()` untuk ketiga kalinya.',
      hasil: 'Catatan Budi masih 1, jadi pemeriksaannya lolos lagi.',
      status: 'lolos pemeriksaan', selama: { budi: [2, 3] }, sesudah: { celengan: [2, 3] },
    },
    {
      ...k(6, 0, 3, 1),
      aksi: 'Celengan mengirim 1 HYPE lagi.',
      hasil: 'Celengan sekarang kosong. Baris `saldo[msg.sender] = 0` belum pernah dijalankan.',
      status: 'baru menerima 1 HYPE', selama: { celengan: [4] }, sesudah: { budi: [1] },
    },
    {
      ...k(6, 0, 3, 1),
      aksi: '`receive()` memeriksa isi celengan.',
      hasil: 'Isinya 0, kurang dari 1. `receive()` berhenti dan tidak memanggil lagi.',
      status: 'berhenti memanggil', selama: { budi: [2] }, sesudah: { budi: [2] },
    },
    {
      ...k(5, 0, 3, 0),
      aksi: '`receive()` terdalam selesai, jadi `tarikSemua()` ketiga melanjutkan baris setelah `call`.',
      hasil: 'Baru sekarang catatan Budi ditulis 0.',
      status: 'menulis catatan 0', selama: { celengan: [5, 6] }, sesudah: { celengan: [6] },
    },
    {
      ...k(1, 0, 3, 0),
      aksi: 'Panggilan di luarnya selesai satu per satu, dari dalam ke luar.',
      hasil: 'Dua `tarikSemua()` yang tersisa juga menulis 0. Semua panggilan berhasil.',
      status: 'selesai, berhasil', selama: { celengan: [5, 6] }, sesudah: { celengan: [6] },
    },
  ],
  B: [
    AWAL,
    PANGGILAN_PERTAMA,
    {
      ...k(1, 3, 0, 0),
      aksi: '`tarikSemua()` menulis catatan Budi.',
      hasil: 'Catatan Budi menjadi 0. HYPE-nya belum dikirim.',
      status: 'menulis catatan 0', selama: { celengan: [4] }, sesudah: { celengan: [4] },
    },
    {
      ...k(2, 2, 1, 0),
      aksi: 'Celengan mengirim 1 HYPE ke kontrak Budi.',
      hasil: '`receive()` milik Budi langsung berjalan. Panggilan pertama belum selesai: ia menunggu di baris `call`.',
      status: 'baru menerima 1 HYPE', selama: { celengan: [5] }, sesudah: { budi: [1] },
    },
    {
      ...k(3, 2, 1, 0),
      aksi: 'Isi celengan 2, masih cukup untuk 1 HYPE lagi. `receive()` memanggil `tarikSemua()` lagi.',
      hasil: 'Catatan Budi sudah 0, jadi `jumlah` = 0. Panggilan ini ditolak dengan pesan "saldo nol".',
      status: 'ditolak: saldo nol', selama: { budi: [2, 3] }, sesudah: { celengan: [3] },
    },
    {
      ...k(2, 2, 1, 0),
      aksi: 'Penolakan itu kembali ke `receive()`.',
      hasil: '`catch` menangkapnya, jadi `receive()` tetap selesai dan 1 HYPE tadi tetap diterima.',
      status: 'selesai', selama: { budi: [3] }, sesudah: { budi: [3] },
    },
    {
      ...k(1, 2, 1, 0),
      aksi: 'Panggilan pertama melanjutkan baris setelah `call`.',
      hasil: 'Pengirimannya tadi berhasil, jadi panggilan pertama selesai dengan berhasil.',
      status: 'selesai, berhasil', selama: { celengan: [6] }, sesudah: { celengan: [6] },
    },
  ],
};

/** Satu-satunya tempat yang boleh menilai versinya, dan hanya tampil di langkah terakhir. */
export const AKHIR: Record<Versi, string> = {
  A: 'Budi menyetor 1 HYPE dan membawa 3. Catatan Ani masih 2, tetapi celengan kosong. Versi A rentan, karena HYPE dikirim sebelum catatan diubah. Celah ini bernama reentrancy: fungsi dipanggil lagi sebelum panggilan pertamanya selesai.',
  B: 'Budi mendapat 1 HYPE miliknya, dan 2 HYPE milik Ani tetap ada. Versi B aman dari penarikan berulang ini, karena catatan diubah sebelum HYPE dikirim.',
};

export interface Panggilan { nama: string; milik: string; rincian: string }

/** Panggilan yang belum selesai, dari luar ke dalam. */
export function tumpukan(versi: Versi, kedalaman: number): Panggilan[] {
  return Array.from({ length: kedalaman }, (_, i) => {
    const ke = Math.floor(i / 2) + 1;
    return i % 2 === 0
      ? { nama: `tarikSemua() ke-${ke}`, milik: 'celengan', rincian: `jumlah = ${versi === 'B' && ke > 1 ? 0 : 1}` }
      : { nama: `receive() ke-${ke}`, milik: 'kontrak Budi', rincian: '' };
  });
}

export const jumlahCatatan = (s: Keadaan) => s.catatanAni + s.catatanBudi;
/** Celengan memegang HYPE lebih sedikit daripada yang dijanjikan catatannya. */
export const kurang = (s: Keadaan) => s.isiCelengan < jumlahCatatan(s);
