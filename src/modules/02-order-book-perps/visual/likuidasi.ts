/* Satu posisi isolated HYPE di margin tier pertama. Fungsi murni, tanpa React. */

export const RATE = 0.05; // setengah dari 1 / 10x
export const RATE_BACKSTOP = (RATE * 2) / 3;
export const BATAS_SEBAGIAN = 100_000;
export const NILAI_MAKS = 5_000_000;

export type Arah = 1 | -1;
export type Status = 'aman' | 'book' | 'backstop' | 'adl';
export interface Posisi { arah: Arah; entry: number; ukuran: number; leverage: number; margin: number; cooldown: boolean }

export const buka = (arah: Arah, entry: number, ukuran: number, leverage: number): Posisi =>
  ({ arah, entry, ukuran, leverage, margin: (ukuran * entry) / leverage, cooldown: false });

export interface Hitungan { equity: number; notional: number; maintenance: number; backstop: number; status: Status }
export function hitung(p: Posisi, mark: number): Hitungan {
  const equity = p.margin + p.arah * p.ukuran * (mark - p.entry);
  const notional = p.ukuran * mark;
  const maintenance = RATE * notional;
  const backstop = (2 / 3) * maintenance;
  const status = equity >= maintenance ? 'aman' : equity >= backstop ? 'book' : equity >= 0 ? 'backstop' : 'adl';
  return { equity, notional, maintenance, backstop, status };
}

/** Harga saat equity = r x notional. null kalau tidak ada harga positif yang memenuhi. */
export function hargaBatas(p: Posisi, r: number): number | null {
  const h = (p.arah * p.ukuran * p.entry - p.margin) / (p.ukuran * (p.arah - r));
  return h > 0 ? h : null;
}

/** Bulatkan ke bawah ke lot 0.01. Tambahan kecil menutup galat pecahan, misalnya 0.29 x 100 = 28.999999999999996. */
const keLot = (x: number) => Math.floor(x * 100 + 1e-6) / 100;

export interface HasilLikuidasi {
  posisi: Posisi;
  order: number;
  terisi: number;
  hargaFill: number;
  sebagian: boolean;
  /** Ada kalau posisi tertutup: uang yang kembali ke trader. Negatif berarti status ADL. */
  sisaMargin?: number;
}
/** Kirim satu order likuidasi. slippage dan porsi berupa pecahan, 0.005 = 0.5%. */
export function kirimLikuidasi(p: Posisi, mark: number, slippage: number, porsi: number): HasilLikuidasi {
  const sebagian = p.ukuran * mark > BATAS_SEBAGIAN && !p.cooldown;
  const order = keLot(p.ukuran * (sebagian ? 0.2 : 1));
  const terisi = keLot(order * porsi);
  const hargaFill = mark * (1 - p.arah * slippage);
  const ukuran = Math.round((p.ukuran - terisi) * 100) / 100;
  const margin = p.margin + p.arah * terisi * (hargaFill - p.entry);
  const posisi = { ...p, margin, ukuran, cooldown: p.cooldown || terisi > 0 };
  return { posisi, order, terisi, hargaFill, sebagian, sisaMargin: ukuran === 0 ? margin : undefined };
}

/** Semuanya long dari 100 dengan leverage 10x. */
export const SKENARIO = [
  { nama: 'Posisi kecil, mark 94', ukuran: 10, mark: 94 },
  { nama: 'Backstop, mark 93', ukuran: 10, mark: 93 },
  { nama: 'Posisi besar, mark 94', ukuran: 2000, mark: 94 },
  { nama: 'ADL, mark 89', ukuran: 10, mark: 89 },
];
