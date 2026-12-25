/** Tulis integer x 10^-d. Titik untuk desimal, spasi sempit untuk ribuan, sama seperti visual modul 2. */
export function desimal(x: bigint | number, d = 0): string {
  const s = String(x).padStart(d + 1, '0');
  const pecahan = d ? s.slice(-d).replace(/0+$/, '') : '';
  return (d ? s.slice(0, -d) : s).replace(/\B(?=(\d{3})+$)/g, '\u202f') + (pecahan && `.${pecahan}`);
}
