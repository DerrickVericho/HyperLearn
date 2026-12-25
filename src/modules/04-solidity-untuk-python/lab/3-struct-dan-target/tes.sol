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

    function aturTarget(uint256 target) external {
        _jar.aturTarget(target);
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
    }

    function testTargetTersimpanPerPenabung() public {
        ani.aturTarget(3 ether);
        cekHype("Ani mengatur target 3 HYPE, targetDari(Ani)", jar.targetDari(address(ani)), 3 ether);
        cekHype("hanya Ani yang mengatur target, targetDari(Budi)", jar.targetDari(address(budi)), 0);
    }

    function testAturTargetTidakMengubahSaldo() public {
        ani.setor(1 ether);
        ani.aturTarget(3 ether);
        cekHype("Ani menyetor 1 HYPE lalu mengatur target, saldo Ani", jar.saldoDari(address(ani)), 1 ether);
    }

    function testProgresDalamBps() public {
        ani.aturTarget(3 ether);
        ani.setor(1 ether);
        cekAngka("progres 1 dari target 3 HYPE dalam bps", jar.progresBps(address(ani)), 3333);
        ani.setor(5 ether);
        cekAngka("progres 6 dari target 3 HYPE dalam bps", jar.progresBps(address(ani)), 20_000);
    }

    function testTanpaTargetProgresNol() public {
        ani.setor(1 ether);
        try jar.progresBps(address(ani)) returns (uint256 bps) {
            cekAngka("progres tanpa target dalam bps", bps, 0);
        } catch {
            revert("progres tanpa target dalam bps: seharusnya 0, ternyata fungsinya revert");
        }
    }

    function testDaftarBerisiSetiapPenabungSekali() public {
        ani.setor(1 ether);
        budi.setor(1 ether);
        ani.setor(1 ether);
        cekAngka("setoran dari Ani, Budi, lalu Ani lagi, jumlahPenabung", jar.jumlahPenabung(), 2);
        require(jar.daftarPenabung(0) == address(ani), "daftarPenabung(0) seharusnya Ani, ternyata alamat lain");
        require(jar.daftarPenabung(1) == address(budi), "daftarPenabung(1) seharusnya Budi, ternyata alamat lain");
    }

    function testKembaliSetelahKosongTidakGanda() public {
        ani.setor(1 ether);
        ani.tarik(1 ether);
        ani.setor(1 ether);
        cekAngka("Ani menyetor, menarik semua, lalu menyetor lagi, jumlahPenabung", jar.jumlahPenabung(), 1);
    }

    function testAturTargetTidakMendaftarkan() public {
        ani.aturTarget(3 ether);
        cekAngka("Ani baru mengatur target, jumlahPenabung", jar.jumlahPenabung(), 0);
        ani.setor(1 ether);
        cekAngka("Ani mengatur target lalu menyetor, jumlahPenabung", jar.jumlahPenabung(), 1);
    }

    function testAturanLamaTetapBerlaku() public {
        ani.setor(5 ether);
        ani.tarik(2 ether);
        cekHype("setor 5 lalu tarik 2 HYPE, saldo Ani", jar.saldoDari(address(ani)), 3 ether);
        cekHype("setor 5 lalu tarik 2 HYPE, totalSimpanan", jar.totalSimpanan(), 3 ether);
        try ani.tarik(4 ether) {
            revert("Ani menarik 4 dari saldo 3 HYPE: seharusnya revert, ternyata transaksinya berhasil");
        } catch {}
        try ani.setor(0) {
            revert("setor(0): seharusnya revert, ternyata transaksinya berhasil");
        } catch {}
        jar.aturJeda(true);
        try ani.setor(1 ether) {
            revert("setor saat dijeda: seharusnya revert, ternyata transaksinya berhasil");
        } catch {}
    }

    // Pembantu: menyusun pesan "seharusnya X, ternyata Y".

    function cekHype(string memory apa, uint256 hasil, uint256 harapan) private pure {
        require(hasil == harapan, string.concat(apa, ": seharusnya ", hype(harapan), ", ternyata ", hype(hasil)));
    }

    function cekAngka(string memory apa, uint256 hasil, uint256 harapan) private pure {
        require(hasil == harapan, string.concat(apa, ": seharusnya ", angka(harapan), ", ternyata ", angka(hasil)));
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
