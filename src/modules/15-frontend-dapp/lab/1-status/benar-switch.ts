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
  return !['tandaTangan', 'terkirim', 'menungguCore'].includes(k.tahap);
}

/** 3. Keadaan berikutnya. Kejadian yang tidak cocok mengembalikan keadaan lama. */
export function berikutnya(k: Keadaan, e: Kejadian): Keadaan {
  if (e.jenis === 'kirim') {
    if (!bolehKirim(k)) return k;
    if (Number(e.chainDompet) !== e.chainTujuan) return { tahap: 'salahJaringan' };
    return { tahap: 'tandaTangan', id: e.id, pakaiCore: e.pakaiCore };
  }
  if (!('id' in k) || k.id !== e.id) return k;
  switch (`${k.tahap}:${e.jenis}` as const) {
    case 'tandaTangan:hash':
      return e.jenis === 'hash' && k.tahap === 'tandaTangan' ? { ...k, tahap: 'terkirim', hash: e.hash, lama: false } : k;
    case 'tandaTangan:galatDompet':
      return e.jenis === 'galatDompet' && ditolakPengguna(e.galat) ? { tahap: 'siap' } : { tahap: 'gagal', alasan: 'dompet' };
    case 'terkirim:waktuHabis':
      return k.tahap === 'terkirim' ? { ...k, lama: true } : k;
    case 'terkirim:receipt': {
      if (e.jenis !== 'receipt' || k.tahap !== 'terkirim') return k;
      const { hash } = e;
      const alasan: Alasan | undefined = e.diganti === 'cancelled' ? 'dibatalkan' : e.diganti === 'replaced' ? 'digantikan' : e.status === 'reverted' ? 'revert' : undefined;
      if (alasan) return { tahap: 'gagal', alasan, hash };
      return k.pakaiCore ? { tahap: 'menungguCore', id: k.id, hash } : { tahap: 'berhasil', hash };
    }
    case 'menungguCore:core':
      if (e.jenis !== 'core' || k.tahap !== 'menungguCore') return k;
      return e.ok ? { tahap: 'berhasil', hash: k.hash } : { tahap: 'gagal', alasan: 'core', hash: k.hash };
    default:
      return k;
  }
}
