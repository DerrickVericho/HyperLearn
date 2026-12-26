import { expect, test } from 'vitest';
import { parseAbi } from 'viem';
import { compile } from '../src/mesin/compiler';
import { AKUN, AKUN_CONTOH, Simulator, WAKTU_AWAL, WHYPE } from '../src/mesin/evm';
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

test('cheatcode waktu dan event bekerja seperti di Foundry', async () => {
  const tes = `pragma solidity ^0.8.28;
interface Vm {
  struct Log { bytes32[] topics; bytes data; address emitter; }
  function warp(uint256) external;
  function recordLogs() external;
  function getRecordedLogs() external returns (Log[] memory);
}
contract Sumber {
  event Ada(uint256 indexed a, uint256 b);
  function terbit(uint256 a) external { emit Ada(a, 9); }
  function batal() external { emit Ada(1, 1); revert(); }
  function lewat(Sumber s) external { s.terbit(5); try s.batal() {} catch {} }
}
contract T {
  Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
  function testWaktu() public {
    require(block.timestamp == ${WAKTU_AWAL}, "waktu awal");
    vm.warp(block.timestamp + 7 days);
    require(block.timestamp == ${WAKTU_AWAL} + 604800, "waktu maju");
  }
  function testWaktuKembaliDiTesBerikutnya() public view { require(block.timestamp == ${WAKTU_AWAL}, "waktu bocor"); }
  function testEvent() public {
    Sumber s = new Sumber();
    s.terbit(1);
    vm.recordLogs();
    s.terbit(2);
    try s.batal() {} catch {}
    new Sumber().lewat(s);
    Vm.Log[] memory l = vm.getRecordedLogs();
    require(l.length == 2, "jumlah log");
    require(l[0].emitter == address(s) && l[0].topics[1] == bytes32(uint256(2)) && abi.decode(l[0].data, (uint256)) == 9, "isi log");
    require(l[1].topics[1] == bytes32(uint256(5)), "log panggilan dalam");
    require(vm.getRecordedLogs().length == 0, "log harus habis setelah dibaca");
  }
}`;
  const h = await jalankanLab(solcNode, 'pragma solidity ^0.8.28; contract L {}', tes);
  expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
  expect(h.tes.map((t) => [t.nama, t.lulus, t.sebab])).toEqual([
    ['testWaktu', true, undefined], ['testWaktuKembaliDiTesBerikutnya', true, undefined], ['testEvent', true, undefined],
  ]);
});

test('WHYPE asli: bungkus, kirim, buka, dan kirim langsung', async () => {
  const sim = await Simulator.buat(CORE_BAWAAN);
  const abi = parseAbi([
    'function deposit() payable', 'function withdraw(uint256)', 'function transfer(address,uint256) returns (bool)',
    'function balanceOf(address) view returns (uint256)', 'function symbol() view returns (string)', 'function decimals() view returns (uint8)',
    'event Deposit(address indexed dst, uint256 wad)',
  ]);
  const { Ani, Budi } = AKUN_CONTOH;
  const w = (f: string, a: unknown[] = [], o = {}) => sim.panggil(WHYPE, abi, f, a, o);
  expect([(await w('symbol')).nilai, (await w('decimals')).nilai]).toEqual(['WHYPE', 18]);
  await w('deposit', [], { dari: Ani, nilai: 5n });
  await w('transfer', [Budi, 2n], { dari: Ani });
  const sebelum = await sim.saldo(Budi);
  expect((await w('withdraw', [1n], { dari: Budi })).berhasil).toBe(true);
  expect(await sim.saldo(Budi)).toBe(sebelum + 1n);
  expect((await sim.kirim(WHYPE, abi, 3n, Budi)).event.map((e) => e.nama)).toEqual(['Deposit']);
  expect([(await w('balanceOf', [Ani])).nilai, (await w('balanceOf', [Budi])).nilai, await sim.saldo(WHYPE)]).toEqual([3n, 4n, 7n]);
});

test('kontrak tes boleh melewati 24 KB, sama seperti di forge test', async () => {
  const besar = `hex"${'00'.repeat(25_000)}"`;
  const tes = `pragma solidity ^0.8.28; contract T { bytes constant B = ${besar}; function testA() public pure { require(B.length == 25000); } }`;
  const h = await jalankanLab(solcNode, 'pragma solidity ^0.8.28; contract L {}', tes);
  expect(h.tes.map((t) => [t.nama, t.lulus, t.sebab])).toEqual([['testA', true, undefined]]);
  const k = (await compile(solcNode, { 'T.sol': tes })).kontrak['T.sol:T'];
  await expect((await Simulator.buat(CORE_BAWAAN)).deploy(k)).rejects.toThrow();
});

test('kontrak bisa memakai OpenZeppelin, dan pustakanya tidak ikut menjadi hasil', async () => {
  const kode = `pragma solidity ^0.8.28; import {ERC4626, ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
contract Lab is ERC4626 { constructor(IERC20 a) ERC20("Share", "S") ERC4626(a) {} }`;
  const tes = `pragma solidity ^0.8.28;
import "./Lab.sol";
interface IWHYPE is IERC20 { function deposit() external payable; }
contract T {
  function testSetor() public {
    IWHYPE w = IWHYPE(${WHYPE});
    Lab v = new Lab(w);
    w.deposit{value: 5}();
    w.approve(address(v), 5);
    v.deposit(5, address(this));
    require(v.balanceOf(address(this)) == 5 && w.balanceOf(address(v)) == 5);
  }
}`;
  const h = await jalankanLab(solcNode, kode, tes);
  expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
  expect(h.tes.map((t) => [t.nama, t.lulus, t.sebab])).toEqual([['testSetor', true, undefined]]);
  expect(Object.keys((await compile(solcNode, { 'Lab.sol': kode })).kontrak)).toEqual(['Lab.sol:Lab']);
  const salah = await compile(solcNode, { 'A.sol': 'import "@openzeppelin/contracts/TidakAda.sol"; contract A {}' });
  expect(salah.galat.map((g) => g.pesan).join()).toContain('not found');
});

test('gas SSTORE dihitung ulang di setiap transaksi', async () => {
  const h = await compile(solcNode, { 'G.sol': 'contract G { uint256 public a; function set(uint256 b) external { a = b; } }' });
  const k = h.kontrak['G.sol:G'];
  const sim = await Simulator.buat(CORE_BAWAAN);
  const g = await sim.deploy(k);
  const gas: number[] = [];
  for (const n of [1n, 2n, 2n, 0n, 5n]) gas.push(Number((await sim.panggil(g, k.abi, 'set', [n])).gas));
  // EIP-2200 dan EIP-2929: isi baru 22.100, ubah atau kosongkan 5.000, nilai sama 2.200. Sisanya 414 gas kode fungsi.
  expect(gas).toEqual([22_100, 5_000, 2_200, 5_000, 22_100].map((n) => n + 414));
});
