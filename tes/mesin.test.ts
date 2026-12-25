import { expect, test } from 'vitest';
import { compile } from '../src/mesin/compiler';
import { AKUN, Simulator } from '../src/mesin/evm';
import { CORE_BAWAAN, jalankanLab } from '../src/mesin/lab';
import { solcNode } from '../src/mesin/solc-node';

const KODE = `pragma solidity ^0.8.28;
contract Uji {
  error Kurang(uint256 butuh);
  uint256 public angka;
  constructor() payable {}
  function simpan(uint256 a) external { angka = a; }
  function blokL1() external view returns (uint256) {
    (bool ok, bytes memory b) = address(0x809).staticcall("");
    require(ok, "gagal");
    return abi.decode(b, (uint256));
  }
  function bakarGas() external view returns (bool ok) {
    (ok, ) = address(0x807).staticcall{gas: 50_000}(abi.encode(uint256(777)));
  }
  function hargaMentah() external view returns (uint256 g) {
    g = gasleft();
    (bool ok, ) = address(0x807).staticcall(abi.encode(uint256(0)));
    require(ok);
    g -= gasleft();
  }
  function gagalKustom() external pure { revert Kurang(5); }
  function gagalPesan() external pure { require(false, "pesan ini"); }
  function meluap(uint8 a) external pure returns (uint8) { return a + 1; }
  function selamanya() external pure { while (true) {} }
  function idRantai() external view returns (uint256) { return block.chainid; }
}`;

async function siapkan() {
  const h = await compile(solcNode, { 'A.sol': KODE });
  expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
  const k = h.kontrak['A.sol:Uji'];
  const sim = await Simulator.buat(CORE_BAWAAN);
  const alamat = await sim.deploy(k, [], 7n);
  return { sim, alamat, panggil: (f: string, a: unknown[] = []) => sim.panggil(alamat, k.abi, f, a) };
}

test('state tersimpan antar panggilan dan saldo berpindah', async () => {
  const { sim, alamat, panggil } = await siapkan();
  await panggil('simpan', [42n]);
  expect((await panggil('angka')).nilai).toBe(42n);
  expect(await sim.saldo(alamat)).toBe(7n);
  expect(await sim.saldo(AKUN)).toBe(10_000n * 10n ** 18n - 7n);
});

test('error tahap akhir solc tetap terbaca sebagai pesan', async () => {
  const h = await compile(solcNode, { 'A.sol': 'pragma solidity ^0.8.28; contract A { function f() external pure { ufixed8x1 x = 1.5; x; } }' });
  expect(h.berhasil).toBe(false);
  expect(h.galat.map((g) => g.pesan).join()).toContain('Not yet implemented');
});

test('chain ID dan blok L1 sesuai HyperEVM tiruan', async () => {
  const { panggil } = await siapkan();
  expect((await panggil('idRantai')).nilai).toBe(999n);
  expect((await panggil('blokL1')).nilai).toBe(1_000_000n);
});

test('biaya precompile mengikuti rumus, dan aset tidak valid menghabiskan gas', async () => {
  const { panggil } = await siapkan();
  // Diukur di chain asli: 1000 + 33 * (32 + 32) = 3112, ditambah 100 akses dan biaya opcode sekitar
  const g = Number((await panggil('hargaMentah')).nilai);
  expect(g).toBeGreaterThanOrEqual(3212);
  expect(g).toBeLessThan(4200);
  const r = await panggil('bakarGas');
  expect(r.nilai).toBe(false);
  expect(r.gas).toBeGreaterThan(50_000n);
});

test('penyebab gagal bisa dibaca', async () => {
  const { panggil } = await siapkan();
  expect((await panggil('gagalKustom')).sebab).toBe('Kurang(5)');
  expect((await panggil('gagalPesan')).sebab).toBe('pesan ini');
  expect((await panggil('meluap', [255])).sebab).toContain('meluap');
});

test('loop tanpa akhir berhenti karena gas habis', async () => {
  const { panggil } = await siapkan();
  expect((await panggil('selamanya')).sebab).toBe('gas habis');
});

test('kode yang tidak bisa di-compile dilaporkan, bukan melempar error', async () => {
  const h = await jalankanLab(solcNode, 'contract {', 'contract T { function testA() public {} }');
  expect(h.terkompilasi).toBe(false);
  expect(h.galat.some((g) => g.tingkat === 'error')).toBe(true);
});

test('hasil tes mengikuti urutan di file, bukan abjad', async () => {
  const tes = 'pragma solidity ^0.8.28; contract T { function testZ() public {} function testA() public {} function testM() public {} }';
  const h = await jalankanLab(solcNode, 'pragma solidity ^0.8.28; contract L {}', tes);
  expect(h.tes.map((t) => t.nama)).toEqual(['testZ', 'testA', 'testM']);
});
