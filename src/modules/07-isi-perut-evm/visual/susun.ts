// Letak variabel di storage. Hanya untuk tipe sederhana: struct, array, mapping, dan string punya aturan sendiri.
export interface Variabel { nama: string; tipe: string; byte: number }

/** Urutan awal dari brief. */
export const VARIABEL: Variabel[] = [
  { nama: 'aktif', tipe: 'bool', byte: 1 },
  { nama: 'saldo', tipe: 'uint256', byte: 32 },
  { nama: 'pemilik', tipe: 'address', byte: 20 },
  { nama: 'target', tipe: 'uint256', byte: 32 },
  { nama: 'bukaPada', tipe: 'uint64', byte: 8 },
];

/** Mengisi slot yang masih 0 dan belum disentuh: 20.000 + 2.100 (EIP-2200 dan EIP-2929, dicek 2026-12-26). */
export const GAS_PER_SLOT = 22_100;
export const JUMLAH_BYTE = VARIABEL.reduce((n, v) => n + v.byte, 0);
/** Batas bawah dari jumlah byte. Tes memastikan ada urutan yang mencapainya. */
export const PALING_SEDIKIT = Math.ceil(JUMLAH_BYTE / 32);

/** Isi dari kanan (letak 0). Kalau tidak muat, pindah ke slot berikutnya. */
export function susun(urutan: Variabel[]) {
  let slot = 0;
  let isi = 0;
  return urutan.map((v) => {
    if (isi + v.byte > 32) { slot++; isi = 0; }
    const letak = isi;
    isi += v.byte;
    return { ...v, slot, letak };
  });
}

export const jumlahSlot = (urutan: Variabel[]) => susun(urutan).at(-1)!.slot + 1;

/** Menukar satu variabel dengan tetangganya. arah -1 = naik, 1 = turun. Di ujung daftar, urutannya tetap. */
export function geser(urutan: Variabel[], nama: string, arah: -1 | 1): Variabel[] {
  const i = urutan.findIndex((v) => v.nama === nama);
  const j = i + arah;
  if (i < 0 || j < 0 || j >= urutan.length) return urutan;
  const baru = [...urutan];
  [baru[i], baru[j]] = [baru[j], baru[i]];
  return baru;
}

/** Nama variabel yang nomor slotnya berubah, menurut urutan baru. */
export function yangPindahSlot(lama: Variabel[], baru: Variabel[]): string[] {
  const slotLama = new Map(susun(lama).map((v) => [v.nama, v.slot]));
  return susun(baru).filter((v) => slotLama.get(v.nama) !== v.slot).map((v) => v.nama);
}
