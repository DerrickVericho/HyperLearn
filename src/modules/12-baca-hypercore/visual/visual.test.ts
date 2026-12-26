import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { ASET, belah, delapanDesimal, hexRekaman, kata, meleset, rumus, tulis } from './harga';
import HexKeHarga, { HasilPanggilan, Tampilan } from './HexKeHarga';
import { bacaIndex, bacaInfo, panggilOracle, RPC, type Hasil } from './panggil';
import { CORE_POTRET } from '../../../mesin/potret';

afterEach(() => vi.unstubAllGlobals());

// Kolom: id | akhir hex | mentah | sz | harga | 8 desimal | kalau sz 5 | kali | kalau tertukar | kali
const TABEL = `
  btc       078c1c   494620   5 49.462   4946200000000 49.462   benar    494,62     1/100
  eth       02693b   158011   4 1.580,11 158011000000  15.801,1 10x      15,8011    1/100
  sol       09321a   602650   2 60,265   6026500000    60.265   1.000x   0,60265    1/100
  doge      c02b     49195    0 0,049195 4919500       4.919,5  100.000x 0,00049195 1/100
  hype      0aa77b   698235   2 69,8235  6982350000    69.823,5 1.000x   0,698235   1/100
  hype-spot 04296630 69822000 2 69,822   6982200000    69.822   1.000x   6.982,2    100x
  usol      5be3d4   6022100  3 60,221   6022100000    6.022,1  100x     6.022,1    100x
  purr      73d714   7591700  0 0,075917 7591700       7.591,7  100.000x 7,5917     100x`;

test('tabel brief: semua baris, termasuk kelipatan kesalahan', () => {
  const baris = TABEL.trim().split('\n').map((b) => b.trim().split(/\s+/));
  expect(baris.map((b) => b[0])).toEqual(ASET.map((a) => a.id));
  for (const [id, akhir, mentah, sz, harga, delapan, sz5, kaliSz, tukar, kaliTukar] of baris) {
    const a = ASET.find((x) => x.id === id)!;
    const hex = hexRekaman(a);
    const m = BigInt(`0x${hex}`);
    expect(hex).toHaveLength(64);
    expect(belah(hex)[1]).toBe(akhir.replace(/^0+/, ''));
    expect(hex.endsWith(akhir)).toBe(true);
    expect(String(m)).toBe(mentah);
    expect(a.sz).toBe(Number(sz));
    expect(tulis(m, rumus(a.jenis, a.sz).desimal)).toBe(harga);
    expect(String(delapanDesimal(m, a.jenis, a.sz))).toBe(delapan);
    expect(meleset(m, a.jenis, a.sz, { sz5: true })).toEqual({ harga: sz5, kali: kaliSz === 'benar' ? undefined : kaliSz });
    expect(meleset(m, a.jenis, a.sz, { tukar: true })).toEqual({ harga: tukar, kali: kaliTukar });
  }
});

test('szDecimals sama dengan rekaman 0x80a dan 0x80c', () => {
  for (const a of ASET) {
    const [alamat, n, kataKe] = a.jenis === 'perp' ? ['0x80a', a.index, 3] as const : ['0x80c', a.token!, null] as const;
    const hex = CORE_POTRET.bacaan![`${alamat}:0x${kata(n)}`].slice(2);
    if (kataKe !== null) expect(bacaInfo(hex).sz).toBe(a.sz);
    else {
      // tokenInfo: struct di byte 32, szDecimals kata ke-5 sesudah name, spots, share, deployer, evmContract.
      expect(Number(BigInt(`0x${hex.slice(64 * 6, 64 * 7)}`))).toBe(a.sz);
    }
  }
});

test('index hanya bilangan bulat uint32', () => {
  expect(['0', '159', '4294967295', ' 7 '].map(bacaIndex)).toEqual([0, 159, 4294967295, 7]);
  for (const t of ['', '-1', '1.5', '1,5', '1e3', '0x10', '4294967296', '99999999999', 'abc']) expect(bacaIndex(t), t).toBeUndefined();
});

const html = (p: { id: string; tebakan?: number; sz5?: boolean; tukar?: boolean }) => renderToStaticMarkup(createElement(Tampilan, { ...p, ubah: () => {} }));

test('sebelum menebak, yang tertutup tidak ada di markup mana pun', () => {
  const rahasia = ['158011000000', '10^(6 - 4)', 'SOL', 'DOGE', 'HYPE', 'USOL', 'PURR', 'szDecimals 5 untuk semua', 'tukar rumus', 'Panggil oracle', 'Index perp', 'testnet'];
  // Sakelar yang dipaksa menyala pun tidak boleh membuka apa pun.
  const eth = html({ id: 'eth', sz5: true, tukar: true });
  expect(eth).toContain('158011');
  expect(eth).toContain('Berapa harga ETH?');
  // Tiga pilihan tebakan hanya boleh muncul di dalam kotak tebakan.
  const luar = eth.replace(/<fieldset class="v12-tebak">.*?<\/fieldset>/s, '');
  for (const s of [...rahasia, '1.580,11', '15.801,1', '15,8011', 'Rumus']) expect(luar, s).not.toContain(s);
  const btc = renderToStaticMarkup(createElement(HexKeHarga));
  expect(btc).toContain('49.462');
  for (const s of [...rahasia, '1.580,11', '158011', '02693b']) expect(btc, s).not.toContain(s);
  expect(html({ id: 'sol' })).toContain('49.462'); // aset lain belum bisa dibuka
});

