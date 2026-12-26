import { angkaKeWire, buatAksi, hashAksi, msgpack, tandaTangani } from './lab';
import type { Nilai, Pesanan } from './lab';
import { bytesToHex } from 'viem';
import type { Hex } from 'viem';

// Kunci uji publik dari hyperliquid-python-sdk/tests/signing_test.py. Jangan pernah mengirim dana ke alamatnya.
const KUNCI = '0x0123456789012345678901234567890123456789012345678901234567890123';
const VAULT = '0x1719884eb866cb12b2287399b15f7db5e7d775ea';
const ETH: Pesanan = { aset: 4, beli: true, harga: 1670.1, ukuran: 0.0147, tif: 'Ioc' };
const SERATUS: Pesanan = { aset: 1, beli: true, harga: 100, ukuran: 100, tif: 'Gtc' };
const DUMMY: Nilai = { type: 'dummy', num: 100000000000 };

function sama(hasil: unknown, harap: unknown, soal: string) {
  if (hasil !== harap) throw new Error(`${soal}: seharusnya ${harap}, kodemu memberi ${hasil}`);
}
/** Menunjuk tempat pertama yang berbeda, supaya tidak perlu membandingkan dua JSON panjang. */
function samaAksi(aksi: Nilai, harap: string, soal: string) {
  const hasil = JSON.stringify(aksi);
  if (hasil === harap) return;
  let i = 0;
  while (hasil[i] === harap[i]) i++;
  const potong = (t: string) => t.slice(Math.max(0, i - 20), i + 40);
  throw new Error(`${soal}: isi atau urutannya berbeda mulai huruf ke-${i + 1}. Seharusnya …${potong(harap)}…, kodemu memberi …${potong(hasil)}…`);
}
const paket = (n: Nilai) => bytesToHex(msgpack(n)).slice(2);
type Tanda = { r: Hex; s: Hex; v: number };
function samaTanda(hasil: Tanda, r: Hex, s: Hex, v: number, soal: string) {
  const cocok = BigInt(hasil.r) === BigInt(r) && BigInt(hasil.s) === BigInt(s) && hasil.v === v;
  if (!cocok) throw new Error(`${soal}: tanda tangan tidak cocok dengan SDK resmi. r seharusnya ${r}, v ${v}. Kodemu memberi r ${hasil.r}, v ${hasil.v}. Kalau ada tes 1 sampai 7 yang merah, perbaiki itu dulu`);
}

export function test_1_angka_ke_wire() {
  const kasus: [number, string][] = [[1670.1, '1670.1'], [0.0147, '0.0147'], [100, '100'], [1500, '1500'], [0.1 + 0.2, '0.3'], [0.00000012, '0.00000012'], [0, '0']];
  for (const [x, harap] of kasus) sama(angkaKeWire(x), harap, `angkaKeWire(${x})`);
}

export function test_2_menolak_pembulatan() {
  for (const x of [0.123456789, 1583.100000001, NaN, Infinity, -Infinity]) {
    let hasil = '';
    try { hasil = angkaKeWire(x); } catch { continue; }
    throw new Error(`angkaKeWire(${x}) memberi "${hasil}". Angka yang berubah saat dibulatkan, NaN, dan angka tak terhingga harus melempar error, bukan diam-diam dikirim`);
  }
}

export function test_3_isi_aksi() {
  const polos = buatAksi([ETH]) as { orders: object[] };
  if ('builder' in polos || 'c' in polos.orders[0]) throw new Error('Tanpa builder dan cloid, field "builder" dan "c" harus tidak ada sama sekali. String kosong atau null ikut di-hash');
  samaAksi(buatAksi([ETH]),
    '{"type":"order","orders":[{"a":4,"b":true,"p":"1670.1","s":"0.0147","r":false,"t":{"limit":{"tif":"Ioc"}}}],"grouping":"na"}', 'Isi dan urutan aksi');
  samaAksi(buatAksi([{ ...ETH, reduceOnly: true, cloid: '0x000000000000000000000000000119c7' }], { alamat: '0xABCDEFabcdef0123456789012345678901234567', biaya: 10 }),
    '{"type":"order","orders":[{"a":4,"b":true,"p":"1670.1","s":"0.0147","r":true,"t":{"limit":{"tif":"Ioc"}},"c":"0x000000000000000000000000000119c7"}],"grouping":"na","builder":{"b":"0xabcdefabcdef0123456789012345678901234567","f":10}}',
    'Aksi dengan cloid dan builder');
  samaAksi(buatAksi([ETH, { ...SERATUS, beli: false }], { alamat: '0x1719884eb866cb12b2287399b15f7db5e7d775ea', biaya: 0 }),
    '{"type":"order","orders":[{"a":4,"b":true,"p":"1670.1","s":"0.0147","r":false,"t":{"limit":{"tif":"Ioc"}}},{"a":1,"b":false,"p":"100","s":"100","r":false,"t":{"limit":{"tif":"Gtc"}}}],"grouping":"na","builder":{"b":"0x1719884eb866cb12b2287399b15f7db5e7d775ea","f":0}}',
    'Dua pesanan sekaligus, dengan builder berbiaya 0');
}

