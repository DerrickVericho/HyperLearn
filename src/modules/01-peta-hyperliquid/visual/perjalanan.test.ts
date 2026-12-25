import { describe, expect, it } from 'vitest';
import {
  AKSI, BARIS, cukup, hasil, hitungSuara, keadaan, langkahTerjauh, STATE_AWAL, VALIDATOR,
  type IdAksi, type Langkah, type Setelan, type State, type Validator,
} from './perjalanan';

const semua: Setelan = { hidup: VALIDATOR, akun: true };
const K3: Setelan = { hidup: ['B', 'C', 'D', 'E'], akun: true };
const IDS = Object.keys(AKSI) as IdAksi[];
const di = (id: IdAksi, l: Langkah, s = semua) => keadaan(id, AKSI[id].langkah.indexOf(l), s);
const akhir = (id: IdAksi, s = semua) => keadaan(id, AKSI[id].langkah.length - 1, s);
/** Baris tabel yang berubah dari state awal, seperti yang tampil di layar. */
const berubah = (s: State) => Object.fromEntries(BARIS.filter((b) => b.nilai(s) !== b.nilai(STATE_AWAL)).map((b) => [b.nama, b.nilai(s).replaceAll('\u202f', ' ')]));

it.each<[string, string, number, boolean]>([
  ['K1', 'ABCDE', 90, true], ['K2', 'ABC', 70, true], ['K3', 'BCDE', 60, false], ['K4', 'ACDE', 70, true],
  ['K5', 'ACE', 60, false], ['K6', 'AB', 50, false], ['K7', 'ABCE', 80, true],
])('%s validator %s: %i suara, final %s', (_, hidup, suara, final) => {
  const v = [...hidup] as Validator[];
  expect(hitungSuara(v)).toBe(suara);
  expect(cukup(v)).toBe(final);
});

describe('hasil pasti', () => {
  it('state awal', () => {
    expect(BARIS.map((b) => b.nilai(STATE_AWAL))).toEqual(['1\u202f000', '0', '0', '5', '3', '2', '0']);
  });
  it('P1 order beli terisi di HyperCore tanpa gas', () => {
    expect(berubah(akhir('beli').state)).toEqual({ 'Posisi kamu': '2', 'Order jual Tara di 68.82': '3' });
    expect(akhir('beli').order).toEqual({ terisi: 200 });
    expect(hasil('beli', di('beli', 'core'))).toMatchObject({ judul: 'Terisi 2 HYPE di 68.82', isi: expect.stringContaining('137.64 USDC') });
  });
  it('P2 IOC ditolak setelah melewati blok L1, state tidak berubah', () => {
    const k = akhir('ioc');
    expect(k.order).toEqual({ terisi: 0, tolak: 'Order could not immediately match against any resting orders.' });
    expect(k.state).toEqual(STATE_AWAL);
    expect(AKSI.ioc.langkah.indexOf('blok-l1')).toBeLessThan(AKSI.ioc.langkah.indexOf('core'));
    expect(hasil('ioc', k)?.kode).toContain('status: "ok"');
  });
  it('P3 setor', () => {
    expect(akhir('setor').receipt).toBe('0x1');
    expect(berubah(akhir('setor').state)).toEqual({ 'HYPE di wallet kamu': '1.999995', 'HYPE di kontrak': '3', 'Gas yang dibayar': '5 000' });
  });
  it('P4 revert membatalkan perubahan, tetapi gas tetap dibayar', () => {
    expect(akhir('tarik').receipt).toBe('0x0');
    expect(berubah(akhir('tarik').state)).toEqual({ 'HYPE di wallet kamu': '2.999997', 'Gas yang dibayar': '3 000' });
  });
  it('P5a order dari kontrak baru terisi di langkah core, setelah receipt keluar', () => {
    const gas = { 'HYPE di wallet kamu': '2.999994', 'Gas yang dibayar': '6 000' };
    const receipt = di('kontrak', 'jawaban');
    expect(receipt.receipt).toBe('0x1');
    expect(receipt.order).toBeUndefined();
    expect(berubah(receipt.state)).toEqual(gas);
    expect(berubah(di('kontrak', 'antre-core').state)).toEqual(gas);
    expect(berubah(akhir('kontrak').state)).toEqual({ ...gas, 'Posisi kontrak': '2', 'Order jual Tara di 68.82': '3' });
  });
  it('P5b tanpa akun: receipt tetap sukses, order ditolak', () => {
    const k = akhir('kontrak', { ...semua, akun: false });
    expect(k.receipt).toBe('0x1');
    expect(k.order).toMatchObject({ terisi: 0, tolak: expect.any(String) });
    expect(berubah(k.state)).toEqual({ 'HYPE di wallet kamu': '2.999994', 'Gas yang dibayar': '6 000' });
  });
});

describe.each(IDS)('langkah %s', (id) => {
  it('urutannya sesuai brief', () => {
    const depan = 'tanda-tangan > server > mempool > suara > blok-l1 > ';
    const sisa = { beli: 'core > jawaban', ioc: 'core > jawaban', setor: 'antre-evm > blok-evm > jawaban', tarik: 'antre-evm > blok-evm > jawaban', kontrak: 'antre-evm > blok-evm > jawaban > antre-core > core' };
    expect(AKSI[id].langkah.join(' > ')).toBe(depan + sisa[id]);
  });
  it('tanpa quorum berhenti di suara, lalu lanjut setelah validator menyala', () => {
    expect(akhir(id, K3)).toEqual({ langkah: 'suara', menunggu: true, state: STATE_AWAL });
    expect(langkahTerjauh(id, K3.hidup)).toBe(3);
    expect(keadaan(id, 3, semua).menunggu).toBe(false);
    expect(keadaan(id, 4, semua).langkah).toBe('blok-l1');
  });
  it('Kembali mengembalikan keadaan langkah sebelumnya', () => {
    const maju = AKSI[id].langkah.map((_, i) => structuredClone(keadaan(id, i, semua)));
    for (let i = maju.length - 1; i > 0; i--) expect(keadaan(id, i - 1, semua)).toEqual(maju[i - 1]);
    expect(keadaan(id, -1, semua)).toEqual(maju[0]);
  });
  it('nama tidak membocorkan hasil, dan hasil baru muncul saat aksi dijalankan', () => {
    expect(`${AKSI[id].nama} ${AKSI[id].rincian}`).not.toMatch(/gagal|ditolak|revert|saldo kurang/i);
    AKSI[id].langkah.slice(0, AKSI[id].langkah.findIndex((l) => l === 'core' || l === 'blok-evm')).forEach((_, i) => {
      const k = keadaan(id, i, semua);
      expect(hasil(id, k)).toBeUndefined();
      expect(k.state).toEqual(STATE_AWAL);
    });
  });
});
