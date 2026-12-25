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

    function testNamaTersimpan() public view {
        string memory nama = jar.nama();
        require(
            keccak256(bytes(nama)) == keccak256("Celengan Lebaran"),
            string.concat("nama() seharusnya 'Celengan Lebaran', ternyata '", nama, "'")
        );
    }

    function testPemilikAdalahPendeploy() public view {
        address pemilik = jar.pemilik();
        require(pemilik != address(0), "pemilik() seharusnya alamat pen-deploy, ternyata masih kosong (alamat nol)");
        require(pemilik == address(this), "pemilik() seharusnya alamat yang men-deploy HypeJar, ternyata alamat lain");
    }

    function testPenabungBaruBersaldoNol() public view {
        cekHype("saldo Ani sebelum pernah menyetor", jar.saldoDari(address(ani)), 0);
    }

    function testSetoranKeduaMenambah() public {
        ani.setor(2 ether);
        ani.setor(3 ether);
        cekHype("saldo Ani setelah menyetor 2 lalu 3 HYPE", jar.saldoDari(address(ani)), 5 ether);
    }

    function testSaldoTerpisahPerPenabung() public {
        ani.setor(2 ether);
        budi.setor(7 ether);
        cekHype("Ani menyetor 2 dan Budi 7 HYPE, saldo Ani", jar.saldoDari(address(ani)), 2 ether);
        cekHype("Ani menyetor 2 dan Budi 7 HYPE, saldo Budi", jar.saldoDari(address(budi)), 7 ether);
        cekHype("saldo alamat yang tidak pernah menyetor", jar.saldoDari(address(this)), 0);
    }

    function testTotalMenjumlahSemua() public {
        ani.setor(2 ether);
        budi.setor(7 ether);
        cekHype("Ani menyetor 2 dan Budi 7 HYPE, totalSimpanan", jar.totalSimpanan(), 9 ether);
    }

    // Pembantu: menyusun pesan "seharusnya X, ternyata Y".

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
