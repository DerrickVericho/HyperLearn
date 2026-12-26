// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {NewPoints, IOldPoints} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// Poin anggota ke-id adalah (id + 1) * 10. Bertanya di luar daftar gagal.
contract OldPointsUji is IOldPoints {
    uint256 immutable banyak;

    constructor(uint256 banyak_) {
        banyak = banyak_;
    }

    function points(uint256 id) external view returns (uint256) {
        require(id < banyak, "id di luar daftar");
        return (id + 1) * 10;
    }
}

contract LabTes {
    using Strings for uint256;

    function buat(uint256 banyak) internal returns (NewPoints) {
        return new NewPoints(new OldPointsUji(banyak), banyak);
    }

    function pindah(NewPoints baru, uint256 maks, string memory pesan) internal returns (uint256 moved) {
        try baru.migrate(maks) returns (uint256 m) {
            return m;
        } catch Error(string memory sebab) {
            revert(string.concat(pesan, " Panggilannya gagal: ", sebab, "."));
        } catch Panic(uint256 kode) {
            revert(string.concat(pesan, " Panggilannya gagal dengan Panic ", kode == 0x11 ? "0x11: ada angka yang meluap." : "."));
        } catch {
            revert(string.concat(pesan, " Panggilannya gagal."));
        }
    }

    /// Memeriksa bahwa anggota 0 sampai batas - 1 sudah pindah, dan sisanya belum.
    function periksa(NewPoints baru, uint256 batas, uint256 banyak) internal view {
        require(
            baru.next() == batas,
            string.concat("next seharusnya ", batas.toString(), ", hasilmu ", baru.next().toString(), ". next adalah id pertama yang belum dipindah.")
        );
        uint256 jumlah;
        for (uint256 id = 0; id < banyak; id++) {
            uint256 dapat = baru.points(id);
            if (id < batas) {
                require(dapat == (id + 1) * 10, string.concat("Poin anggota ", id.toString(), " salah atau terlewat: ", dapat.toString(), "."));
                jumlah += dapat;
            } else {
                require(dapat == 0, string.concat("Anggota ", id.toString(), " sudah terisi, padahal belum gilirannya."));
            }
        }
        require(
            baru.totalPoints() == jumlah,
            string.concat("totalPoints seharusnya ", jumlah.toString(), ", hasilmu ", baru.totalPoints().toString(), ". Mungkin ada yang dihitung dua kali atau terlewat.")
        );
    }

    /// Menahan tes lanjutan sampai aturan 1 beres.
    modifier aturan1() {
        NewPoints baru = buat(5);
        try baru.migrate(2) returns (uint256 a) {
            try baru.migrate(2) returns (uint256 b) {
                require(a == 2 && b == 2 && baru.next() == 4 && baru.points(3) == 40, "Selesaikan aturan 1 dulu.");
            } catch {
                revert("Selesaikan aturan 1 dulu.");
            }
        } catch {
            revert("Selesaikan aturan 1 dulu.");
        }
        _;
    }

    // Aturan 1: pindah paling banyak maxItems, lanjut dari next

    function test_1a_kelompok_pertama() public {
        NewPoints baru = buat(5);
        uint256 m = pindah(baru, 2, "migrate(2) pada daftar 5 anggota.");
        require(m == 2, string.concat("migrate(2) seharusnya mengembalikan 2, hasilmu ", m.toString(), "."));
        periksa(baru, 2, 5);
    }

    function test_1b_lanjut_dari_yang_terakhir() public {
        NewPoints baru = buat(5);
        pindah(baru, 2, "migrate(2) yang pertama.");
        pindah(baru, 1, "migrate(1) sesudah migrate(2).");
        periksa(baru, 3, 5);
        pindah(baru, 1, "migrate(1) yang ketiga.");
        periksa(baru, 4, 5);
    }

    // Aturan 2: berhenti di ujung daftar

    function test_2a_sisa_lebih_sedikit() public aturan1 {
        NewPoints baru = buat(5);
        pindah(baru, 3, "migrate(3) pada daftar 5 anggota.");
        uint256 m = pindah(baru, 3, "Tersisa 2 anggota, lalu migrate(3).");
        require(m == 2, string.concat("Tersisa 2 anggota, jadi migrate(3) mengembalikan 2. Hasilmu ", m.toString(), "."));
        periksa(baru, 5, 5);
    }

    function test_2b_maxItems_sebesar_apa_pun() public aturan1 {
        NewPoints baru = buat(5);
        pindah(baru, 2, "migrate(2).");
        pindah(baru, type(uint256).max, "migrate(type(uint256).max) sesudah 2 anggota pindah.");
        periksa(baru, 5, 5);
    }

    function test_2c_sudah_selesai() public aturan1 {
        NewPoints baru = buat(3);
        pindah(baru, 3, "migrate(3) pada daftar 3 anggota.");
        try baru.migrate(1) {
            revert("Semua anggota sudah pindah. Panggilan berikutnya harus gagal dengan AlreadyDone, supaya skrip tahu kapan berhenti.");
        } catch (bytes memory galat) {
            require(
                keccak256(galat) == keccak256(abi.encodeWithSelector(NewPoints.AlreadyDone.selector)),
                "Sesudah semua pindah, panggilan berikutnya harus gagal dengan AlreadyDone."
            );
        }
        periksa(baru, 3, 3);
    }

    // Aturan 3: berhenti sebelum gas habis, dan simpan kemajuannya

    /// Satu panggilan dengan gas terbatas. Harus berhasil, maju, dan catatannya cocok.
    function denganGas(NewPoints baru, uint256 gasnya) internal {
        uint256 awal = baru.next();
        try baru.migrate{gas: gasnya}(type(uint256).max) returns (uint256 m) {
            uint256 kini = baru.next();
            require(kini == awal + m, "Nilai yang dikembalikan harus sama dengan kemajuan next.");
            require(m > 0, string.concat("Dengan ", gasnya.toString(), " gas, tidak ada anggota yang pindah."));
            require(baru.points(kini - 1) == kini * 10 && baru.points(kini) == 0, "next tidak cocok dengan anggota yang benar-benar pindah.");
            require(baru.totalPoints() == 5 * kini * (kini + 1), "totalPoints tidak cocok dengan anggota yang benar-benar pindah.");
        } catch (bytes memory galat) {
            require(
                keccak256(galat) != keccak256(abi.encodeWithSelector(NewPoints.NotEnoughGas.selector)),
                string.concat("NotEnoughGas dengan ", gasnya.toString(), " gas, padahal itu cukup untuk beberapa anggota. Sisa gas yang kamu tahan terlalu besar.")
            );
            revert(
                string.concat(
                    "Panggilan dengan ",
                    gasnya.toString(),
                    " gas gagal, dan semua kemajuannya hilang. Berhentilah selagi gas masih cukup untuk satu anggota lagi dan untuk menyimpan catatan."
                )
            );
        }
    }

    function test_3a_berhenti_sebelum_gas_habis() public aturan1 {
        denganGas(buat(200), 700_000);
    }

    function test_3b_di_berbagai_batas_gas() public aturan1 {
        // Naik 5000 setiap kali, supaya sisa gas di akhir loop berbeda-beda.
        NewPoints baru = buat(200);
        for (uint256 g = 300_000; g < 320_000; g += 5_000) denganGas(baru, g);
    }

    function test_3c_selesai_dalam_beberapa_panggilan() public aturan1 {
        NewPoints baru = buat(40);
        uint256 kali;
        while (baru.next() < 40) {
            require(kali < 6, "Sesudah 6 panggilan dengan 500000 gas, 40 anggota belum selesai juga.");
            try baru.migrate{gas: 500_000}(type(uint256).max) {}
            catch {
                revert("Panggilan lanjutan dengan 500000 gas gagal sebelum semua anggota pindah.");
            }
            kali++;
        }
        require(kali > 1, "500000 gas tidak cukup untuk 40 anggota sekaligus.");
        periksa(baru, 40, 40);
    }

    /// Menjalankan migrate, lalu selalu revert supaya keadaannya kembali. Jadi setiap percobaan mulai dari awal.
    function cobaLaluBatal(NewPoints baru, uint256 gasnya) external {
        try baru.migrate{gas: gasnya}(type(uint256).max) returns (uint256 m) {
            require(
                m > 0,
                string.concat("Dengan ", gasnya.toString(), " gas tidak ada anggota yang pindah, tapi panggilannya berhasil. Skrip yang mengulang sampai selesai tidak akan pernah berhenti. Gagalkan dengan NotEnoughGas.")
            );
        } catch (bytes memory galat) {
            require(
                keccak256(galat) == keccak256(abi.encodeWithSelector(NewPoints.NotEnoughGas.selector)),
                string.concat("Dengan ", gasnya.toString(), " gas panggilannya kehabisan gas. Kalau gas cukup untuk beberapa anggota, berhentilah lebih awal. Kalau untuk satu pun tidak cukup, gagalkan dengan NotEnoughGas.")
            );
        }
        revert("SELESAI");
    }

    function test_3d_gas_terlalu_sedikit() public aturan1 {
        NewPoints baru = buat(200);
        for (uint256 g = 40_000; g <= 130_000; g += 3_000) {
            try this.cobaLaluBatal(baru, g) {}
            catch Error(string memory sebab) {
                require(keccak256(bytes(sebab)) == keccak256("SELESAI"), sebab);
            }
        }
    }
}
