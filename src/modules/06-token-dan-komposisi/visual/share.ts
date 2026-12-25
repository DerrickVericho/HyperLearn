/** Model visual "share dan aset". Dicocokkan dengan contoh/HitungShare.sol di share.test.ts. Semua jumlah dalam wei. */
export type Rumus = 'A' | 'B' | 'C';
export type Skenario = 1 | 2;
export type Orang = 'Ani' | 'Budi' | 'Citra';
export type Penyetor = 'Ani' | 'Budi';

export const E18 = 10n ** 18n;
export const KIRIMAN = [0, 5, 10, 20] as const;
export type Kiriman = (typeof KIRIMAN)[number];
export const AKHIR = 5;

/** Share virtual dan wei virtual yang ditambahkan ke rumus. */
export const VIRTUAL: Record<Rumus, { share: bigint; wei: bigint }> = {
  A: { share: 0n, wei: 0n },
  B: { share: 1n, wei: 1n },
  C: { share: 1000n, wei: 1n },
};

export type Aksi =
  | { jenis: 'setor'; siapa: Penyetor; jumlah: bigint }
  | { jenis: 'kirim'; siapa: Orang; jumlah: bigint }
  | { jenis: 'tebus'; siapa: Penyetor };

/** Pembagian yang dijalankan di sebuah langkah: kali[0] x kali[1] / bagi, dibulatkan ke bawah. */
export interface Hitungan { kali: [bigint, bigint]; bagi: bigint; hasil: bigint; sisa: bigint }

export interface Keadaan {
  isi: bigint;
  /** Semua share yang dimiliki orang, tanpa share virtual. */
  semua: bigint;
  share: Record<Penyetor, bigint>;
  tangan: Record<Orang, bigint>;
  aksi?: Aksi;
  /** Kosong kalau langkahnya tidak membagi apa pun: kiriman, dan Rumus A saat belum ada share. */
  hitungan?: Hitungan;
}

const bagi = (a: bigint, b: bigint, bagi: bigint): Hitungan => ({ kali: [a, b], bagi, hasil: (a * b) / bagi, sisa: (a * b) % bagi });
type Vault = Pick<Keadaan, 'isi' | 'semua'>;
const keShare = (r: Rumus, aset: bigint, v: Vault) =>
  r === 'A' && v.semua === 0n ? undefined : bagi(aset, v.semua + VIRTUAL[r].share, v.isi + VIRTUAL[r].wei);
const keAset = (r: Rumus, share: bigint, v: Vault) =>
  r === 'A' && v.semua === 0n ? undefined : bagi(share, v.isi + VIRTUAL[r].wei, v.semua + VIRTUAL[r].share);

export const nilai = (r: Rumus, k: Keadaan, siapa: Penyetor) => keAset(r, k.share[siapa], k)?.hasil ?? k.share[siapa];
export const tanpaPemilik = (r: Rumus, k: Keadaan) => k.isi - nilai(r, k, 'Ani') - nilai(r, k, 'Budi');
/** Yang masih dimiliki seseorang: di tangan ditambah nilai share-nya. */
export const milik = (r: Rumus, k: Keadaan, siapa: Orang) => k.tangan[siapa] + (siapa === 'Citra' ? 0n : nilai(r, k, siapa));

export function daftarAksi(skenario: Skenario, kiriman: Kiriman): Aksi[] {
  return skenario === 1
    ? [
      { jenis: 'setor', siapa: 'Ani', jumlah: 10n * E18 },
      { jenis: 'kirim', siapa: 'Citra', jumlah: 5n * E18 },
      { jenis: 'setor', siapa: 'Budi', jumlah: 15n * E18 },
      { jenis: 'tebus', siapa: 'Ani' },
      { jenis: 'tebus', siapa: 'Budi' },
    ]
    : [
      { jenis: 'setor', siapa: 'Budi', jumlah: 1n },
      { jenis: 'kirim', siapa: 'Budi', jumlah: BigInt(kiriman) * E18 },
      { jenis: 'setor', siapa: 'Ani', jumlah: 10n * E18 },
      { jenis: 'tebus', siapa: 'Budi' },
      { jenis: 'tebus', siapa: 'Ani' },
    ];
}

/** Enam keadaan, dari langkah 0 sampai 5. Setiap orang mulai dengan uang yang akan ia pakai saja. */
export function jalankan(r: Rumus, skenario: Skenario, kiriman: Kiriman): Keadaan[] {
  const daftar = daftarAksi(skenario, kiriman);
  const tangan: Record<Orang, bigint> = { Ani: 0n, Budi: 0n, Citra: 0n };
  for (const a of daftar) if (a.jenis !== 'tebus') tangan[a.siapa] += a.jumlah;
  const semua: Keadaan[] = [{ isi: 0n, semua: 0n, share: { Ani: 0n, Budi: 0n }, tangan }];
  for (const aksi of daftar) {
    const k: Keadaan = structuredClone({ ...semua.at(-1)!, aksi, hitungan: undefined });
    if (aksi.jenis === 'tebus') {
      const s = k.share[aksi.siapa];
      k.hitungan = keAset(r, s, k);
      const aset = k.hitungan?.hasil ?? s;
      k.isi -= aset;
      k.semua -= s;
      k.share[aksi.siapa] = 0n;
      k.tangan[aksi.siapa] += aset;
    } else {
      if (aksi.jenis === 'setor') {
        k.hitungan = keShare(r, aksi.jumlah, k);
        const s = k.hitungan?.hasil ?? aksi.jumlah;
        k.share[aksi.siapa] += s;
        k.semua += s;
      }
      k.isi += aksi.jumlah;
      k.tangan[aksi.siapa] -= aksi.jumlah;
    }
    semua.push(k);
  }
  return semua;
}

