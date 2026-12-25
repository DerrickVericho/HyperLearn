import { expect, test } from 'vitest';
import { compile } from '../src/mesin/compiler';
import { AKUN_CONTOH, Simulator } from '../src/mesin/evm';
import { CORE_BAWAAN } from '../src/mesin/lab';
import { solcNode } from '../src/mesin/solc-node';
import { bacaStorage } from '../src/mesin/storage';

const KODE = `pragma solidity ^0.8.28;
contract S {
  uint8 a = 7; bool b = true; address c; int16 d = -5;
  string pendek = "halo";
  string panjang = "teks yang lebih panjang dari tiga puluh satu byte supaya pindah slot";
  struct Tabungan { uint128 jumlah; uint64 sejak; string nama; }
  mapping(address => Tabungan) t;
  mapping(uint256 => uint256) m;
  uint64[] arr;
  uint256[2] tetap = [uint256(11), 12];
  event Simpan(address indexed siapa, uint256 jumlah);
  function isi() external { c = msg.sender; t[msg.sender] = Tabungan(9, 3, "Budi"); m[2] = 5; arr.push(1); arr.push(2); arr.push(3); arr.push(4); arr.push(5); emit Simpan(msg.sender, 9); }
}`;

test('storage diterjemahkan ke nama dan nilai yang benar', async () => {
  const h = await compile(solcNode, { 'S.sol': KODE });
  expect(h.berhasil).toBe(true);
  const k = h.kontrak['S.sol:S'];
  const sim = await Simulator.buat(CORE_BAWAAN);
  const alamat = await sim.deploy(k);
  const r = await sim.panggil(alamat, k.abi, 'isi', [], { dari: AKUN_CONTOH.Budi });
  expect(r.event).toEqual([{ nama: 'Simpan', args: { siapa: expect.stringMatching(/0b0d$/i), jumlah: 9n } }]);

  const baris = await bacaStorage(k.tataLetak, (s) => sim.slot(alamat, s), AKUN_CONTOH);
  const nilai = Object.fromEntries(baris.map((b) => [b.nama, b.nilai]));
  expect(nilai).toMatchObject({
    a: '7', b: 'true', c: 'Budi', d: '-5',
    pendek: '"halo"',
    panjang: '"teks yang lebih panjang dari tiga puluh satu byte supaya pindah slot"',
    't[Budi].jumlah': '9', 't[Budi].sejak': '3', 't[Budi].nama': '"Budi"', 't[Ani].jumlah': '0',
    'm[2]': '5', 'arr.length': '5', 'arr[0]': '1', 'arr[4]': '5', 'tetap[1]': '12',
  });
  expect(nilai).not.toHaveProperty('m[0]');
});
