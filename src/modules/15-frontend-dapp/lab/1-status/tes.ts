import { berikutnya, bolehKirim, ditolakPengguna } from './lab';
import type { Keadaan, Kejadian } from './lab';

const H1 = `0x${'11'.repeat(32)}` as const;
const H2 = `0x${'22'.repeat(32)}` as const;
const SIAP: Keadaan = { tahap: 'siap' };
const kirim = (id: number, lain: Partial<Extract<Kejadian, { jenis: 'kirim' }>> = {}): Kejadian =>
  ({ jenis: 'kirim', id, chainDompet: '0x3e6', chainTujuan: 998, pakaiCore: false, ...lain });
const jalan = (awal: Keadaan, ...e: Kejadian[]) => e.reduce(berikutnya, awal);
/** Teks dengan urutan field tetap, supaya {a, b} sama dengan {b, a}. */
const teks = (x: object) => JSON.stringify(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)));
function sama(kapan: string, dapat: Keadaan, mau: Keadaan) {
  if (teks(dapat) !== teks(mau)) {
    const pendek = (k: Keadaan) => JSON.stringify(k).replace(/(0x\w{4})\w{60}/g, '$1...');
    throw new Error(`${kapan}: keadaannya ${pendek(dapat)}, seharusnya ${pendek(mau)}`);
  }
}
const TERKIRIM = (pakaiCore = false): Keadaan => ({ tahap: 'terkirim', id: 1, pakaiCore, hash: H1, lama: false });

export function test_jalan_mulus() {
  let k = jalan(SIAP, kirim(1));
  sama('Sesudah tombol ditekan', k, { tahap: 'tandaTangan', id: 1, pakaiCore: false });
  k = jalan(k, { jenis: 'hash', id: 1, hash: H1 });
  sama('Sesudah dompet memberi hash', k, TERKIRIM());
  k = jalan(k, { jenis: 'receipt', id: 1, hash: H1, status: 'success' });
  sama('Sesudah receipt success', k, { tahap: 'berhasil', hash: H1 });
}

export function test_jaringan_dibaca_sebagai_heks() {
  sama('Dompet di 0x3e6, tujuan 998', jalan(SIAP, kirim(1)), { tahap: 'tandaTangan', id: 1, pakaiCore: false });
  sama('Dompet di 0x3e7, tujuan 999', jalan(SIAP, kirim(1, { chainDompet: '0x3e7', chainTujuan: 999 })), { tahap: 'tandaTangan', id: 1, pakaiCore: false });
  sama('Dompet di 0x1, tujuan 998', jalan(SIAP, kirim(1, { chainDompet: '0x1' })), { tahap: 'salahJaringan' });
  sama('Dompet di mainnet, tujuan testnet', jalan(SIAP, kirim(1, { chainDompet: '0x3e7' })), { tahap: 'salahJaringan' });
  sama('Jaringan sudah dibetulkan, lalu tombol ditekan lagi', jalan({ tahap: 'salahJaringan' }, kirim(2)), { tahap: 'tandaTangan', id: 2, pakaiCore: false });
}

export function test_mengenali_penolakan() {
  const galat4001 = { name: 'UserRejectedRequestError', code: 4001 };
  if (!ditolakPengguna(galat4001)) throw new Error('code 4001 di lapisan luar harus dikenali');
  if (!ditolakPengguna({ name: 'ContractFunctionExecutionError', cause: { name: 'TransactionExecutionError', cause: galat4001 } })) {
    throw new Error('viem membungkus galat dua lapis pada writeContract. Telusuri cause sampai habis');
  }
  for (const g of [undefined, null, 'gagal', { code: -32603 }, { message: 'Transaction rejected by node: nonce too low', code: -32003 }]) {
    if (ditolakPengguna(g)) throw new Error(`Ini bukan penolakan pengguna: ${JSON.stringify(g)}. Periksa code, bukan teks pesannya`);
  }
}

export function test_ditolak_bukan_gagal() {
  const k = jalan(SIAP, kirim(1), { jenis: 'galatDompet', id: 1, galat: { cause: { code: 4001 } } });
  sama('Pengguna menekan Tolak', k, SIAP);
  sama('Dompet memberi galat lain', jalan(SIAP, kirim(1), { jenis: 'galatDompet', id: 1, galat: { code: -32603 } }), { tahap: 'gagal', alasan: 'dompet' });
}

