/** Hitungan visual HargaMana. g dan d berupa pecahan: -0.01 berarti -1%. */
export const ORACLE = 70;
export const PAGAR = [68.6, 71.4] as const;

const nilai = (harga: number) => 500 + 35000 / harga;

export function hitung(g: number, d: number) {
  const pasar = ORACLE * (1 + g);
  const buku = pasar * (1 + d);
  const bid = buku - 0.01;
  const ask = buku + 0.01;
  const wajar = nilai(pasar);
  // Penyetor 1.000 HYPE memakai `masuk`, penarik 500 share memakai `keluar`.
  const hasil = (masuk: number, keluar: number) => {
    const share = (1000 * 1000) / masuk;
    return { penyetor: (share / (1000 + share)) * (wajar + 1000) - 1000, penarik: 0.5 * keluar - 0.5 * wajar };
  };
  const rendah = nilai(Math.max(ORACLE, ask));
  const tinggi = nilai(Math.min(ORACLE, bid));
  const berhenti = bid < PAGAR[0] || ask > PAGAR[1];
  return {
    pasar, bid, ask, wajar, berhenti,
    oracle: { nilai: nilai(ORACLE), ...hasil(nilai(ORACLE), nilai(ORACLE)) },
    tengah: { nilai: nilai(buku), ...hasil(nilai(buku), nilai(buku)) },
    dua: berhenti ? null : { rendah, tinggi, ...hasil(tinggi, rendah) },
  };
}
