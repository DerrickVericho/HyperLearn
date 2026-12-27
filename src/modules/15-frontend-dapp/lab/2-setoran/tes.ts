import { hashTypedData } from 'viem';
import { bacaJumlah, langkahBerikut, minimumShare, pesanPermit } from './lab';
import type { Langkah, Masukan } from './lab';

const teks = (x: unknown) => JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? `${v}n` : v));
const urut = (x: object) => teks(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)));
function sama(kapan: string, dapat: Langkah, mau: Langkah) {
  if (urut(dapat) !== urut(mau)) throw new Error(`${kapan}: langkahnya ${teks(dapat)}, seharusnya ${teks(mau)}`);
}
function angka(kapan: string, dapat: bigint, mau: bigint) {
  if (dapat !== mau) throw new Error(`${kapan}: hasilnya ${dapat}, seharusnya ${mau}`);
}
function harusError(kapan: string, f: () => unknown) {
  let hasil: unknown;
  try { hasil = f(); } catch { return; }
  throw new Error(`${kapan}: seharusnya error, tetapi hasilnya ${teks(hasil)}`);
}
// 1.000 pUSD, vault berisi 40.000 pUSD dan 40.000 share.
const DASAR: Masukan = {
  teks: '1000', desimal: 6, saldo: 5_000_000_000n, allowance: 1_000_000_000n,
  penawaran: { aset: 1_000_000_000n, share: 1_000_000_000n, waktu: 100_000 }, sekarang: 101_000, toleransiBps: 50n,
};
const langkah = (ubah: Partial<Masukan>) => langkahBerikut({ ...DASAR, ...ubah });

export function test_jumlah_tepat() {
  angka('bacaJumlah("1000", 6)', bacaJumlah('1000', 6), 1_000_000_000n);
  angka('bacaJumlah("8.2", 6)', bacaJumlah('8.2', 6), 8_200_000n);
  angka('bacaJumlah("0.000001", 6)', bacaJumlah('0.000001', 6), 1n);
  angka('bacaJumlah("1.1", 18)', bacaJumlah('1.1', 18), 1_100_000_000_000_000_000n);
  angka('bacaJumlah("123456789.123456789123456789", 18)', bacaJumlah('123456789.123456789123456789', 18), 123456789123456789123456789n);
  angka('bacaJumlah("7", 0)', bacaJumlah('7', 0), 7n);
}

export function test_jumlah_ditolak() {
  for (const t of ['', '-1', '1,5', '1.000,50', '1e3', '0x10', 'abc', '1.2.3', '1 000', 'Infinity', '.', '.5', '5.']) {
    harusError(`bacaJumlah("${t}", 6)`, () => bacaJumlah(t, 6));
  }
  harusError('bacaJumlah("1.0000005", 6), tujuh angka di belakang titik', () => bacaJumlah('1.0000005', 6));
  harusError('bacaJumlah("1.5", 0)', () => bacaJumlah('1.5', 0));
}

export function test_minimum_share() {
  angka('1.000.000.000 share, toleransi 50 bps', minimumShare(1_000_000_000n, 50n), 995_000_000n);
  angka('999 share, toleransi 50 bps', minimumShare(999n, 50n), 994n);
  angka('toleransi 0', minimumShare(999n, 0n), 999n);
  angka('share dengan 18 desimal', minimumShare(1_234_567_890_123_456_789n, 100n), 1_222_222_211_222_222_221n);
}

export function test_masukan_diperiksa_dulu() {
  sama('Kotak kosong', langkah({ teks: '' }), { jenis: 'perbaiki', sebab: 'jumlah' });
  sama('Jumlah 0', langkah({ teks: '0' }), { jenis: 'perbaiki', sebab: 'jumlah' });
  sama('Jumlah "0.0", allowance 0', langkah({ teks: '0.0', allowance: 0n }), { jenis: 'perbaiki', sebab: 'jumlah' });
  sama('Saldo kurang satu unit', langkah({ saldo: 999_999_999n, allowance: 0n }), { jenis: 'perbaiki', sebab: 'saldo' });
  sama('Saldo persis cukup', langkah({ saldo: 1_000_000_000n }), { jenis: 'setor', aset: 1_000_000_000n, minShare: 995_000_000n });
}

export function test_izin_seperlunya() {
  sama('Allowance 0', langkah({ allowance: 0n }), { jenis: 'izin', jumlah: 1_000_000_000n });
  sama('Allowance kurang satu unit', langkah({ allowance: 999_999_999n }), { jenis: 'izin', jumlah: 1_000_000_000n });
  sama('Allowance persis cukup', langkah({}), { jenis: 'setor', aset: 1_000_000_000n, minShare: 995_000_000n });
  sama('Allowance lebih dari cukup', langkah({ allowance: 9_000_000_000n }), { jenis: 'setor', aset: 1_000_000_000n, minShare: 995_000_000n });
}

