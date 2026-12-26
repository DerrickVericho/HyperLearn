// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {HypeJar} from "./Lab.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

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

interface IWhypeTes is IERC20 {
    function deposit() external payable;
}

/// Pengguna tanpa receive(). Bisa memanggil fungsi apa pun, dengan atau tanpa HYPE.
contract Dompet {
    function panggil(address ke, bytes calldata data) external payable returns (bool ok, bytes memory hasil) {
        return ke.call{value: msg.value}(data);
    }
}

/// Pengguna yang bisa menerima HYPE. Saat HYPE tiba, ia mencatat nilai share-nya menurut HypeJar.
contract DompetPenerima is Dompet {
    HypeJar internal _jar;
    uint256 public nilaiSaatHypeTiba;

    constructor(HypeJar jar) {
        _jar = jar;
    }

    receive() external payable {
        nilaiSaatHypeTiba = _jar.saldoDari(address(this));
    }
}

/// Persiapan bersama. HypeJar masih kosong di awal setiap tes.
abstract contract Dasar {
    IWhypeTes constant WHYPE = IWhypeTes(0x5555555555555555555555555555555555555555);
    /// Pembulatan membuat nilai share meleset sedikit, jadi tes tidak meminta kesamaan persis.
    uint256 constant TOLERANSI = 0.000001 ether;

    HypeJar jar = new HypeJar();
    Dompet ani = new DompetPenerima(jar);
    Dompet budi = new DompetPenerima(jar);
    uint256 mulai = block.timestamp;

    function setor(Dompet siapa, uint256 hype, string memory apa) internal {
        (bool ok, bytes memory hasil) = siapa.panggil{value: hype}(address(jar), abi.encodeCall(jar.setor, ()));
        if (!ok) revert(string.concat(apa, ": seharusnya berhasil, ternyata ditolak dengan ", namaError(hasil)));
    }

    /// Menambah isi HypeJar tanpa memanggil HypeJar.
    function kirimWhype(address ke, uint256 value) internal {
        WHYPE.deposit{value: value}();
        WHYPE.transfer(ke, value);
    }

    function hampir(string memory apa, uint256 hasil, uint256 harapan) internal pure {
        uint256 selisih = hasil > harapan ? hasil - harapan : harapan - hasil;
        require(selisih <= TOLERANSI, string.concat(apa, ": seharusnya sekitar ", desimal(harapan), " HYPE, ternyata ", desimal(hasil), " HYPE"));
    }

    /// Empat angka di belakang koma sudah cukup untuk pesan.
    function desimal(uint256 n) internal pure returns (string memory) {
        uint256 p = n % 1 ether / 1e14;
        if (p == 0) return angka(n / 1 ether);
        string memory nol = p < 10 ? "000" : p < 100 ? "00" : p < 1000 ? "0" : "";
        return string.concat(angka(n / 1 ether), ",", nol, angka(p));
    }

    function gagal(string memory apa, Dompet siapa, bytes memory data) internal {
        (bool ok, ) = siapa.panggil(address(jar), data);
        require(!ok, string.concat(apa, ": seharusnya ditolak, ternyata berhasil"));
    }

    // Pembantu: menjalankan panggilan dan menyusun pesan "seharusnya X, ternyata Y".

    function boleh(string memory apa, Dompet siapa, address ke, bytes memory data) internal returns (bytes memory) {
        (bool ok, bytes memory hasil) = siapa.panggil(ke, data);
        if (!ok) revert(string.concat(apa, ": seharusnya berhasil, ternyata ditolak dengan ", namaError(hasil)));
        return hasil;
    }

    function ditolak(string memory apa, Dompet siapa, address ke, bytes memory data, bytes memory harapan) internal {
        (bool ok, bytes memory hasil) = siapa.panggil(ke, data);
        if (ok) revert(string.concat(apa, ": seharusnya ditolak dengan ", namaError(harapan), ", ternyata berhasil"));
        if (keccak256(hasil) == keccak256(harapan)) return;
        string memory ternyata = bytes4(hasil) == bytes4(harapan) ? "error itu juga tetapi isinya berbeda, periksa argumennya" : namaError(hasil);
        revert(string.concat(apa, ": seharusnya ditolak dengan ", namaError(harapan), ", ternyata ", ternyata));
    }

    function cek(string memory apa, uint256 hasil, uint256 harapan) internal pure {
        require(hasil == harapan, string.concat(apa, ": seharusnya ", jumlah(harapan), ", ternyata ", jumlah(hasil)));
    }

    /// Kelipatan 1 ether ditulis sebagai bilangan bulat, sisanya dalam satuan terkecil.
    function jumlah(uint256 n) internal pure returns (string memory) {
        return n % 1 ether == 0 ? angka(n / 1 ether) : string.concat(angka(n), " satuan terkecil");
    }

    function angka(uint256 n) internal pure returns (string memory) {
        if (n < 10) return string(abi.encodePacked(uint8(48 + n)));
        return string.concat(angka(n / 10), angka(n % 10));
    }

    function namaError(bytes memory data) internal pure returns (string memory) {
        if (data.length == 0) return "revert tanpa pesan";
        string[7] memory tanda = ["MasihTerkunci(uint256)", "JumlahNol()", "KirimGagal(address,uint256)", "ERC20InsufficientBalance(address,uint256,uint256)", "ERC20InsufficientAllowance(address,uint256,uint256)", "ERC4626ExceededMaxWithdraw(address,uint256,uint256)", "ERC4626ExceededMaxRedeem(address,uint256,uint256)"];
        for (uint256 i = 0; i < tanda.length; i++) {
            if (bytes4(data) == bytes4(keccak256(bytes(tanda[i])))) return tanda[i];
        }
        if (bytes4(data) == bytes4(keccak256("Panic(uint256)"))) return "Panic, error bawaan Solidity";
        if (bytes4(data) == bytes4(keccak256("Error(string)"))) return "pesan teks, bukan custom error";
        return "error lain yang tidak dikenal tes";
    }
}

