// Hitungan visual HexKeHarga. Semua harga memakai bilangan bulat, jadi tidak ada galat pecahan.
import { CORE_POTRET } from '../../../mesin/potret';

export type Jenis = 'perp' | 'spot';

export interface Aset {
  id: string;
  nama: string;
  jenis: Jenis;
  /** Index perp untuk perp, index spot untuk spot. */
  index: number;
  sz: number;
  /** Nomor token dasar, hanya untuk spot. szDecimals spot dibaca dari token ini. */
  token?: number;
}

export const ASET: Aset[] = [
  { id: 'btc', nama: 'BTC perp', jenis: 'perp', index: 0, sz: 5 },
  { id: 'eth', nama: 'ETH perp', jenis: 'perp', index: 1, sz: 4 },
  { id: 'sol', nama: 'SOL perp', jenis: 'perp', index: 5, sz: 2 },
  { id: 'doge', nama: 'DOGE perp', jenis: 'perp', index: 12, sz: 0 },
  { id: 'hype', nama: 'HYPE perp', jenis: 'perp', index: 159, sz: 2 },
  { id: 'hype-spot', nama: 'HYPE spot 107', jenis: 'spot', index: 107, sz: 2, token: 150 },
  { id: 'usol', nama: 'USOL spot 156', jenis: 'spot', index: 156, sz: 3, token: 254 },
  { id: 'purr', nama: 'PURR spot 0', jenis: 'spot', index: 0, sz: 0, token: 1 },
];

export const LABEL_REKAMAN = 'rekaman 2026-12-26 19:39 UTC, blok 54957651';

/** Satu kata ABI (64 karakter hex, tanpa 0x). Dipakai sebagai isi `data` panggilan. */
export const kata = (n: number) => n.toString(16).padStart(64, '0');

export const alamatOracle = (jenis: Jenis) => (jenis === 'perp' ? '0x807' : '0x808');

/** Jawaban rekaman oracle untuk satu aset, 64 karakter hex tanpa 0x. */
export const hexRekaman = (a: Aset) => CORE_POTRET.bacaan![`${alamatOracle(a.jenis)}:0x${kata(a.index)}`].slice(2);

/** Pisahkan nol di depan dari sisanya. */
export function belah(hex: string): [nol: string, sisa: string] {
  const n = hex.length - hex.replace(/^0+/, '').length;
  return [hex.slice(0, n), hex.slice(n)];
}

export interface Salah {
  /** Pakai szDecimals 5 untuk semua aset. */
  sz5?: boolean;
  /** Pakai rumus spot untuk perp, dan sebaliknya. */
  tukar?: boolean;
}

/** Angka di dalam rumus `mentah / 10^(dasar - sz)`. */
export function rumus(jenis: Jenis, sz: number, { sz5, tukar }: Salah = {}) {
  const dasar = (jenis === 'perp') !== !!tukar ? 6 : 8;
  const dipakai = sz5 ? 5 : sz;
  return { dasar, sz: dipakai, desimal: dasar - dipakai };
}

/** `bulat / 10^desimal` ditulis cara Indonesia: titik untuk ribuan, koma untuk desimal. */
export function tulis(bulat: bigint, desimal: number): string {
  const s = bulat.toString().padStart(desimal + 1, '0');
  const utuh = s.slice(0, s.length - desimal).replace(/\B(?=(\d{3})+$)/g, '.');
  const pecahan = s.slice(s.length - desimal).replace(/0+$/, '');
  return pecahan ? `${utuh},${pecahan}` : utuh;
}

/** Harga 8 desimal yang benar, seperti di kontrak. */
export const delapanDesimal = (mentah: bigint, jenis: Jenis, sz: number) => mentah * 10n ** BigInt(8 - rumus(jenis, sz).desimal);

/** Harga menurut rumus yang salah, dan berapa kali melesetnya. `kali` kosong berarti kebetulan benar. */
export function meleset(mentah: bigint, jenis: Jenis, sz: number, salah: Salah): { harga: string; kali?: string } {
  const keliru = rumus(jenis, sz, salah).desimal;
  const geser = rumus(jenis, sz).desimal - keliru;
  const pangkat = tulis(10n ** BigInt(Math.abs(geser)), 0);
  return { harga: tulis(mentah, keliru), kali: geser === 0 ? undefined : geser > 0 ? `${pangkat}x` : `1/${pangkat}` };
}
