import { expect, test } from 'vitest';
import { encodeAbiParameters, numberToHex } from 'viem';
import { compile } from '../src/mesin/compiler';
import { Simulator } from '../src/mesin/evm';
import { jalankanLab } from '../src/mesin/lab';
import { CORE_POTRET } from '../src/mesin/potret';
import { solcNode } from '../src/mesin/solc-node';

const KEPALA = `// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
interface Vm {
  struct Log { bytes32[] topics; bytes data; address emitter; }
  function mockCall(address, bytes calldata, bytes calldata) external;
  function mockCallRevert(address, bytes calldata, bytes calldata) external;
  function clearMockedCalls() external;
  function recordLogs() external;
  function getRecordedLogs() external returns (Log[] memory);
}
`;

test('mockCall mengatur jawaban precompile seperti di Foundry', async () => {
  const h = await jalankanLab(solcNode, 'pragma solidity 0.8.39; contract Kosong {}', `${KEPALA}
import "./Lab.sol";
interface CoreWriter { function sendRawAction(bytes calldata data) external; }
contract T {
  Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
  address constant A = address(0x808);
  function baca(uint256 i) internal view returns (bool ok, bytes memory o) { (ok, o) = A.staticcall{gas: 20_000}(abi.encode(i)); }
  function test_jawaban() external {
    vm.mockCall(A, abi.encode(uint32(7)), abi.encode(uint64(42)));
    (bool ok, bytes memory o) = baca(7);
    require(ok && abi.decode(o, (uint64)) == 42, "nilai");
    vm.mockCall(A, abi.encode(uint32(7)), abi.encode(uint64(43)));
    (, o) = baca(7);
    require(abi.decode(o, (uint64)) == 43, "yang terbaru menang");
    vm.mockCall(A, abi.encode(uint32(7)), "");
    (ok, o) = baca(7);
    require(ok && o.length == 0, "nol byte");
  }
  function test_gagal_menghabiskan_gas() external {
    vm.mockCallRevert(A, abi.encode(uint32(8)), "");
    uint256 g = gasleft();
    (bool ok, bytes memory o) = baca(8);
    require(!ok && o.length == 0 && g - gasleft() >= 20_000, "gas");
  }
  function test_awalan_dan_hapus() external {
    vm.mockCall(A, bytes(""), abi.encode(uint64(9)));
    vm.mockCallRevert(A, abi.encode(uint32(8)), "");
    (bool ok,) = baca(1); require(ok, "semua");
    (ok,) = baca(8); require(!ok, "yang lebih panjang menang");
    vm.clearMockedCalls();
    (ok,) = baca(1); require(!ok, "sudah dihapus");
  }
  function test_alamat_lain_ditolak() external { vm.mockCall(address(1), "", ""); }
  function test_core_writer() external {
    vm.recordLogs();
    CoreWriter(0x3333333333333333333333333333333333333333).sendRawAction(hex"01000007aa");
    Vm.Log[] memory l = vm.getRecordedLogs();
    require(l.length == 1 && l[0].topics[1] == bytes32(uint256(uint160(address(this)))), "event");
    require(keccak256(abi.decode(l[0].data, (bytes))) == keccak256(hex"01000007aa"), "isi");
  }
}`);
  expect(h.galat.filter((g) => g.tingkat === 'error')).toEqual([]);
  expect(h.tes.filter((t) => !t.lulus).map((t) => [t.nama, t.sebab])).toEqual([
    ['test_alamat_lain_ditolak', 'mockCall di web ini hanya untuk alamat 0x800 sampai 0x814'],
  ]);
});

test('potret mainnet: gas, input kepanjangan, dan aset yang tidak ada', async () => {
  const h = await compile(solcNode, { 'G.sol': `pragma solidity 0.8.39; contract G {
    function f(address a, bytes calldata d, uint256 g) external view returns (bool ok, bytes memory o) { (ok, o) = a.staticcall{gas: g}(d); }
  }` });
  const k = h.kontrak['G.sol:G']!;
  const sim = await Simulator.buat(CORE_POTRET);
  const g = await sim.deploy(k);
  const f = async (n: number, d: `0x${string}`, gas: bigint) =>
    (await sim.panggil(g, k.abi, 'f', [numberToHex(n, { size: 20 }), d, gas])).nilai as [boolean, string];
  const u = (...v: bigint[]) => encodeAbiParameters(v.map(() => ({ type: 'uint256' })), v);
  // Batas gas yang sama persis dengan hasil ukur di mainnet.
  for (const [n, d, gas] of [[0x809, '0x', 2056n], [0x807, u(0n), 3112n], [0x807, u(0n, 0n), 4168n], [0x80e, u(0n), 4168n], [0x80a, u(0n), 10504n], [0x80b, u(107n), 8392n], [0x80c, u(150n), 18952n]] as const) {
    expect((await f(n, d, gas))[0], `${n} ${gas}`).toBe(true);
    expect((await f(n, d, gas - 1n))[0], `${n} ${gas - 1n}`).toBe(false);
  }
  expect(await f(0x807, u(99999n), 50_000n)).toEqual([false, '0x']);
  expect(await f(0x807, '0x', 50_000n)).toEqual([false, '0x']);
  expect(await f(0x815, u(0n), 50_000n)).toEqual([true, '0x']);
  expect(BigInt((await f(0x807, u(0n), 50_000n))[1])).toBe(494620n);
});