/* Angka untuk layar. Pembulatan hanya terjadi di sini. */

export const ribuan = (n: bigint) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

/** Dibulatkan ke 4 desimal. Jumlah yang akan tampil sebagai 0 ditulis dalam wei. */
export function whype(n: bigint): string {
  const b = (n + 5n * 10n ** 13n) / 10n ** 14n;
  if (n > 0n && b === 0n) return `${ribuan(n)} wei`;
  const desimal = String(b % 10_000n).padStart(4, '0').replace(/0+$/, '');
  return `${ribuan(b / 10_000n)}${desimal && `,${desimal}`} WHYPE`;
}

/** Bilangan bulat persis, dipendekkan hanya kalau tidak ada angka yang hilang: 10.000 × 10¹⁸ + 333. */
export function persis(n: bigint): string {
  const [q, r] = [n / E18, n % E18];
  if (q === 0n || r >= 1_000_000n) return ribuan(n);
  return `${ribuan(q)} × 10¹⁸${r ? ` + ${ribuan(r)}` : ''}`;
}

/** Hasil bagi sebelum dibulatkan, dipotong setelah 4 desimal. */
export function hasilBagi({ hasil, sisa, bagi }: Hitungan): string {
  if (!sisa) return persis(hasil);
  const angka = String((sisa * 10_000n) / bagi).padStart(4, '0');
  const pecahan = (sisa * 10_000n) % bagi ? `,${angka}…` : `,${angka.replace(/0+$/, '')}`;
  return persis(hasil) + (hasil && hasil % E18 === 0n ? ` + 0${pecahan}` : pecahan);
}

/** Yang terjadi di sebuah langkah. Tidak menilai siapa yang dirugikan. */
export function cerita(r: Rumus, skenario: Skenario, kiriman: Kiriman, langkah: number): string {
  const daftar = jalankan(r, skenario, kiriman);
  const [k, lalu] = [daftar[langkah], daftar[Math.max(0, langkah - 1)]];
  const a = k.aksi;
  if (!a) {
    const { Ani, Budi, Citra } = k.tangan;
    return skenario === 1
      ? `Vault kosong. Ani memegang ${whype(Ani)}, Budi ${whype(Budi)}, dan Citra ${whype(Citra)}. Tekan Maju.`
      : `Vault kosong. Ani memegang ${whype(Ani)}. Budi memegang 1 wei${kiriman ? ` dan ${kiriman} WHYPE` : ''}. Tekan Maju.`;
  }
  if (a.jenis === 'setor') return `${a.siapa} menyetor ${whype(a.jumlah)} dan mendapat ${persis(k.semua - lalu.semua)} share.`;
  if (a.jenis === 'kirim') {
    return a.jumlah
      ? `${a.siapa} mengirim ${whype(a.jumlah)} langsung ke vault, tanpa menyetor. Tidak ada share baru.`
      : `Kiriman ${a.siapa} 0, jadi tidak ada yang berubah di langkah ini.`;
  }
  return lalu.share[a.siapa]
    ? `${a.siapa} menebus ${persis(lalu.share[a.siapa])} share dan menerima ${whype(lalu.isi - k.isi)}.`
    : `${a.siapa} tidak punya share, jadi tidak ada yang bisa ditebus.`;
}

/** Satu-satunya teks yang menilai hasilnya, dan hanya tampil di langkah terakhir. */
export function kesimpulan(r: Rumus, skenario: Skenario, kiriman: Kiriman): string {
  if (skenario === 1) {
    return 'Ani membawa pulang 15 WHYPE: 10 setorannya dan 5 dari Citra. Budi mendapat kembali 15 WHYPE, karena ia membeli share dengan harga yang sudah naik.'
      + (r === 'A' ? '' : ' Di vault tertinggal 1 wei dari pembulatan ke bawah.');
  }
  if (kiriman === 0) return 'Tanpa kiriman, harga share tidak berubah. Ani dan Budi mendapat kembali setorannya.';
  const daftar = jalankan(r, skenario, kiriman);
  const rugi = (o: Orang) => whype(daftar[0].tangan[o] - daftar[AKHIR].tangan[o]);
  if (r === 'A') {
    if (kiriman === 5) return 'Hasil bagi untuk Ani hampir 2, tetapi ia hanya mendapat 1 share. Ani rugi 2,5 WHYPE, dan Budi untung sebesar itu. Ini disebut serangan inflasi.';
    return 'Ani mendapat 0 share, jadi 10 WHYPE miliknya jatuh ke Budi. Ini disebut serangan inflasi.'
      + (kiriman === 20 ? ' Untung Budi sama dengan saat kirimannya 10: ia hanya bisa mengambil setoran Ani.' : '');
  }
  if (r === 'B') {
    return kiriman === 20
      ? 'Budi rugi 5 WHYPE, tetapi Ani mendapat 0 share dan kehilangan seluruh setorannya. Serangan yang tidak menguntungkan penyerang belum tentu aman untuk korban.'
      : `Budi ikut rugi ${rugi('Budi')}, jadi serangan ini tidak menguntungkan. Tetapi Ani tetap rugi ${rugi('Ani')}. Keduanya tertinggal di vault.`;
  }
  return `Ani rugi ${rugi('Ani')}, di bawah 0,1 persen setorannya. Budi rugi ${rugi('Budi')}, sekitar separuh kirimannya. Supaya Ani mendapat 0 share, Budi harus mengirim sekitar 20.000 WHYPE.`;
}
