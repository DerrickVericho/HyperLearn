/** Model visual "stake operator dipotong". Fungsi murni, tanpa React. */

/** Sama dengan validator di visual modul 1. Kesamaannya diperiksa di potong.test.ts. */
export const STAKE = { A: 30, B: 20, C: 20, D: 10, E: 10 };
export type Validator = keyof typeof STAKE;
export const VALIDATOR = Object.keys(STAKE) as Validator[];
export const TOTAL = 90;
export const POTONGAN = [0, 20, 50, 100] as const;
export type Potongan = (typeof POTONGAN)[number];
export type Suara = Record<Validator, Potongan>;

export const STAKE_OPERATOR = 500_000;
const MILIK_CITRA = 100_000; // saat patungan
export const MILIK_TOKEN = STAKE_OPERATOR - MILIK_CITRA;

export interface Setelan {
  suara: Suara;
  /** null: Citra belum mengirim tarik. */
  hariTarik: number | null;
  patungan: boolean;
}

export interface Bagian { v: Validator; suara: Potongan; stake: number; /** Stake di sebelah kirinya. */ dari: number }
/** Suara dari yang terkecil. Yang sama besar tetap menurut abjad. */
export function urutkan(suara: Suara): Bagian[] {
  let dari = 0;
  return [...VALIDATOR].sort((a, b) => suara[a] - suara[b]).map((v) => {
    const b = { v, suara: suara[v], stake: STAKE[v], dari };
    dari += STAKE[v];
    return b;
  });
}
/** Bagian yang memuat titik tengah stake. Semua stake kelipatan 10, jadi 45 tidak pernah jatuh di batas. */
export const diTengah = (suara: Suara) => urutkan(suara).find((b) => 2 * (b.dari + b.stake) > TOTAL)!;
export const rataRata = (suara: Suara) => VALIDATOR.reduce((t, v) => t + suara[v] * STAKE[v], 0) / TOTAL;
export const terjangkau = (hariTarik: number | null) => hariTarik === null || hariTarik < 7;

export interface Hasil { median: Potongan; terjangkau: boolean; dibakar: number; rugiCitra: number; rugiToken: number; rasio: number }
export function hitung({ suara, hariTarik, patungan }: Setelan): Hasil {
  const median = diTengah(suara).suara;
  const kena = terjangkau(hariTarik);
  const dibakar = kena ? (STAKE_OPERATOR * median) / 100 : 0;
  const rugiToken = patungan ? (dibakar * MILIK_TOKEN) / STAKE_OPERATOR : 0;
  return { median, terjangkau: kena, dibakar, rugiCitra: dibakar - rugiToken, rugiToken, rasio: (MILIK_TOKEN - rugiToken) / MILIK_TOKEN };
}

/* Kasus dan tebakan */

export const ribuan = (n: number) => n.toLocaleString('id-ID');

export interface Tebakan { tanya: string; pilihan: string[]; jawaban: (h: Hasil) => string }
export type IdKasus = 1 | 2 | 3 | 4;
export interface Kasus extends Tebakan { nama: string; cerita: string; setelan: Setelan }

const suara = (A: Potongan, B: Potongan, C: Potongan, D: Potongan, E: Potongan): Suara => ({ A, B, C, D, E });
const TERBELAH = suara(100, 50, 20, 0, 0);
const jumlahDibakar = (h: Hasil) => ribuan(h.dibakar);

export const KASUS: Record<IdKasus, Kasus> = {
  1: {
    nama: 'Satu validator besar', cerita: 'Validator terbesar ingin semuanya dipotong. Empat lainnya menolak.',
    setelan: { suara: suara(100, 0, 0, 0, 0), hariTarik: null, patungan: false },
    tanya: 'Berapa HYPE yang dibakar?', pilihan: ['0', '166.667', '500.000'], jawaban: jumlahDibakar,
  },
  2: {
    nama: 'Pendapat terbelah', cerita: 'Para validator tidak sepakat seberapa berat hukumannya.',
    setelan: { suara: TERBELAH, hariTarik: null, patungan: false },
    tanya: 'Berapa HYPE yang dibakar?', pilihan: ['100.000', '244.444', '250.000'], jawaban: jumlahDibakar,
  },
  3: {
    nama: 'Citra buru-buru menarik', cerita: 'Suaranya sama dengan kasus 2, tetapi Citra sudah mengirim tarik enam hari lalu.',
    setelan: { suara: TERBELAH, hariTarik: 6, patungan: false },
    tanya: 'Apakah stake Citra masih kena?', pilihan: ['Ya', 'Tidak'], jawaban: (h) => (h.dibakar ? 'Ya' : 'Tidak'),
  },
  4: {
    nama: 'Stake patungan', cerita: 'Citra hanya punya 100.000 HYPE. Sisanya dari pemegang token liquid staking.',
    setelan: { suara: suara(100, 20, 20, 20, 20), hariTarik: null, patungan: true },
    tanya: 'Siapa yang rugi HYPE paling banyak?', pilihan: ['Citra', 'Pemegang token', 'Trader'], jawaban: () => 'Pemegang token',
  },
};
/** Dipakai setelah pelajar mengubah setelan kasus. Pilihannya memuat semua hasil yang mungkin. */
export const TEBAKAN_BEBAS: Tebakan = {
  tanya: 'Setelannya sudah kamu ubah. Berapa HYPE yang dibakar sekarang?',
  pilihan: POTONGAN.map((p) => ribuan((STAKE_OPERATOR * p) / 100)), jawaban: jumlahDibakar,
};
export const sama = (a: Setelan, b: Setelan) =>
  a.hariTarik === b.hariTarik && a.patungan === b.patungan && VALIDATOR.every((v) => a.suara[v] === b.suara[v]);
