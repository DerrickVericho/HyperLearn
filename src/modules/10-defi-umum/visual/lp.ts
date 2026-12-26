// LP tunggal, tanpa fee. Harga pool selalu sama dengan harga pasar.
export const SETOR = { hype: 1000, usdc: 40_000, harga: 40 };
export const MODAL = SETOR.hype * SETOR.harga + SETOR.usdc;
export const MIN = 0.25;
export const MAKS = 5;
export const LANGKAH = 200;

/** Penggeser berskala logaritma: posisi 0..LANGKAH ke perubahan harga, dan sebaliknya. */
export const dariPosisi = (p: number) => MIN * (MAKS / MIN) ** (p / LANGKAH);
export const kePosisi = (m: number) => Math.round((LANGKAH * Math.log(m / MIN)) / Math.log(MAKS / MIN));

export function posisiLp(m: number) {
  const harga = SETOR.harga * m;
  const hype = SETOR.hype / Math.sqrt(m);
  const usdc = SETOR.usdc * Math.sqrt(m);
  const lp = hype * harga + usdc;
  const simpan = SETOR.hype * harga + SETOR.usdc;
  return { harga, hype, usdc, lp, simpan, selisih: (lp / simpan - 1) * 100, feeImpas: simpan - lp };
}
