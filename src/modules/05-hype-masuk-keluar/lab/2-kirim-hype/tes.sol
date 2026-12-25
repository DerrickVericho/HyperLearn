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

contract HypeJarTest {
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

    function tarik(PenabungTanpaReceive p, uint256 jumlah, string memory apa) private {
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
            require(log[i].topics.length == 2, string.concat(apa, ": alamat penabung di event belum bisa dicari, seharusnya indexed"));
            require(log[i].topics[1] == bytes32(uint256(uint160(penabung))), string.concat(apa, ": event berisi alamat yang salah"));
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
        string memory ternyata = bytes4(hasil) == bytes4(harapan) ? "error itu berisi argumen yang berbeda" : namaError(hasil);
        revert(string.concat(apa, ": seharusnya ditolak dengan ", namaError(harapan), ", ternyata ", ternyata));
    }

    function namaError(bytes memory data) internal pure returns (string memory) {
        if (data.length == 0) return "revert tanpa pesan";
        string[9] memory tanda = [
            "SedangDijeda()", "JumlahNol()", "SaldoKurang(uint256,uint256)", "KirimGagal(address,uint256)", "MasihTerkunci(uint256)",
            "KunciTerlaluLama(uint256,uint256)", "BukanPemilik(address)", "Panic(uint256)", "Error(string)"
        ];
        for (uint256 i = 0; i < tanda.length; i++) {
            if (bytes4(data) == bytes4(keccak256(bytes(tanda[i])))) return tanda[i];
        }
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
