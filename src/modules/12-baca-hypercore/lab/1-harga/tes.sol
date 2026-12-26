// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {CoreReader, PerpAssetInfo, SpotInfo, TokenInfo} from "./Lab.sol";

interface Vm {
    function mockCall(address, bytes calldata, bytes calldata) external;
    function mockCallRevert(address, bytes calldata, bytes calldata) external;
}

/// Angkanya dari mainnet, blok EVM 54957651 (2026-12-26). Jawaban precompile ditiru dengan vm.mockCall.
contract CoreReaderTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant ORACLE_PX = address(0x807);
    address constant PERP_ASSET_INFO = address(0x80a);
    address constant TOKEN_INFO = address(0x80c);
    address constant SPOT_PX = address(0x808);
    address constant SPOT_INFO = address(0x80b);

    CoreReader reader = new CoreReader();

    // Aturan 2

    function test_harga_perp_BTC() external {
        _perp(0, "BTC", 494620, 5);
        _cekPerp(0, 49462_00000000, "perpPrice BTC (szDecimals 5)");
    }

    function test_harga_perp_aset_lain() external {
        _perp(1, "ETH", 158011, 4);
        _cekPerp(1, 1580_11000000, "perpPrice ETH (szDecimals 4)");
        _perp(5, "SOL", 602650, 2);
        _cekPerp(5, 60_26500000, "perpPrice SOL (szDecimals 2)");
        _perp(12, "DOGE", 49195, 0);
        _cekPerp(12, 4919500, "perpPrice DOGE (szDecimals 0)");
        _perp(13, "MAHAL", 5_000_000_000, 0);
        _cekPerp(13, 5000_00000000, "perpPrice aset contoh seharga 5.000 dolar (szDecimals 0, harga mentah tidak muat di uint32)");
        // Perp 0 di testnet adalah SOL. Index yang sama, desimal yang lain.
        _perp(0, "SOL", 602450, 2);
        _cekPerp(0, 60_24500000, "perpPrice(0) di testnet, yaitu SOL (szDecimals 2)");
    }

    // Aturan 3

    function test_harga_spot_HYPE() external {
        _spot(107, 150, 69822000, 2);
        _cekSpot(107, 69_82200000, "spotPrice(107), HYPE dengan szDecimals 2");
    }

    function test_harga_spot_aset_lain() external {
        _spot(0, 1, 7591700, 0);
        _cekSpot(0, 7591700, "spotPrice(0), PURR dengan szDecimals 0");
        _spot(142, 197, 49427000, 5);
        _cekSpot(142, 49427_00000000, "spotPrice(142), UBTC dengan szDecimals 5");
        _spot(156, 254, 6022100, 3);
        _cekSpot(156, 60_22100000, "spotPrice(156), USOL dengan szDecimals 3");
    }

    // Aturan 4

    function test_harga_perp_nol_ditolak() external {
        _perp(1, "ETH", 0, 4);
        _harusGagal(abi.encodeCall(reader.perpPrice, (1)), abi.encodeWithSelector(CoreReader.NoPrice.selector, 1), "oracle menjawab 0: perpPrice harus revert dengan NoPrice(1)");
    }

    function test_harga_spot_nol_ditolak() external {
        _spot(107, 150, 0, 2);
        _harusGagal(abi.encodeCall(reader.spotPrice, (107)), abi.encodeWithSelector(CoreReader.NoPrice.selector, 107), "spotPx menjawab 0: spotPrice harus revert dengan NoPrice(107)");
    }

    // Aturan 1

    function test_precompile_gagal() external {
        // Hanya oracle yang gagal, supaya urutan pembacaan bebas.
        _perp(99999, "X", 1, 0);
        vm.mockCallRevert(ORACLE_PX, abi.encode(uint32(99999)), "");
        _harusGagal(abi.encodeCall(reader.perpPrice, (99999)), abi.encodeWithSelector(CoreReader.ReadFailed.selector, ORACLE_PX, 99999), "oracle menolak perp 99999: harus revert dengan ReadFailed(0x807, 99999)");
    }

    function test_precompile_kedua_gagal() external {
        _perp(2, "ATOM", 20000, 2);
        vm.mockCallRevert(PERP_ASSET_INFO, abi.encode(uint32(2)), "");
        _harusGagal(abi.encodeCall(reader.perpPrice, (2)), abi.encodeWithSelector(CoreReader.ReadFailed.selector, PERP_ASSET_INFO, 2), "perpAssetInfo gagal: harus revert dengan ReadFailed(0x80a, 2)");
    }

    function test_jawaban_kosong() external {
        _perp(3, "X", 1, 0);
        vm.mockCall(ORACLE_PX, abi.encode(uint32(3)), "");
        _harusGagal(abi.encodeCall(reader.perpPrice, (3)), abi.encodeWithSelector(CoreReader.EmptyAnswer.selector, ORACLE_PX, 3), "panggilan berhasil tetapi jawabannya 0 byte: harus revert dengan EmptyAnswer(0x807, 3)");
    }

    // Alat bantu

    function _perp(uint32 perp, string memory nama, uint64 mentah, uint8 szDecimals) internal {
        vm.mockCall(ORACLE_PX, abi.encode(perp), abi.encode(mentah));
        vm.mockCall(PERP_ASSET_INFO, abi.encode(perp), abi.encode(PerpAssetInfo(nama, 50, szDecimals, 10, false)));
    }

    /// Nomor pasangan spot dan nomor token sengaja berbeda. Token dan perp bernomor sama diisi aset lain.
    function _spot(uint32 spot, uint32 token, uint64 mentah, uint8 szDecimals) internal {
        _token(spot, szDecimals + 1);
        _token(0, 8);
        _token(token, szDecimals);
        _perp(spot, "LAIN", 1, szDecimals + 1);
        vm.mockCall(SPOT_PX, abi.encode(spot), abi.encode(mentah));
        vm.mockCall(SPOT_INFO, abi.encode(spot), abi.encode(SpotInfo("@", [uint64(token), 0])));
    }

    function _token(uint32 token, uint8 szDecimals) internal {
        vm.mockCall(TOKEN_INFO, abi.encode(token), abi.encode(TokenInfo("T", new uint64[](1), 0, address(0), address(0), szDecimals, 8, 0)));
    }

    function _cekPerp(uint32 perp, uint256 harus, string memory apa) internal view {
        try reader.perpPrice(perp) returns (uint256 p) {
            _sama(p, harus, apa);
        } catch (bytes memory e) {
            revert(string.concat(apa, " harus berhasil, ", _sebab(e)));
        }
    }

    function _cekSpot(uint32 spot, uint256 harus, string memory apa) internal view {
        try reader.spotPrice(spot) returns (uint256 p) {
            _sama(p, harus, apa);
        } catch (bytes memory e) {
            revert(string.concat(apa, " harus berhasil, ", _sebab(e), ". Urutannya 0x808, 0x80b, lalu 0x80c"));
        }
    }

    function _harusGagal(bytes memory data, bytes memory harus, string memory pesan) internal view {
        (bool ok, bytes memory jawaban) = address(reader).staticcall(data);
        require(!ok && keccak256(jawaban) == keccak256(harus), pesan);
    }

    /// Menerjemahkan error dari kontrak pelajar, supaya pesannya menunjuk ke tempat yang benar.
    function _sebab(bytes memory e) internal pure returns (string memory) {
        bytes4 s = bytes4(e);
        if (e.length == 68 && (s == CoreReader.ReadFailed.selector || s == CoreReader.EmptyAnswer.selector)) {
            address precompile;
            uint256 id;
            assembly {
                precompile := mload(add(e, 36))
                id := mload(add(e, 68))
            }
            string memory nama = s == CoreReader.ReadFailed.selector ? "ReadFailed" : "EmptyAnswer";
            return string.concat("kontrakmu revert dengan ", nama, "(", _hex(precompile), ", ", _teks(id), "). Periksa alamat, nomor aset, input 32 byte, dan batas gas");
        }
        if (s == CoreReader.NoPrice.selector) return "kontrakmu revert dengan NoPrice, padahal harga mentahnya tidak nol";
        if (e.length == 0) return "kontrakmu revert tanpa sebab. Biasanya abi.decode menerima jawaban kosong atau tipe yang salah, atau ada require yang menolak";
        return "kontrakmu revert dengan error lain";
    }

    function _hex(address a) internal pure returns (string memory s) {
        for (uint256 n = uint160(a); n != 0; n /= 16) s = string.concat(string(abi.encodePacked(bytes("0123456789abcdef")[n % 16])), s);
        return string.concat("0x", s);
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
