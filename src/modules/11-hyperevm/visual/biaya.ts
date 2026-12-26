/** Gas deploy dari brief, semuanya bilangan bulat. */
export const BATAS_KECIL = 3_000_000;
export const BATAS_BESAR = 30_000_000;
export const RUNTIME_MIN = 500;
export const RUNTIME_MAKS = 24_576;

function rincian(initcode: number, nol: number, runtime: number, konstruktor: number) {
  const bagian = {
    dasar: 21_000,
    create: 32_000,
    calldata: 4 * nol + 16 * (initcode - nol),
    kata: 2 * Math.ceil(initcode / 32),
    simpan: 200 * runtime,
    konstruktor,
  };
  return { initcode, nol, runtime, bagian, total: Object.values(bagian).reduce((a, b) => a + b, 0) };
}

/** Kontrak seragam: initcode = runtime + 139, 8% byte nol, constructor 5.000 gas, gas limit = total x 1,3. */
export function perkiraan(runtime: number) {
  const initcode = runtime + 139;
  const r = rincian(initcode, Math.floor((initcode * 8) / 100), runtime, 5_000);
  return { ...r, limit: Math.floor((r.total * 13) / 10) };
}

/** Resi deploy asli, tx 0x1bf53cd8...dace020 di blok besar 54949062. Gas limit-nya dikirim tanpa pengali. */
export const RESI = { ...rincian(23_745, 2_009, 23_715, 5_604), limit: 5_201_013 };