test('sesudah menebak: langkah, alasan, sakelar, dan panggilan terbuka', () => {
  const eth = html({ id: 'eth', tebakan: 0 });
  for (const s of ['158011 / 10^(6 - 4)', '158011000000', 'szDecimals BTC', 'Panggil oracle sekarang', 'PURR spot 0']) expect(eth).toContain(s);
  expect(html({ id: 'sol', tebakan: 1, sz5: true })).toContain('mirip harga BTC');
  expect(html({ id: 'btc', tebakan: 1, sz5: true })).toContain('kebetulan benar');
  expect(html({ id: 'purr', tebakan: 1 })).toContain('0x80c(1)');
});

/* Panggilan asli, dengan fetch tiruan. */

/** Jawaban 0x80a dengan nama coin tertentu, meniru bentuk rekaman BTC. */
function info(coin: string, sz = 5) {
  const nama = Buffer.from(coin).toString('hex');
  return `0x${[32, 160, 56, sz, 40, 0, nama.length / 2].map(kata).join('')}${nama.padEnd(Math.ceil(nama.length / 64) * 64, '0')}`;
}
const balas = (isi: unknown, status = 200) => new Response(JSON.stringify(isi), { status });
function tiruan(...jawaban: (Response | Error)[]) {
  const f = vi.fn(async (_url: string, _isi: RequestInit) => {
    const j = jawaban.shift()!;
    if (j instanceof Error) throw j;
    return j;
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const panggil = (index = 0) => panggilOracle('testnet', index, new AbortController().signal);
const tampil = (hasil: Hasil, index = 0, jaringan: 'mainnet' | 'testnet' = 'testnet') => renderToStaticMarkup(createElement(HasilPanggilan, { jaringan, index, jam: '10:00:00', hasil }));

test('berhasil: dua eth_call, coin dari 0x80a di atas harga', async () => {
  const f = tiruan(balas({ result: info('SOL', 2) }), balas({ result: `0x${kata(602450)}` }));
  const hasil = await panggil();
  expect(f.mock.calls.map(([url, isi]) => [url, JSON.parse(isi.body as string).params])).toEqual(
    ['80a', '807'].map((a) => [RPC.testnet, [{ to: `0x${a.padStart(40, '0')}`, data: `0x${kata(0)}` }, 'latest']]));
  const h = tampil(hasil);
  expect(h.indexOf('<bdi>SOL</bdi>')).toBeGreaterThan(-1);
  expect(h.indexOf('<bdi>SOL</bdi>')).toBeLessThan(h.indexOf('60,245'));
  expect(h).toContain('testnet, diambil 10:00:00 UTC');
});

test('nama aset dari jaringan tampil sebagai teks biasa', async () => {
  tiruan(balas({ result: info('<img src=x onerror=alert(1)>') }), balas({ result: `0x${kata(1)}` }));
  const h = tampil(await panggil());
  expect(h).not.toContain('<img');
  expect(h).toContain('&lt;img');
});

test('ditolak -32003', async () => {
  const f = tiruan(balas({ error: { code: -32003, message: 'EVM error: PrecompileError' } }));
  expect(tampil(await panggil(99999))).toContain('perp ini tidak ada di jaringan ini');
  expect(f).toHaveBeenCalledTimes(1);
});

test('mentah 0 bukan 0 dolar', async () => {
  tiruan(balas({ result: info('X') }), balas({ result: `0x${kata(0)}` }));
  const h = tampil(await panggil());
  expect(h).toContain('Tidak ada harga');
  expect(h).not.toContain('v12-harga');
});

test('HTTP 429', async () => {
  tiruan(new Response('rate limited', { status: 429 }));
  expect(tampil(await panggil())).toContain('Batas 100 permintaan per menit tercapai');
});

test('jaringan mati, lewat 8 detik, atau jawaban aneh: rekaman mainnet tampil hanya untuk mainnet', async () => {
  for (const [j, sebab] of [
    [new TypeError('Failed to fetch'), 'tidak tersambung'],
    [new DOMException('x', 'TimeoutError'), '8 detik'],
    [new Response('<html>', { status: 502 }), 'HTTP 502'],
    [balas({ result: '0x' }), 'HTTP 200'],
    [balas({ result: `0x${'f'.repeat(64)}` }), 'tidak terbaca'],
  ] as const) {
    tiruan(j);
    const hasil = await panggil(1);
    expect(tampil(hasil, 1)).not.toContain('1.580,11');
    const h = tampil(hasil, 1, 'mainnet');
    expect(h).toContain('Tidak bisa menghubungi RPC');
    expect(h).toContain(sebab);
    expect(h).toContain('rekaman 2026-12-26 19:39 UTC, blok 54957651');
    expect(h).toContain('1.580,11');
  }
});
