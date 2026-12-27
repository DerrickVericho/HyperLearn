export const angka = (x: number) => x.toLocaleString('id-ID', { maximumFractionDigits: 4 });

/** "untung 2,5253", "rugi 2,4752", atau "impas". Katanya, bukan warna, yang menjadi penanda. */
export function untungRugi(x: number) {
  const bulat = Math.round(x * 1e4) / 1e4;
  return bulat === 0 ? 'impas' : `${bulat > 0 ? 'untung' : 'rugi'} ${angka(Math.abs(bulat))}`;
}
