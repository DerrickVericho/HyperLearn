import { Ledger } from './lab';
import type { Block, Log } from './lab';

const TOKEN = '0xAbCdEf0000000000000000000000000000000001';
const LAIN = '0x9999000000000000000000000000000000000009';
const NOL = '0x0000000000000000000000000000000000000000';
const ANI = '0xAa000000000000000000000000000000000000A1';
const BUDI = '0xBb000000000000000000000000000000000000B2';

const hex = (n: bigint) => '0x' + n.toString(16).padStart(64, '0');
const kirim = (from: string, to: string, n: bigint, token = TOKEN): Log => ({ token, from, to, value: hex(n) });
const blok = (number: number, hash: string, parentHash: string, ...logs: Log[]): Block => ({ number, hash, parentHash, logs });
const teks = (x: unknown) => (typeof x === 'bigint' ? `${x}n` : JSON.stringify(x));
function sama(dapat: unknown, harap: unknown, pesan: string) {
  if (dapat !== harap) throw new Error(`${pesan}. Harapan ${teks(harap)}, dapat ${teks(dapat)}`);
}
/** Ani 100, lalu 30 dikirim ke Budi di blok 2a. */
function mulai() {
  const buku = new Ledger(TOKEN);
  sama(buku.apply(blok(1, '0x1', '0x0', kirim(NOL, ANI, 100n))), 'applied', 'Blok pertama');
  sama(buku.apply(blok(2, '0x2a', '0x1', kirim(ANI, BUDI, 30n))), 'applied', 'Blok 2a');
  return buku;
}

export function test_tetap_a_transfer_biasa() {
  const buku = mulai();
  sama(buku.balanceOf(ANI), 70n, 'Saldo Ani');
  sama(buku.balanceOf(BUDI), 30n, 'Saldo Budi');
}

export function test_tetap_b_token_lain_dan_alamat_nol_tidak_dihitung() {
  const buku = mulai();
  buku.apply(blok(3, '0x3', '0x2a', kirim(NOL, ANI, 500n, LAIN), kirim(BUDI, NOL, 10n)));
  sama(buku.balanceOf(ANI), 70n, 'Saldo Ani sesudah menerima token lain');
  sama(buku.balanceOf(BUDI), 20n, 'Saldo Budi sesudah membakar 10');
  sama(buku.balanceOf(NOL), 0n, 'Saldo alamat nol');
}

export function test_1_angka_besar_tepat() {
  const buku = new Ledger(TOKEN);
  const besar = 123_456_789_012_345_678_901n;
  buku.apply(blok(1, '0x1', '0x0', kirim(NOL, ANI, besar)));
  sama(buku.balanceOf(ANI), besar, 'Saldo 123,456789012345678901 token 18 desimal');
}

export function test_2_huruf_besar_kecil_alamat_tidak_berpengaruh() {
  const buku = new Ledger(TOKEN.toLowerCase());
  buku.apply(blok(1, '0x1', '0x0', kirim(NOL, ANI.toLowerCase(), 100n)));
  sama(buku.balanceOf(ANI), 100n, 'Saldo Ani dengan alamat checksum');
  sama(buku.balanceOf(ANI.toLowerCase()), 100n, 'Saldo Ani dengan alamat huruf kecil');
}

export function test_3a_blok_pengganti_membatalkan_blok_lama() {
  const buku = mulai();
  sama(buku.apply(blok(2, '0x2b', '0x1', kirim(ANI, BUDI, 5n))), 'applied', 'Blok 2b menggantikan 2a');
  sama(buku.balanceOf(ANI), 95n, 'Saldo Ani sesudah reorg');
  sama(buku.balanceOf(BUDI), 5n, 'Saldo Budi sesudah reorg');
}

export function test_3b_reorg_tiga_blok() {
  const buku = mulai();
  buku.apply(blok(3, '0x3a', '0x2a', kirim(ANI, BUDI, 10n)));
  buku.apply(blok(4, '0x4a', '0x3a', kirim(ANI, BUDI, 10n)));
  buku.apply(blok(2, '0x2b', '0x1', kirim(ANI, BUDI, 1n)));
  sama(buku.balanceOf(ANI), 99n, 'Saldo Ani sesudah tiga blok dibatalkan');
  sama(buku.balanceOf(BUDI), 1n, 'Saldo Budi sesudah tiga blok dibatalkan');
}

export function test_3c_kembali_ke_cabang_semula() {
  const buku = mulai();
  buku.apply(blok(2, '0x2b', '0x1', kirim(ANI, BUDI, 5n)));
  sama(buku.apply(blok(2, '0x2a', '0x1', kirim(ANI, BUDI, 30n))), 'applied', 'Blok 2a kembali menjadi yang benar');
  sama(buku.balanceOf(BUDI), 30n, 'Saldo Budi sesudah kembali ke 2a');
}

export function test_4_kirim_ke_diri_sendiri() {
  const buku = mulai();
  buku.apply(blok(3, '0x3', '0x2a', kirim(ANI, ANI, 20n)));
  sama(buku.balanceOf(ANI), 70n, 'Saldo Ani sesudah mengirim 20 ke dirinya sendiri');
}

export function test_5a_blok_terkirim_dua_kali() {
  const buku = mulai();
  const tiga = blok(3, '0x3', '0x2a', kirim(ANI, BUDI, 10n));
  buku.apply(tiga);
  sama(buku.apply(tiga), 'duplicate', 'Blok terbaru dikirim ulang');
  sama(buku.apply(blok(2, '0x2a', '0x1', kirim(ANI, BUDI, 30n))), 'duplicate', 'Blok lama di rantai yang sama dikirim ulang');
  sama(buku.apply(blok(1, '0x1', '0x0', kirim(NOL, ANI, 100n))), 'duplicate', 'Blok pertama dikirim ulang');
  sama(buku.balanceOf(BUDI), 40n, 'Saldo Budi sesudah dua kiriman ulang');
}

export function test_5b_induk_hilang_tidak_mengubah_apa_pun() {
  const buku = mulai();
  sama(buku.apply(blok(3, '0x3b', '0x2b', kirim(ANI, BUDI, 10n))), 'missing-parent', 'Blok 3 yang induknya 0x2b, padahal yang tersimpan 0x2a');
  sama(buku.balanceOf(BUDI), 30n, 'Saldo Budi sesudah blok dari cabang lain ditolak');
  sama(buku.apply(blok(5, '0x5', '0x4', kirim(ANI, BUDI, 10n))), 'missing-parent', 'Blok 5 tanpa blok 4');
  sama(buku.balanceOf(BUDI), 30n, 'Saldo Budi sesudah blok yang ditolak');
  sama(buku.apply(blok(3, '0x3', '0x2a', kirim(ANI, BUDI, 1n))), 'applied', 'Blok 3 sesudah penolakan');
  sama(buku.balanceOf(BUDI), 31n, 'Saldo Budi sesudah blok 3');
}
