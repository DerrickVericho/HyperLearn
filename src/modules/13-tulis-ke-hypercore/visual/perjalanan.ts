// Garis waktu satu aksi CoreWriter: kontrak memindahkan USD dari perp ke spot.
import { tulis } from './payload';

export type Jalur = 'berhasil' | 'gagal';

/** Semua dalam 6 desimal. Saldo awal keduanya angka buatan, jumlahnya dari aksi nyata. */
export const JUMLAH = 43_271_995n;
export const SALDO_AWAL: Record<Jalur, bigint> = { berhasil: 50_000_000n, gagal: 40_000_000n };
export const saldoAkhir = (j: Jalur) => SALDO_AWAL[j] - (SALDO_AWAL[j] >= JUMLAH ? JUMLAH : 0n);

export interface Langkah {
  waktu: string;
  evm: string;
  core: string;
  kontrak: string;
  ditolak?: boolean;
}

export function garisWaktu(j: Jalur): Langkah[] {
  const baca = (n: bigint) => `membaca perp ${tulis(n, 6)}`;
  const awal = baca(SALDO_AWAL[j]);
  const diam = 'tidak ada transaksi';
  const gagal = j === 'gagal';
  return [
    { waktu: 'sebelum blok', evm: 'belum ada', core: 'keadaan dibekukan untuk blok ini', kontrak: awal },
    { waktu: '0 ms', evm: 'sendRawAction, event terbit, status 1', core: 'belum tahu', kontrak: awal },
    { waktu: 'sesudah blok EVM', evm: 'selesai', core: 'giliran transfer EVM ke Core (di contoh ini tidak ada)', kontrak: diam },
    { waktu: '+34 ms', evm: 'selesai', core: 'aksi masuk antrean', kontrak: diam },
    gagal
      ? { waktu: '+483 ms', evm: 'selesai', core: 'ditolak: Insufficient balance for withdrawal.', kontrak: diam, ditolak: true }
      : { waktu: '+370 ms', evm: 'selesai', core: 'aksi dijalankan', kontrak: diam },
    { waktu: 'blok EVM berikutnya, sekitar +1 detik', evm: 'settle', core: 'selesai', kontrak: baca(saldoAkhir(j)) },
  ];
}

/** Langkah terjauh yang boleh dibuka. Jalur gagal menahan maju sampai pelajar menebak. */
export const batasLangkah = (j: Jalur, tebakStatus?: number, tebakArti?: number) =>
  j === 'berhasil' ? 5 : tebakStatus === undefined ? 0 : tebakArti === undefined ? 4 : 5;
