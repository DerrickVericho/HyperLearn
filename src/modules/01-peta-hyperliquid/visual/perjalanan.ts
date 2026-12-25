/* Perjalanan satu aksi dari wallet sampai hasilnya. Fungsi murni, tanpa React.
   HYPE disimpan sebagai wei (BigInt). Harga, posisi, dan USDC disimpan sebagai integer x 100. */
import { desimal } from './angka';

export const STAKE = { A: 30, B: 20, C: 20, D: 10, E: 10 };
export type Validator = keyof typeof STAKE;
export const VALIDATOR = Object.keys(STAKE) as Validator[];
export const TOTAL = 90;
/** Suara terbanyak yang masih belum cukup: tepat 2/3. */
export const BATAS = (TOTAL * 2) / 3;
export const hitungSuara = (hidup: readonly Validator[]) => hidup.reduce((t, v) => t + STAKE[v], 0);
export const cukup = (hidup: readonly Validator[]) => 3 * hitungSuara(hidup) > 2 * TOTAL;

export type Langkah = 'tanda-tangan' | 'server' | 'mempool' | 'suara' | 'blok-l1' | 'antre-evm' | 'blok-evm' | 'antre-core' | 'core' | 'jawaban';
export type IdAksi = 'beli' | 'ioc' | 'setor' | 'tarik' | 'kontrak';
export interface Aksi { nama: string; rincian: string; /** Tebakan yang tampil sebelum langkah pertama. */ tanya: string; lewat: 'api' | 'rpc'; langkah: Langkah[] }

const AWAL_JALUR: Langkah[] = ['tanda-tangan', 'server', 'mempool', 'suara', 'blok-l1'];
const ORDER: Langkah[] = [...AWAL_JALUR, 'core', 'jawaban'];
const EVM: Langkah[] = [...AWAL_JALUR, 'antre-evm', 'blok-evm', 'jawaban'];
export const AKSI: Record<IdAksi, Aksi> = {
  beli: { nama: 'Order beli', rincian: '2 HYPE, harga maksimal 68.82', tanya: 'Order ini berjenis GTC: bagian yang belum terisi menunggu di book. Bagian state mana yang akan berubah?', lewat: 'api', langkah: ORDER },
  ioc: { nama: 'Order IOC', rincian: 'beli 2 HYPE, harga maksimal 68.81', tanya: 'IOC berarti isi sekarang atau batal. Penjual termurah ada di 68.82. Apakah order ini tetap tercatat di blok?', lewat: 'api', langkah: ORDER },
  setor: { nama: 'Setor', rincian: '1 HYPE ke kontrak', tanya: 'Di blok mana transaksi ini pertama kali muncul?', lewat: 'rpc', langkah: EVM },
  tarik: { nama: 'Tarik', rincian: '5 HYPE dari kontrak', tanya: 'Lihat dulu HYPE di kontrak pada tabel state. Berapa HYPE di wallet-mu sesudahnya?', lewat: 'rpc', langkah: EVM },
  kontrak: { nama: 'Kontrak mengirim order', rincian: 'beli 2 HYPE di 68.82', tanya: 'Saat receipt keluar, apakah ordernya sudah terisi?', lewat: 'rpc', langkah: [...EVM, 'antre-core', 'core'] },
};

export interface State {
  usdc: number; posisiKamu: number; posisiKontrak: number; orderTara: number;
  hypeWallet: bigint; hypeKontrak: bigint;
  /** Total gas yang sudah dibayar, dalam wei. */
  gas: bigint;
}
const HYPE = 10n ** 18n;
export const HARGA_TARA = 6882;
export const HARGA_GAS = 100_000_000n; // 0.1 gwei
export const STATE_AWAL: Readonly<State> = {
  usdc: 100_000, posisiKamu: 0, posisiKontrak: 0, orderTara: 500, hypeWallet: 3n * HYPE, hypeKontrak: 2n * HYPE, gas: 0n,
};

export interface Setelan { hidup: readonly Validator[]; akun: boolean }
export interface Keadaan {
  langkah: Langkah;
  /** Benar kalau aksi tertahan karena suara belum cukup. */
  menunggu: boolean;
  state: State;
  /** Status transaksi EVM, ada sejak langkah blok-evm. */
  receipt?: '0x1' | '0x0';
  /** Hasil order di HyperCore, ada sejak langkah core. */
  order?: { terisi: number; tolak?: string };
}

/** Indeks langkah terjauh yang bisa dicapai. */
export function langkahTerjauh(id: IdAksi, hidup: readonly Validator[]): number {
  const { langkah } = AKSI[id];
  return cukup(hidup) ? langkah.length - 1 : langkah.indexOf('suara');
}

