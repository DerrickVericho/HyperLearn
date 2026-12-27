// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SteadyBuyer} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

struct Log {
    bytes32[] topics;
    bytes data;
    address emitter;
}

interface Vm {
    function warp(uint256) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function mockCall(address, bytes calldata, bytes calldata) external;
    function mockCallRevert(address, bytes calldata, bytes calldata) external;
}

contract Orang {
    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory r) { return ke.call(data); }
}

contract SteadyBuyerTest {
    using Strings for uint256;

    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant CORE_WRITER = 0x3333333333333333333333333333333333333333;
    uint256 constant MULAI = 1798156800;

    SteadyBuyer b;

    function setUp() external {
        vm.recordLogs();
        b = new SteadyBuyer(1000e8);
        _usdc(5000e8);
        _harga(500_000, 49_990_000, 50_010_000); // oracle 50.000; bid 49.990; ask 50.010
    }

    // Aturan 1: harga dan ukuran ditentukan kontrak

    function test_quote() external {
        _quote(50_500e8, 1_980_000, "oracle 50.000, anggaran 1.000 USDC");
        _harga(498_770, 49_870_000, 49_880_000);
        _quote(50_375e8, 1_985_000, "oracle 49.877: batas 1% = 50.375,77, dibulatkan ke bawah ke dolar penuh");
        _harga(498_770, 49_870_000, 50_375_000);
        _quote(50_375e8, 1_985_000, "ask tepat di batas masih boleh");
    }

    function test_uang_tinggal_sedikit() external {
        _usdc(300e8);
        _quote(50_500e8, 594_000, "saldo 300 USDC, kurang dari anggaran");
        _usdc(10.1e8);
        _quote(50_500e8, 20_000, "0,0002 UBTC pada 50.500 = 10,1 USDC, masih di atas minimum");
        _harga(495_050, 49_490_000, 49_510_000);
        _usdc(10e8);
        _quote(50_000e8, 20_000, "0,0002 UBTC pada 50.000 = tepat 10 USDC, masih boleh");
        _harga(500_000, 49_990_000, 50_010_000);
        _usdc(10.09e8);
        _tolakQuote(SteadyBuyer.TooSmall.selector, "10,09 USDC menjadi 0,00019 UBTC = 9,595 USDC, di bawah minimum 10");
        _usdc(0);
        _tolakQuote(SteadyBuyer.TooSmall.selector, "saldo 0");
    }

    function test_harga_menyimpang() external {
        _harga(500_000, 50_490_000, 50_501_000);
        _tolakQuote(SteadyBuyer.PriceOff.selector, "ask 50.501 di atas batas 50.500: order pasti tidak terisi");
        _harga(500_000, 0, 0);
        _tolakQuote(SteadyBuyer.PriceOff.selector, "tidak ada penjual (ask 0)");
        _benar(_aksi().length == 0, "tidak boleh ada order saat harga menyimpang");
    }

    function test_isi_order() external {
        Orang budi = new Orang();
        (bool ok,) = budi.panggil(address(b), abi.encodeCall(b.buy, ()));
        _benar(ok, "buy() harus bisa dipanggil siapa pun");
        bytes memory mau = abi.encodePacked(
            uint8(1), uint24(1), abi.encode(uint32(10142), true, uint64(50_500e8), uint64(1_980_000), false, uint8(3), uint128(0))
        );
        bytes[] memory a = _aksi();
        _sama(a.length, 1, "banyaknya order dari satu buy()");
        _benar(keccak256(a[0]) == keccak256(mau), "isi order: UBTC/USDC spot, beli, IOC, bukan reduce only, tanpa cloid");
    }

    // Aturan 2: satu order pada satu waktu, satu pembelian sehari

    function test_satu_order() external {
        _beli("pembelian pertama");
        _tolakBuy(SteadyBuyer.Busy.selector, "order pertama belum jelas hasilnya");
        _waktu(2 days);
        _tolakBuy(SteadyBuyer.Busy.selector, "belum di-settle, walau sudah dua hari");
    }

    function test_jarak_sehari() external {
        _beli("pembelian pertama");
        _waktu(10);
        _usdc(4000.5e8);
        _terpakai(999.5e8, "USDC terpakai di hari pertama");
        _sama(b.nextBuyAt(), MULAI + 1 days, "nextBuyAt dihitung dari saat order dikirim");
        _waktu(1 days - 1);
        _tolakBuy(SteadyBuyer.TooEarly.selector, "sehari kurang satu detik");
        _waktu(1 days);
        _beli("tepat sehari sesudah order pertama");
        _sama(_aksi().length, 2, "banyaknya order sesudah hari kedua");
        _usdc(3000.5e8);
        _terpakai(1000e8, "USDC terpakai di hari kedua");
        _sama(b.spent(), 1999.5e8, "spent menjumlah kedua hari");
    }

    // Aturan 3: hasil dibaca dari saldo

    function test_terisi() external {
        _beli("pembelian pertama");
        _tolakSettle(SteadyBuyer.StillWaiting.selector, "saldo belum berubah, belum 60 detik");
        _usdc(4009.8e8);
        _terpakai(990.2e8, "USDC terpakai");
        _sama(b.spent(), 990.2e8, "spent");
        _tolakSettle(SteadyBuyer.Nothing.selector, "sudah di-settle");
    }

    function test_terisi_sebagian() external {
        _beli("pembelian pertama");
        _usdc(4800e8);
        _terpakai(200e8, "USDC terpakai saat order terisi sebagian");
        _sama(b.spent(), 200e8, "spent harus memakai yang terisi, bukan yang diminta");
        _benar(b.nextBuyAt() > 0, "terisi sebagian tetap dihitung sebagai pembelian hari itu");
    }

    function test_tidak_terisi() external {
        _beli("pembelian pertama");
        _waktu(59);
        _tolakSettle(SteadyBuyer.StillWaiting.selector, "59 detik");
        _waktu(60);
        _terpakai(0, "USDC terpakai kalau order hilang");
        _sama(b.spent(), 0, "spent kalau order hilang");
        _beli("order sebelumnya hilang");
        _sama(_aksi().length, 2, "order yang hilang tidak menghabiskan jatah hari itu");
    }

    function test_bukti_lebih_kuat_dari_tenggat() external {
        _beli("pembelian pertama");
        _usdc(4000e8);
        _waktu(1 hours);
        _terpakai(1000e8, "order terisi, settle baru dipanggil satu jam kemudian");
        _tolakBuy(SteadyBuyer.TooEarly.selector, "pembelian hari itu sudah terjadi");
    }

    function test_kiriman_masuk() external {
        _beli("pembelian pertama");
        _usdc(5100e8);
        _tolakSettle(SteadyBuyer.StillWaiting.selector, "saldo naik karena orang lain mengirim USDC, bukan karena order");
        _waktu(60);
        _terpakai(0, "USDC terpakai saat saldo malah naik");
    }

    // Aturan 4: bacaan gagal

    function test_baca_gagal() external {
        vm.mockCallRevert(address(0x807), abi.encode(uint32(0)), "");
        _tolakBuy(SteadyBuyer.ReadFailed.selector, "oracle mati");
        _harga(500_000, 49_990_000, 50_010_000);
        vm.mockCallRevert(address(0x80e), abi.encode(uint32(10142)), "");
        _tolakBuy(SteadyBuyer.ReadFailed.selector, "bbo mati");
        _harga(500_000, 49_990_000, 50_010_000);
        _beli("semua bacaan sudah pulih");
        _waktu(60);
        vm.mockCallRevert(address(0x801), abi.encode(address(b), uint64(0)), "");
        _tolakSettle(SteadyBuyer.ReadFailed.selector, "saldo mati: jangan disimpulkan terisi atau gagal");
        _usdc(4000e8);
        _terpakai(1000e8, "USDC terpakai sesudah precompile pulih");
    }

    // ---- alat ----

    function _usdc(uint64 n) private {
        vm.mockCall(address(0x801), abi.encode(address(b), uint64(0)), abi.encode(n, uint64(0), uint64(0)));
    }

    function _harga(uint64 oracle, uint64 bid, uint64 ask) private {
        vm.mockCall(address(0x807), abi.encode(uint32(0)), abi.encode(oracle));
        vm.mockCall(address(0x80e), abi.encode(uint32(10142)), abi.encode(bid, ask));
    }

    function _waktu(uint256 detik) private {
        vm.warp(MULAI + detik);
    }

    bytes[] semua;

    function _aksi() private returns (bytes[] memory) {
        Log[] memory l = vm.getRecordedLogs();
        for (uint256 i; i < l.length; i++) if (l[i].emitter == CORE_WRITER) semua.push(abi.decode(l[i].data, (bytes)));
        return semua;
    }

    function _quote(uint256 px, uint256 sz, string memory apa) private view {
        (bool ok, bytes memory r) = address(b).staticcall(abi.encodeCall(b.quote, ()));
        require(ok, string.concat("quote() menolak padahal harus menjawab: ", apa));
        (uint64 p, uint64 s) = abi.decode(r, (uint64, uint64));
        _sama(p, px, string.concat("limitPx, ", apa));
        _sama(s, sz, string.concat("sz, ", apa));
    }

    function _beli(string memory apa) private {
        (bool ok,) = address(b).call(abi.encodeCall(b.buy, ()));
        require(ok, string.concat("buy() menolak padahal harus jalan: ", apa));
    }

    function _terpakai(uint256 mau, string memory apa) private {
        (bool ok, bytes memory r) = address(b).call(abi.encodeCall(b.settle, ()));
        require(ok, string.concat("settle() menolak padahal harus menjawab: ", apa));
        _sama(abi.decode(r, (uint256)), mau, apa);
    }

    function _tolakQuote(bytes4 galat, string memory apa) private {
        _tolak(abi.encodeCall(b.quote, ()), galat, string.concat("quote() harus menolak: ", apa));
        _tolak(abi.encodeCall(b.buy, ()), galat, string.concat("buy() harus menolak: ", apa));
    }

    function _tolakBuy(bytes4 galat, string memory apa) private {
        _tolak(abi.encodeCall(b.buy, ()), galat, string.concat("buy() harus menolak dengan error yang tepat: ", apa));
    }

    function _tolakSettle(bytes4 galat, string memory apa) private {
        _tolak(abi.encodeCall(b.settle, ()), galat, string.concat("settle() harus menolak dengan error yang tepat: ", apa));
    }

    function _tolak(bytes memory data, bytes4 galat, string memory apa) private {
        (bool ok, bytes memory r) = address(b).call(data);
        require(!ok && bytes4(r) == galat, apa);
    }

    function _benar(bool x, string memory apa) private pure {
        require(x, apa);
    }

    function _sama(uint256 dapat, uint256 mau, string memory apa) private pure {
        require(dapat == mau, string.concat(apa, ": seharusnya ", mau.toString(), ", dapat ", dapat.toString()));
    }
}
