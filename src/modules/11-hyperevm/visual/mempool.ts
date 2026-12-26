/** Model dua mempool dari brief: detik 0 berisi blok kecil 1000, lalu blok besar 1001. */
export const BATAS = { kecil: 3_000_000, besar: 30_000_000 } as const;
export const GAS_MIN = 21_000;
export type Jenis = keyof typeof BATAS;

export const nomorKecil = (detik: number) => 1000 + detik + Math.ceil(detik / 60);
/** Hanya untuk detik kelipatan 60. */
export const nomorBesar = (detik: number) => 1001 + 61 * (detik / 60);
const menitBerikut = (detik: number) => (Math.floor(detik / 60) + 1) * 60;

export function kirim(detik: number, gas: number, flag: boolean) {
  const jenis: Jenis = flag ? 'besar' : 'kecil';
  if (gas > BATAS[jenis]) return { muat: false as const, jenis, batas: BATAS[jenis] };
  const masuk = flag ? menitBerikut(detik) : detik + 1;
  return { muat: true as const, jenis, masuk, menunggu: masuk - detik, blok: flag ? nomorBesar(masuk) : nomorKecil(masuk) };
}

/** Blok yang digambar untuk transaksi yang dikirim di `detik`, berurutan. Blok di antaranya dilipat jadi `lompat`. */
export function jadwal(detik: number) {
  const tampil = [...new Set([detik, detik + 1, menitBerikut(detik)])];
  return tampil.flatMap((d, i) => {
    const lompat = i > 0 ? d - tampil[i - 1] - 1 : 0;
    const kecil = { jenis: 'kecil' as Jenis, detik: d, nomor: nomorKecil(d), lompat };
    return d % 60 === 0 ? [kecil, { jenis: 'besar' as Jenis, detik: d, nomor: nomorBesar(d), lompat: 0 }] : [kecil];
  });
}
