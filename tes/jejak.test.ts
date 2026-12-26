import { expect, test } from 'vitest';
import type { Address } from 'viem';
import { compile } from '../src/mesin/compiler';
import { AKUN_CONTOH, Simulator } from '../src/mesin/evm';
import { kataMemori, lipat, semuaLangkah, susunLangkah, tulisAngka } from '../src/mesin/jejak';
import { CORE_BAWAAN } from '../src/mesin/lab';
import { solcNode } from '../src/mesin/solc-node';

const LOKET = `// koin senilai 5 ₮
contract Loket {
    uint256 public total;

    function tambah(uint256 jumlah) external {
        total += jumlah;
    }
}`;
const PROXY = `contract Pencatat {
    uint256 public angka;
    function isi(uint256 baru) external { angka = baru; }
}
contract ProxyMini {
    bytes32 private constant SLOT_LOGIKA = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;
    constructor(address logika) { assembly { sstore(SLOT_LOGIKA, logika) } }
    fallback() external payable {
        assembly {
            let logika := sload(SLOT_LOGIKA)
            calldatacopy(0, 0, calldatasize())
            let berhasil := delegatecall(gas(), logika, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch berhasil
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }
}`;

async function siap(kode: string, nama: string, bantuan?: string) {
  const h = await compile(solcNode, { 'A.sol': kode }, true);
  const sim = await Simulator.buat(CORE_BAWAAN);
  const k = h.kontrak[`A.sol:${nama}`];
  const b = bantuan ? h.kontrak[`A.sol:${bantuan}`] : undefined;
  const alamatB = b && (await sim.deploy(b));
  const alamat = await sim.deploy(k, alamatB ? [alamatB] : []);
  const kontrak = { [alamat.toLowerCase()]: k, ...(b && { [alamatB!.toLowerCase()]: b }) };
  const sebutan = Object.fromEntries([...Object.entries(AKUN_CONTOH), [nama, alamat], ...(bantuan ? [[bantuan, alamatB!]] : [])].map(([n, a]) => [a.toLowerCase(), n]));
  return async (fungsi: string, args: unknown[] = [], tanpaSumber = false, ringkas = false) => {
    const { hasil, langkah } = await sim.telusuri(alamat as Address, (b ?? k).abi, fungsi, args);
    const L = susunLangkah(langkah, kontrak, kode);
    const kartu = lipat(L, sebutan, tanpaSumber, ringkas);
    // Berlaku untuk setiap jejak: semua langkah masuk tepat satu kartu, dan jumlah gasnya sama dengan gas panggilan.
    expect(kartu.map((x) => x.dari)).toEqual([0, ...kartu.slice(0, -1).map((x) => x.sampai + 1)]);
    expect(kartu.at(-1)!.sampai).toBe(L.length - 1);
    expect(kartu.reduce((s, x) => s + x.gas, 0)).toBe(Number(hasil.gas));
    expect(semuaLangkah(L, sebutan)).toHaveLength(L.length);
    return { hasil, L, kartu, judul: kartu.map((x) => x.judul) };
  };
}

test('Loket: kartu, gas, dan arti', async () => {
  const jalan = await siap(LOKET, 'Loket');
  const satu = await jalan('tambah', [7n]);
  expect(satu.judul).toEqual(['Persiapan', 'CALLDATALOAD', 'SHR', 'EQ', 'JUMPI', 'EQ', 'JUMPI', 'Baca argumen', 'SLOAD', 'Tambah, lalu periksa luapan', 'SSTORE', 'STOP']);
  expect(satu.kartu.map((k) => k.gas)).toEqual([63, 5, 6, 9, 13, 9, 13, 79, 2126, 74, 20007, 15]);
  expect(satu.kartu[8].arti).toBe('Baca slot 0 milik Loket. Isinya 0. Slotnya dingin, karena baru pertama disentuh.');
  expect(satu.kartu[10].arti).toBe('Tulis slot 0 milik Loket: 0 menjadi 7. Slotnya hangat, karena sudah disentuh.');
  // Komentar di baris pertama memuat huruf 3 byte, jadi ini juga menguji byte lawan karakter.
  expect(LOKET.slice(...satu.L[satu.kartu[8].sampai].sumber!)).toBe('total += jumlah');
  expect(satu.L[0].sumber).toBeUndefined();

  const dua = await jalan('tambah', [5n]);
  expect(dua.kartu[10].gas).toBe(2907);
  expect(dua.kartu[10].arti).toContain('7 menjadi 0xc (12)');
  expect((await jalan('total')).hasil.nilai).toBe(12n);

  const meluap = await jalan('tambah', [2n ** 256n - 1n], false, true);
  expect(meluap.judul).toEqual(['Persiapan', 'Pilih fungsi', 'Baca argumen', 'SLOAD', 'Tambah, lalu periksa luapan']);
  expect(meluap.kartu.at(-1)!.arti).toBe('Pemeriksaannya gagal, jadi panggilan ditolak.');
});

test('proxy: kode milik Pencatat, storage milik ProxyMini', async () => {
  const jalan = await siap(PROXY, 'ProxyMini', 'Pencatat');
  const { L, kartu, judul } = await jalan('isi', [9n]);
  expect(judul).toHaveLength(15);
  const tulis = kartu[judul.indexOf('SSTORE')];
  expect(L[tulis.sampai]).toMatchObject({ dalam: 1, lama: 0n });
  expect(L[tulis.sampai].alamat).not.toBe(L[tulis.sampai].alamatKode);
  expect(tulis.arti).toBe('Tulis slot 0 milik ProxyMini: 0 menjadi 9. Slotnya dingin, karena baru pertama disentuh.');
  expect(kartu[judul.indexOf('DELEGATECALL')].arti).toContain('Pinjam kode Pencatat');
  expect((await jalan('angka')).hasil.nilai).toBe(9n);
  // Proxy tidak mencocokkan selector, jadi hanya bagian milik Pencatat yang dilipat.
  expect((await jalan('isi', [9n], false, true)).judul.filter((j) => j === 'Pilih fungsi')).toHaveLength(1);
});

test('panggilan yang ditolak dan tanpa sumber tetap lengkap', async () => {
  const jalan = await siap('contract Peti { bool public terbuka; error Salah(); function buka(uint256 kode) external { unchecked { if (kode * 3 + 7 != 1000) revert Salah(); } terbuka = true; } }', 'Peti');
  const gagal = await jalan('buka', [5n], true);
  expect(gagal.hasil.sebab).toBe('Salah()');
  expect(gagal.judul).toHaveLength(18);
  expect(gagal.judul.at(-1)).toBe('REVERT');
  expect((await jalan('buka', [331n], true)).judul.at(-1)).toBe('STOP');
});

test('angka dan memory', () => {
  const ani = { [AKUN_CONTOH.Ani.toLowerCase()]: 'Ani' };
  expect([7n, 1000n, 1n << 200n, BigInt(AKUN_CONTOH.Ani)].map((x) => tulisAngka(x, ani))).toEqual(['7', '0x3e8 (1.000)', '0x10000000…000000', 'Ani (0xa11ce)']);
  const m = new Uint8Array(96);
  m[95] = 0x80;
  expect(kataMemori(m)).toEqual([{ letak: '0x40', isi: `0x${'0'.repeat(62)}80` }]);
});