/// Menyetor, harga share, dan menarik.
contract ShareTest is Dasar {
    function testSetorMencetakShare() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        hampir("Ani menyetor 5 HYPE, WHYPE di HypeJar", WHYPE.balanceOf(address(jar)), 5 ether);
        hampir("Ani menyetor 5 HYPE, saldoDari(Ani)", jar.saldoDari(address(ani)), 5 ether);
        setor(budi, 7 ether, "Budi menyetor 7 HYPE");
        hampir("Budi menyetor 7 HYPE, saldoDari(Budi)", jar.saldoDari(address(budi)), 7 ether);
        hampir("Budi menyetor 7 HYPE, saldoDari(Ani)", jar.saldoDari(address(ani)), 5 ether);
    }

    function testSetorNolDitolak() public {
        ditolak("Ani menyetor 0 HYPE", ani, address(jar), abi.encodeCall(jar.setor, ()), abi.encodeWithSignature("JumlahNol()"));
    }

    /// Setoran yang bukan 0 tetap bisa menghasilkan 0 share.
    function testSetoranNolShareDitolak() public {
        uint256 hadiah = 10 ** (jar.decimals() - 18);
        kirimWhype(address(jar), hadiah);
        string memory apa = string.concat("HypeJar berisi ", angka(hadiah), " wei tanpa penabung, lalu Ani menyetor 1 wei yang menghasilkan 0 share");
        (bool ok, bytes memory hasil) = ani.panggil{value: 1 wei}(address(jar), abi.encodeCall(jar.setor, ()));
        require(!ok, string.concat(apa, ": seharusnya ditolak dengan JumlahNol(), ternyata berhasil"));
        require(bytes4(hasil) == bytes4(keccak256("JumlahNol()")), string.concat(apa, ": seharusnya ditolak dengan JumlahNol(), ternyata ", namaError(hasil)));
    }

    function testSetorSesudahHargaNaik() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        kirimWhype(address(jar), 5 ether);
        hampir("isi HypeJar bertambah 5, saldoDari(Ani)", jar.saldoDari(address(ani)), 10 ether);
        setor(budi, 10 ether, "Budi menyetor 10 HYPE sesudah harga share naik");
        hampir("Budi menyetor 10 HYPE sesudah harga naik, saldoDari(Budi)", jar.saldoDari(address(budi)), 10 ether);
        hampir("Budi menyetor 10 HYPE sesudah harga naik, saldoDari(Ani)", jar.saldoDari(address(ani)), 10 ether);
    }

    function testEventDeposit() public {
        VM.recordLogs();
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        Vm.Log[] memory log = VM.getRecordedLogs();
        uint256 cocok = 0;
        for (uint256 i = 0; i < log.length; i++) {
            if (log[i].topics[0] != keccak256("Deposit(address,address,uint256,uint256)")) continue;
            cocok++;
            bytes32 a = bytes32(uint256(uint160(address(ani))));
            require(log[i].topics[1] == a && log[i].topics[2] == a, "Ani menyetor 5 HYPE: pengirim dan pemilik di event Deposit seharusnya Ani");
            (uint256 aset, uint256 share) = abi.decode(log[i].data, (uint256, uint256));
            cek("Ani menyetor 5 HYPE, assets di event Deposit", aset, 5 ether);
            cek("Ani menyetor 5 HYPE, shares di event Deposit dibanding share Ani", share, jar.balanceOf(address(ani)));
        }
        require(cocok == 1, string.concat("Ani menyetor 5 HYPE, banyaknya event Deposit milik ERC-4626: seharusnya 1, ternyata ", angka(cocok)));
    }

    function testKirimLangsungAdalahSetoran() public {
        (bool ok, bytes memory hasil) = ani.panggil{value: 4 ether}(address(jar), "");
        require(ok, string.concat("Ani mengirim 4 HYPE langsung: seharusnya berhasil, ternyata ditolak dengan ", namaError(hasil)));
        hampir("Ani mengirim 4 HYPE langsung, saldoDari(Ani)", jar.saldoDari(address(ani)), 4 ether);
    }

    function testTarikMengirimHype() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        setor(budi, 7 ether, "Budi menyetor 7 HYPE");
        kirimWhype(address(jar), 12 ether);
        boleh("nilai share naik dua kali lipat, Ani menarik 4 dari 10 HYPE", ani, address(jar), abi.encodeCall(jar.tarik, (4 ether)));
        cek("Ani menarik 4 HYPE, HYPE di tangan Ani", address(ani).balance, 4 ether);
        cek("Ani menarik 4 HYPE, HYPE yang tertinggal di HypeJar", address(jar).balance, 0);
        hampir("Ani menarik 4 dari 10 HYPE, saldoDari(Ani)", jar.saldoDari(address(ani)), 6 ether);
        hampir("Ani menarik 4 HYPE, saldoDari(Budi)", jar.saldoDari(address(budi)), 14 ether);
        gagal("Ani menarik 7 dari sisa 6 HYPE", ani, abi.encodeCall(jar.tarik, (7 ether)));
    }

    function testCatatanSudahBenarSaatHypeTiba() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        setor(budi, 5 ether, "Budi menyetor 5 HYPE");
        boleh("Ani menarik 2 dari 5 HYPE", ani, address(jar), abi.encodeCall(jar.tarik, (2 ether)));
        hampir("Ani menarik 2 dari 5 HYPE, saldoDari(Ani) saat HYPE tiba", DompetPenerima(payable(address(ani))).nilaiSaatHypeTiba(), 3 ether);
    }

    function testPenerimaTanpaReceive() public {
        Dompet citra = new Dompet();
        setor(citra, 3 ether, "Citra menyetor 3 HYPE");
        ditolak("Citra tidak punya receive() lalu menarik 1 HYPE", citra, address(jar), abi.encodeCall(jar.tarik, (1 ether)),
            abi.encodeWithSignature("KirimGagal(address,uint256)", address(citra), 1 ether));
        boleh("Citra menarik 1 WHYPE lewat withdraw standar", citra, address(jar), abi.encodeCall(jar.withdraw, (1 ether, address(citra), address(citra))));
        cek("Citra menarik lewat withdraw standar, WHYPE Citra", WHYPE.balanceOf(address(citra)), 1 ether);
    }
}

