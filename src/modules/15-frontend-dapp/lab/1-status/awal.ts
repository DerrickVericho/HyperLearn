import type { Hex } from 'viem';

export type Alasan = 'dompet' | 'revert' | 'dibatalkan' | 'digantikan' | 'core';

/** Semua keadaan layar. Setiap keadaan hanya membawa data yang memang sudah diketahui. */
export type Keadaan =
  | { tahap: 'siap' }
  | { tahap: 'salahJaringan' }
  | { tahap: 'tandaTangan'; id: number; pakaiCore: boolean }
  | { tahap: 'terkirim'; id: number; pakaiCore: boolean; hash: Hex; lama: boolean }
  | { tahap: 'menungguCore'; id: number; hash: Hex }
  | { tahap: 'berhasil'; hash: Hex }
  | { tahap: 'gagal'; alasan: Alasan; hash?: Hex };

/** Semua yang bisa terjadi. `id` menandai percobaan, supaya kabar dari percobaan lama bisa dikenali. */
export type Kejadian =
  | { jenis: 'kirim'; id: number; chainDompet: Hex; chainTujuan: number; pakaiCore: boolean }
  | { jenis: 'galatDompet'; id: number; galat: unknown }
  | { jenis: 'hash'; id: number; hash: Hex }
  | { jenis: 'waktuHabis'; id: number }
  | { jenis: 'receipt'; id: number; hash: Hex; status: 'success' | 'reverted'; diganti?: 'repriced' | 'cancelled' | 'replaced' }
  | { jenis: 'core'; id: number; ok: boolean };

/** 1. Benar kalau galat ini berarti pengguna menekan Tolak. viem membungkus galat di `cause`. */
export function ditolakPengguna(galat: unknown): boolean {
  return false; // TODO: cari code 4001 di galat ini, lalu di cause-nya, dan seterusnya
}

/** 2. Tombol kirim hanya boleh hidup kalau tidak ada transaksi yang masih berjalan. */
export function bolehKirim(k: Keadaan): boolean {
  return true; // TODO
}

/** 3. Keadaan berikutnya. Kejadian yang tidak cocok mengembalikan keadaan lama. */
export function berikutnya(k: Keadaan, e: Kejadian): Keadaan {
  // TODO: satu blok per tahap. Pakai Number(...) untuk membaca chainDompet.
  return k;
}
