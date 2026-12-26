// Penyusun payload CoreWriter. Semua angka dihitung dengan BigInt dari teks desimal, tanpa pecahan JavaScript.

export type Aksi = 7 | 6 | 11 | 1;
export type Isian = Record<string, string>;

export const AKSI: { no: Aksi; nama: string; field: string[] }[] = [
  { no: 7, nama: 'USD class transfer', field: ['ntl', 'toPerp'] },
  { no: 6, nama: 'spot send', field: ['destination', 'token', 'wei'] },
  { no: 11, nama: 'batal dengan cloid', field: ['asset', 'cloid'] },
  { no: 1, nama: 'limit order', field: ['asset', 'isBuy', 'limitPx', 'sz', 'reduceOnly', 'encodedTif', 'cloid'] },
];

/** Alamat contoh, sama dengan akun Penjelajah. */
export const AKUN = { Ani: 0xa11cen, Budi: 0xb0dn, Citra: 0xc174an };
export const TOKEN: Record<string, string> = { '0': 'USDC', '150': 'HYPE' };
export const ASET_ORDER: Record<string, { nama: string; spot: boolean; index: number; sz: number }> = {
  '0': { nama: 'BTC perp', spot: false, index: 0, sz: 5 },
  '1': { nama: 'ETH perp', spot: false, index: 1, sz: 4 },
  '10107': { nama: 'HYPE spot', spot: true, index: 107, sz: 2 },
};
const TIF: Record<string, string> = { '1': 'ALO', '2': 'GTC', '3': 'IOC' };

export const ISIAN_AWAL: Record<Aksi, Isian> = {
  7: { usd: '30', toPerp: '1' },
  6: { tujuan: 'Citra', token: '0', jumlah: '154,9' },
  11: { pasar: 'spot', index: '107', cloid: '72135' },
  1: { aset: '1', sisi: '1', harga: '1583,1', ukuran: '0,0143', reduce: '0', tif: '3', cloid: '72135' },
};

const sepuluh = (n: number) => 10n ** BigInt(n);
export const assetId = (spot: boolean, index: number) => (spot ? 10000 + index : index);

/** `mentah / 10^desimal` ditulis cara Indonesia: titik untuk ribuan, koma untuk desimal. */
export function tulis(mentah: bigint, desimal: number): string {
  const s = mentah.toString().padStart(desimal + 1, '0');
  const bulat = s.slice(0, s.length - desimal).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const pecahan = s.slice(s.length - desimal).replace(/0+$/, '');
  return pecahan ? `${bulat},${pecahan}` : bulat;
}

/** Teks angka manusia menjadi `angka x 10^desimal`, harus muat di `bit`. Koma adalah pemisah desimal. */
export function baca(teks: string, desimal: number, bit = 64): { nilai: bigint } | { galat: string } {
  const t = teks.trim();
  if (!t) return { galat: 'Masih kosong.' };
  const cocok = /^(\d+)(?:,(\d+))?$/.exec(t);
  if (!cocok) {
    return { galat: desimal ? 'Tulis angka tanpa tanda minus dan tanpa titik. Desimal memakai koma, misalnya 154,9.' : 'Tulis bilangan bulat, tanpa titik, koma, atau tanda minus.' };
  }
  const [, bulat, pecahan = ''] = cocok;
  if (!desimal && cocok[2] !== undefined) return { galat: 'Tulis bilangan bulat, tanpa koma.' };
  if (pecahan.length > desimal) return { galat: `Paling banyak ${desimal} angka di belakang koma.` };
  const nilai = BigInt(bulat) * sepuluh(desimal) + BigInt(pecahan.padEnd(desimal, '0') || '0');
  return nilai < 1n << BigInt(bit) ? { nilai } : { galat: `Terlalu besar untuk uint${bit}.` };
}

/** Aturan tick dan lot. `harga8` dan `ukuran8` adalah angka manusia x 10^8. Hasil kosong berarti lolos. */
export function periksaTickLot(spot: boolean, harga8: bigint, ukuran8: bigint, sz: number): string[] {
  const galat: string[] = [];
  if (ukuran8 === 0n) galat.push('ukuran nol');
  else if (ukuran8 % sepuluh(8 - sz) !== 0n) galat.push(`ukuran punya lebih dari ${sz} desimal`);
  if (harga8 === 0n) galat.push('harga nol');
  else if (harga8 % sepuluh(8) !== 0n) {
    const desimal = (spot ? 8 : 6) - sz;
    if (harga8 % sepuluh(8 - desimal) !== 0n) galat.push(`harga punya lebih dari ${desimal} desimal`);
    if (String(harga8).replace(/0+$/, '').length > 5) galat.push('harga punya lebih dari 5 angka penting');
  }
  return galat;
}