/// Janji ke kontrak lain, dan penyetor pertama.
contract VaultTest is Dasar {
    function testBatasTarikJujurSaatTerkunci() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        hampir("sebelum dikunci, maxWithdraw(Ani)", jar.maxWithdraw(address(ani)), 5 ether);
        boleh("Ani mengunci 7 hari", ani, address(jar), abi.encodeCall(jar.kunci, (7 days)));
        cek("Ani terkunci, maxRedeem(Ani)", tanpaRevert("maxRedeem", abi.encodeCall(jar.maxRedeem, (address(ani)))), 0);
        cek("Ani terkunci, maxWithdraw(Ani)", tanpaRevert("maxWithdraw", abi.encodeCall(jar.maxWithdraw, (address(ani)))), 0);
        VM.warp(mulai + 7 days);
        cek("tepat pada waktu buka, maxRedeem(Ani) dibanding share Ani", jar.maxRedeem(address(ani)), jar.balanceOf(address(ani)));
        boleh("Ani menarik sebanyak maxWithdraw", ani, address(jar), abi.encodeCall(jar.tarik, (jar.maxWithdraw(address(ani)))));
    }

    function tanpaRevert(string memory nama, bytes memory data) internal view returns (uint256) {
        (bool ok, bytes memory hasil) = address(jar).staticcall(data);
        require(ok, string.concat("Ani terkunci: ", nama, "(Ani) seharusnya menjawab 0, ternyata revert"));
        return abi.decode(hasil, (uint256));
    }

    function testKunciMenahanSemuaJalanKeluar() public {
        setor(ani, 5 ether, "Ani menyetor 5 HYPE");
        boleh("Ani mengunci 7 hari", ani, address(jar), abi.encodeCall(jar.kunci, (7 days)));
        uint256 share = jar.balanceOf(address(ani)) / 5;
        gagal("Ani terkunci lalu memanggil tarik", ani, abi.encodeCall(jar.tarik, (1 ether)));
        gagal("Ani terkunci lalu memanggil withdraw", ani, abi.encodeCall(jar.withdraw, (1 ether, address(ani), address(ani))));
        gagal("Ani terkunci lalu memanggil redeem", ani, abi.encodeCall(jar.redeem, (share, address(ani), address(ani))));
        gagal("Ani terkunci lalu memindahkan share ke Budi", ani, abi.encodeCall(jar.transfer, (address(budi), share)));
    }

    function testPenyetorPertamaTidakMerugikanBerikutnya() public {
        setor(budi, 1 wei, "Budi menyetor 1 wei");
        kirimWhype(address(jar), 10 ether);
        setor(ani, 10 ether, "Ani menyetor 10 HYPE");
        uint256 nilai = jar.saldoDari(address(ani));
        require(nilai >= 9.99 ether, string.concat("Budi menyetor 1 wei, 10 WHYPE dikirim langsung ke HypeJar, lalu Ani menyetor 10 HYPE. Nilai milik Ani: seharusnya paling sedikit 9,99 HYPE, ternyata ", desimal(nilai), " HYPE"));
    }
}
