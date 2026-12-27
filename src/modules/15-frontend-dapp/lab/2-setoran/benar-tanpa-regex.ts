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
  const [bulat, pecahan = '', ...sisa] = teks.split('.');
  const hanyaAngka = (t: string) => t !== '' && [...t].every((h) => h >= '0' && h <= '9');
  if (sisa.length > 0 || !hanyaAngka(bulat) || (teks.includes('.') && !hanyaAngka(pecahan)) || pecahan.length > desimal) throw new Error('jumlah tidak sah');
  return BigInt(bulat) * 10n ** BigInt(desimal) + (pecahan === '' ? 0n : BigInt(pecahan) * 10n ** BigInt(desimal - pecahan.length));
}

/** 2. Share paling sedikit yang diterima, dibulatkan ke bawah. */
export function minimumShare(share: bigint, toleransiBps: bigint): bigint {
  return share - (share * toleransiBps + 9_999n) / 10_000n;
}

/** 3. Satu langkah berikutnya, dilihat dari data yang ada sekarang. */
export function langkahBerikut(m: Masukan): Langkah {
  let aset: bigint;
  try {
    aset = bacaJumlah(m.teks, m.desimal);
  } catch {
    return { jenis: 'perbaiki', sebab: 'jumlah' };
  }
  if (aset === 0n) return { jenis: 'perbaiki', sebab: 'jumlah' };
  if (aset > m.saldo) return { jenis: 'perbaiki', sebab: 'saldo' };
  if (m.allowance < aset) return { jenis: 'izin', jumlah: aset };
  const p = m.penawaran;
  if (!p || p.aset !== aset || m.sekarang - p.waktu >= UMUR_PENAWARAN_MS) return { jenis: 'tanyaHarga', aset };
  const minShare = minimumShare(p.share, m.toleransiBps);
  if (minShare === 0n) return { jenis: 'perbaiki', sebab: 'terlaluKecil' };
  return { jenis: 'setor', aset, minShare };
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
    types: {
      Permit: [
        { name: 'owner', type: 'address' },
        { name: 'spender', type: 'address' },
        { name: 'value', type: 'uint256' },
        { name: 'nonce', type: 'uint256' },
        { name: 'deadline', type: 'uint256' },
      ],
    },
    primaryType: 'Permit',
    message: { owner: p.pemilik, spender: p.vault, value: p.jumlah, nonce: p.nonce, deadline: BigInt(Math.floor(p.sekarang / 1000)) + 1200n },
  };
}
