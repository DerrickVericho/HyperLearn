/* Membaca blok asli dari Explorer (L1) dan RPC (HyperEVM). Fungsi murni: tidak ada yang mengirim permintaan di sini.
   Jawaban API dianggap belum tepercaya, jadi bentuknya diperiksa dulu. */

export const GAS_BESAR = 30_000_000;
export const GAS_KECIL = 3_000_000;

/** Permintaan dijawab, tetapi isinya galat atau tidak bisa dibaca. */
export class GalatIsi extends Error {}

type Objek = Record<string, unknown>;
const objek = (x: unknown): Objek => (typeof x === 'object' && x !== null ? (x as Objek) : {});
const rusak = (apa: string): never => { throw new GalatIsi(`Bentuk jawabannya tidak dikenal: ${apa}.`); };
const teks = (x: unknown, apa: string): string => (typeof x === 'string' ? x : rusak(apa));
const bulat = (x: unknown, apa: string): number => (Number.isSafeInteger(x) && (x as number) >= 0 ? (x as number) : rusak(apa));
const daftar = (x: unknown, apa: string): unknown[] => (Array.isArray(x) ? x : rusak(apa));
const hexBesar = (x: unknown, apa: string): bigint => (typeof x === 'string' && /^0x[0-9a-f]+$/i.test(x) ? BigInt(x) : rusak(apa));
const hex = (x: unknown, apa: string): number => bulat(Number(hexBesar(x, apa)), apa);

/* Blok L1 */

export const KELOMPOK = ['Order', 'Batal', 'Ubah', 'EVM', 'Lainnya'] as const;
export type Kelompok = (typeof KELOMPOK)[number];
const JENIS: Record<string, [Kelompok, string]> = {
  order: ['Order', 'Memasang order'],
  cancel: ['Batal', 'Membatalkan order'],
  cancelByCloid: ['Batal', 'Membatalkan order dengan ID buatan pengirim'],
  scheduleCancel: ['Batal', 'Menjadwalkan pembatalan semua order'],
  modify: ['Ubah', 'Mengganti order'],
  batchModify: ['Ubah', 'Mengganti beberapa order sekaligus'],
  evmRawTx: ['EVM', 'Transaksi HyperEVM yang masuk lewat blok L1'],
};
export const kelompok = (jenis: string): Kelompok => (Object.hasOwn(JENIS, jenis) ? JENIS[jenis][0] : 'Lainnya');
export const artiJenis = (jenis: string): string => (Object.hasOwn(JENIS, jenis) ? JENIS[jenis][1] : 'Jenis lain, namanya ditampilkan apa adanya');

export interface Contoh { jenis: string; alamat: string; hash: string; error: string | null }
export interface BlokL1 {
  nomor: number;
  /** Milidetik sejak 1970. */
  waktu: number;
  proposer: string;
  jumlah: number;
  isi: Record<Kelompok, number>;
  contoh: Contoh[];
}

/** Maksimal 8 contoh: satu untuk setiap jenis dengan evmRawTx paling dulu, lalu diisi dari awal blok. */
function pilihContoh(txs: Contoh[]): Contoh[] {
  const pertama = txs.filter((t, i) => txs.findIndex((x) => x.jenis === t.jenis) === i);
  const urut = new Set([...pertama.filter((t) => t.jenis === 'evmRawTx'), ...pertama, ...txs]);
  return [...urut].slice(0, 8);
}

export function bacaL1(jawaban: unknown): BlokL1 {
  const j = objek(jawaban);
  if (j.type === 'error') throw new GalatIsi(teks(j.message, 'message'));
  const b = objek(j.blockDetails);
  const txs = daftar(b.txs, 'txs').map((x): Contoh => {
    const t = objek(x);
    return {
      jenis: teks(objek(t.action).type, 'jenis aksi'), alamat: teks(t.user, 'alamat'), hash: teks(t.hash, 'hash'),
      error: t.error == null ? null : typeof t.error === 'string' ? t.error : JSON.stringify(t.error),
    };
  });
  const isi: Record<Kelompok, number> = { Order: 0, Batal: 0, Ubah: 0, EVM: 0, Lainnya: 0 };
  for (const t of txs) isi[kelompok(t.jenis)]++;
  return {
    nomor: bulat(b.height, 'height'), waktu: bulat(b.blockTime, 'blockTime'), proposer: teks(b.proposer, 'proposer'),
    jumlah: bulat(b.numTxs, 'numTxs'), isi, contoh: pilihContoh(txs),
  };
}

