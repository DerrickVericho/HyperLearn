import { describe, expect, it } from 'vitest';
import { desimal } from './angka';
import { bacaEvm, bacaL1, bacaNomor, bacaTinggi, hasilRpc, kandidatBesar, persen, waktuUtc } from './blok-asli';
import { REKAMAN_BESAR, REKAMAN_KECIL, REKAMAN_L1, REKAMAN_PASANGAN } from './rekaman';

const spasi = (s: string) => s.replaceAll('\u202f', ' ');

describe('rekaman', () => {
  it('B1 blok L1 1270862433', () => {
    expect(REKAMAN_L1).toMatchObject({ nomor: 1270862433, jumlah: 979, isi: { Order: 461, Batal: 452, Ubah: 64, EVM: 1, Lainnya: 1 } });
    expect(Object.values(REKAMAN_L1.isi).reduce((a, b) => a + b)).toBe(979);
    expect(new Date(REKAMAN_L1.waktu).toISOString()).toBe('2026-12-25T15:37:35.307Z');
    expect(waktuUtc(REKAMAN_L1.waktu)).toBe('25 Desember 2026, 15:37:35 UTC');
    expect(REKAMAN_L1.contoh).toHaveLength(8);
  });
  it('B2 blok besar 54854878, dikenali dari gasLimit', () => {
    const b = REKAMAN_BESAR;
    expect(b).toMatchObject({ nomor: 54854878, jenis: 'besar', gasUsed: 6_683_918, gasLimit: 30_000_000 });
    expect(b.transaksi).toHaveLength(5);
    expect(persen(b.gasUsed, b.gasLimit)).toBe('22.3%');
    expect(waktuUtc(b.waktu)).toContain('15:35:00 UTC');
    expect(b.transaksi.map((t) => t.gas)).toContain(4_512_613);
    expect(b.transaksi.reduce((t, x) => t + x.gas, 0)).toBe(b.gasUsed);
  });
  it('B3 blok kecil 54855036', () => {
    const b = REKAMAN_PASANGAN;
    expect(b).toMatchObject({ nomor: 54855036, jenis: 'kecil' });
    expect(b.transaksi).toHaveLength(1);
    expect(b.transaksi[0].gas).toBe(474_835);
    expect(spasi(desimal(b.transaksi[0].biaya, 9))).toBe('47 483.5');
    expect(waktuUtc(b.waktu)).toContain('15:37:36 UTC');
  });
  it('B4 blok kecil 54854915 dengan satu revert', () => {
    const b = REKAMAN_KECIL;
    expect(b).toMatchObject({ nomor: 54854915, jenis: 'kecil' });
    expect(b.transaksi.map((t) => t.sukses)).toEqual([true, true, false, true]);
    expect(b.transaksi[2].gas).toBe(85_216);
    expect(spasi(desimal(b.transaksi[2].biaya, 9))).toBe('12 898.018597536');
  });
  it('pasangan memuat hash dari brief di kedua sisi', () => {
    expect(REKAMAN_L1.contoh.find((c) => c.jenis === 'evmRawTx')?.hash).toBe('0xc8364577a8573682c9b0044bbfd2610000715d5d435a55546bfef0ca675b106d');
    expect(REKAMAN_PASANGAN.transaksi[0].hash).toBe('0x6af6a5ecd2b2df38821fade0a2c8bbf9f3c830d0267533b76c2951c88025d7d8');
  });
});

const blokL1 = (jenis: string[]) => ({
  type: 'blockDetails',
  blockDetails: {
    height: 1, blockTime: 1, proposer: '0x1', numTxs: jenis.length,
    txs: jenis.map((type, i) => ({ user: `0x${i}`, action: { type }, hash: `0x${i}`, error: null })),
  },
});

describe('jawaban L1', () => {
  it('B5 blok kosong tidak membagi dengan nol', () => {
    const b = bacaL1(blokL1([]));
    expect(b).toMatchObject({ jumlah: 0, contoh: [], isi: { Order: 0, Lainnya: 0 } });
    expect(persen(b.isi.Order, b.jumlah)).toBe('0.0%');
  });
  it('B6 galat Explorer dilempar dengan pesan aslinya', () => {
    expect(() => bacaL1({ type: 'error', message: 'invalid block height: 9999999999' })).toThrow('invalid block height: 9999999999');
  });
  it('bentuk yang tidak dikenal dianggap galat', () => {
    for (const x of [null, 'teks', {}, { type: 'blockDetails' }, { blockDetails: { txs: [{}] } }]) expect(() => bacaL1(x)).toThrow('tidak dikenal');
  });
  it('contoh paling banyak 8 dan selalu memuat evmRawTx', () => {
    const b = bacaL1(blokL1([...Array(20).fill('order'), ...'abcdefghij', 'evmRawTx', 'toString']));
    expect(b.contoh).toHaveLength(8);
    expect(b.contoh[0].jenis).toBe('evmRawTx');
    expect(b.isi).toEqual({ Order: 20, Batal: 0, Ubah: 0, EVM: 1, Lainnya: 11 });
  });
});

describe('jawaban RPC', () => {
  const blok = { result: { number: '0x1', timestamp: '0x3c', gasLimit: '0x5', gasUsed: '0x3', transactions: [{ hash: '0xa', to: null }, { hash: '0xb', to: '0xc' }] } };
  const receipt = (transactionHash: string, gasUsed: string) => ({ transactionHash, gasUsed, effectiveGasPrice: '0x2', status: '0x1' });
  it('B7 error.code -32603 dan result null bukan blok kosong', () => {
    const galat = { jsonrpc: '2.0', id: 1, error: { code: -32603, message: 'invalid block height: 99999999' } };
    expect(() => hasilRpc(galat)).toThrow('invalid block height: 99999999 (error.code -32603)');
    expect(() => bacaEvm(galat, galat)).toThrow('-32603');
    expect(() => bacaEvm({ result: null }, { result: [] })).toThrow('tidak dikenal');
  });
  it('receipt dipasangkan lewat hash, bukan urutan', () => {
    const b = bacaEvm(blok, { result: [receipt('0xb', '0x2'), receipt('0xa', '0x1')] });
    expect(b.jenis).toBe('lain');
    expect(b.transaksi).toMatchObject([{ hash: '0xa', tujuan: null, gas: 1, biaya: 2n }, { hash: '0xb', tujuan: '0xc', gas: 2, biaya: 4n }]);
    expect(() => bacaEvm(blok, { result: [receipt('0xa', '0x1')] })).toThrow('receipt');
  });
  it('nomor blok L1 dari precompile', () => {
    expect(bacaTinggi({ result: `0x${(1270862433).toString(16).padStart(64, '0')}` })).toBe(1270862433);
  });
});

it('B8 kandidat pertama blok besar', () => expect(kandidatBesar(54854915, 37)[0]).toBe(54854878));
it('B9 kandidat kedua blok besar', () => expect(kandidatBesar(54854877, 0)[1]).toBe(54854878));
it('isian nomor hanya menerima bilangan bulat positif', () => {
  expect(bacaNomor(' 54854915 ')).toBe(54854915);
  for (const s of ['', '0', '-1', '1.5', '1e3', '0x10', 'abc', '99999999999999999999']) expect(bacaNomor(s)).toBeUndefined();
});