const GAS = { setor: 50_000n, tarik: 30_000n, kontrak: 60_000n };
function jalankanEvm(id: 'setor' | 'tarik' | 'kontrak', s: State): Pick<Keadaan, 'state' | 'receipt'> {
  const biaya = GAS[id] * HARGA_GAS;
  const pindah = { setor: HYPE, tarik: -5n * HYPE, kontrak: 0n }[id]; // dari wallet ke kontrak
  const revert = s.hypeKontrak + pindah < 0n;
  const jadi = revert ? 0n : pindah;
  return {
    state: { ...s, hypeWallet: s.hypeWallet - jadi - biaya, hypeKontrak: s.hypeKontrak + jadi, gas: s.gas + biaya },
    receipt: revert ? '0x0' : '0x1',
  };
}

function jalankanCore(id: 'beli' | 'ioc' | 'kontrak', s: State, akun: boolean): Pick<Keadaan, 'state' | 'order'> {
  if (id === 'kontrak' && !akun) return { state: s, order: { terisi: 0, tolak: 'Kontrak belum punya akun di HyperCore.' } };
  const terisi = (id === 'ioc' ? 6881 : 6882) >= HARGA_TARA ? Math.min(200, s.orderTara) : 0;
  if (!terisi) return { state: s, order: { terisi, tolak: 'Order could not immediately match against any resting orders.' } };
  const pemilik = id === 'kontrak' ? 'posisiKontrak' : 'posisiKamu';
  return { state: { ...s, orderTara: s.orderTara - terisi, [pemilik]: s[pemilik] + terisi }, order: { terisi } };
}

/** Keadaan setelah langkah ke-i. Selalu dihitung dari awal, jadi "Kembali" cukup meminta i - 1. */
export function keadaan(id: IdAksi, i: number, { hidup, akun }: Setelan): Keadaan {
  const sampai = Math.min(Math.max(i, 0), langkahTerjauh(id, hidup));
  const langkah = AKSI[id].langkah[sampai];
  let k: Keadaan = { langkah, menunggu: langkah === 'suara' && !cukup(hidup), state: STATE_AWAL };
  for (const l of AKSI[id].langkah.slice(0, sampai + 1)) {
    if (l === 'blok-evm') k = { ...k, ...jalankanEvm(id as 'setor', k.state) };
    if (l === 'core') k = { ...k, ...jalankanCore(id as 'beli', k.state, akun) };
  }
  return k;
}

/* Penulisan */

export const tulisHype = (wei: bigint) => desimal(wei, 18);
export const tulisGwei = (wei: bigint) => desimal(wei, 9);
export const tulisDua = (x: number) => desimal(x, 2);

export const NAMA_LANGKAH: Record<Langkah, string> = {
  'tanda-tangan': 'Tanda tangan di wallet', server: 'Lewat server', mempool: 'Menunggu di mempool', suara: 'Validator memberi suara',
  'blok-l1': 'Tercatat di blok L1', 'antre-evm': 'Menunggu blok HyperEVM', 'blok-evm': 'Dijalankan di blok HyperEVM',
  'antre-core': 'Aksi dari kontrak menunggu', core: 'Dijalankan HyperCore', jawaban: 'Jawaban untuk pengirim',
};

export function penjelasan(id: IdAksi, l: Langkah): string {
  const api = AKSI[id].lewat === 'api';
  switch (l) {
    case 'tanda-tangan': return 'Wallet menandatangani isi aksi. Private key, kunci rahasia untuk membuat tanda tangan itu, tidak pernah dikirim.';
    case 'server': return `${api ? 'Order dikirim ke API server' : 'Transaksi EVM dikirim ke server RPC, yaitu server yang menerima JSON-RPC'}. Server hanya meneruskan, tidak menentukan urutan.`;
    case 'mempool': return 'Node menyebarkan aksi ke node lain. Aksi menunggu di antrean sampai masuk blok.';
    case 'suara': return 'Proposer mengusulkan blok, lalu validator memilih. Yang dipilih adalah seluruh blok, bukan aksi ini saja.';
    case 'blok-l1': return 'Urutannya final. Hasilnya belum dihitung.';
    case 'antre-evm': return 'Transaksi sudah tercatat di blok L1. Sekarang ia menunggu blok HyperEVM berikutnya.';
    case 'blok-evm': return 'Kontrak dijalankan dan gas dihitung.';
    case 'antre-core': return 'Kontrak menitipkan order lewat CoreWriter. Aksi seperti ini sengaja ditunda, bisa sampai beberapa detik.';
    case 'core': return id === 'kontrak' ? 'HyperCore menjalankan aksi titipan kontrak.' : 'HyperCore menjalankan order dan mencocokkannya dengan order book.';
    case 'jawaban': return api ? 'API server mengirim hasilnya ke pengirim.' : 'Pengirim menerima receipt, catatan hasil transaksinya.';
  }
}

