// Pool x * y = k. Satu pesanan menjual CLUB, menerima HYPE.
export const POOL = { hype: 1000, club: 40_000 };
export const MAKS_JUAL = 40_000;
export const BATAS_SEBELUM_TEBAK = 10_000;

export function swap(jual: number, fee: boolean) {
  const harga0 = POOL.club / POOL.hype;
  // Fee 0,3% dipotong dari masukan untuk hitungan, tetapi seluruh CLUB tetap masuk pool.
  const dihitung = fee ? jual * 0.997 : jual;
  const keluar = (POOL.hype * dihitung) / (POOL.club + dihitung);
  const hype = POOL.hype - keluar;
  const club = POOL.club + jual;
  return {
    hype,
    club,
    keluar,
    rataRata: jual ? jual / keluar : harga0,
    hargaSesudah: club / hype,
    dampak: jual ? (1 - (keluar * harga0) / jual) * 100 : 0,
    k: hype * club,
  };
}

/** Titik kurva x * y = k awal, dari stok awal sampai CLUB di pool bertambah `sampai`. */
export const titikKurva = (sampai: number, n = 60) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const club = POOL.club + (sampai * i) / n;
    return { club, hype: (POOL.hype * POOL.club) / club };
  });
