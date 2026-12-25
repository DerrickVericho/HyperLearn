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

interface IWhypeTes {
    function balanceOf(address siapa) external view returns (uint256);
}

/// Pengguna lain, tanpa receive(), jadi hanya bisa menarik dalam bentuk WHYPE.
contract Penabung {
    HypeJar internal _jar;

    constructor(HypeJar jar) {
        _jar = jar;
    }

    function setor() external payable {
        _jar.setor{value: msg.value}();
    }

    function panggil(string memory tanda, uint256 angka) external returns (bool ok, bytes memory data) {
        return address(_jar).call(abi.encodeWithSignature(tanda, angka));
    }
}

contract PenabungBiasa is Penabung {
    constructor(HypeJar jar) Penabung(jar) {}

    receive() external payable {}
}

contract HypeJarTest {
    IWhypeTes constant WHYPE = IWhypeTes(0x5555555555555555555555555555555555555555);
    HypeJar jar;
    Penabung ani;
    Penabung budi;
    uint256 mulai;

    function setUp() public {
        jar = new HypeJar("Celengan Lebaran");
        ani = new PenabungBiasa(jar);
        budi = new PenabungBiasa(jar);
        ani.setor{value: 5 ether}();
        budi.setor{value: 7 ether}();
        mulai = block.timestamp;
    }

    function testKunciMenahanPenarikan() public {
        boleh(ani, "kunci(uint256)", 7 days, "Ani mengunci 7 hari");
        cekAngka("Ani mengunci 7 hari, bukaPadaDari(Ani)", jar.bukaPadaDari(address(ani)), mulai + 7 days);
        ditolak(ani, "tarik(uint256)", 1 ether, "Ani menarik saat terkunci", abi.encodeWithSignature("MasihTerkunci(uint256)", mulai + 7 days));
        boleh(budi, "tarik(uint256)", 1 ether, "Budi menarik saat hanya Ani yang terkunci");
        ani.setor{value: 1 ether}();
        cekHype("Ani tetap bisa menyetor saat terkunci, saldo Ani", jar.saldoDari(address(ani)), 6 ether);
    }

    function testTerbukaTepatPadaWaktunya() public {
        boleh(ani, "kunci(uint256)", 7 days, "Ani mengunci 7 hari");
        VM.warp(mulai + 7 days - 1);
        ditolak(ani, "tarik(uint256)", 1 ether, "satu detik sebelum waktu buka", abi.encodeWithSignature("MasihTerkunci(uint256)", mulai + 7 days));
        VM.warp(mulai + 7 days);
        boleh(ani, "tarik(uint256)", 1 ether, "tepat pada waktu buka");
    }

    function testKunciHanyaBisaDiperpanjang() public {
        boleh(ani, "kunci(uint256)", 7 days, "Ani mengunci 7 hari");
        ditolak(ani, "kunci(uint256)", 1 days, "Ani mempersingkat menjadi 1 hari", abi.encodeWithSignature("MasihTerkunci(uint256)", mulai + 7 days));
        cekAngka("setelah gagal mempersingkat, bukaPadaDari(Ani)", jar.bukaPadaDari(address(ani)), mulai + 7 days);
        boleh(ani, "kunci(uint256)", 30 days, "Ani memperpanjang menjadi 30 hari");
        cekAngka("setelah memperpanjang, bukaPadaDari(Ani)", jar.bukaPadaDari(address(ani)), mulai + 30 days);
    }

    function testLamaKunciDibatasi() public {
        bytes memory terlaluLama = abi.encodeWithSignature("KunciTerlaluLama(uint256,uint256)", 365 days, 365 days + 1);
        ditolak(ani, "kunci(uint256)", 365 days + 1, "Ani mengunci lebih dari 365 hari", terlaluLama);
        boleh(ani, "kunci(uint256)", 365 days, "Ani mengunci tepat 365 hari");
    }

    function testTarikSebagaiWhype() public {
        Penabung citra = new Penabung(jar);
        citra.setor{value: 3 ether}();
        boleh(citra, "tarikSebagaiWhype(uint256)", 2 ether, "Citra tidak punya receive() lalu menarik 2 HYPE sebagai WHYPE");
        cekHype("WHYPE milik Citra", WHYPE.balanceOf(address(citra)), 2 ether);
        cekHype("WHYPE yang tertinggal di HypeJar", WHYPE.balanceOf(address(jar)), 0);
        cekHype("saldo Citra", jar.saldoDari(address(citra)), 1 ether);
        cekHype("totalSimpanan dibanding saldo HYPE kontrak", jar.totalSimpanan(), address(jar).balance);
    }

    function testKunciBerlakuUntukSemuaJalanKeluar() public {
        boleh(ani, "kunci(uint256)", 7 days, "Ani mengunci 7 hari");
        ditolak(ani, "tarikSebagaiWhype(uint256)", 1 ether, "Ani menarik sebagai WHYPE saat terkunci", abi.encodeWithSignature("MasihTerkunci(uint256)", mulai + 7 days));
    }

    function boleh(Penabung p, string memory tanda, uint256 angka_, string memory apa) private {
        (bool ok, bytes memory data) = p.panggil(tanda, angka_);
        harusBerhasil(apa, ok, data);
    }

    function ditolak(Penabung p, string memory tanda, uint256 angka_, string memory apa, bytes memory harapan) private {
        (bool ok, bytes memory data) = p.panggil(tanda, angka_);
        harusDitolak(apa, ok, data, harapan);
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
