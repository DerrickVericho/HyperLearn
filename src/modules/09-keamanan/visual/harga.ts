// Toko x * y = k tanpa biaya. "Harga" berarti CLUB untuk 1 HYPE, jadi makin besar makin murah CLUB-nya.
export const HARGA_TERPASANG = 40;
export const MODAL = 100; // HYPE yang dibelanjakan di meja
export const TANPA_SERANGAN = MODAL * HARGA_TERPASANG;

export type Sumber = 'toko' | 'terpasang';
export interface Atur {
  jual: number;
  besar: 1 | 10;
  sumber: Sumber;
}

export function geser({ jual, besar, sumber }: Atur) {
  const awal = { hype: 1000 * besar, club: 40_000 * besar };
  const club = awal.club + jual;
  const diterima = (awal.hype * jual) / club;
  const sesudah = { hype: awal.hype - diterima, club };
  const hargaToko = sesudah.club / sesudah.hype;
  const dariMeja = MODAL * (sumber === 'toko' ? hargaToko : HARGA_TERPASANG);
  return { awal, sesudah, diterima, hargaToko, dariMeja, untung: dariMeja - TANPA_SERANGAN };
}

export const angka = (x: number, desimal = 2) => x.toLocaleString('id-ID', { maximumFractionDigits: desimal });

/** "2.250", "2250", atau "202,5". Selain itu undefined, supaya "202.5" tidak terbaca 2025. */
export function bacaAngka(teks: string): number | undefined {
  const t = teks.trim();
  return /^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(t) ? Number(t.replaceAll('.', '').replace(',', '.')) : undefined;
}
