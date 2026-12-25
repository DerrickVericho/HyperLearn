// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {HypeJar} from "./Lab.sol";

/// Pengguna lain: di dalam HypeJar, msg.sender adalah alamat kontrak ini.
contract Penabung {
    HypeJar private _jar;

    constructor(HypeJar jar) {
        _jar = jar;
    }

    function setor(uint256 jumlah) external {
        _jar.setor(jumlah);
    }

    function tarik(uint256 jumlah) external {
        _jar.tarik(jumlah);
    }

    function aturJeda(bool dijeda) external {
        _jar.aturJeda(dijeda);
    }
}

contract HypeJarTest {
    HypeJar jar;
    Penabung ani;
    Penabung budi;

    function setUp() public {
        jar = new HypeJar("Celengan Lebaran");
        ani = new Penabung(jar);
        budi = new Penabung(jar);
        ani.setor(5 ether);
        budi.setor(7 ether);
    }

    function testTarikMengurangiSaldoDanTotal() public {
        harusBisaTarik(ani, 2 ether, "Ani menarik 2 dari saldo 5 HYPE");
        cekHype("Ani menarik 2 dari 5 HYPE, saldo Ani", jar.saldoDari(address(ani)), 3 ether);
        cekHype("Ani menarik 2 HYPE, saldo Budi", jar.saldoDari(address(budi)), 7 ether);
        cekHype("Ani menarik 2 HYPE, totalSimpanan", jar.totalSimpanan(), 10 ether);
    }

    function testTarikSeluruhSaldo() public {
        harusBisaTarik(ani, 5 ether, "Ani menarik tepat seluruh saldonya, 5 HYPE");
        cekHype("saldo Ani setelah menarik semuanya", jar.saldoDari(address(ani)), 0);
    }

    function testTarikMelebihiSaldoDitolak() public {
        try ani.tarik(8 ether) {
            revert("Ani menarik 8 dari saldo 5 HYPE: seharusnya revert, ternyata transaksinya berhasil");
        } catch (bytes memory data) {
            cekError(
                "Ani menarik 8 dari saldo 5 HYPE",
                data,
                abi.encodeWithSignature("SaldoKurang(uint256,uint256)", 5 ether, 8 ether),
                "SaldoKurang(5 HYPE, 8 HYPE)"
            );
        }
        cekHype("saldo Ani setelah penarikan yang ditolak", jar.saldoDari(address(ani)), 5 ether);
        cekHype("totalSimpanan setelah penarikan yang ditolak", jar.totalSimpanan(), 12 ether);
    }

    function testJumlahNolDitolak() public {
        bytes memory jumlahNol = abi.encodeWithSignature("JumlahNol()");
        try ani.setor(0) {
            revert("setor(0): seharusnya revert, ternyata transaksinya berhasil");
        } catch (bytes memory data) {
            cekError("setor(0)", data, jumlahNol, "JumlahNol()");
        }
        try ani.tarik(0) {
            revert("tarik(0): seharusnya revert, ternyata transaksinya berhasil");
        } catch (bytes memory data) {
            cekError("tarik(0)", data, jumlahNol, "JumlahNol()");
        }
    }

    function testHanyaPemilikBisaMenjeda() public {
        try budi.aturJeda(true) {
            revert("Budi bukan pemilik, jadi aturJeda seharusnya revert, ternyata transaksinya berhasil");
        } catch (bytes memory data) {
            cekError(
                "Budi memanggil aturJeda",
                data,
                abi.encodeWithSignature("BukanPemilik(address)", address(budi)),
                "BukanPemilik(alamat Budi)"
            );
        }
        require(!jar.dijeda(), "dijeda seharusnya tetap false setelah Budi ditolak, ternyata berubah menjadi true");
    }

    function testJedaMenahanSetoranSaja() public {
        try jar.aturJeda(true) {}
        catch (bytes memory data) {
            revert(string.concat("pemilik seharusnya bisa menjeda, ternyata ditolak dengan ", namaError(data)));
        }
        require(jar.dijeda(), "dijeda seharusnya true setelah pemilik memanggil aturJeda(true), ternyata false");

        try ani.setor(1 ether) {
            revert("setor saat dijeda: seharusnya revert, ternyata transaksinya berhasil");
        } catch (bytes memory data) {
            cekError("setor saat dijeda", data, abi.encodeWithSignature("SedangDijeda()"), "SedangDijeda()");
        }
        harusBisaTarik(ani, 1 ether, "Ani menarik 1 HYPE saat setoran dijeda");

        jar.aturJeda(false);
        ani.setor(1 ether);
        cekHype("saldo Ani setelah tarik 1, jeda dibuka, lalu setor 1", jar.saldoDari(address(ani)), 5 ether);
    }

    function testAngkaMeluapDitolak() public {
        try ani.setor(type(uint256).max) {
            revert("setoran yang membuat saldo melewati batas uint256 seharusnya revert, ternyata berhasil");
        } catch {}
        cekHype("saldo Ani setelah setoran yang meluap", jar.saldoDari(address(ani)), 5 ether);
    }

    // Pembantu: menyusun pesan "seharusnya X, ternyata Y".

    function harusBisaTarik(Penabung penabung, uint256 jumlah, string memory apa) private {
        try penabung.tarik(jumlah) {}
        catch (bytes memory data) {
            revert(string.concat(apa, ": seharusnya berhasil, ternyata ditolak dengan ", namaError(data)));
        }
    }

    function cekError(string memory apa, bytes memory hasil, bytes memory harapan, string memory namaHarapan)
        private
        pure
    {
        if (keccak256(hasil) == keccak256(harapan)) return;
        // Nama error sudah benar, jadi yang berbeda adalah argumennya.
        string memory ternyata = bytes4(hasil) == bytes4(harapan) ? "error itu berisi argumen yang berbeda" : namaError(hasil);
        revert(string.concat(apa, ": seharusnya revert dengan ", namaHarapan, ", ternyata ", ternyata));
    }

    function namaError(bytes memory data) private pure returns (string memory) {
        if (data.length == 0) return "revert tanpa pesan";
        bytes4 selector = bytes4(data);
        if (selector == bytes4(keccak256("BukanPemilik(address)"))) return "BukanPemilik";
        if (selector == bytes4(keccak256("SedangDijeda()"))) return "SedangDijeda";
        if (selector == bytes4(keccak256("JumlahNol()"))) return "JumlahNol";
        if (selector == bytes4(keccak256("SaldoKurang(uint256,uint256)"))) return "SaldoKurang";
        if (selector == bytes4(keccak256("Panic(uint256)"))) return "Panic, error bawaan Solidity";
        if (selector == bytes4(keccak256("Error(string)"))) return "pesan teks, bukan custom error";
        return "error lain yang tidak dikenal tes";
    }

    function cekHype(string memory apa, uint256 hasil, uint256 harapan) private pure {
        require(hasil == harapan, string.concat(apa, ": seharusnya ", hype(harapan), ", ternyata ", hype(hasil)));
    }

    function hype(uint256 jumlah) private pure returns (string memory) {
        if (jumlah % 1 ether == 0) return string.concat(angka(jumlah / 1 ether), " HYPE");
        return string.concat(angka(jumlah), " wei");
    }

    function angka(uint256 n) private pure returns (string memory) {
        if (n < 10) return string(abi.encodePacked(uint8(48 + n)));
        return string.concat(angka(n / 10), angka(n % 10));
    }
}
