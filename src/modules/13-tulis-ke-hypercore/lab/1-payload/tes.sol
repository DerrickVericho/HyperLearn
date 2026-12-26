// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ActionEncoder, Order, Tif} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract ActionEncoderTest {
    using Strings for uint256;

    ActionEncoder enc = new ActionEncoder();

    // Aturan 1

    function test_kerangka() external view {
        _sama(enc.frame(7, hex"aabb"), hex"01000007aabb", "", "frame(7, aabb)");
        _sama(enc.frame(0x010203, ""), hex"01010203", "", "frame(0x010203, kosong)");
    }

    // Aturan 2

    function test_usd_class_transfer() external view {
        _sama(
            enc.usdClassTransfer(30_00000000, true),
            hex"010000070000000000000000000000000000000000000000000000000000000001c9c3800000000000000000000000000000000000000000000000000000000000000001",
            "ntl,toPerp",
            "30 USDC ke perp"
        );
        _sama(enc.usdClassTransfer(12_34567800, false), _p(7, abi.encode(uint64(12_345678), false)), "ntl,toPerp", "12,345678 USDC ke spot");
        _sama(enc.usdClassTransfer(5_000_00000000, true), _p(7, abi.encode(uint64(5_000_000000), true)), "ntl,toPerp", "5.000 USDC ke perp");
        _sama(enc.usdClassTransfer(1_00000099, true), _p(7, abi.encode(uint64(1_000000), true)), "ntl,toPerp", "1,00000099 USDC ke perp, dibulatkan ke bawah");
    }

    // Aturan 3

    function test_spot_send() external view {
        _sama(enc.spotSend(address(0xB0B), 150, 2_50000000), _p(6, abi.encode(address(0xB0B), 150, 2_50000000)), "destination,token,wei", "kirim 2,5 HYPE");
        _sama(enc.spotSend(address(0xCA7), 0, 50_000e8), _p(6, abi.encode(address(0xCA7), 0, 50_000e8)), "destination,token,wei", "kirim 50.000 USDC");
    }

    // Aturan 4 dan 5

    function test_batal_dengan_cloid() external view {
        _sama(enc.cancelByCloid(false, 159, 77), _p(11, abi.encode(159, 77)), "asset,cloid", "batalkan order perp HYPE");
        _sama(enc.cancelByCloid(true, 107, 78), _p(11, abi.encode(10107, 78)), "asset,cloid", "batalkan order spot HYPE");
        _sama(enc.cancelByCloid(false, 110_003, type(uint128).max), _p(11, abi.encode(110_003, type(uint128).max)), "asset,cloid", "batalkan order perp nomor 110003 dengan cloid terbesar");
    }

    // Aturan 6

    function test_tick_dan_lot_sah() external view {
        // Contoh dari docs, ditambah harga bulat dengan lebih dari 5 angka penting.
        _sah(false, 1234_50000000, 1_00100000, 3, "perp 1234,5 dan ukuran 1,001");
        _sah(false, 123400, 1e8, 0, "perp 0,001234");
        _sah(false, 1234000, 1e8, 1, "perp 0,01234 dengan szDecimals 1");
        _sah(false, 123456_00000000, 1e8, 5, "harga bulat 123456 selalu boleh");
        _sah(true, 1234, 1e8, 0, "spot 0,00001234 dengan szDecimals 0");
    }

    function test_tick_dan_lot_ditolak() external view {
        _tolak(false, 1234_56000000, 1e8, 1, true, "perp 1234,56 punya 6 angka penting");
        _tolak(false, 123450, 1e8, 1, true, "perp 0,0012345 dengan szDecimals 1 punya 7 desimal, batasnya 5");
        _tolak(false, 1234, 1e8, 0, true, "perp 0,00001234 punya 8 desimal, batasnya 6");
        _tolak(true, 1234500, 1e8, 4, true, "spot 0,012345 dengan szDecimals 4 punya 6 desimal, batasnya 4");
        _tolak(false, 12345_60000000, 1e8, 1, true, "perp 12345,6 punya 6 angka penting");
        _tolak(false, 12345600, 1e8, 0, true, "perp 0,123456 punya 6 angka penting");
        _tolak(false, 123456_50000000, 1e8, 0, true, "perp 123456,5 punya 7 angka penting, dan yang bebas hanya harga bulat");
        _tolak(false, 0, 1e8, 1, true, "harga nol");
        _tolak(false, 100e8, 1_00010000, 3, false, "ukuran 1,0001 dengan szDecimals 3");
        _tolak(false, 100e8, 0, 3, false, "ukuran nol");
    }

    // Aturan 7

    function test_order_perp_beli() external view {
        // Payload asli dari mainnet: beli 0,0143 ETH di 1583,1, IOC.
        _sama(
            enc.limitOrder(Order(false, 1, true, 1583_10000000, 1430000, 4, false, Tif.Ioc, 72135)),
            _p(1, abi.encode(1, true, 158310000000, 1430000, false, 3, 72135)),
            "asset,isBuy,limitPx,sz,reduceOnly,encodedTif,cloid",
            "beli 0,0143 ETH"
        );
    }

    function test_order_spot_jual() external view {
        _sama(
            enc.limitOrder(Order(true, 107, false, 69_96300000, 23000000, 2, false, Tif.Alo, 0)),
            _p(1, abi.encode(10107, false, 6996300000, 23000000, false, 1, 0)),
            "asset,isBuy,limitPx,sz,reduceOnly,encodedTif,cloid",
            "jual 0,23 HYPE di spot"
        );
        (bool ok,) = address(enc).staticcall(abi.encodeCall(enc.limitOrder, (Order(true, 5, false, 1234, 1_000_000e8, 0, false, Tif.Alo, 0))));
        require(ok, "limitOrder spot di harga 0,00001234 dengan szDecimals 0 harus diterima: spot boleh sampai 8 desimal, bukan 6");
    }

    function test_order_tutup_posisi() external view {
        _sama(
            enc.limitOrder(Order(false, 159, false, 70e8, 5e8, 2, true, Tif.Gtc, type(uint128).max)),
            _p(1, abi.encode(159, false, 70e8, 5e8, true, 2, type(uint128).max)),
            "asset,isBuy,limitPx,sz,reduceOnly,encodedTif,cloid",
            "tutup 5 HYPE perp"
        );
    }

    function test_order_memakai_pemeriksaan() external view {
        (bool ok,) = address(enc).staticcall(abi.encodeCall(enc.limitOrder, (Order(false, 1, true, 1583_12000000, 1430000, 4, false, Tif.Ioc, 0))));
        require(!ok, "limitOrder harga 1583,12 (6 angka penting) harus revert, HyperCore pasti menolaknya");
        (ok,) = address(enc).staticcall(abi.encodeCall(enc.limitOrder, (Order(false, 1, true, 1583e8, 1435000, 3, false, Tif.Ioc, 0))));
        require(!ok, "limitOrder ukuran 0,01435 dengan szDecimals 3 harus revert, bukan dibulatkan diam-diam");
        (ok,) = address(enc).staticcall(abi.encodeCall(enc.limitOrder, (Order(false, 1, false, 1583_12000000, 1430000, 4, true, Tif.Ioc, 0))));
        require(!ok, "limitOrder reduce-only di harga 1583,12 juga harus revert, aturan harganya sama");
        uint256 besar = (uint256(type(uint64).max) / 1e8 + 1) * 1e8;
        (ok,) = address(enc).staticcall(abi.encodeCall(enc.limitOrder, (Order(false, 1, true, besar, 1e8, 4, false, Tif.Ioc, 0))));
        require(!ok, "limitPx tidak muat di uint64: harus revert, bukan terpotong");
        (ok,) = address(enc).staticcall(abi.encodeCall(enc.limitOrder, (Order(false, 1, true, 1583e8, besar, 4, false, Tif.Ioc, 0))));
        require(!ok, "sz tidak muat di uint64: harus revert, bukan terpotong");
    }

    // Alat bantu

    function _p(uint24 id, bytes memory fields) private pure returns (bytes memory) {
        return bytes.concat(hex"01", bytes3(id), fields);
    }

    function _sah(bool spot, uint256 px, uint256 sz, uint8 d, string memory apa) private view {
        (bool ok,) = address(enc).staticcall(abi.encodeCall(enc.checkTickAndLot, (spot, px, sz, d)));
        require(ok, string.concat("harus diterima: ", apa));
    }

    function _tolak(bool spot, uint256 px, uint256 sz, uint8 d, bool harga, string memory apa) private view {
        (bool ok, bytes memory r) = address(enc).staticcall(abi.encodeCall(enc.checkTickAndLot, (spot, px, sz, d)));
        require(!ok, string.concat("harus ditolak: ", apa));
        bytes memory mau = harga ? abi.encodeWithSelector(ActionEncoder.BadTick.selector, px) : abi.encodeWithSelector(ActionEncoder.BadLot.selector, sz);
        require(keccak256(r) == keccak256(mau), string.concat(harga ? "harus BadTick(price8): " : "harus BadLot(size8): ", apa));
    }

    /// Membandingkan per byte untuk kepala, lalu per kata 32 byte untuk field.
    function _sama(bytes memory a, bytes memory b, string memory nama, string memory kasus) private pure {
        for (uint256 i; i < 4; i++) {
            require(a.length > i, string.concat(kasus, ": payload hanya ", a.length.toString(), " byte, kepalanya saja 4 byte"));
            if (a[i] != b[i]) {
                revert(string.concat(kasus, ": byte ", i.toString(), i == 0 ? " (versi) " : " (nomor aksi) ", _hex(a[i]), ", seharusnya ", _hex(b[i])));
            }
        }
        require(a.length == b.length, string.concat(kasus, ": panjang payload ", a.length.toString(), " byte, seharusnya ", b.length.toString()));
        for (uint256 i = 4; i < b.length; i++) {
            if (a[i] == b[i]) continue;
            if (bytes(nama).length == 0) revert(string.concat(kasus, ": byte ", i.toString(), " salah"));
            uint256 k = (i - 4) / 32;
            revert(string.concat(kasus, ": field ", _nama(nama, k), " (byte ", (4 + 32 * k).toString(), " sampai ", (35 + 32 * k).toString(), ") berisi ", _kata(a, k).toString(), ", seharusnya ", _kata(b, k).toString()));
        }
    }

    function _kata(bytes memory a, uint256 k) private pure returns (uint256 x) {
        for (uint256 i = 4 + 32 * k; i < 36 + 32 * k; i++) x = (x << 8) | uint8(a[i]);
    }

    function _nama(string memory daftar, uint256 k) private pure returns (string memory) {
        bytes memory d = bytes(daftar);
        bytes memory r;
        for (uint256 i; i < d.length; i++) {
            if (d[i] == ",") {
                if (k == 0) break;
                k--;
            } else if (k == 0) {
                r = bytes.concat(r, d[i]);
            }
        }
        return string(r);
    }

    function _hex(bytes1 b) private pure returns (string memory) {
        return uint256(uint8(b)).toHexString(1);
    }
}
