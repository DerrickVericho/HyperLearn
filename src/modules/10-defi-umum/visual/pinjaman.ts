export const POSISI = { jaminan: 100, utang: 2400, batas: 0.75, bonus: 0.08 };
export const HARGA_LIKUIDASI = POSISI.utang / (POSISI.jaminan * POSISI.batas);
export const HARGA_MACET = (POSISI.utang * (1 + POSISI.bonus)) / POSISI.jaminan;

/** Likuidasi penuh satu kali di harga ini, kalau ada yang memanggilnya. */
export function likuidasi(harga: number) {
  const { jaminan, utang, batas, bonus } = POSISI;
  const nilai = jaminan * harga;
  const hf = (nilai * batas) / utang;
  const bisa = hf < 1;
  let dibayar = bisa ? utang : 0;
  let diambil = (dibayar * (1 + bonus)) / harga;
  if (diambil > jaminan) {
    diambil = jaminan;
    dibayar = nilai / (1 + bonus);
  }
  return {
    nilai,
    hf,
    bisa,
    dibayar,
    diambil,
    kembali: jaminan - diambil,
    kembaliNilai: (jaminan - diambil) * harga,
    untung: diambil * harga - dibayar,
    macet: bisa ? utang - dibayar : 0,
  };
}
