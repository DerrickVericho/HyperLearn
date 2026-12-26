import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { encodeAbiParameters, encodePacked, parseAbiParameters } from 'viem';
import { expect, test } from 'vitest';
import { AKUN, assetId, baca, ISIAN_AWAL, payload, periksaTickLot, SALAH, susun, tulis, varian, type Aksi, type Salah } from './payload';
import { batasLangkah, garisWaktu, saldoAkhir } from './perjalanan';
import PenyusunPayload, { Tampilan as Penyusun } from './PenyusunPayload';
import PerjalananAksi, { Tampilan as Perjalanan } from './PerjalananAksi';
import { AKUN_CONTOH } from '../../../mesin/evm';

const nilai = (teks: string, desimal: number) => {
  const h = baca(teks, desimal, 256);
  if ('galat' in h) throw new Error(h.galat);
  return h.nilai;
};
const hexDari = (aksi: Aksi, i = ISIAN_AWAL[aksi]) => payload(aksi, susun(aksi, i).baris);

// Kolom: aksi | kepala | kata tanpa nol di depan | panjang
test.each([
  [7, '01000007', ['1c9c380', '1'], 68],
  [6, '01000006', ['c174a', '0', '39b46a480'], 100],
  [11, '0100000b', ['277b', '119c7'], 68],
  [1, '01000001', ['1', '1', '24dc02e580', '15d1f0', '0', '3', '119c7'], 228],
] as const)('isian awal aksi %i', (aksi, head, isi, panjang) => {
  const h = hexDari(aksi);
  expect(h).toBe(`0x${head}${isi.map((k) => k.padStart(64, '0')).join('')}`);
  expect((h.length - 2) / 2).toBe(panjang);
  expect(susun(aksi, ISIAN_AWAL[aksi]).peringatan).toEqual([]);
});

test('sama dengan viem, dan akun contoh sama dengan mesin', () => {
  const fields = encodeAbiParameters(parseAbiParameters('uint32, bool, uint64, uint64, bool, uint8, uint128'), [1, true, 158310000000n, 1430000n, false, 3, 72135n]);
  expect(hexDari(1)).toBe(encodePacked(['uint8', 'uint24', 'bytes'], [1, 1, fields]));
  for (const [nama, n] of Object.entries(AKUN)) expect(BigInt(AKUN_CONTOH[nama])).toBe(n);
});

test('sakelar kesalahan', () => {
  const v = (salah: Salah, aksi: Aksi, i = ISIAN_AWAL[aksi]) => varian(salah, aksi, i, susun(aksi, i).baris);
  const hex = (x: ReturnType<typeof v>) => `0x${x.segmen.map((s) => s.hex).join('')}`;

  expect(hex(v('padat', 7))).toBe('0x010000070000000001c9c38001');
  expect(v('padat', 7).panjang).toBe(13);
  expect(v('kepala-encode', 7).panjang).toBe(128);
  expect(hex(v('kepala-encode', 7)).slice(0, 4)).toBe('0x00');
  expect(hex(v('nomor-terbalik', 7)).slice(2, 10)).toBe('01070000');
  expect(v('nomor-terbalik', 7).dibaca).toContain('aksi 458752');
  expect(v('nomor-satu-byte', 7).panjang).toBe(66);
  expect(hex(v('nomor-satu-byte', 7)).slice(2, 10)).toBe('01070000');
  expect(v('nomor-satu-byte', 7).dibaca).toContain('aksi 458752');
  expect(hex(v('ntl-8', 7))).toContain('b2d05e00');
  expect(v('ntl-8', 7).dibaca).toContain('3.000 USD');
  expect(v('tanpa-10000', 11).segmen[1]).toMatchObject({ hex: '6b'.padStart(64, '0'), ubah: true });
  expect(v('tanpa-10000', 11).dibaca).toContain('perp index 107, bukan spot index 107 (HYPE)');
  expect(v('skala-precompile', 1).segmen[3]).toMatchObject({ hex: '26a66'.padStart(64, '0'), ubah: true });
  expect(v('skala-precompile', 1).dibaca).toContain('0,0015831');
  expect(v('tif-nol', 1).segmen[6]).toMatchObject({ hex: '2'.padStart(64, '0'), ubah: true });
  expect(v('tif-nol', 1).dibaca).toContain('GTC');
  expect(v('tif-nol', 1, { ...ISIAN_AWAL[1], tif: '1' }).dibaca).toContain('tidak ada di daftar');
  expect(v('tanpa-10000', 11, { ...ISIAN_AWAL[11], pasar: 'perp' }).segmen[1].ubah).toBe(false);
  expect(Object.values(SALAH).flat()).toHaveLength(8);
});