/** Hasil yang baru diketahui pada langkah ini. Kosong kalau langkah ini tidak menghasilkan apa pun. */
export function hasil(id: IdAksi, k: Keadaan): { judul: string; isi: string; kode?: string } | undefined {
  const { langkah, order, receipt, state } = k;
  if (k.menunggu) return { judul: 'Tertahan', isi: 'Stake yang hidup belum lebih dari 2/3, jadi blok ini belum final. Aksi menunggu, dan state tidak berubah.' };
  if (langkah === 'core' && order) {
    if (order.tolak) {
      return id === 'kontrak'
        ? { judul: 'Order ditolak HyperCore', isi: `${order.tolak} Receipt tadi tetap sukses, dan gas tetap terpakai.` }
        : { judul: 'Order ditolak HyperCore', isi: 'Tidak ada penjual di harga itu. Ordernya tetap tercatat di blok L1. Gas 0.' };
    }
    const nilai = desimal(order.terisi * HARGA_TARA, 4);
    return { judul: `Terisi ${tulisDua(order.terisi)} HYPE di ${tulisDua(HARGA_TARA)}`, isi: `Nilainya ${nilai} USDC. ${id === 'kontrak' ? 'Posisinya milik kontrak, bukan milikmu.' : 'Gas 0.'}` };
  }
  if (langkah === 'blok-evm' && id in GAS) {
    const gas = `Gas ${desimal(GAS[id as 'setor'])} × 0.1 gwei = ${tulisGwei(state.gas)} gwei`;
    if (receipt === '0x0') return { judul: 'Revert', isi: `Kontrak hanya punya 2 HYPE, jadi semua perubahannya dibatalkan. ${gas} tetap dibayar.` };
    return id === 'setor'
      ? { judul: 'Sukses', isi: `1 HYPE pindah dari wallet ke kontrak. ${gas}.` }
      : { judul: 'Sukses', isi: `Kontrak mencatat permintaan order. ${gas}.` };
  }
  if (langkah === 'jawaban') {
    if (receipt) return { judul: `Receipt berstatus ${receipt === '0x1' ? 'sukses' : 'revert'}`, isi: id === 'kontrak' ? 'Receipt hanya mencatat transaksinya. Order dari kontrak belum dijalankan.' : 'Gas yang terpakai juga tertulis di sini.', kode: `status: "${receipt}"` };
    const isi = order?.tolak ? `{ error: "${order.tolak}" }` : `{ filled: { totalSz: "${tulisDua(order!.terisi)}", avgPx: "${tulisDua(HARGA_TARA)}" } }`;
    return { judul: 'Lapisan luarnya "ok"', isi: 'Hasil ordernya ada di dalam statuses.', kode: `status: "ok"\nstatuses: [${isi}]` };
  }
}

export interface Baris { bagian: 'HyperCore' | 'HyperEVM'; nama: string; satuan: string; nilai: (s: State) => string }
export const BARIS: Baris[] = [
  { bagian: 'HyperCore', nama: 'USDC kamu', satuan: 'USDC', nilai: (s) => tulisDua(s.usdc) },
  { bagian: 'HyperCore', nama: 'Posisi kamu', satuan: 'HYPE', nilai: (s) => tulisDua(s.posisiKamu) },
  { bagian: 'HyperCore', nama: 'Posisi kontrak', satuan: 'HYPE', nilai: (s) => tulisDua(s.posisiKontrak) },
  { bagian: 'HyperCore', nama: 'Order jual Tara di 68.82', satuan: 'HYPE', nilai: (s) => tulisDua(s.orderTara) },
  { bagian: 'HyperEVM', nama: 'HYPE di wallet kamu', satuan: 'HYPE', nilai: (s) => tulisHype(s.hypeWallet) },
  { bagian: 'HyperEVM', nama: 'HYPE di kontrak', satuan: 'HYPE', nilai: (s) => tulisHype(s.hypeKontrak) },
  { bagian: 'HyperEVM', nama: 'Gas yang dibayar', satuan: 'gwei', nilai: (s) => tulisGwei(s.gas) },
];
