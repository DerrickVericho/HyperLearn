// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Koin} from "./Lab.sol";

/// Perintah khusus alat tes. Alamat dan namanya sama dengan Foundry.
interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
}

Vm constant VM = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);

/// Pengguna. Bisa memanggil fungsi apa pun di kontrak mana pun.
contract Dompet {
    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory hasil) {
        return ke.call(data);
    }

    function buatKoin(uint256 jumlahAwal) external returns (Koin) {
        return new Koin(jumlahAwal);
    }
}

/// Ani membuat Koin, jadi ia memegang 100 koin pertama.
contract KoinTest {
    Koin koin;
    Dompet ani = new Dompet();
    Dompet budi = new Dompet();
    Dompet citra = new Dompet();

    function setUp() public {
        koin = ani.buatKoin(100 ether);
    }

    function testTransferMemindahkanKoin() public {
        transfer(ani, budi, 30 ether, "Ani mengirim 30 ke Budi");
        cek("Ani mengirim 30 dari 100, saldo Ani", koin.balanceOf(address(ani)), 70 ether);
        cek("Ani mengirim 30 dari 100, saldo Budi", koin.balanceOf(address(budi)), 30 ether);
        cek("Ani mengirim 30 ke Budi, totalSupply", koin.totalSupply(), 100 ether);
        transfer(ani, budi, 70 ether, "Ani mengirim 70, yaitu seluruh sisa saldonya");
        cek("Ani mengirim seluruh sisa saldonya, saldo Ani", koin.balanceOf(address(ani)), 0);
        transfer(ani, budi, 0, "Ani mengirim 0 koin");
    }

    function testTransferMelebihiSaldoDitolak() public {
        bytes memory kurang = abi.encodeWithSignature("SaldoKurang(uint256,uint256)", 100 ether, 101 ether);
        ditolak("Ani mengirim 101 dari saldo 100", ani, address(koin), abi.encodeCall(koin.transfer, (address(budi), 101 ether)), kurang);
    }

    function testKirimKeDiriSendiri() public {
        transfer(ani, ani, 40 ether, "Ani mengirim 40 ke dirinya sendiri");
        cek("Ani mengirim 40 ke dirinya sendiri, saldo Ani", koin.balanceOf(address(ani)), 100 ether);
    }

    function testApproveMencatatIzin() public {
        izinkan(ani, citra, 50 ether, "Ani memberi Citra izin 50");
        cek("Ani memberi Citra izin 50, allowance(Ani, Citra)", koin.allowance(address(ani), address(citra)), 50 ether);
        cek("Ani memberi Citra izin 50, saldo Ani", koin.balanceOf(address(ani)), 100 ether);
        izinkan(ani, citra, 20 ether, "Ani mengganti izin menjadi 20");
        cek("izin 50 diganti 20, allowance(Ani, Citra)", koin.allowance(address(ani), address(citra)), 20 ether);
    }

    function testTransferFromMemakaiIzin() public {
        izinkan(ani, citra, 50 ether, "Ani memberi Citra izin 50");
        ambil(citra, ani, budi, 30 ether, "Citra memindahkan 30 milik Ani ke Budi");
        cek("Citra memindahkan 30 milik Ani ke Budi, saldo Ani", koin.balanceOf(address(ani)), 70 ether);
        cek("Citra memindahkan 30 milik Ani ke Budi, saldo Budi", koin.balanceOf(address(budi)), 30 ether);
        cek("izin 50 dipakai 30, allowance(Ani, Citra)", koin.allowance(address(ani), address(citra)), 20 ether);
        ambil(citra, ani, budi, 20 ether, "Citra memakai 20, yaitu seluruh sisa izinnya");
        cek("sisa izin 20 dipakai habis, allowance(Ani, Citra)", koin.allowance(address(ani), address(citra)), 0);
    }

    function testTransferFromMelebihiIzinDitolak() public {
        ditolak("Citra mengambil 1 milik Ani tanpa izin", citra, address(koin), abi.encodeCall(koin.transferFrom, (address(ani), address(citra), 1 ether)),
            abi.encodeWithSignature("IzinKurang(uint256,uint256)", 0, 1 ether));
        izinkan(ani, citra, 50 ether, "Ani memberi Citra izin 50");
        ambil(citra, ani, citra, 30 ether, "Citra mengambil 30 milik Ani dengan izin 50");
        ditolak("Citra mengambil 21 lagi dengan sisa izin 20", citra, address(koin), abi.encodeCall(koin.transferFrom, (address(ani), address(citra), 21 ether)),
            abi.encodeWithSignature("IzinKurang(uint256,uint256)", 20 ether, 21 ether));
    }

    function testIzinTidakMenciptakanSaldo() public {
        izinkan(ani, citra, 500 ether, "Ani memberi Citra izin 500");
        ditolak("Citra mengambil 101 dari saldo Ani 100, izin 500", citra, address(koin), abi.encodeCall(koin.transferFrom, (address(ani), address(citra), 101 ether)),
            abi.encodeWithSignature("SaldoKurang(uint256,uint256)", 100 ether, 101 ether));
    }

    function testEvent() public {
        VM.recordLogs();
        izinkan(ani, citra, 50 ether, "Ani memberi Citra izin 50");
        cekEvent("Ani memberi Citra izin 50", "Approval(address,address,uint256)", ani, citra, 50 ether);
        VM.recordLogs();
        transfer(ani, budi, 10 ether, "Ani mengirim 10 ke Budi");
        cekEvent("Ani mengirim 10 ke Budi", "Transfer(address,address,uint256)", ani, budi, 10 ether);
        VM.recordLogs();
        ambil(citra, ani, budi, 30 ether, "Citra memindahkan 30 milik Ani ke Budi");
        cekEvent("Citra memindahkan 30 milik Ani ke Budi", "Transfer(address,address,uint256)", ani, budi, 30 ether);
    }

    function transfer(Dompet dari, Dompet ke, uint256 value, string memory apa) internal {
        cekTrue(apa, boleh(apa, dari, address(koin), abi.encodeCall(koin.transfer, (address(ke), value))));
    }

    function izinkan(Dompet pemilik, Dompet pemakai, uint256 value, string memory apa) internal {
        cekTrue(apa, boleh(apa, pemilik, address(koin), abi.encodeCall(koin.approve, (address(pemakai), value))));
    }

    function ambil(Dompet pemakai, Dompet dari, Dompet ke, uint256 value, string memory apa) internal {
        cekTrue(apa, boleh(apa, pemakai, address(koin), abi.encodeCall(koin.transferFrom, (address(dari), address(ke), value))));
    }

    function cekTrue(string memory apa, bytes memory hasil) internal pure {
        require(abi.decode(hasil, (bool)), string.concat(apa, ": nilai kembalinya seharusnya true, ternyata false"));
    }

    /// Event tidak bisa dibaca kontrak, jadi tes memakai perekam log dari alat tes.
    function cekEvent(string memory apa, string memory tanda, Dompet a, Dompet b, uint256 value) internal {
        Vm.Log[] memory log = VM.getRecordedLogs();
        uint256 cocok = 0;
        for (uint256 i = 0; i < log.length; i++) {
            if (log[i].topics[0] != keccak256(bytes(tanda))) continue;
            cocok++;
            require(log[i].topics.length == 3, string.concat(apa, ": kedua alamat di event ", tanda, " harus indexed, dan value tidak"));
            bool sama = log[i].topics[1] == bytes32(uint256(uint160(address(a)))) && log[i].topics[2] == bytes32(uint256(uint160(address(b))));
            require(sama, string.concat(apa, ": salah satu alamat di event ", tanda, " keliru"));
            cek(string.concat(apa, ", value di event"), abi.decode(log[i].data, (uint256)), value);
        }
        require(cocok == 1, string.concat(apa, ", banyaknya event ", tanda, ": seharusnya 1, ternyata ", angka(cocok)));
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
        string[2] memory tanda = ["SaldoKurang(uint256,uint256)", "IzinKurang(uint256,uint256)"];
        for (uint256 i = 0; i < tanda.length; i++) {
            if (bytes4(data) == bytes4(keccak256(bytes(tanda[i])))) return tanda[i];
        }
        if (bytes4(data) == bytes4(keccak256("Panic(uint256)"))) return "Panic, error bawaan Solidity";
        if (bytes4(data) == bytes4(keccak256("Error(string)"))) return "pesan teks, bukan custom error";
        return "error lain yang tidak dikenal tes";
    }
}