// Kolom: nilai | mentah precompile | harga 8 desimal | pembagi | spot, index
test('satu angka, tiga skala', () => {
  for (const [harga, mentah, delapan, aset] of [
    ['49462', 494620n, 4946200000000n, '0'],
    ['1583,1', 158310n, 158310000000n, '1'],
    ['69,822', 69822000n, 6982200000n, '10107'],
  ] as const) {
    expect(nilai(harga, 8)).toBe(delapan);
    const i = { ...ISIAN_AWAL[1], aset, harga, ukuran: '1' };
    const b = susun(1, i).baris;
    expect(b[2].mentah).toBe(delapan);
    expect(varian('skala-precompile', 1, i, b).segmen[3].hex).toBe(mentah.toString(16).padStart(64, '0'));
  }
  expect(tulis(158310n, 8)).toBe('0,0015831');
});

test('satuan uang', () => {
  expect(nilai('30', 6)).toBe(30000000n); // USDC ERC-20 dan aksi 7
  expect(nilai('30', 8)).toBe(3000000000n); // USDC spot, HYPE spot dan staking
  expect(nilai('30', 18)).toBe(30000000000000000000n); // HYPE di EVM
});

// Kolom: pasar | szDecimals | harga | ukuran | boleh
test.each([
  ['perp', 1, '1234,5', '1', true], ['perp', 1, '1234,56', '1', false], ['perp', 1, '0,01234', '1', true],
  ['perp', 1, '0,012345', '1', false], ['perp', 5, '123456', '1', true], ['perp', 1, '12345,6', '1', false],
  ['perp', 3, '1', '1,001', true], ['spot', 3, '1', '1,001', true], ['perp', 3, '1', '1,0001', false], ['spot', 3, '1', '1,0001', false],
] as const)('tick dan lot: %s sz %i harga %s ukuran %s', (pasar, sz, harga, ukuran, boleh) => {
  expect(periksaTickLot(pasar === 'spot', nilai(harga, 8), nilai(ukuran, 8), sz).length === 0).toBe(boleh);
});

test('tick dan lot: nol, dan sebab yang tepat', () => {
  expect(periksaTickLot(false, 0n, 0n, 1)).toEqual(['ukuran nol', 'harga nol']);
  expect(periksaTickLot(false, nilai('0,012345', 8), 100000000n, 1)).toEqual(['harga punya lebih dari 5 desimal']);
  expect(periksaTickLot(false, nilai('1234,56', 8), 100000000n, 1)).toEqual(['harga punya lebih dari 5 angka penting']);
  expect(assetId(true, 107)).toBe(10107);
});

test('isian salah tidak merusak apa pun', () => {
  for (const t of ['', ' ', '-1', '1.583,1', '154.9', '1,,2', ',5', '5,', '1e3', 'abc', '0,000000001', '999999999999999999999']) {
    expect(baca(t, 8), t).toHaveProperty('galat');
  }
  for (const t of ['', '-1', '1,5', '4294967296']) expect(baca(t, 0, 32), t).toHaveProperty('galat');
  for (const aksi of [7, 6, 11, 1] as const) {
    const i = { ...ISIAN_AWAL[aksi], usd: '', jumlah: '-1', index: '1,5', cloid: 'x', harga: '1.5', ukuran: '' };
    for (const salah of [undefined, ...SALAH[aksi].map((s) => s.id)]) {
      const h = html(aksi, { i, salah, tebakan: 1 });
      expect(h).toContain('v13-galat');
      expect(h).not.toContain('NaN');
      expect(h).not.toContain('undefined');
    }
  }
});