/* Blok HyperEVM */

export interface TransaksiEvm { hash: string; tujuan: string | null; gas: number; /** Wei. */ biaya: bigint; sukses: boolean }
export interface BlokEvm {
  nomor: number;
  waktu: number;
  gasLimit: number;
  gasUsed: number;
  jenis: 'besar' | 'kecil' | 'lain';
  transaksi: TransaksiEvm[];
}

/** Ambil `result` dari jawaban JSON-RPC. Galat dan hasil kosong tidak boleh terbaca sebagai blok kosong. */
export function hasilRpc(jawaban: unknown): unknown {
  const j = objek(jawaban);
  if (j.error) {
    const { code, message } = objek(j.error);
    throw new GalatIsi(`${String(message ?? 'tanpa pesan')} (error.code ${String(code)})`);
  }
  return j.result ?? rusak('result kosong');
}
export const bacaTinggi = (jawaban: unknown): number => hex(hasilRpc(jawaban), 'nomor blok L1');
export function bacaKepala(jawaban: unknown): { nomor: number; waktu: number; gasLimit: number } {
  const b = objek(hasilRpc(jawaban));
  return { nomor: hex(b.number, 'number'), waktu: hex(b.timestamp, 'timestamp') * 1000, gasLimit: hex(b.gasLimit, 'gasLimit') };
}

export function bacaEvm(blok: unknown, receipts: unknown): BlokEvm {
  const kepala = bacaKepala(blok);
  const b = objek(hasilRpc(blok));
  const perHash = new Map(daftar(hasilRpc(receipts), 'receipts').map((r) => [objek(r).transactionHash, objek(r)]));
  return {
    ...kepala,
    gasUsed: hex(b.gasUsed, 'gasUsed'),
    jenis: kepala.gasLimit === GAS_BESAR ? 'besar' : kepala.gasLimit === GAS_KECIL ? 'kecil' : 'lain',
    transaksi: daftar(b.transactions, 'transactions').map((x) => {
      const t = objek(x);
      const hash = teks(t.hash, 'hash');
      const r = perHash.get(hash) ?? rusak(`receipt untuk ${singkat(hash)} tidak ada`);
      const gas = hexBesar(r.gasUsed, 'gasUsed');
      return {
        hash, tujuan: t.to == null ? null : teks(t.to, 'to'), gas: Number(gas),
        biaya: gas * hexBesar(r.effectiveGasPrice, 'effectiveGasPrice'), sukses: hex(r.status, 'status') === 1,
      };
    }),
  };
}

/** Nomor yang mungkin blok besar, dari blok terbaru n dengan timestamp t (detik). Blok besar datang di sekitar detik :00. */
export function kandidatBesar(n: number, t: number): number[] {
  const k = n - (t % 60);
  return [k, k + 1, k - 1, k - 60, k - 61, k - 59];
}

/* Isian dan penulisan */

/** Bilangan bulat positif, atau undefined. */
export function bacaNomor(isian: string): number | undefined {
  const s = isian.trim();
  const n = Number(s);
  return /^\d+$/.test(s) && n > 0 && Number.isSafeInteger(n) ? n : undefined;
}
export const singkat = (hex: string) => (hex.length > 14 ? `${hex.slice(0, 6)}…${hex.slice(-4)}` : hex);
export const bagian = (x: number, total: number) => (total > 0 ? x / total : 0);
export const persen = (x: number, total: number) => `${(bagian(x, total) * 100).toFixed(1)}%`;
export const jam = (ms: number) => new Date(ms).toISOString().slice(11, 19);
export const waktuUtc = (ms: number) =>
  `${new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' }).format(ms)}, ${jam(ms)} UTC`;
