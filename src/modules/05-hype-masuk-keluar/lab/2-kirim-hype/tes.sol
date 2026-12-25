// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {HypeJar} from "./Lab.sol";

/// Perintah khusus alat tes. Alamat dan namanya sama dengan Foundry.
interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function warp(uint256 waktu) external;
}

Vm constant VM = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);

/// Kontrak yang menabung tetapi tidak punya receive(), jadi tidak bisa menerima HYPE.
contract PenabungTanpaReceive {
    HypeJar internal _jar;

    constructor(HypeJar jar) {
        _jar = jar;
    }

    function setor() external payable {
        _jar.setor{value: msg.value}();
    }

    function tarik(uint256 jumlah) external returns (bool ok, bytes memory data) {
        return address(_jar).call(abi.encodeWithSignature("tarik(uint256)", jumlah));
    }
}

/// Pengguna lain. Saat HYPE tiba, ia mencatat apa yang tertulis di HypeJar pada detik itu.
contract Penabung is PenabungTanpaReceive {
    uint256 public saldoSaatTiba;
    uint256 public totalSaatTiba;

    constructor(HypeJar jar) PenabungTanpaReceive(jar) {}

    receive() external payable {
        saldoSaatTiba = _jar.saldoDari(address(this));
        totalSaatTiba = _jar.totalSimpanan();
    }
}

/// Setiap kali menerima HYPE, ia langsung menarik lagi selama HypeJar masih punya isi.
contract PenarikBerulang is PenabungTanpaReceive {
    constructor(HypeJar jar) PenabungTanpaReceive(jar) {}

    receive() external payable {
        if (address(_jar).balance < msg.value) return;
        // Hasilnya diabaikan supaya penarikan pertama tetap selesai walau yang berikutnya ditolak.
        (bool ok, ) = address(_jar).call(abi.encodeWithSignature("tarik(uint256)", msg.value));
        ok;
    }
}

/// Persiapan dan pembantu bersama. Tesnya dibagi dua kontrak, karena satu kontrak tidak boleh lebih dari 24.576 byte.
abstract contract Dasar {
    HypeJar jar;
    Penabung ani;
    Penabung budi;

    function setUp() public {
        jar = new HypeJar("Celengan Lebaran");
        ani = new Penabung(jar);
        budi = new Penabung(jar);
        ani.setor{value: 5 ether}();
        budi.setor{value: 7 ether}();
    }

    function tarik(PenabungTanpaReceive p, uint256 jumlah, string memory apa) internal {
        (bool ok, bytes memory data) = p.tarik(jumlah);
        harusBerhasil(apa, ok, data);
    }

    /// Event tidak bisa dibaca kontrak, jadi tes memakai perekam log dari alat tes (nama dan bentuknya sama dengan Foundry).
    function cekEvent(string memory apa, string memory tanda, address penabung, uint256 jumlah) internal {
        Vm.Log[] memory log = VM.getRecordedLogs();
        uint256 cocok = 0;
        for (uint256 i = 0; i < log.length; i++) {
            if (log[i].emitter != address(jar) || log[i].topics[0] != keccak256(bytes(tanda))) continue;
            cocok++;
            // topics berisi parameter yang indexed, data berisi sisanya.
            bytes32 alamat = bytes32(uint256(uint160(penabung)));
            require(log[i].topics.length > 1, string.concat(apa, ": alamat penabung di event seharusnya indexed, ternyata belum"));
            require(
                log[i].topics.length == 2 && keccak256(log[i].data) != keccak256(abi.encode(alamat)),
                string.concat(apa, ": yang indexed di event seharusnya hanya alamat penabung, ternyata jumlahnya juga atau jumlahnya saja")
            );
            require(log[i].topics[1] == alamat, string.concat(apa, ": event seharusnya berisi alamat pemanggilnya, ternyata alamat lain"));
            cekHype(string.concat(apa, ", jumlah di event"), abi.decode(log[i].data, (uint256)), jumlah);
        }
        cekAngka(string.concat(apa, ", banyaknya event ", tanda), cocok, 1);
    }

    // Pembantu: menyusun pesan "seharusnya X, ternyata Y".

    function harusBerhasil(string memory apa, bool ok, bytes memory data) internal pure {
        if (!ok) revert(string.concat(apa, ": seharusnya berhasil, ternyata ditolak dengan ", namaError(data)));
    }

    function harusDitolak(string memory apa, bool ok, bytes memory hasil, bytes memory harapan) internal pure {
        if (ok) revert(string.concat(apa, ": seharusnya ditolak dengan ", namaError(harapan), ", ternyata berhasil"));
        if (keccak256(hasil) == keccak256(harapan)) return;
        // Nama error sudah benar, jadi yang berbeda adalah argumennya.
        string memory ternyata = bytes4(hasil) == bytes4(harapan) ? "error itu juga tetapi isinya berbeda, periksa argumennya" : namaError(hasil);
        revert(string.concat(apa, ": seharusnya ditolak dengan ", namaError(harapan), ", ternyata ", ternyata));
    }

    function namaError(bytes memory data) internal pure returns (string memory) {
        if (data.length == 0) return "revert tanpa pesan";
        string[7] memory tanda = [
            "SedangDijeda()", "JumlahNol()", "SaldoKurang(uint256,uint256)", "KirimGagal(address,uint256)", "MasihTerkunci(uint256)",
            "KunciTerlaluLama(uint256,uint256)", "BukanPemilik(address)"
        ];
        for (uint256 i = 0; i < tanda.length; i++) {
            if (bytes4(data) == bytes4(keccak256(bytes(tanda[i])))) return tanda[i];
        }
        if (bytes4(data) == bytes4(keccak256("Panic(uint256)"))) return "Panic, error bawaan Solidity";
        if (bytes4(data) == bytes4(keccak256("Error(string)"))) return "pesan teks, bukan custom error";
        return "error lain yang tidak dikenal tes";
    }

    function cekHype(string memory apa, uint256 hasil, uint256 harapan) internal pure {
        require(hasil == harapan, string.concat(apa, ": seharusnya ", hype(harapan), ", ternyata ", hype(hasil)));
    }

    function cekAngka(string memory apa, uint256 hasil, uint256 harapan) internal pure {
        require(hasil == harapan, string.concat(apa, ": seharusnya ", angka(harapan), ", ternyata ", angka(hasil)));
    }

    function hype(uint256 jumlah) internal pure returns (string memory) {
        if (jumlah % 1 ether == 0) return string.concat(angka(jumlah / 1 ether), " HYPE");
        return string.concat(angka(jumlah), " wei");
    }

    function angka(uint256 n) internal pure returns (string memory) {
        if (n < 10) return string(abi.encodePacked(uint8(48 + n)));
        return string.concat(angka(n / 10), angka(n % 10));
    }
}

