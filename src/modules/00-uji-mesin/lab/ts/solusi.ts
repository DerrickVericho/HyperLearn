/** Nilai posisi dalam dolar. Harga dan ukuran datang sebagai string, seperti di API Hyperliquid. */
export function notional(px: string, sz: string): number {
  return Number(px) * Number(sz);
}
