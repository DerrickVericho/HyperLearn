import type { Address } from 'viem';

/** Penawaran umur 10 detik atau lebih dianggap basi. */
export const UMUR_PENAWARAN_MS = 10_000;

/** Hasil previewDeposit. `aset` jumlah yang ditanyakan, `waktu` saat jawabannya datang (Date.now()). */
export type Penawaran = { aset: bigint; share: bigint; waktu: number };

export type Masukan = {
  teks: string; // isi kotak jumlah, apa adanya
  desimal: number; // dari token.decimals()
  saldo: bigint;
  allowance: bigint;
  penawaran?: Penawaran;
  sekarang: number; // Date.now()
  toleransiBps: bigint; // 50n berarti 0,5%
};

export type Langkah =
  | { jenis: 'perbaiki'; sebab: 'jumlah' | 'saldo' | 'terlaluKecil' }
  | { jenis: 'izin'; jumlah: bigint }
  | { jenis: 'tanyaHarga'; aset: bigint }
  | { jenis: 'setor'; aset: bigint; minShare: bigint };

/** 1. Teks ke unit terkecil. Bentuk yang sah: "12" atau "12.5". Selain itu, atau desimalnya terlalu banyak: error. */
export function bacaJumlah(teks: string, desimal: number): bigint {
  return BigInt(Math.floor(Number(teks) * 10 ** desimal)); // TODO: tanpa Number, dan tolak bentuk yang tidak sah
}

/** 2. Share paling sedikit yang diterima, dibulatkan ke bawah. */
export function minimumShare(share: bigint, toleransiBps: bigint): bigint {
  return share; // TODO
}

/** 3. Satu langkah berikutnya, dilihat dari data yang ada sekarang. */
export function langkahBerikut(m: Masukan): Langkah {
  const aset = bacaJumlah(m.teks, m.desimal);
  // TODO: periksa jumlah, saldo, allowance, lalu penawaran
  return { jenis: 'setor', aset, minShare: 0n };
}

export type DataPermit = {
  domain: { name: string; version: string; chainId: number; verifyingContract: Address };
  types: { Permit: { name: string; type: string }[] };
  primaryType: 'Permit';
  message: { owner: Address; spender: Address; value: bigint; nonce: bigint; deadline: bigint };
};

/** 4. Pesan permit (ERC-2612) yang berlaku 20 menit sejak `sekarang` (Date.now()). */
export function pesanPermit(p: {
  namaToken: string; versiToken: string; chainId: number; token: Address;
  pemilik: Address; vault: Address; jumlah: bigint; nonce: bigint; sekarang: number;
}): DataPermit {
  return {
    domain: { name: p.namaToken, version: p.versiToken, chainId: p.chainId, verifyingContract: p.token },
    types: { Permit: [] }, // TODO: lima field, urutannya seperti di ERC-2612
    primaryType: 'Permit',
    message: { owner: p.pemilik, spender: p.pemilik, value: 0n, nonce: 0n, deadline: 0n }, // TODO
  };
}
