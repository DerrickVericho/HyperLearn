// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {BukuTabungan} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// Penabung. Mengembalikan gas yang dipakai panggilannya.
contract Dompet {
    function buka(BukuTabungan buku, uint256 saldoAwal, uint32 lama) external returns (uint256 gas) {
        gas = gasleft();
        buku.buka(saldoAwal, lama);
        gas -= gasleft();
    }
}

contract BukuTabunganTest {
    using Strings for uint256;

    uint256 constant MAKS = type(uint128).max;

    BukuTabungan buku;
    Dompet[] dompet;

    function setUp() public {
        buku = new BukuTabungan();
        for (uint256 i = 0; i < 6; i++) dompet.push(new Dompet());
        for (uint256 i = 0; i < 5; i++) dompet[i].buka(buku, 100 + i, 7 days);
    }

    // Perilaku. Kode awal lulus semuanya, dan harus tetap lulus.

    function testBukaMencatatAkun() public {
        dompet[5].buka(buku, 40, 1 days);
        _cekAkun(5, 40, block.timestamp + 1 days, true);
        _cekAkun(0, 100, block.timestamp + 7 days, true);
        _sama("totalSimpanan", buku.totalSimpanan(), 510 + 40);
    }

    function testBukaDuaKaliDitolak() public {
        _ditolak("membuka akun dua kali", address(dompet[0]), abi.encodeCall(Dompet.buka, (buku, 5, 0)), abi.encodeWithSelector(BukuTabungan.SudahAktif.selector));
        _cekAkun(0, 100, block.timestamp + 7 days, true);
    }

    function testBagikanMenambahSemua() public {
        buku.bagikan(_penerima(3), 10);
        _cekAkun(0, 110, block.timestamp + 7 days, true);
        _cekAkun(2, 112, block.timestamp + 7 days, true);
        _cekAkun(3, 103, block.timestamp + 7 days, true);
        _sama("totalSimpanan", buku.totalSimpanan(), 510 + 30);
    }

    function testAlamatGandaDapatDuaKali() public {
        address[] memory p = new address[](2);
        p[0] = p[1] = address(dompet[0]);
        buku.bagikan(p, 10);
        _cekAkun(0, 120, block.timestamp + 7 days, true);
        _sama("totalSimpanan", buku.totalSimpanan(), 510 + 20);
    }

    function testBagikanKeYangBelumAktifDitolak() public {
        address[] memory p = _penerima(6);
        _ditolak("membagikan ke akun yang belum dibuka", address(buku), abi.encodeCall(buku.bagikan, (p, 10)), abi.encodeWithSelector(BukuTabungan.BelumAktif.selector, p[5]));
        _cekAkun(0, 100, block.timestamp + 7 days, true);
    }

    function testBatasOrang() public {
        address[] memory p = new address[](101);
        for (uint256 i = 0; i < 101; i++) p[i] = address(dompet[0]);
        _ditolak("membagikan ke 101 orang", address(buku), abi.encodeCall(buku.bagikan, (p, 1)), abi.encodeWithSelector(BukuTabungan.TerlaluBanyakOrang.selector, 100, 101));
        assembly {
            mstore(p, 100) // 100 orang, tepat di batas
        }
        buku.bagikan(p, 1);
        _cekAkun(0, 200, block.timestamp + 7 days, true);
        _sama("batasOrang", buku.batasOrang(), 100);
    }

    /// Kalau saldo disimpan di tipe yang lebih kecil, angka yang tidak muat harus ditolak, bukan dipotong.
    function testAngkaBesarTidakDipotong() public {
        try dompet[5].buka(buku, MAKS, type(uint32).max) {} catch {
            revert("saldo awal type(uint128).max seharusnya diterima, ternyata ditolak. Apakah tipe saldo cukup besar?");
        }
        _cekAkun(5, MAKS, block.timestamp + type(uint32).max, true);
        _utuhAtauDitolak(address(new Dompet()), abi.encodeCall(Dompet.buka, (buku, MAKS + 1, 0)), MAKS + 1);
        address[] memory p = new address[](1);
        p[0] = address(dompet[5]);
        (bool ok, ) = address(buku).call(abi.encodeCall(buku.bagikan, (p, 1)));
        (uint256 s, , ) = buku.akunDari(p[0]);
        _sama("saldo sesudah bagikan 1 ke saldo terbesar", s, ok ? MAKS + 1 : MAKS);
        // jumlah-nya sendiri tidak muat di uint128.
        p[0] = address(dompet[0]);
        for (uint256 lebih = 0; lebih < 6; lebih += 5) {
            (ok, ) = address(buku).call(abi.encodeCall(buku.bagikan, (p, MAKS + 1 + lebih)));
            (s, , ) = buku.akunDari(p[0]);
            _sama("bagikan dengan jumlah di atas type(uint128).max harus ditolak, bukan dipotong. Saldo", s, ok ? 100 + MAKS + 1 + lebih : 100);
            if (ok) break;
        }
    }

    /// 100 + type(uint256).max meluap. Tanpa pemeriksaan, saldo Ani turun menjadi 99.
    function testPenjumlahanMeluapDitolak() public {
        (bool ok, ) = address(buku).call(abi.encodeCall(buku.bagikan, (_penerima(1), type(uint256).max)));
        (uint256 s, , ) = buku.akunDari(address(dompet[0]));
        require(!ok && s == 100, string.concat("membagikan type(uint256).max seharusnya ditolak, ternyata saldo menjadi ", s.toString()));
    }

    // Gas. Di sini kode awal gagal.

    function testGasBuka() public {
        dompet[5].buka(buku, 40, 1 days); // alamat dan totalSimpanan sudah hangat
        uint256 gas = new Dompet().buka(buku, 40, 1 days);
        _hemat("buka", gas, 30_000, "Berapa slot yang ditulis?");
    }

    function testGasBagikan() public {
        address[] memory p = new address[](50); // lima penabung, masing-masing sepuluh kali
        for (uint256 i = 0; i < 50; i++) p[i] = address(dompet[i % 5]);
        buku.totalSimpanan(); // hangatkan alamat
        uint256 gas = gasleft();
        buku.bagikan(p, 10);
        gas -= gasleft();
        _hemat("bagikan ke 50 alamat", gas, 127_000, "Baris mana di dalam for yang hasilnya sama di setiap putaran?");
    }

    function testGasBatasOrang() public view {
        buku.totalSimpanan(); // hangatkan alamat
        uint256 gas = gasleft();
        buku.batasOrang();
        gas -= gasleft();
        _hemat("batasOrang", gas, 1_500, "Dari mana angka itu dibaca?");
    }

    function _penerima(uint256 n) internal view returns (address[] memory p) {
        p = new address[](n);
        for (uint256 i = 0; i < n; i++) p[i] = address(dompet[i]);
    }

    function _hemat(string memory nama, uint256 gas, uint256 batas, string memory tanya) internal pure {
        require(gas <= batas, string.concat(nama, " memakai ", gas.toString(), " gas, batasnya ", batas.toString(), ". ", tanya));
    }

    function _utuhAtauDitolak(address ke, bytes memory data, uint256 harap) internal {
        (bool ok, ) = ke.call(data);
        (uint256 s, , ) = buku.akunDari(ke);
        _sama("angka yang tidak muat harus ditolak, bukan dipotong. Saldo", s, ok ? harap : 0);
    }

    function _ditolak(string memory nama, address ke, bytes memory data, bytes memory galat) internal {
        (bool ok, bytes memory isi) = ke.call(data);
        require(!ok, string.concat(nama, " seharusnya ditolak, ternyata berhasil"));
        require(keccak256(isi) == keccak256(galat), string.concat(nama, " ditolak dengan alasan yang salah"));
    }

    function _cekAkun(uint256 i, uint256 saldo, uint256 bukaPada, bool aktif) internal view {
        (uint256 s, uint256 b, bool a) = buku.akunDari(address(dompet[i]));
        _sama("saldo", s, saldo);
        _sama("bukaPada", b, bukaPada);
        require(a == aktif, "aktif salah");
    }

    function _sama(string memory nama, uint256 nyata, uint256 harap) internal pure {
        require(nyata == harap, string.concat(nama, " seharusnya ", harap.toString(), ", ternyata ", nyata.toString()));
    }
}
