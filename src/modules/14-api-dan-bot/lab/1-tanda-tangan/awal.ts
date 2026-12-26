import { concat, hexToBytes, keccak256, parseSignature } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import type { Address, Hex } from 'viem';

/** Yang bisa dikemas msgpack di lab ini. Union yang menunjuk dirinya sendiri, seperti JSON. */
export type Nilai = string | number | boolean | Nilai[] | { [kunci: string]: Nilai };

export type Pesanan = {
  aset: number;
  beli: boolean;
  harga: number;
  ukuran: number;
  tif: 'Alo' | 'Ioc' | 'Gtc';
  reduceOnly?: boolean;
  cloid?: Hex;
};
export type Builder = { alamat: Address; biaya: number };
export type Jaringan = 'mainnet' | 'testnet';
export type Opsi = { vault?: Address; expiresAfter?: number };
export type TandaTangan = { r: Hex; s: Hex; v: number };

/** Teks ke byte. Jangan memakai toBytes dari viem: "0x01" akan dibaca sebagai hex, bukan empat huruf. */
const teksKeByte = (t: string) => Uint8Array.from(t, (h) => h.charCodeAt(0));

/** Bilangan bulat ke sejumlah byte, byte terbesar dulu (big-endian). */
function bulatKeByte(n: number, panjang: number): Uint8Array {
  const hasil = new Uint8Array(panjang);
  let sisa = BigInt(n);
  for (let i = panjang - 1; i >= 0; i--) {
    hasil[i] = Number(sisa & 0xffn);
    sisa >>= 8n;
  }
  return hasil;
}

/** 1. Angka ke string yang diterima Hyperliquid. */
export function angkaKeWire(x: number): string {
  return String(x); // TODO: 8 desimal, tanpa nol di belakang, tanpa eksponen, dan error kalau berubah
}

/** 2. Aksi order, dengan urutan field yang sama seperti SDK Python. */
export function buatAksi(pesanan: Pesanan[], builder?: Builder): Nilai {
  return { type: 'order' }; // TODO: orders, grouping, dan builder kalau ada
}

/** 3. Encoder msgpack kecil. */
export function msgpack(nilai: Nilai): Uint8Array {
  if (typeof nilai === 'boolean') return Uint8Array.of(nilai ? 0xc3 : 0xc2);
  throw new Error('msgpack belum lengkap'); // TODO: string, bilangan bulat, array, dan objek
}

/** 4. Hash aksi: msgpack + nonce + vault + masa berlaku. */
export function hashAksi(aksi: Nilai, nonce: number, opsi: Opsi = {}): Hex {
  return keccak256(msgpack(aksi)); // TODO: tambahkan nonce, vault, dan expiresAfter
}

/** 5. Tanda tangan aksi L1. */
export async function tandaTangani(aksi: Nilai, nonce: number, kunci: Hex, jaringan: Jaringan, opsi: Opsi = {}): Promise<TandaTangan> {
  const akun = privateKeyToAccount(kunci);
  // TODO: signTypedData atas Agent(source, connectionId), lalu parseSignature
  return { r: '0x0' as Hex, s: '0x0' as Hex, v: 27 };
}