export function test_izin_sebelum_harga() {
  sama('Allowance 0 dan belum ada penawaran', langkah({ allowance: 0n, penawaran: undefined }), { jenis: 'izin', jumlah: 1_000_000_000n });
}

export function test_penawaran_basi() {
  sama('Belum ada penawaran', langkah({ penawaran: undefined }), { jenis: 'tanyaHarga', aset: 1_000_000_000n });
  sama('Umur 9.999 ms', langkah({ sekarang: 109_999 }), { jenis: 'setor', aset: 1_000_000_000n, minShare: 995_000_000n });
  sama('Umur 10.000 ms', langkah({ sekarang: 110_000 }), { jenis: 'tanyaHarga', aset: 1_000_000_000n });
}

export function test_penawaran_untuk_jumlah_lain() {
  sama('Penawaran untuk 100, kotak berisi 1000', langkah({ penawaran: { aset: 100_000_000n, share: 100_000_000n, waktu: 100_000 } }), { jenis: 'tanyaHarga', aset: 1_000_000_000n });
  sama('Penawaran untuk 5000, kotak berisi 1000', langkah({ penawaran: { aset: 5_000_000_000n, share: 5_000_000_000n, waktu: 100_000 } }), { jenis: 'tanyaHarga', aset: 1_000_000_000n });
}

export function test_minimum_dari_penawaran() {
  sama('Vault sudah naik: 1.000 pUSD bernilai 800 share', langkah({ penawaran: { aset: 1_000_000_000n, share: 800_000_000n, waktu: 100_000 } }), { jenis: 'setor', aset: 1_000_000_000n, minShare: 796_000_000n });
  sama('Toleransi 100 bps', langkah({ toleransiBps: 100n }), { jenis: 'setor', aset: 1_000_000_000n, minShare: 990_000_000n });
  const satu = 10n ** 18n;
  sama('Token 18 desimal', langkah({ teks: '1', desimal: 18, saldo: satu, allowance: satu, penawaran: { aset: satu, share: satu, waktu: 100_000 } }), { jenis: 'setor', aset: satu, minShare: 995n * 10n ** 15n });
  sama('Penawaran 0 share', langkah({ penawaran: { aset: 1_000_000_000n, share: 0n, waktu: 100_000 } }), { jenis: 'perbaiki', sebab: 'terlaluKecil' });
  sama('Penawaran 1 unit share, minimumnya menjadi 0', langkah({ penawaran: { aset: 1_000_000_000n, share: 1n, waktu: 100_000 } }), { jenis: 'perbaiki', sebab: 'terlaluKecil' });
}

const TOKEN = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const VAULT = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';
const PEMILIK = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
const PERMIT = {
  namaToken: 'Practice USD', versiToken: '1', chainId: 31337, token: TOKEN,
  pemilik: PEMILIK, vault: VAULT, jumlah: 1_000_000_000n, nonce: 0n, sekarang: 1_798_156_800_999,
} as const;

export function test_permit_isi() {
  const { domain, message, types } = pesanPermit(PERMIT);
  const cek = (nama: string, dapat: unknown, mau: unknown) => {
    if (dapat !== mau) throw new Error(`${nama} berisi ${teks(dapat)}, seharusnya ${teks(mau)}`);
  };
  cek('domain.name', domain.name, 'Practice USD');
  cek('domain.version', domain.version, '1');
  cek('domain.chainId', domain.chainId, 31337);
  cek('domain.verifyingContract', domain.verifyingContract, TOKEN);
  cek('message.owner', message.owner, PEMILIK);
  cek('message.spender', message.spender, VAULT);
  cek('message.value', message.value, 1_000_000_000n);
  cek('message.nonce', message.nonce, 0n);
  cek('message.deadline (detik, bukan milidetik)', message.deadline, 1_798_158_000n);
  cek('Urutan field Permit', types.Permit.map((f) => `${f.type} ${f.name}`).join(','), 'address owner,address spender,uint256 value,uint256 nonce,uint256 deadline');
}

export function test_permit_sama_dengan_kontrak() {
  const hash = hashTypedData(pesanPermit(PERMIT));
  if (hash !== '0xf65509dfc3b4fc379562fcb5aab525c378934f5f2ebda978618ab77008f7f122') throw new Error(`Hash-nya ${hash}, berbeda dari yang dihitung kontrak token`);
  const lain = pesanPermit({ ...PERMIT, versiToken: '2', chainId: 998, nonce: 7n, jumlah: 5n });
  if (lain.domain.version !== '2' || lain.domain.chainId !== 998 || lain.message.nonce !== 7n || lain.message.value !== 5n) {
    throw new Error('versi, chainId, nonce, dan jumlah harus diambil dari masukan, bukan ditulis tetap');
  }
}