/// HYPE sampai ke penariknya, dan catatan sudah benar selama dikirim.
contract KirimTest is Dasar {
    function testTarikMengirimHype() public {
        tarik(ani, 2 ether, "Ani menarik 2 dari 5 HYPE");
        cekHype("Ani menarik 2 HYPE, HYPE di tangan Ani", address(ani).balance, 2 ether);
        cekHype("Ani menarik 2 HYPE, saldo Ani", jar.saldoDari(address(ani)), 3 ether);
        cekHype("Ani menarik 2 HYPE, saldo HYPE kontrak", address(jar).balance, 10 ether);
        cekHype("totalSimpanan dibanding saldo HYPE kontrak", jar.totalSimpanan(), address(jar).balance);
    }

    function testPenerimaTanpaReceiveDitolak() public {
        PenabungTanpaReceive citra = new PenabungTanpaReceive(jar);
        citra.setor{value: 3 ether}();
        (bool ok, bytes memory data) = citra.tarik(1 ether);
        harusDitolak(
            "Citra tidak punya receive() lalu menarik 1 HYPE", ok, data,
            abi.encodeWithSignature("KirimGagal(address,uint256)", address(citra), 1 ether)
        );
        cekHype("penarikan Citra gagal, saldo Citra", jar.saldoDari(address(citra)), 3 ether);
        cekHype("penarikan Citra gagal, saldo HYPE kontrak", address(jar).balance, 15 ether);
    }

    function testCatatanSudahBenarSaatHypeTiba() public {
        tarik(ani, 2 ether, "Ani menarik 2 dari 5 HYPE");
        cekHype("Ani menarik 2 HYPE, HYPE di tangan Ani", address(ani).balance, 2 ether);
        cekHype("saat 2 HYPE tiba di Ani, saldoDari(Ani)", ani.saldoSaatTiba(), 3 ether);
        cekHype("saat 2 HYPE tiba di Ani, totalSimpanan", ani.totalSaatTiba(), 10 ether);
    }

    function testPenarikBerulangHanyaDapatMiliknya() public {
        PenarikBerulang dodi = new PenarikBerulang(jar);
        dodi.setor{value: 1 ether}();
        (bool ok, bytes memory data) = dodi.tarik(1 ether);
        harusBerhasil("Dodi menyetor 1 HYPE lalu menarik 1 HYPE", ok, data);
        cekHype("Dodi menyetor 1 HYPE, HYPE di tangan Dodi", address(dodi).balance, 1 ether);
        cekHype("milik Ani dan Budi, saldo HYPE kontrak", address(jar).balance, 12 ether);
    }
}

/// Aturan lama tetap berlaku, dan setiap penarikan menerbitkan event.
contract PenolakanDanEventTest is Dasar {
    function testPenolakanLamaTetapBerlaku() public {
        (bool ok, bytes memory data) = ani.tarik(8 ether);
        harusDitolak("Ani menarik 8 dari 5 HYPE", ok, data, abi.encodeWithSignature("SaldoKurang(uint256,uint256)", 5 ether, 8 ether));
        (ok, data) = ani.tarik(0);
        harusDitolak("tarik(0)", ok, data, abi.encodeWithSignature("JumlahNol()"));
        jar.aturJeda(true);
        tarik(ani, 5 ether, "Ani menarik semuanya saat setoran dijeda");
    }

    function testEventDitarik() public {
        VM.recordLogs();
        tarik(ani, 2 ether, "Ani menarik 2 HYPE");
        cekEvent("Ani menarik 2 HYPE", "Ditarik(address,uint256)", address(ani), 2 ether);
    }
}
