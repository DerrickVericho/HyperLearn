// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ReserveDesk} from "./Lab.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

interface Vm {
    function mockCall(address, bytes calldata, bytes calldata) external;
    function mockCallRevert(address, bytes calldata, bytes calldata) external;
}

contract TokenUji is ERC20("UBTC uji", "UBTC") {
    constructor() { _mint(msg.sender, 100e8); }
    function decimals() public pure override returns (uint8) { return 8; }
}

contract Orang {
    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory r) { return ke.call(data); }
}

/// Core tiruan: saldo Core hanya berubah lewat _core(). 1 UBTC = 1e8 di EVM = 1e10 di Core.
contract ReserveDeskTest {
    using Strings for uint256;

    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    TokenUji token;
    ReserveDesk desk;

    function setUp() external {
        token = new TokenUji();
        desk = new ReserveDesk(token);
        token.transfer(address(desk), 10e8);
        _core(0);
        _harga(500_000, 49_990_000, 50_010_000); // oracle 50.000; bid 49.990; ask 50.010
    }

    // Jumlah UBTC

    function test_satuan() external {
        _punya(10e10, "10 UBTC di EVM");
        _core(5e10);
        _punya(15e10, "10 UBTC di EVM dan 5 UBTC di Core");
    }

    function test_kiriman_di_jalan() external {
        _core(5e10);
        desk.toCore(2e8);
        _punya(15e10, "2 UBTC sudah meninggalkan EVM, belum tiba di Core");
        _core(7e10);
        _punya(15e10, "2 UBTC sudah tiba (jangan terhitung dua kali)");
        _benar(desk.confirm(), "confirm() harus true sesudah kiriman tiba");
        _punya(15e10, "sesudah confirm()");
    }

    function test_dua_kiriman() external {
        desk.toCore(2e8);
        desk.toCore(1e8);
        _punya(10e10, "dua kiriman di jalan, 2 dan 1 UBTC");
        _core(2e10);
        _punya(10e10, "kiriman pertama tiba, kiriman kedua masih di jalan");
        _benar(!desk.confirm(), "confirm() harus false selama 1 UBTC masih di jalan");
        _core(3e10);
        _punya(10e10, "keduanya tiba");
        _benar(desk.confirm(), "confirm() harus true sesudah keduanya tiba");
    }

    function test_kiriman_sesudah_tiba_tanpa_confirm() external {
        desk.toCore(2e8);
        _core(2.5e10); // 2 UBTC tiba, dan orang lain mengirim 0,5
        _punya(10.5e10, "2 UBTC tiba, ditambah 0,5 UBTC dari orang lain");
        desk.toCore(1e8);
        _punya(10.5e10, "kiriman baru dimulai tanpa confirm(): dasar hitungannya saldo Core sekarang");
        _core(3.5e10);
        _punya(10.5e10, "kiriman baru tiba");
    }

    // Yang sudah tiba tidak boleh hidup lagi

    function test_keluar_sesudah_tiba() external {
        desk.toCore(2e8);
        _core(2e10);
        _bayar(1.5e10, "2 UBTC sudah tiba di Core");
        _core(0.5e10);
        _punya(8.5e10, "1,5 UBTC dibayarkan. Kiriman lama sudah tiba, jadi tidak boleh terhitung di jalan lagi");
    }

    function test_keluar_ditahan_selama_di_jalan() external {
        desk.toCore(2e8);
        (bool ok, bytes memory r) = address(desk).call(abi.encodeCall(desk.payOut, (address(0xBEEF), 1)));
        _tolak(ok, r, ReserveDesk.InFlight.selector, "payOut selama kiriman di jalan harus InFlight");
    }

    function test_confirm_oleh_siapa_pun() external {
        desk.toCore(2e8);
        Orang budi = new Orang();
        (bool ok, bytes memory r) = budi.panggil(address(desk), abi.encodeCall(desk.confirm, ()));
        _benar(ok && !abi.decode(r, (bool)), "confirm() oleh orang lain sebelum tiba: harus false, bukan revert");
        _punya(10e10, "confirm() terlalu awal tidak boleh menghapus catatan");
    }

    function test_confirm_tanpa_kiriman() external {
        _benar(desk.confirm(), "belum pernah ada kiriman: confirm() harus true");
        _core(5e10);
        _benar(desk.confirm(), "Core berisi 5 UBTC, tetapi tidak ada kiriman: confirm() harus true");
        _bayar(1e10, "tidak ada kiriman di jalan");
    }

    function test_receh_tidak_menahan_confirm() external {
        desk.toCore(2e8);
        _core(2e10 + 1); // 2 UBTC tiba, dan orang lain mengirim 0,0000000001
        _benar(desk.confirm(), "saldo Core sedikit di atas yang diharapkan: confirm() harus true, bukan macet selamanya");
        _bayar(1e10, "kiriman sudah tiba, dengan receh dari orang lain");
    }

    // Dua sisi

    function test_dua_sisi() external {
        _nilai(499_900e8, 500_100e8, "10 UBTC; oracle 50.000; bid 49.990; ask 50.010");
        _harga(499_000, 49_990_000, 50_010_000);
        _nilai(499_000e8, 500_100e8, "oracle 49.900 lebih rendah dari bid 49.990");
        _harga(501_000, 49_990_000, 50_010_000);
        _nilai(499_900e8, 501_000e8, "oracle 50.100 lebih tinggi dari ask 50.010");
    }

    function test_pembulatan() external {
        token.transfer(address(desk), 1); // 0,00000001 UBTC
        _core(1); // 0,0000000001 UBTC
        // jumlah 100000000101: x 49990000 / 1e5 = 49990000050489,9 ; x 50010000 / 1e5 = 50010000050510,1
        _nilai(49_990_000_050_489, 50_010_000_050_511, "low dibulatkan ke bawah, high ke atas");
    }

    function test_utang_pakai_nilai_rendah() external {
        (bool ok, bytes memory r) = address(desk).call(abi.encodeCall(desk.borrow, (499_900e8 + 1)));
        _tolak(ok, r, ReserveDesk.NotEnough.selector, "borrow di atas nilai rendah harus NotEnough");
        desk.borrow(400_000e8);
        desk.borrow(99_900e8);
        _sama(desk.owed(), 499_900e8, "owed sesudah dua kali borrow, tepat di batas");
        (ok, r) = address(desk).call(abi.encodeCall(desk.borrow, (1)));
        _tolak(ok, r, ReserveDesk.NotEnough.selector, "utang lama harus ikut dihitung");
        _harga(499_800, 49_970_000, 49_990_000);
        (ok, r) = address(desk).call(abi.encodeCall(desk.borrow, (1)));
        _tolak(ok, r, ReserveDesk.NotEnough.selector, "harga turun, utang sudah di atas nilai rendah: borrow harus NotEnough");
    }

    function test_berhenti_pakai_nilai_tinggi() external {
        desk.borrow(499_900e8);
        _harga(499_800, 49_970_000, 49_990_000);
        _benar(!desk.mustHalt(), "nilai antara 499.700 dan 499.900, utang 499.900: belum pasti kurang, jadi false");
        _harga(499_800, 49_970_000, 49_989_000);
        _benar(desk.mustHalt(), "nilai paling tinggi 499.890, utang 499.900: pasti kurang, jadi true");
    }

    // Bacaan gagal

    function test_harga_mati() external {
        desk.borrow(1_000e8);
        vm.mockCallRevert(address(0x807), abi.encode(uint32(0)), "");
        _gagalBaca(address(0x807), "oracle gagal");
        _harga(500_000, 49_990_000, 50_010_000);
        vm.mockCallRevert(address(0x80e), abi.encode(uint32(10142)), "");
        _gagalBaca(address(0x80e), "bbo gagal");
        desk.repay(400e8);
        _sama(desk.owed(), 600e8, "membayar utang tidak butuh harga");
        _punya(10e10, "jumlah UBTC tidak butuh harga");
        _harga(500_000, 0, 0);
        _gagalBaca(address(0x80e), "buku order kosong (bid dan ask 0)");
        _harga(500_000, 49_990_000, 0);
        _gagalBaca(address(0x80e), "ask kosong");
        _harga(500_000, 0, 50_010_000);
        _gagalBaca(address(0x80e), "bid kosong");
        _harga(0, 49_990_000, 50_010_000);
        _gagalBaca(address(0x807), "oracle nol");
    }

    function test_saldo_mati() external {
        desk.toCore(2e8);
        vm.mockCallRevert(address(0x801), abi.encode(address(desk), uint64(197)), "");
        (bool ok, bytes memory r) = address(desk).call(abi.encodeCall(desk.confirm, ()));
        _tolak(ok, r, ReserveDesk.ReadFailed.selector, "saldo Core gagal dibaca: confirm() harus ReadFailed, bukan menebak");
        (ok, r) = address(desk).call(abi.encodeCall(desk.holdings, ()));
        _tolak(ok, r, ReserveDesk.ReadFailed.selector, "saldo Core gagal dibaca: holdings() harus ReadFailed, bukan dianggap nol");
        _core(2e10);
        _benar(desk.confirm(), "confirm() bisa lagi sesudah precompile pulih");
    }

    // ---- alat ----

    function _core(uint64 n) private {
        vm.mockCall(address(0x801), abi.encode(address(desk), uint64(197)), abi.encode(n, uint64(0), uint64(0)));
    }

    function _harga(uint64 oracle, uint64 bid, uint64 ask) private {
        vm.mockCall(address(0x807), abi.encode(uint32(0)), abi.encode(oracle));
        vm.mockCall(address(0x80e), abi.encode(uint32(10142)), abi.encode(bid, ask));
    }

    function _punya(uint256 mau, string memory apa) private view {
        _sama(desk.holdings(), mau, string.concat("holdings(), ", apa));
    }

    function _nilai(uint256 low, uint256 high, string memory apa) private view {
        (uint256 l, uint256 h) = desk.reserves();
        _sama(l, low, string.concat("low, ", apa));
        _sama(h, high, string.concat("high, ", apa));
    }

    function _gagalBaca(address p, string memory apa) private {
        (bool ok, bytes memory r) = address(desk).call(abi.encodeCall(desk.reserves, ()));
        require(!ok, string.concat(apa, ": reserves() harus gagal, bukan mengembalikan angka"));
        require(
            keccak256(r) == keccak256(abi.encodeWithSelector(ReserveDesk.ReadFailed.selector, p)),
            string.concat(apa, ": reserves() harus ReadFailed dengan alamat precompile itu")
        );
        (ok, r) = address(desk).call(abi.encodeCall(desk.borrow, (1)));
        require(!ok, string.concat(apa, ": borrow harus ikut ditolak"));
    }

    function _bayar(uint64 n, string memory apa) private {
        (bool ok,) = address(desk).call(abi.encodeCall(desk.payOut, (address(0xBEEF), n)));
        require(ok, string.concat("payOut harus jalan: ", apa));
    }

    function _tolak(bool ok, bytes memory r, bytes4 galat, string memory apa) private pure {
        require(!ok && bytes4(r) == galat, apa);
    }

    function _benar(bool x, string memory apa) private pure {
        require(x, apa);
    }

    function _sama(uint256 dapat, uint256 mau, string memory apa) private pure {
        require(dapat == mau, string.concat(apa, ": seharusnya ", mau.toString(), ", dapat ", dapat.toString()));
    }
}