export function test_4_msgpack_angka() {
  const kasus: [number, string][] = [[0, '00'], [4, '04'], [127, '7f'], [128, 'cc80'], [255, 'ccff'], [256, 'cd0100'], [10107, 'cd277b'], [65536, 'ce00010000'], [4294967296, 'cf0000000100000000'], [1798318697353, 'cf000001a2b425ab89']];
  for (const [n, harap] of kasus) sama(paket(n), harap, `msgpack(${n})`);
  let lolos = true;
  try { msgpack(1.5); } catch { lolos = false; }
  if (lolos) throw new Error('msgpack(1.5) harus melempar error. Harga dan ukuran dikirim sebagai string, jadi pecahan di sini berarti bug');
}

export function test_5_msgpack_susunan() {
  sama(paket(true) + paket(false), 'c3c2', 'msgpack boolean');
  sama(paket('0x01'), 'a430783031', 'msgpack("0x01") sebagai empat huruf');
  sama(paket('a'.repeat(31)).slice(0, 4), 'bf61', 'Kepala string 31 byte');
  sama(paket('a'.repeat(32)).slice(0, 6), 'd92061', 'Kepala string 32 byte');
  sama(paket([1, 'a']), '9201a161', 'msgpack([1, "a"])');
  sama(paket({ b: 1, a: [] }), '82a16201a16190', 'msgpack({ b: 1, a: [] }), kunci tidak diurutkan');
  sama(paket(Array.from({ length: 16 }, () => 0)).slice(0, 6), 'dc0010', 'Kepala array berisi 16');
}

export function test_6_hash_resmi() {
  sama(hashAksi(buatAksi([ETH]), 1677777606040), '0x0fcbeda5ae3c4950a548021552a4fea2226858c4453571bf3f24ba017eac2908', 'connectionId resmi untuk beli 0,0147 ETH di 1670,1');
}

export function test_7_masa_berlaku() {
  const aksi = buatAksi([ETH]);
  const tanpa = hashAksi(aksi, 1677777606040);
  const dengan = hashAksi(aksi, 1677777606040, { expiresAfter: 1677777616040 });
  if (tanpa === dengan) throw new Error('expiresAfter tidak ikut di-hash. Server akan memulihkan alamat lain');
  sama(dengan, '0x17f179bebcf617ad4c976b8195818bc574296e7a2207b03b37bf0870565e5b34', 'Hash dengan expiresAfter 1677777616040');
}

export async function test_8_tanda_tangan_mainnet_dan_testnet() {
  samaTanda(await tandaTangani(DUMMY, 0, KUNCI, 'mainnet'), '0x53749d5b30552aeb2fca34b530185976545bb22d0b3ce6f62e31be961a59298', '0x755c40ba9bf05223521753995abb2f73ab3229be8ec921f350cb447e384d8ed8', 27, 'Aksi dummy, mainnet');
  samaTanda(await tandaTangani(DUMMY, 0, KUNCI, 'testnet'), '0x542af61ef1f429707e3c76c5293c80d01f74ef853e34b76efffcb57e574f9510', '0x17b8b32f086e8cdede991f1e2c529f5dd5297cbe8128500e00cbaf766204a613', 28, 'Aksi dummy, testnet');
}

export async function test_9_tanda_tangan_pesanan() {
  samaTanda(await tandaTangani(buatAksi([SERATUS]), 0, KUNCI, 'mainnet'), '0xd65369825a9df5d80099e513cce430311d7d26ddf477f5b3a33d2806b100d78e', '0x2b54116ff64054968aa237c20ca9ff68000f977c93289157748a3162b6ea940e', 28, 'Beli 100 di 100, mainnet');
  samaTanda(await tandaTangani(buatAksi([{ ...SERATUS, cloid: '0x00000000000000000000000000000001' }]), 0, KUNCI, 'testnet'), '0xeba0664bed2676fc4e5a743bf89e5c7501aa6d870bdb9446e122c9466c5cd16d', '0x7f3e74825c9114bc59086f1eebea2928c190fdfbfde144827cb02b85bbe90988', 28, 'Dengan cloid, testnet');
}

export async function test_10_atas_nama_vault() {
  samaTanda(await tandaTangani(DUMMY, 0, KUNCI, 'mainnet', { vault: VAULT }), '0x3c548db75e479f8012acf3000ca3a6b05606bc2ec0c29c50c515066a326239', '0x4d402be7396ce74fbba3795769cda45aec00dc3125a984f2a9f23177b190da2c', 28, 'Aksi dummy atas nama vault');
}