export interface Baris {
  nama: string;
  /** Kosong kalau isiannya belum sah. */
  mentah?: bigint;
  arti: string;
  /** Kunci isian yang salah, dan sebabnya. */
  galat?: { kunci: string; pesan: string };
}

function angka(nama: string, i: Isian, kunci: string, desimal: number, arti: (n: bigint) => string, bit = 64): Baris {
  const h = baca(i[kunci] ?? '', desimal, bit);
  return 'galat' in h ? { nama, arti: 'isian belum sah', galat: { kunci, pesan: h.galat } } : { nama, mentah: h.nilai, arti: arti(h.nilai) };
}
const artiCloid = (n: bigint) => (n === 0n ? 'tanpa cloid' : `cloid ${n}`);
const pilihan = (nama: string, teks: string, arti: string): Baris => ({ nama, mentah: BigInt(teks), arti });

export function susun(aksi: Aksi, i: Isian): { baris: Baris[]; peringatan: string[] } {
  if (aksi === 7) {
    return {
      baris: [
        angka('ntl', i, 'usd', 6, (n) => `${n} / 10^6 = ${tulis(n, 6)} USD`),
        pilihan('toPerp', i.toPerp, i.toPerp === '1' ? 'ya, dari spot ke perp' : 'tidak, dari perp ke spot'),
      ],
      peringatan: [],
    };
  }
  if (aksi === 6) {
    const tujuan = i.tujuan as keyof typeof AKUN;
    return {
      baris: [
        { nama: 'destination', mentah: AKUN[tujuan], arti: `alamat contoh ${tujuan}` },
        pilihan('token', i.token, `token nomor ${i.token}, ${TOKEN[i.token]}`),
        angka('wei', i, 'jumlah', 8, (n) => `${n} / 10^8 = ${tulis(n, 8)} ${TOKEN[i.token]}`),
      ],
      peringatan: [],
    };
  }
  if (aksi === 11) {
    const spot = i.pasar === 'spot';
    const asset = angka('asset', i, 'index', 0, (n) => String(n), 32);
    if (asset.mentah !== undefined) {
      const index = Number(asset.mentah);
      asset.arti = spot ? `spot index ${index}: 10000 + ${index}` : `perp index ${index}`;
      asset.mentah = BigInt(assetId(spot, index));
    }
    return { baris: [asset, angka('cloid', i, 'cloid', 0, artiCloid, 128)], peringatan: [] };
  }
  const aset = ASET_ORDER[i.aset];
  const id = assetId(aset.spot, aset.index);
  const harga = angka('limitPx', i, 'harga', 8, (n) => `${n} / 10^8 = ${tulis(n, 8)}`);
  const ukuran = angka('sz', i, 'ukuran', 8, (n) => `${n} / 10^8 = ${tulis(n, 8)}`);
  return {
    baris: [
      { nama: 'asset', mentah: BigInt(id), arti: aset.spot ? `${aset.nama}: 10000 + ${aset.index}` : `${aset.nama}, index ${aset.index}` },
      pilihan('isBuy', i.sisi, i.sisi === '1' ? 'beli' : 'jual'),
      harga,
      ukuran,
      pilihan('reduceOnly', i.reduce, i.reduce === '1' ? 'reduce-only' : 'bukan reduce-only'),
      pilihan('encodedTif', i.tif, TIF[i.tif]),
      angka('cloid', i, 'cloid', 0, artiCloid, 128),
    ],
    peringatan: harga.mentah === undefined || ukuran.mentah === undefined ? [] : periksaTickLot(aset.spot, harga.mentah, ukuran.mentah, aset.sz),
  };
}

export const kata = (n: bigint) => n.toString(16).padStart(64, '0');
/** Byte versi 01, lalu nomor aksi 3 byte big-endian. */
export const kepala = (aksi: number) => `01${aksi.toString(16).padStart(6, '0')}`;

/** Hanya untuk baris yang semuanya sah. */
export const payload = (aksi: Aksi, baris: Baris[]) => `0x${kepala(aksi)}${baris.map((b) => kata(b.mentah!)).join('')}`;

export type Salah = 'padat' | 'kepala-encode' | 'nomor-terbalik' | 'nomor-satu-byte' | 'ntl-8' | 'tanpa-10000' | 'skala-precompile' | 'tif-nol';

