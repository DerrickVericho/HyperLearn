import { concat, hexToBytes, keccak256 } from 'viem';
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
  const t = x.toFixed(8);
  if (Math.abs(Number(t) - x) >= 1e-12) throw new Error('berubah saat dibulatkan');
  if (!Number.isFinite(x)) throw new Error('bukan angka');
  return t.replace(/\.?0+$/, '');
}

/** 2. Aksi order, dengan urutan field yang sama seperti SDK Python. */
export function buatAksi(pesanan: Pesanan[], builder?: Builder): Nilai {
  const orders = pesanan.map((p) => ({
    a: p.aset,
    b: p.beli,
    p: angkaKeWire(p.harga),
    s: angkaKeWire(p.ukuran),
    r: p.reduceOnly ?? false,
    t: { limit: { tif: p.tif } },
    ...(p.cloid ? { c: p.cloid } : {}),
  }));
  return { type: 'order', orders: orders, grouping: 'na', ...(builder ? { builder: { b: builder.alamat.toLowerCase(), f: builder.biaya } } : {}) };
}

/** 3. Encoder msgpack kecil. */
export function msgpack(nilai: Nilai): Uint8Array {
  if (typeof nilai === 'boolean') return Uint8Array.of(nilai ? 0xc3 : 0xc2);
  if (typeof nilai === 'string') {
    const n = nilai.length;
    const kepala = n < 32 ? Uint8Array.of(0xa0 + n) : Uint8Array.of(0xd9, n);
    return concat([kepala, teksKeByte(nilai)]);
  }
  if (typeof nilai === 'number') {
    if (!Number.isInteger(nilai) || nilai < 0) throw new Error('harus bulat dan tidak negatif');
    if (nilai < 128) return Uint8Array.of(nilai);
    if (nilai < 256) return Uint8Array.of(0xcc, nilai);
    if (nilai < 65536) return concat([Uint8Array.of(0xcd), bulatKeByte(nilai, 2)]);
    if (nilai < 2 ** 32) return concat([Uint8Array.of(0xce), bulatKeByte(nilai, 4)]);
    return concat([Uint8Array.of(0xcf), bulatKeByte(nilai, 8)]);
  }
  if (Array.isArray(nilai)) {
    const kepala = nilai.length < 16 ? Uint8Array.of(0x90 + nilai.length) : concat([Uint8Array.of(0xdc), bulatKeByte(nilai.length, 2)]);
    return concat([kepala, ...nilai.map(msgpack)]);
  }
  const isi = Object.entries(nilai);
  return concat([Uint8Array.of(0x80 + isi.length), ...isi.map(([k, v]) => concat([msgpack(k), msgpack(v)]))]);
}

/** 4. Hash aksi: msgpack + nonce + vault + masa berlaku. */
export function hashAksi(aksi: Nilai, nonce: number, opsi: Opsi = {}): Hex {
  const vault = opsi.vault ? concat([Uint8Array.of(1), hexToBytes(opsi.vault)]) : Uint8Array.of(0);
  const masa = opsi.expiresAfter ? concat([Uint8Array.of(0), bulatKeByte(opsi.expiresAfter, 8)]) : new Uint8Array(0);
  return keccak256(concat([msgpack(aksi), bulatKeByte(nonce, 8), vault, masa]));
}

/** 5. Tanda tangan aksi L1. */
export async function tandaTangani(aksi: Nilai, nonce: number, kunci: Hex, jaringan: Jaringan, opsi: Opsi = {}) {
  const akun = privateKeyToAccount(kunci);
  const tanda = await akun.signTypedData({
    domain: { name: 'Exchange', version: '1', chainId: 1337, verifyingContract: '0x0000000000000000000000000000000000000000' },
    types: { Agent: [{ name: 'source', type: 'string' }, { name: 'connectionId', type: 'bytes32' }] },
    primaryType: 'Agent',
    message: { source: jaringan === 'mainnet' ? 'a' : 'b', connectionId: hashAksi(aksi, nonce, opsi) },
  });
  return { r: tanda.slice(0, 66) as Hex, s: ('0x' + tanda.slice(66, 130)) as Hex, v: parseInt(tanda.slice(130), 16) };
}