test('garis waktu', () => {
  expect(saldoAkhir('berhasil')).toBe(6728005n);
  expect(saldoAkhir('gagal')).toBe(40000000n);
  const ya = garisWaktu('berhasil');
  const tidak = garisWaktu('gagal');
  expect(ya.map((l) => l.waktu).slice(1, 5)).toEqual(['0 ms', 'sesudah blok EVM', '+34 ms', '+370 ms']);
  expect(tidak[4]).toMatchObject({ waktu: '+483 ms', core: 'ditolak: Insufficient balance for withdrawal.' });
  expect(ya.map((l) => l.kontrak)).toEqual(['membaca perp 50', 'membaca perp 50', 'tidak ada transaksi', 'tidak ada transaksi', 'tidak ada transaksi', 'membaca perp 6,728005']);
  expect(tidak.map((l) => l.kontrak).filter((k) => k.startsWith('membaca'))).toEqual(Array(3).fill('membaca perp 40'));
  expect([batasLangkah('gagal'), batasLangkah('gagal', 0), batasLangkah('gagal', 0, 0), batasLangkah('berhasil', 0)]).toEqual([0, 4, 5, 5]);
});

/* Markup: yang tertutup tidak boleh bocor. */

function html(aksi: Aksi, o: { i?: Record<string, string>; salah?: Salah; tebakan?: number } = {}) {
  return renderToStaticMarkup(createElement(Penyusun, { aksi, isian: { ...ISIAN_AWAL, ...(o.i && { [aksi]: o.i }) }, salah: o.salah, tebakan: o.tebakan, ubah: () => {} }));
}
const tanpaTebak = (h: string) => h.replace(/<fieldset class="v13-tebak">.*?<\/fieldset>/gs, '');

test('penyusun: sebelum menebak, aksi 1 hanya nama field', () => {
  const h = tanpaTebak(html(1, { salah: 'skala-precompile' }));
  for (const f of ['asset', 'isBuy', 'limitPx', 'sz', 'reduceOnly', 'encodedTif', 'cloid']) expect(h).toContain(`<code>${f}</code>`);
  for (const s of ['228', '24dc02e580', 'byte 4', 'x 32', 'kesalahan</legend>', '<input value', 'spot send', 'batal dengan cloid']) expect(h, s).not.toContain(s);
  const awal = renderToStaticMarkup(createElement(PenyusunPayload));
  expect(awal).toContain('68 byte = 4 + 2 x 32');
  for (const s of ['228', 'Coba satu kesalahan', 'spot send', 'batal dengan cloid']) expect(awal, s).not.toContain(s);
});

test('penyusun: sesudah menebak semua terbuka, dan tick yang salah diperingatkan', () => {
  const h = html(1, { tebakan: 0 });
  for (const s of ['228 byte = 4 + 7 x 32', '24dc02e580', 'Coba satu kesalahan', 'spot send', 'juga untuk bool']) expect(h).toContain(s);
  expect(h).not.toContain('HyperCore akan menolaknya');
  const salah = html(1, { tebakan: 1, i: { ...ISIAN_AWAL[1], harga: '1583,123' } });
  expect(salah).toContain('HyperCore akan menolaknya, dan CoreWriter tetap menerima');
  expect(salah).toContain('228 byte');
});

test('perjalanan: status dan arti saldo tidak bocor sebelum ditebak', () => {
  const tampil = (p: Omit<Parameters<typeof Perjalanan>[0], 'ubah'>) => renderToStaticMarkup(createElement(Perjalanan, { ...p, ubah: () => {} }));
  const awal = tanpaTebak(renderToStaticMarkup(createElement(PerjalananAksi)));
  for (const s of ['status 1', 'Insufficient', '483 ms</th>', 'masuk antrean']) expect(awal, s).not.toContain(s);
  expect(tampil({ jalur: 'gagal', langkah: 5 })).not.toContain('status 1');
  const empat = tampil({ jalur: 'gagal', langkah: 5, tebakStatus: 0 });
  expect(empat).toContain('Langkah 4 dari 5');
  expect(empat).toContain('Apa artinya?');
  expect(tanpaTebak(empat)).not.toContain('<td class="v13-kini">settle');
  expect(tampil({ jalur: 'gagal', langkah: 5, tebakStatus: 0, tebakArti: 0 })).toContain('settle');
  expect(tampil({ jalur: 'berhasil', langkah: 5, tebakStatus: 0 })).toContain('50 - 43,271995 = 6,728005');
});
