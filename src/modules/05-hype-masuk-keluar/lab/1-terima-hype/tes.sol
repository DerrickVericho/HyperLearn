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

/// Pengguna lain. Panggilannya lewat call supaya tes tetap bisa di-compile sebelum setor() payable.
contract Penabung {
    address private _jar;

    constructor(HypeJar jar) {
        _jar = address(jar);
    }

    function setor() external payable returns (bool ok, bytes memory data) {
        return _jar.call{value: msg.value}(abi.encodeWithSignature("setor()"));
    }

    function kirimLangsung() external payable returns (bool ok, bytes memory data) {
        return _jar.call{value: msg.value}("");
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

    function testSetorMencatatHypeYangDikirim() public {
        setor(ani, 2 ether, "Ani memanggil setor() dengan 2 HYPE");
        setor(ani, 3 ether, "Ani memanggil setor() dengan 3 HYPE");
        cekHype("Ani mengirim 2 lalu 3 HYPE, saldo Ani", jar.saldoDari(address(ani)), 5 ether);
        cekHype("Ani mengirim 2 lalu 3 HYPE, saldo HYPE kontrak", address(jar).balance, 5 ether);

        paksaMasuk(1 ether);
        setor(ani, 4 ether, "Ani memanggil setor() dengan 4 HYPE");
        cekHype("1 HYPE masuk tanpa menjalankan HypeJar, lalu Ani mengirim 4 HYPE lagi, saldo Ani", jar.saldoDari(address(ani)), 9 ether);
    }

    function testSetorTanpaHypeDitolak() public {
        (bool ok, bytes memory data) = ani.setor();
        harusDitolak("setor() tanpa HYPE", ok, data, abi.encodeWithSignature("JumlahNol()"));
    }

    function testKirimLangsungTercatat() public {
        kirimLangsung(ani, 4 ether, "Ani mengirim 4 HYPE tanpa memanggil fungsi");
        cekHype("Ani mengirim 4 HYPE langsung, saldo Ani", jar.saldoDari(address(ani)), 4 ether);
        cekAngka("Ani mengirim HYPE langsung, jumlahPenabung", jar.jumlahPenabung(), 1);

        (bool ok, bytes memory data) = ani.kirimLangsung();
        harusDitolak("Ani mengirim 0 HYPE langsung", ok, data, abi.encodeWithSignature("JumlahNol()"));

        paksaMasuk(1 ether);
        kirimLangsung(ani, 2 ether, "Ani mengirim 2 HYPE langsung");
        cekHype("1 HYPE masuk tanpa menjalankan HypeJar, lalu Ani mengirim 2 HYPE langsung, saldo Ani", jar.saldoDari(address(ani)), 6 ether);
    }

    function testCatatanSamaDenganIsiKontrak() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        kirimLangsung(budi, 7 ether, "Budi mengirim 7 HYPE langsung");
        cekHype("saldo Ani", jar.saldoDari(address(ani)), 5 ether);
        cekHype("saldo Budi", jar.saldoDari(address(budi)), 7 ether);
        cekHype("totalSimpanan dibanding saldo HYPE kontrak", jar.totalSimpanan(), address(jar).balance);
    }

    function testJedaMenahanKeduaPintu() public {
        jar.aturJeda(true);
        bytes memory dijeda = abi.encodeWithSignature("SedangDijeda()");
        (bool ok, bytes memory data) = ani.setor{value: 1 ether}();
        harusDitolak("setor() saat dijeda", ok, data, dijeda);
        (ok, data) = ani.kirimLangsung{value: 1 ether}();
        harusDitolak("kirim langsung saat dijeda", ok, data, dijeda);
        cekHype("dua setoran ditolak, saldo HYPE kontrak", address(jar).balance, 0);
    }

    function testEventDisetorDariKeduaPintu() public {
        VM.recordLogs();
        setor(ani, 2 ether, "Ani menyetor 2 HYPE");
        cekEvent("Ani menyetor 2 HYPE", "Disetor(address,uint256)", address(ani), 2 ether);
        setor(ani, 3 ether, "Ani menyetor 3 HYPE lagi");
        cekEvent("Ani menyetor 3 HYPE lagi", "Disetor(address,uint256)", address(ani), 3 ether);
        kirimLangsung(budi, 1 ether, "Budi mengirim 1 HYPE langsung");
        cekEvent("Budi mengirim 1 HYPE langsung", "Disetor(address,uint256)", address(budi), 1 ether);
    }

    function setor(Penabung p, uint256 jumlah, string memory apa) private {
        (bool ok, bytes memory data) = p.setor{value: jumlah}();
        harusBerhasil(apa, ok, data);
    }

    function kirimLangsung(Penabung p, uint256 jumlah, string memory apa) private {
        (bool ok, bytes memory data) = p.kirimLangsung{value: jumlah}();
        harusBerhasil(apa, ok, data);
    }

    /// HYPE bisa masuk tanpa menjalankan kode penerima. Di sini lewat kontrak sekali pakai yang isinya
    /// hanya selfdestruct (73 = PUSH20, ff = SELFDESTRUCT). Ditulis sebagai bytecode supaya compiler tidak memberi peringatan.
    function paksaMasuk(uint256 jumlah) private {
        uint256 sebelum = address(jar).balance;
        bytes memory kode = abi.encodePacked(hex"73", address(jar), hex"ff");
        assembly {
            pop(create(jumlah, add(kode, 32), mload(kode)))
        }
        cekHype("persiapan tes, saldo HYPE kontrak", address(jar).balance, sebelum + jumlah);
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
