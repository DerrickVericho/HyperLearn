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
  let g = galat as { code?: unknown; cause?: unknown } | null | undefined;
  while (g) {
    if (g.code === 4001) return true;
    g = g.cause as typeof g;
  }
  return false;
}

/** 2. Tombol kirim hanya boleh hidup kalau tidak ada transaksi yang masih berjalan. */
export function bolehKirim(k: Keadaan): boolean {
  return k.tahap === 'siap' || k.tahap === 'salahJaringan' || k.tahap === 'berhasil' || k.tahap === 'gagal';
}

/** 3. Keadaan berikutnya. Kejadian yang tidak cocok mengembalikan keadaan lama. */
export function berikutnya(k: Keadaan, e: Kejadian): Keadaan {
  if (e.jenis === 'kirim') {
    if (!bolehKirim(k)) return k;
    if (Number(e.chainDompet) !== e.chainTujuan) return { tahap: 'salahJaringan' };
    return { tahap: 'tandaTangan', id: e.id, pakaiCore: e.pakaiCore };
  }
  if (!('id' in k) || k.id !== e.id) return k;

  if (k.tahap === 'tandaTangan') {
    if (e.jenis === 'hash') return { tahap: 'terkirim', id: k.id, pakaiCore: k.pakaiCore, hash: e.hash, lama: false };
    if (e.jenis === 'galatDompet') return ditolakPengguna(e.galat) ? { tahap: 'siap' } : { tahap: 'gagal', alasan: 'dompet' };
  }
  if (k.tahap === 'terkirim') {
    if (e.jenis === 'waktuHabis') return { ...k, lama: true };
    if (e.jenis === 'receipt') {
      if (e.status === 'success' && k.pakaiCore) return { tahap: 'menungguCore', id: k.id, hash: e.hash };
      if (e.diganti === 'cancelled') return { tahap: 'gagal', alasan: 'dibatalkan', hash: e.hash };
      if (e.diganti === 'replaced') return { tahap: 'gagal', alasan: 'digantikan', hash: e.hash };
      if (e.status === 'reverted') return { tahap: 'gagal', alasan: 'revert', hash: e.hash };
      if (k.pakaiCore) return { tahap: 'menungguCore', id: k.id, hash: e.hash };
      return { tahap: 'berhasil', hash: e.hash };
    }
  }
  if (k.tahap === 'menungguCore' && e.jenis === 'core') {
    return e.ok ? { tahap: 'berhasil', hash: k.hash } : { tahap: 'gagal', alasan: 'core', hash: k.hash };
  }
  return k;
}
