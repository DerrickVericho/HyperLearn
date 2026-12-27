/** Hitungan visual DiManaUangnya. Satuan HYPE, tanpa harga. */
export type Cara = 'benar' | 'lupa' | 'ditambah';

export const LANGKAH_AKHIR = 7;

// [EVM, di jalan, Core, jumlah yang masih dicatat "sedang dikirim"]
const JALAN = [
  [1000, 0, 0, 0],
  [600, 400, 0, 400],
  [600, 0, 400, 400],
  [600, 0, 400, 0],
  [600, 0, 400, 200],
  [600, 200, 200, 200],
  [800, 0, 200, 200],
  [800, 0, 200, 0],
] as const;

export function keadaan(langkah: number, gagal = false) {
  let [evm, jalan, core, tertunda]: readonly number[] = JALAN[langkah];
  // Penarikan yang gagal diam-diam: tidak ada yang pernah keluar dari Core.
  if (gagal && langkah >= 5) [evm, jalan, core] = [600, 0, 400];
  return { evm, jalan, core, tertunda };
}

export function nilaiVault(cara: Cara, langkah: number, gagal = false) {
  const k = keadaan(langkah, gagal);
  return k.evm + k.core + { benar: k.jalan, lupa: 0, ditambah: k.tertunda }[cara];
}

/** Budi menyetor 100, atau Citra menarik 100 share, saat vault terbaca sebesar `terbaca`. */
export function akibat(terbaca: number) {
  const shareBudi = (100 * 1000) / terbaca;
  const akhirBudi = (shareBudi / (1000 + shareBudi)) * 1100;
  const citra = (100 * terbaca) / 1000;
  return { shareBudi, akhirBudi, untungBudi: akhirBudi - 100, citra, selisihAni: 100 - citra };
}