export const SALAH: Record<Aksi, { id: Salah; nama: string }[]> = {
  7: [
    { id: 'padat', nama: 'field ikut dipadatkan' },
    { id: 'kepala-encode', nama: 'kepala memakai abi.encode' },
    { id: 'nomor-terbalik', nama: 'nomor aksi terbalik' },
    { id: 'nomor-satu-byte', nama: 'nomor aksi hanya 1 byte' },
    { id: 'ntl-8', nama: 'ntl diberi 8 desimal' },
  ],
  6: [],
  11: [{ id: 'tanpa-10000', nama: 'lupa menambah 10000' }],
  1: [
    { id: 'skala-precompile', nama: 'harga memakai skala precompile' },
    { id: 'tif-nol', nama: 'TIF dihitung mulai dari 0' },
  ],
};

export interface Segmen { nama: string; hex: string; ubah?: boolean }

/** Byte sesudah satu kesalahan, dan apa yang dibaca HyperCore dari byte itu. `baris` harus sah semua. */
export function varian(salah: Salah, aksi: Aksi, i: Isian, baris: Baris[]): { segmen: Segmen[]; panjang: number; dibaca: string } {
  const head = { nama: 'kepala', hex: kepala(aksi) };
  const isi: Segmen[] = baris.map((b) => ({ nama: b.nama, hex: kata(b.mentah!) }));
  const jadi = (segmen: Segmen[], dibaca: string) => ({ segmen, dibaca, panjang: segmen.reduce((n, s) => n + s.hex.length, 0) / 2 });
  const ganti = (nama: string, hex: string, dibaca: string) =>
    jadi([head, ...isi.map((s) => (s.nama === nama ? { nama, hex, ubah: s.hex !== hex } : s))], dibaca);
  const mentah = (nama: string) => baris.find((b) => b.nama === nama)!.mentah!;
  const nomor = (hex: string) => parseInt(hex.slice(2, 8), 16);

  switch (salah) {
    case 'padat': {
      const lebar = [16, 2]; // uint64 dan bool
      return jadi([head, ...baris.map((b, n) => ({ nama: b.nama, hex: b.mentah!.toString(16).padStart(lebar[n], '0'), ubah: true }))],
        'Kepalanya benar, tetapi field-nya lebih pendek daripada yang diminta aksi 7. Byte itu tidak terbaca sebagai ntl dan toPerp.');
    }
    case 'kepala-encode':
      return jadi([{ nama: 'versi', hex: kata(1n), ubah: true }, { nama: 'nomor aksi', hex: kata(BigInt(aksi)), ubah: true }, ...isi],
        'Byte 0 berisi 00, jadi versinya salah.');
    case 'nomor-terbalik':
    case 'nomor-satu-byte': {
      const kecil = aksi.toString(16).padStart(2, '0');
      const hex = salah === 'nomor-terbalik' ? `01${kecil}0000` : `01${kecil}`;
      const terbaca = (hex + isi[0].hex).slice(0, 8);
      return jadi([{ nama: 'kepala', hex, ubah: true }, ...isi],
        `Empat byte pertama terbaca ${terbaca}: aksi ${nomor(terbaca)}, bukan aksi ${aksi}.`);
    }
    case 'ntl-8': {
      const n = mentah('ntl') * 100n;
      return ganti('ntl', kata(n), `ntl ${n} dibaca dengan 6 desimal: ${tulis(n, 6)} USD, bukan ${tulis(mentah('ntl'), 6)} USD.`);
    }
    case 'tanpa-10000': {
      const index = Number(baris[0].mentah) - (i.pasar === 'spot' ? 10000 : 0);
      return ganti('asset', kata(BigInt(index)), i.pasar === 'spot'
        ? `Asset ${index} berarti perp index ${index}, bukan spot index ${index}${index === 107 ? ' (HYPE)' : ''}.`
        : 'Untuk perp tidak ada yang ditambahkan, jadi byte-nya tidak berubah.');
    }
    case 'skala-precompile': {
      const { spot, sz } = ASET_ORDER[i.aset];
      // Precompile: harga x 10^(6 - sz) untuk perp, 10^(8 - sz) untuk spot.
      const n = mentah('limitPx') / sepuluh(spot ? sz : 2 + sz);
      return ganti('limitPx', kata(n), `limitPx ${n} dibaca sebagai harga ${tulis(n, 8)}, bukan ${tulis(mentah('limitPx'), 8)}.`);
    }
    case 'tif-nol': {
      const n = mentah('encodedTif') - 1n;
      return ganti('encodedTif', kata(n), n === 0n
        ? 'TIF 0 tidak ada di daftar. Yang dikenal hanya 1, 2, dan 3.'
        : `TIF ${n} berarti ${TIF[String(n)]}, bukan ${TIF[i.tif]}.${n === 2n ? ' Sisa pesanan menetap di buku.' : ''}`);
    }
  }
}
