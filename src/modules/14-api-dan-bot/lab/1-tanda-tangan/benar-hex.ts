import { bytesToHex, concat, keccak256, parseSignature } from 'viem';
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
  let t = x.toFixed(8);
  if (!Number.isFinite(x) || Math.abs(parseFloat(t) - x) >= 1e-12) throw new RangeError('terlalu banyak desimal');
  while (t.endsWith('0')) t = t.slice(0, -1);
  return t.endsWith('.') ? t.slice(0, -1) : t;
}

/** 2. Aksi order, dengan urutan field yang sama seperti SDK Python. */
export function buatAksi(pesanan: Pesanan[], builder?: Builder): Nilai {
  const orders: Nilai[] = [];
  for (const p of pesanan) {
    const o: { [k: string]: Nilai } = { a: p.aset, b: p.beli, p: angkaKeWire(p.harga), s: angkaKeWire(p.ukuran), r: !!p.reduceOnly, t: { limit: { tif: p.tif } } };
    if (p.cloid !== undefined) o.c = p.cloid;
    orders.push(o);
  }
  const aksi: { [k: string]: Nilai } = { type: 'order', orders, grouping: 'na' };
  if (builder) aksi.builder = { b: builder.alamat.toLowerCase(), f: builder.biaya };
  return aksi;
}

/** 3. Encoder msgpack kecil. */
export function msgpack(nilai: Nilai): Uint8Array {
  if (typeof nilai === 'boolean') return Uint8Array.of(nilai ? 0xc3 : 0xc2);
  if (typeof nilai === 'string') {
    const isi = teksKeByte(nilai);
    const kepala = isi.length < 32 ? Uint8Array.of(0xa0 + isi.length) : Uint8Array.of(0xd9, isi.length);
    return concat([kepala, isi]);
  }
  if (typeof nilai === 'number') {
    if (!Number.isSafeInteger(nilai) || nilai < 0) throw new Error(`${nilai} bukan bilangan bulat positif`);
    if (nilai < 2 ** 7) return Uint8Array.of(nilai);
    if (nilai < 2 ** 8) return Uint8Array.of(0xcc, nilai);
    if (nilai < 2 ** 16) return concat([Uint8Array.of(0xcd), bulatKeByte(nilai, 2)]);
    if (nilai < 2 ** 32) return concat([Uint8Array.of(0xce), bulatKeByte(nilai, 4)]);
    return concat([Uint8Array.of(0xcf), bulatKeByte(nilai, 8)]);
  }
  if (Array.isArray(nilai)) {
    const kepala = nilai.length < 16 ? Uint8Array.of(0x90 + nilai.length) : concat([Uint8Array.of(0xdc), bulatKeByte(nilai.length, 2)]);
    return concat([kepala, ...nilai.map(msgpack)]);
  }
  const isi = Object.entries(nilai);
  return concat([Uint8Array.of(0x80 + isi.length), ...isi.flatMap(([k, v]) => [msgpack(k), msgpack(v)])]);
}

/** 4. Hash aksi: msgpack + nonce + vault + masa berlaku. */
export function hashAksi(aksi: Nilai, nonce: number, opsi: Opsi = {}): Hex {
  let isi = bytesToHex(msgpack(aksi)) + nonce.toString(16).padStart(16, '0');
  isi += opsi.vault ? '01' + opsi.vault.slice(2) : '00';
  if (opsi.expiresAfter !== undefined) isi += '00' + opsi.expiresAfter.toString(16).padStart(16, '0');
  return keccak256(isi as Hex);
}

/** 5. Tanda tangan aksi L1. */
export async function tandaTangani(aksi: Nilai, nonce: number, kunci: Hex, jaringan: Jaringan, opsi: Opsi = {}) {
  const tanda = await privateKeyToAccount(kunci).signTypedData({
    domain: { name: 'Exchange', version: '1', chainId: 1337, verifyingContract: '0x0000000000000000000000000000000000000000' },
    types: { Agent: [{ name: 'source', type: 'string' }, { name: 'connectionId', type: 'bytes32' }] },
    primaryType: 'Agent',
    message: { source: jaringan === 'mainnet' ? 'a' : 'b', connectionId: hashAksi(aksi, nonce, opsi) },
  });
  const { r, s, yParity } = parseSignature(tanda);
  return { r, s, v: 27 + yParity };
}