export function test_klik_dua_kali() {
  const jalanan: [string, Keadaan][] = [
    ['tandaTangan', { tahap: 'tandaTangan', id: 1, pakaiCore: false }],
    ['terkirim', TERKIRIM()],
    ['terkirim dan sudah lama', { tahap: 'terkirim', id: 1, pakaiCore: false, hash: H1, lama: true }],
    ['menungguCore', { tahap: 'menungguCore', id: 1, hash: H1 }],
  ];
  for (const [nama, k] of jalanan) {
    if (bolehKirim(k)) throw new Error(`Tombol harus mati saat ${nama}`);
    sama(`Tombol ditekan lagi saat ${nama}`, berikutnya(k, kirim(2)), k);
    sama(`Tombol ditekan saat ${nama}, dompet di jaringan lain`, berikutnya(k, kirim(2, { chainDompet: '0x1' })), k);
  }
  const selesai: Keadaan[] = [SIAP, { tahap: 'salahJaringan' }, { tahap: 'berhasil', hash: H1 }, { tahap: 'gagal', alasan: 'revert', hash: H1 }];
  for (const k of selesai) {
    if (!bolehKirim(k)) throw new Error(`Tombol harus hidup saat ${k.tahap}`);
    sama(`Tombol ditekan lagi sesudah ${k.tahap}`, berikutnya(k, kirim(2)), { tahap: 'tandaTangan', id: 2, pakaiCore: false });
  }
}

export function test_receipt_reverted_bukan_berhasil() {
  sama('Receipt dengan status reverted', jalan(TERKIRIM(), { jenis: 'receipt', id: 1, hash: H1, status: 'reverted' }), { tahap: 'gagal', alasan: 'revert', hash: H1 });
}

export function test_transaksi_diganti() {
  const ganti = (diganti: 'repriced' | 'cancelled' | 'replaced', status: 'success' | 'reverted' = 'success') =>
    jalan(TERKIRIM(), { jenis: 'receipt', id: 1, hash: H2, status, diganti });
  sama('Dibatalkan dari dompet, receipt penggantinya success', ganti('cancelled'), { tahap: 'gagal', alasan: 'dibatalkan', hash: H2 });
  sama('Diganti transaksi lain, receipt penggantinya success', ganti('replaced'), { tahap: 'gagal', alasan: 'digantikan', hash: H2 });
  sama('Hanya biayanya dinaikkan', ganti('repriced'), { tahap: 'berhasil', hash: H2 });
  sama('Biaya dinaikkan, lalu revert', ganti('repriced', 'reverted'), { tahap: 'gagal', alasan: 'revert', hash: H2 });
}

export function test_waktu_habis_bukan_gagal() {
  const lama = jalan(TERKIRIM(), { jenis: 'waktuHabis', id: 1 });
  sama('Menunggu terlalu lama', lama, { tahap: 'terkirim', id: 1, pakaiCore: false, hash: H1, lama: true });
  sama('Receipt datang sesudah waktu habis', jalan(lama, { jenis: 'receipt', id: 1, hash: H1, status: 'success' }), { tahap: 'berhasil', hash: H1 });
}

export function test_menunggu_hypercore() {
  const k = jalan(SIAP, kirim(1, { pakaiCore: true }), { jenis: 'hash', id: 1, hash: H1 });
  sama('Transaksi yang memakai CoreWriter terkirim', k, TERKIRIM(true));
  const tunggu = jalan(k, { jenis: 'receipt', id: 1, hash: H2, status: 'success', diganti: 'repriced' });
  sama('Receipt success, hasil HyperCore belum ada', tunggu, { tahap: 'menungguCore', id: 1, hash: H2 });
  sama('Aksi HyperCore berhasil', jalan(tunggu, { jenis: 'core', id: 1, ok: true }), { tahap: 'berhasil', hash: H2 });
  sama('Aksi HyperCore gagal', jalan(tunggu, { jenis: 'core', id: 1, ok: false }), { tahap: 'gagal', alasan: 'core', hash: H2 });
  sama('Menunggu lama, lalu receipt success. Transaksinya tetap memakai HyperCore', jalan(k, { jenis: 'waktuHabis', id: 1 }, { jenis: 'receipt', id: 1, hash: H1, status: 'success' }), { tahap: 'menungguCore', id: 1, hash: H1 });
  sama('Dibatalkan dari dompet, jadi tidak ada aksi HyperCore yang ditunggu', jalan(k, { jenis: 'receipt', id: 1, hash: H2, status: 'success', diganti: 'cancelled' }), { tahap: 'gagal', alasan: 'dibatalkan', hash: H2 });
  sama('Transaksi EVM revert', jalan(k, { jenis: 'receipt', id: 1, hash: H1, status: 'reverted' }), { tahap: 'gagal', alasan: 'revert', hash: H1 });
}

