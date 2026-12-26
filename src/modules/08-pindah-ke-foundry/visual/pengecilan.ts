// Pengecilan masukan, mengikuti minimize_uint di Foundry v1.11.0 (crates/forge/src/symbolic_minimizer.rs, dicek 2026-12-26).
// Disederhanakan: angkanya langsung dalam hari, bukan angka 256 bit yang dilipat bound().
export const TERBESAR = 365;
/** Masukan acak yang sudah ditentukan. Yang terakhir gagal. */
export const ACAK = [12, 201, 300];

/** uint8(x): bit di atas delapan bit pertama hilang tanpa revert. */
export const tersimpan = (x: number) => x & 255;
export const gagal = (x: number) => tersimpan(x) !== x;

export interface Percobaan {
  cara: string;
  dicoba: number;
  gagal: boolean;
  /** Angka gagal terkecil sebelum dan sesudah percobaan ini. */
  dari: number;
  terkecil: number;
  /** Batas pencarian, hanya untuk "cari di tengah". */
  antara?: [number, number];
}

export function kecilkanAngka(awal: number): Percobaan[] {
  const jejak: Percobaan[] = [];
  const pernah = new Set([awal]);
  let terkecil = awal;

  /** true kalau masih gagal, jadi angkanya disimpan. Masukan yang sudah pernah dicoba dilewati. */
  function coba(dicoba: number, cara: string, antara?: [number, number]) {
    if (pernah.has(dicoba)) return false;
    pernah.add(dicoba);
    const g = gagal(dicoba);
    const dari = terkecil;
    if (g) terkecil = dicoba;
    jejak.push({ cara, dicoba, gagal: g, dari, terkecil, antara });
    return g;
  }

  function putaran() {
    const mulai = terkecil;
    if (mulai !== 0 && coba(0, 'coba 0')) return true;
    if (mulai > 1 && coba(1, 'coba 1')) return true;
    for (const bit of bitDari(mulai)) if (coba(mulai - bit, `hapus bit ${bit}`)) return true;
    let [bawah, atas] = [0, mulai];
    while (atas > bawah + 1) {
      const tengah = bawah + ((atas - bawah) >> 1);
      if (coba(tengah, 'cari di tengah', [bawah, atas])) atas = tengah;
      else bawah = tengah;
    }
    return atas < mulai;
  }
  while (putaran());
  return jejak;
}

/** Bit yang menyala, dari yang terbesar. 300 menjadi 256, 32, 8, 4. */
export function bitDari(x: number): number[] {
  const bit = [];
  for (let b = 1 << 30; b; b >>= 1) if (x & b) bit.push(b);
  return bit;
}
