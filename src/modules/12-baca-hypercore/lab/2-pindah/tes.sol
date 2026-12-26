// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {CoreTreasury, PerpAssetInfo, TokenInfo} from "./Lab.sol";

interface Vm {
    function mockCall(address, bytes calldata, bytes calldata) external;
    function mockCallRevert(address, bytes calldata, bytes calldata) external;
}

/// Desimal dan harga dari mainnet, blok EVM 54957651 (2026-12-26). Jawaban precompile ditiru dengan vm.mockCall.
contract CoreTreasuryTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant ORACLE_PX = address(0x807);
    address constant PERP_ASSET_INFO = address(0x80a);
    address constant TOKEN_INFO = address(0x80c);
    uint32 constant HYPE = 150;
    uint32 constant UBTC = 197;
    uint32 constant UETH = 221;
    uint32 constant USOL = 254;
    uint32 constant USDT0 = 268;
    uint32 constant SAMA = 998; // token contoh: desimalnya sama di EVM dan Core

    CoreTreasury treasury = new CoreTreasury();

    constructor() {
        _token(HYPE, address(0), 8, 0); // Begini jawaban mainnet, padahal selisih sebenarnya 10.
        _token(UBTC, address(0xB7C), 10, -2);
        _token(UETH, address(0xE78), 9, 9);
        _token(USOL, address(0x501), 8, 1);
        _token(USDT0, address(0xD0), 8, -2);
        _token(SAMA, address(0x5A), 8, 0);
        _token(999, address(0), 8, 0);
    }

    // Aturan 1

    function test_extra_HYPE() external view {
        _extra(HYPE, 10, "extraDecimals HYPE harus 10: 18 desimal di EVM, 8 di Core");
    }

    function test_extra_token_lain() external view {
        _extra(UETH, 9, "extraDecimals UETH harus 9");
        _extra(USOL, 1, "extraDecimals USOL harus 1");
        _extra(UBTC, -2, "extraDecimals UBTC harus -2");
    }

    function test_token_tanpa_ERC20_ditolak() external view {
        (bool ok, bytes memory jawaban) = address(treasury).staticcall(abi.encodeCall(treasury.extraDecimals, (999)));
        require(!ok && keccak256(jawaban) == keccak256(abi.encodeWithSelector(CoreTreasury.NotLinked.selector, 999)), "evmContract token 999 nol: harus revert dengan NotLinked(999)");
    }

    // Aturan 2

    function test_evm_ke_core_extra_positif() external view {
        _keCore(HYPE, 1.234567891234567891 ether, 123456789, 1234567891, "evmToCore 1,234567891234567891 HYPE");
        _keCore(UETH, 2 ether, 2e9, 0, "evmToCore 2 UETH");
        _keCore(USOL, 1234567895, 123456789, 5, "evmToCore 1,234567895 USOL");
        _keCore(SAMA, 12345, 12345, 0, "evmToCore token contoh dengan extra 0");
    }

    function test_evm_ke_core_extra_negatif() external view {
        _keCore(UBTC, 0.5e8, 0.5e10, 0, "evmToCore 0,5 UBTC");
        _keCore(USDT0, 25e6, 25e8, 0, "evmToCore 25 USDT0");
    }

    function test_evm_ke_core_terlalu_besar() external view {
        uint256 batas = uint256(type(uint64).max) * 1e10;
        _keCore(HYPE, batas, type(uint64).max, 0, "evmToCore jumlah terbesar yang muat di uint64");
        (bool ok,) = address(treasury).staticcall(abi.encodeCall(treasury.evmToCore, (HYPE, batas + 1e10)));
        require(!ok, "evmToCore satu satuan di atas batas uint64 harus revert, bukan terpotong");
        (ok,) = address(treasury).staticcall(abi.encodeCall(treasury.evmToCore, (UBTC, uint256(type(uint64).max))));
        require(!ok, "evmToCore UBTC: hasil kali 100 tidak muat di uint64, harus revert");
    }

    // Aturan 3

    function test_core_ke_evm() external view {
        _keEvm(HYPE, 123456789, 1.23456789 ether, 0, "coreToEvm 1,23456789 HYPE");
        _keEvm(HYPE, type(uint64).max, uint256(type(uint64).max) * 1e10, 0, "coreToEvm jumlah Core terbesar");
        _keEvm(USOL, 100000000, 1e9, 0, "coreToEvm 1 USOL");
        _keEvm(SAMA, 12345, 12345, 0, "coreToEvm token contoh dengan extra 0");
        _keEvm(UBTC, 12345, 123, 45, "coreToEvm 0,0000012345 UBTC");
    }

    // Aturan 4

    function test_banyak_harga() external {
        _isi();
        uint32[] memory p = new uint32[](3);
        (p[0], p[1], p[2]) = (0, 1, 12);
        (bool[] memory ok, uint256[] memory harga) = _harga(p, "perpPrices BTC, ETH, DOGE harus berhasil");
        require(ok[0] && ok[1] && ok[2], "ketiga harga ada, jadi ketiga ok harus true");
        _sama(harga[0], 49462_00000000, "harga BTC");
        _sama(harga[1], 1580_11000000, "harga ETH");
        _sama(harga[2], 4919500, "harga DOGE");
    }

    function test_aset_buruk_tidak_mematikan_yang_lain() external {
        _isi();
        // Tiga gagal di oracle, tiga gagal di perpAssetInfo. Jadi kedua pembacaan butuh batas gas.
        uint32[] memory p = new uint32[](9);
        (p[0], p[7], p[8]) = (0, 1, 12);
        for (uint32 i = 1; i < 7; i++) {
            p[i] = 90000 + i;
            _perp(p[i], 494620, 5);
            vm.mockCallRevert(i < 4 ? ORACLE_PX : PERP_ASSET_INFO, abi.encode(p[i]), "");
        }
        (bool[] memory ok, uint256[] memory harga) =
            _harga(p, "enam perp gagal dibaca, perpPrices tetap harus berhasil. Precompile yang gagal menghabiskan semua gas yang kamu beri");
        for (uint256 i = 1; i < 7; i++) {
            require(!ok[i], i < 4 ? "oracle gagal: ok harus false" : "perpAssetInfo gagal: ok harus false");
            require(harga[i] == 0, "ok false: harganya harus 0");
        }
        require(ok[7] && ok[8], "aset sesudah yang buruk tetap harus terbaca. Batasi gas di kedua pembacaan dengan READ_GAS");
        _sama(harga[7], 1580_11000000, "harga ETH sesudah aset yang buruk");
    }

    function test_nol_dan_kosong_bukan_harga() external {
        _isi();
        _perp(20, 0, 2);
        vm.mockCall(ORACLE_PX, abi.encode(uint32(21)), "");
        vm.mockCall(PERP_ASSET_INFO, abi.encode(uint32(21)), "");
        uint32[] memory p = new uint32[](3);
        (p[0], p[1], p[2]) = (20, 21, 0);
        (bool[] memory ok, uint256[] memory harga) = _harga(p, "jawaban 0 dan jawaban 0 byte tidak boleh membuat perpPrices revert");
        require(!ok[0], "harga mentah 0 harus ok = false");
        require(!ok[1], "jawaban 0 byte harus ok = false");
        require(ok[2] && harga[2] == 49462_00000000, "BTC sesudahnya tetap harus terbaca");
    }

    // Alat bantu

    function _isi() internal {
        _perp(0, 494620, 5);
        _perp(1, 158011, 4);
        _perp(12, 49195, 0);
    }

    function _perp(uint32 perp, uint64 mentah, uint8 szDecimals) internal {
        vm.mockCall(ORACLE_PX, abi.encode(perp), abi.encode(mentah));
        vm.mockCall(PERP_ASSET_INFO, abi.encode(perp), abi.encode(PerpAssetInfo("X", 50, szDecimals, 10, false)));
    }

    function _token(uint32 token, address erc20, uint8 weiDecimals, int8 extra) internal {
        vm.mockCall(TOKEN_INFO, abi.encode(token), abi.encode(TokenInfo("T", new uint64[](1), 0, address(0), erc20, 2, weiDecimals, extra)));
    }

    function _extra(uint32 token, int8 harus, string memory pesan) internal view {
        try treasury.extraDecimals(token) returns (int8 e) {
            require(e == harus, pesan);
        } catch {
            revert(string.concat(pesan, ", kontrakmu revert"));
        }
    }

    function _keCore(uint32 token, uint256 jumlah, uint256 harus, uint256 sisa, string memory apa) internal view {
        try treasury.evmToCore(token, jumlah) returns (uint64 core, uint256 dust) {
            _sama(core, harus, string.concat(apa, ": coreAmount"));
            _sama(dust, sisa, string.concat(apa, ": dust"));
        } catch {
            revert(string.concat(apa, " harus berhasil, kontrakmu revert"));
        }
    }

    function _keEvm(uint32 token, uint64 jumlah, uint256 harus, uint256 sisa, string memory apa) internal view {
        try treasury.coreToEvm(token, jumlah) returns (uint256 evm, uint256 dust) {
            _sama(evm, harus, string.concat(apa, ": evmAmount"));
            _sama(dust, sisa, string.concat(apa, ": dust"));
        } catch {
            revert(string.concat(apa, " harus berhasil, kontrakmu revert"));
        }
    }

    function _harga(uint32[] memory p, string memory pesan) internal view returns (bool[] memory, uint256[] memory) {
        try treasury.perpPrices{gas: 1_500_000}(p) returns (bool[] memory ok, uint256[] memory harga) {
            require(ok.length == p.length && harga.length == p.length, "panjang ok dan prices harus sama dengan perps");
            return (ok, harga);
        } catch {
            revert(pesan);
        }
    }

    function _teks(uint256 n) internal pure returns (string memory s) {
        if (n == 0) return "0";
        while (n != 0) {
            s = string.concat(string(abi.encodePacked(bytes1(uint8(48 + n % 10)))), s);
            n /= 10;
        }
    }

    function _sama(uint256 dapat, uint256 harus, string memory apa) internal pure {
        require(dapat == harus, string.concat(apa, " harus ", _teks(harus), ", kontrakmu memberi ", _teks(dapat)));
    }
}