export function test_kabar_dari_percobaan_lama() {
  const kedua: Keadaan = { tahap: 'terkirim', id: 2, pakaiCore: false, hash: H2, lama: false };
  sama('Receipt percobaan 1 datang saat percobaan 2 berjalan', jalan(kedua, { jenis: 'receipt', id: 1, hash: H1, status: 'success' }), kedua);
  const tanda: Keadaan = { tahap: 'tandaTangan', id: 2, pakaiCore: false };
  sama('Hash percobaan 1 datang saat percobaan 2 menunggu tanda tangan', jalan(tanda, { jenis: 'hash', id: 1, hash: H1 }), tanda);
  sama('Penolakan percobaan 1 datang terlambat', jalan(tanda, { jenis: 'galatDompet', id: 1, galat: { code: 4001 } }), tanda);
  const core: Keadaan = { tahap: 'menungguCore', id: 2, hash: H2 };
  sama('Hasil HyperCore percobaan 1 datang terlambat', jalan(core, { jenis: 'core', id: 1, ok: true }), core);
  sama('Receipt datang saat layar siap', jalan(SIAP, { jenis: 'receipt', id: 1, hash: H1, status: 'success' }), SIAP);
}

export function test_urutan_kejadian() {
  sama('Hasil HyperCore sebelum receipt', jalan(TERKIRIM(true), { jenis: 'core', id: 1, ok: true }), TERKIRIM(true));
  const core: Keadaan = { tahap: 'menungguCore', id: 1, hash: H1 };
  sama('Receipt yang sama datang lagi saat menunggu HyperCore', jalan(core, { jenis: 'receipt', id: 1, hash: H1, status: 'success' }), core);
  sama('Waktu habis sebelum ada hash', jalan(SIAP, kirim(1), { jenis: 'waktuHabis', id: 1 }), { tahap: 'tandaTangan', id: 1, pakaiCore: false });
  const tanda: Keadaan = { tahap: 'tandaTangan', id: 1, pakaiCore: false };
  sama('Receipt datang sebelum ada hash', jalan(tanda, { jenis: 'receipt', id: 1, hash: H1, status: 'success' }), tanda);
  sama('Hash lain datang saat transaksi sudah terkirim', jalan(TERKIRIM(), { jenis: 'hash', id: 1, hash: H2 }), TERKIRIM());
  sama('Galat dompet sesudah hash ada', jalan(TERKIRIM(), { jenis: 'galatDompet', id: 1, galat: { code: 4001 } }), TERKIRIM());
}

export function test_keadaan_lama_tidak_diubah() {
  const semua: Keadaan[] = [SIAP, { tahap: 'tandaTangan', id: 1, pakaiCore: true }, TERKIRIM(true), { tahap: 'menungguCore', id: 1, hash: H1 }];
  const kejadian: Kejadian[] = [
    kirim(1), { jenis: 'galatDompet', id: 1, galat: { code: 4001 } }, { jenis: 'hash', id: 1, hash: H1 }, { jenis: 'waktuHabis', id: 1 },
    { jenis: 'receipt', id: 1, hash: H2, status: 'success' }, { jenis: 'core', id: 1, ok: true },
  ];
  for (const asal of semua) for (const e of kejadian) {
    const k = { ...asal };
    berikutnya(k, e);
    if (teks(k) !== teks(asal)) {
      throw new Error(`Kejadian ${e.jenis} mengubah isi keadaan lama (${asal.tahap}). React mengenali perubahan dari objek baru, jadi layarnya tidak digambar ulang. Kembalikan objek baru`);
    }
  }
}
