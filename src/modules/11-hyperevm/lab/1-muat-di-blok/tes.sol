// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {DeployPlanner} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract LabTes {
    using Strings for uint256;

    DeployPlanner planner;

    function setUp() public {
        planner = new DeployPlanner();
    }

    function sama(uint256 dapat, uint256 harap, string memory pesan) internal pure {
        require(dapat == harap, string.concat(pesan, " Seharusnya ", harap.toString(), ", hasilmu ", dapat.toString(), "."));
    }

    function hitung(bytes memory initcode, uint256 runtimeSize, uint256 constructorGas) internal view returns (uint256) {
        try planner.deployGas(initcode, runtimeSize, constructorGas) returns (uint256 g) {
            return g;
        } catch {
            revert(string.concat("deployGas gagal untuk runtime ", runtimeSize.toString(), " byte. Ukuran sampai tepat 24576 byte masih boleh."));
        }
    }

    function isi(uint256 panjang) internal pure returns (bytes memory b) {
        b = new bytes(panjang);
        for (uint256 i = 0; i < panjang; i++) b[i] = 0x01;
    }

    // Aturan 1

    function test_1a_biaya_tetap() public view {
        uint256 g = hitung("", 0, 0);
        require(g != 32_000, "Kurang 21000, yaitu biaya dasar setiap transaksi.");
        require(g != 21_000, "Kurang 32000, yaitu biaya membuat kontrak.");
        sama(g, 53_000, "Tanpa kode sama sekali, yang tersisa hanya biaya dasar transaksi dan biaya membuat kontrak.");
    }

    function test_1b_calldata_per_byte() public view {
        // 32 byte: 20 bukan nol, 12 nol. 20 x 16 + 12 x 4 = 368, ditambah 2 untuk satu kata.
        bytes memory data = abi.encodePacked(isi(20), new bytes(12));
        uint256 g = hitung(data, 0, 0) - hitung("", 0, 0);
        require(g != 514, "Byte bernilai nol hanya 4 gas, bukan 16.");
        require(g != 274, "Terbalik: byte nol 4 gas, byte lain 16 gas.");
        require(g != 368, "Biaya byte sudah benar, tapi 2 gas per kata initcode belum dihitung.");
        sama(g, 370, "Biaya initcode 20 byte bukan nol dan 12 byte nol.");
    }

    function test_1c_kata_dibulatkan_ke_atas() public view {
        uint256 g = hitung(isi(33), 0, 0) - hitung("", 0, 0);
        require(g != 530, "33 byte dihitung 2 kata, bukan 1. Bulatkan ke atas.");
        sama(g, 532, "Biaya initcode 33 byte bukan nol.");
    }

    function test_1d_kode_yang_disimpan() public view {
        // initcode sengaja lebih panjang dari runtime
        uint256 g = hitung(isi(64), 10, 0) - hitung(isi(64), 0, 0);
        require(g != 0, "runtimeSize belum menambah biaya. Setiap byte runtime yang disimpan 200 gas. Panjang initcode tidak dihitung di sini, karena initcode tidak ikut disimpan.");
        sama(g, 2_000, "Biaya menyimpan 10 byte runtime.");
    }

    function test_1e_constructor() public view {
        sama(hitung("", 0, 22_100) - hitung("", 0, 0), 22_100, "Gas constructor belum ditambahkan apa adanya.");
    }

    function test_1f_batas_ukuran_kode() public view {
        hitung("", 24_576, 0);
        hitung(isi(100), 24_576, 0); // batas ini hanya untuk runtime, bukan runtime ditambah initcode
        try planner.deployGas("", 24_577, 0) {
            revert("Runtime 24577 byte harus ditolak dengan CodeTooLarge, di blok jenis apa pun.");
        } catch (bytes memory galat) {
            require(
                keccak256(galat) == keccak256(abi.encodeWithSelector(DeployPlanner.CodeTooLarge.selector, uint256(24_577))),
                "Runtime 24577 byte harus gagal dengan CodeTooLarge(24577)."
            );
        }
    }

    function test_1g_contoh_utuh() public view {
        // 53000 + 320 x 16 + 10 kata x 2 + 300 x 200 + 25000
        uint256 g = hitung(isi(320), 300, 25_000);
        sama(g, 53_000 + 320 * 16 + 20 + 60_000 + 25_000, "Contoh utuh: initcode 320 byte, runtime 300 byte, constructor 25000 gas.");
    }

    // Aturan 2

    function jenis(uint256 gasLimit) internal view returns (DeployPlanner.BlockKind) {
        try planner.blockFor(gasLimit) returns (DeployPlanner.BlockKind k) {
            return k;
        } catch {
            revert(string.concat("blockFor(", gasLimit.toString(), ") gagal, padahal masih muat di salah satu blok."));
        }
    }

    function test_2a_blok_kecil() public view {
        require(jenis(3_000_001) == DeployPlanner.BlockKind.Big, "blockFor belum membedakan ukuran: 3000001 gas harus masuk blok besar.");
        require(jenis(21_000) == DeployPlanner.BlockKind.Small, "Transaksi 21000 gas muat di blok kecil.");
        require(jenis(3_000_000) == DeployPlanner.BlockKind.Small, "Tepat 3000000 gas masih muat di blok kecil.");
    }

    function test_2b_blok_besar() public view {
        require(jenis(3_000_001) == DeployPlanner.BlockKind.Big, "3000001 gas tidak muat di blok kecil.");
        require(jenis(30_000_000) == DeployPlanner.BlockKind.Big, "Tepat 30000000 gas masih muat di blok besar.");
    }

    function test_2c_tidak_muat() public view {
        try planner.blockFor(30_000_001) {
            revert("30000001 gas tidak muat di blok mana pun. Harus gagal dengan DoesNotFit.");
        } catch (bytes memory galat) {
            require(
                keccak256(galat) == keccak256(abi.encodeWithSelector(DeployPlanner.DoesNotFit.selector, uint256(30_000_001))),
                "30000001 gas harus gagal dengan DoesNotFit(30000001)."
            );
        }
    }

    // Aturan 3

    function banyak(uint256 items, uint256 per, uint256 tetap) internal view returns (uint256) {
        try planner.smallTxsNeeded(items, per, tetap) returns (uint256 n) {
            return n;
        } catch {
            revert(string.concat("smallTxsNeeded(", items.toString(), ", ", per.toString(), ", ", tetap.toString(), ") gagal, padahal satu item muat di blok kecil."));
        }
    }

    function test_3a_biaya_tetap_di_setiap_transaksi() public view {
        require(banyak(1, 24_500, 60_000) == 1, "Satu item butuh satu transaksi, bukan nol. Bulatkan jumlah transaksi ke atas.");
        // (3000000 - 60000) / 24500 = 120 per transaksi. 3000000 / 24500 = 122.
        uint256 n = banyak(121, 24_500, 60_000);
        require(n != 1, "121 item tidak muat dalam satu transaksi: 60000 + 121 x 24500 = 3024500. Kurangi dulu biaya tetapnya.");
        sama(n, 2, "121 item, 24500 gas per item, biaya tetap 60000.");
        n = banyak(1_200, 24_500, 60_000);
        sama(n, 10, "1200 item, 24500 gas per item, biaya tetap 60000. Biaya tetap dibayar lagi di setiap transaksi, dan satu item tidak bisa dibelah dua.");
    }

    function test_3b_sisa_butuh_transaksi_sendiri() public view {
        sama(banyak(241, 24_500, 60_000), 3, "120 item per transaksi. Item ke-241 butuh transaksi ketiga.");
        sama(banyak(4, 1_900_000, 60_000), 4, "4 item, 1900000 gas per item, biaya tetap 60000. Satu item tidak bisa dibelah ke dua transaksi, jadi setiap transaksi hanya memuat satu.");
    }

    function test_3c_pas_tidak_perlu_tambahan() public view {
        sama(banyak(240, 24_500, 60_000), 2, "240 item pas mengisi dua transaksi.");
        sama(banyak(0, 24_500, 60_000), 0, "Tanpa item, tidak perlu transaksi.");
    }

    function test_3d_satu_item_tidak_muat() public view {
        sama(banyak(3, 2_940_000, 60_000), 3, "Satu item yang tepat memenuhi blok kecil masih muat.");
        try planner.smallTxsNeeded(3, 2_940_001, 60_000) {
            revert("Satu item saja sudah 3000001 gas. Memecah tidak menolong, jadi harus gagal dengan DoesNotFit.");
        } catch (bytes memory galat) {
            require(
                keccak256(galat) == keccak256(abi.encodeWithSelector(DeployPlanner.DoesNotFit.selector, uint256(3_000_001))),
                "Harus gagal dengan DoesNotFit(3000001), yaitu biaya tetap ditambah satu item."
            );
        }
    }
}
