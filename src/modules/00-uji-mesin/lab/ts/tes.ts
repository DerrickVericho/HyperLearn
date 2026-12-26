import { notional } from './lab';

export function test_notional() {
  const hasil = notional('50000', '0.5');
  if (hasil !== 25000) throw new Error(`0,5 BTC di harga 50.000 bernilai 25.000 dolar, fungsimu memberi ${hasil}`);
}
