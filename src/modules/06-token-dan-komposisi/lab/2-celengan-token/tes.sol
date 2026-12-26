// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {CelenganToken} from "./Lab.sol";
import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Perintah khusus alat tes. Alamat dan namanya sama dengan Foundry.
interface Vm {
    function warp(uint256 waktu) external;
}

Vm constant VM = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);

contract TokenBiasa is ERC20 {
    constructor() ERC20("Token Biasa", "BIASA") {}

    function cetak(address ke, uint256 jumlah) external {
        _mint(ke, jumlah);
    }
}

/// Token gaya lama: transfer dan transferFrom tidak mengembalikan apa pun, revert kalau gagal.
contract TokenBisu {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function cetak(address ke, uint256 jumlah) external {
        balanceOf[ke] += jumlah;
    }

    function approve(address spender, uint256 value) external {
        allowance[msg.sender][spender] = value;
    }

    function transfer(address to, uint256 value) external {
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
    }

    function transferFrom(address from, address to, uint256 value) external {
        allowance[from][msg.sender] -= value;
        balanceOf[from] -= value;
        balanceOf[to] += value;
    }
}

/// Token yang menolak dengan false, tanpa revert. Tidak ada yang berpindah.
contract TokenMenolak {
    function transfer(address, uint256) external pure returns (bool) {
        return false;
    }

    function transferFrom(address, address, uint256) external pure returns (bool) {
        return false;
    }
}

/// Token yang memberi tahu penerimanya setiap kali token tiba.
contract TokenMemanggil is TokenBiasa {
    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (to.code.length > 0) {
            (bool ok, ) = to.call(abi.encodeWithSignature("tokenTiba()"));
            ok; // penerima boleh tidak punya fungsi ini
        }
    }
}

/// Pengguna. Bisa memanggil fungsi apa pun di kontrak mana pun.
contract Dompet {
    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory hasil) {
        return ke.call(data);
    }
}

/// Pengguna yang mencatat jumlah share-nya saat token tiba.
contract DompetPencatat is Dompet {
    IERC20 public celengan;
    uint256 public shareSaatTokenTiba;

    function pasang(IERC20 celengan_) external {
        celengan = celengan_;
    }

    function tokenTiba() external {
        if (address(celengan) != address(0)) shareSaatTokenTiba = celengan.balanceOf(address(this));
    }
}

/// Persiapan bersama. Ani dan Budi masing-masing memegang 10 token. Keduanya sudah memberi celengan izin 10.
abstract contract Dasar {
    TokenBiasa token = new TokenBiasa();
    CelenganToken celengan = new CelenganToken(IERC20(address(token)));
    Dompet ani = new Dompet();
    Dompet budi = new Dompet();
    Dompet citra = new Dompet();
    uint256 mulai = block.timestamp;

    function setUp() public {
        siapkan(address(token), address(celengan), ani);
        siapkan(address(token), address(celengan), budi);
    }

    function siapkan(address t, address c, Dompet siapa) internal {
        TokenBiasa(t).cetak(address(siapa), 10 ether);
        boleh("persiapan approve", siapa, t, abi.encodeCall(IERC20.approve, (c, 10 ether)));
    }

    function setor(Dompet siapa, uint256 value, string memory apa) internal {
        boleh(apa, siapa, address(celengan), abi.encodeCall(celengan.setor, (value)));
    }

    function kunciTujuhHari(Dompet siapa, string memory apa) internal {
        boleh(apa, siapa, address(celengan), abi.encodeCall(celengan.kunci, (7 days)));
    }

    /// Kode awal belum menjadi ERC20, jadi fungsi token dipanggil lewat interface dan bisa gagal.
    function share(Dompet siapa) internal view returns (uint256) {
        try IERC20(address(celengan)).balanceOf(address(siapa)) returns (uint256 n) {
            return n;
        } catch {
            revert("CelenganToken belum punya balanceOf. Apakah sudah menjadi turunan ERC20?");
        }
    }

    function semuaShare() internal view returns (uint256) {
        return IERC20(address(celengan)).totalSupply();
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
        if (data.length == 0) return "revert tanpa pesan. Kalau fungsinya belum ada, kerjakan TODO 1 dulu";
        string[4] memory tanda = ["MasihTerkunci(uint256)", "ERC20InsufficientBalance(address,uint256,uint256)", "ERC20InsufficientAllowance(address,uint256,uint256)", "SafeERC20FailedOperation(address)"];
        for (uint256 i = 0; i < tanda.length; i++) {
            if (bytes4(data) == bytes4(keccak256(bytes(tanda[i])))) return tanda[i];
        }
        if (bytes4(data) == bytes4(keccak256("Panic(uint256)"))) return "Panic, error bawaan Solidity";
        if (bytes4(data) == bytes4(keccak256("Error(string)"))) return "pesan teks, bukan custom error";
        return "error lain yang tidak dikenal tes";
    }
}

/// Menyetor, menarik, dan memindahkan share.
contract ShareTest is Dasar {
    function testSetorMencetakShare() public {
        setor(ani, 5 ether, "Ani menyetor 5");
        cek("Ani menyetor 5, token di celengan", token.balanceOf(address(celengan)), 5 ether);
        cek("Ani menyetor 5 dari 10, token Ani", token.balanceOf(address(ani)), 5 ether);
        cek("Ani menyetor 5, share Ani", share(ani), 5 ether);
        setor(budi, 7 ether, "Budi menyetor 7");
        cek("Budi menyetor 7, share Budi", share(budi), 7 ether);
        cek("Ani 5 dan Budi 7, jumlah semua share", semuaShare(), 12 ether);
    }

    function testSetorTanpaIzinDitolak() public {
        token.cetak(address(citra), 10 ether);
        (bool ok, ) = citra.panggil(address(celengan), abi.encodeCall(celengan.setor, (1 ether)));
        require(!ok, "Citra punya token tetapi belum approve, lalu menyetor 1: seharusnya ditolak, ternyata berhasil");
    }

    function testTarikMengembalikanToken() public {
        setor(ani, 5 ether, "Ani menyetor 5");
        setor(budi, 7 ether, "Budi menyetor 7");
        boleh("Ani menarik 2 dari 5", ani, address(celengan), abi.encodeCall(celengan.tarik, (2 ether)));
        cek("Ani menarik 2, token Ani", token.balanceOf(address(ani)), 7 ether);
        cek("Ani menarik 2 dari 5, share Ani", share(ani), 3 ether);
        cek("Ani menarik 2, jumlah semua share", semuaShare(), 10 ether);
        ditolak("Ani menarik 4 dari 3 share", ani, address(celengan), abi.encodeCall(celengan.tarik, (4 ether)),
            abi.encodeWithSignature("ERC20InsufficientBalance(address,uint256,uint256)", address(ani), 3 ether, 4 ether));
    }

    function testShareBisaPindahLaluDitarik() public {
        setor(ani, 5 ether, "Ani menyetor 5");
        boleh("Ani mengirim 2 share ke Budi", ani, address(celengan), abi.encodeCall(IERC20.transfer, (address(budi), 2 ether)));
        cek("Ani mengirim 2 dari 5 share, share Ani", share(ani), 3 ether);
        cek("Ani mengirim 2 share, share Budi", share(budi), 2 ether);
        boleh("Budi menarik 2 share pemberian Ani", budi, address(celengan), abi.encodeCall(celengan.tarik, (2 ether)));
        cek("Budi menarik 2 share pemberian Ani, token Budi", token.balanceOf(address(budi)), 12 ether);
    }

    function testShareSudahDibakarSaatTokenTiba() public {
        TokenMemanggil t = new TokenMemanggil();
        CelenganToken c = new CelenganToken(IERC20(address(t)));
        DompetPencatat dina = new DompetPencatat();
        siapkan(address(t), address(c), dina);
        boleh("Dina menyetor 5", dina, address(c), abi.encodeCall(c.setor, (5 ether)));
        dina.pasang(IERC20(address(c)));
        boleh("Dina menarik 2 dari 5", dina, address(c), abi.encodeCall(c.tarik, (2 ether)));
        cek("Dina menarik 2 dari 5, share Dina saat token tiba", dina.shareSaatTokenTiba(), 3 ether);
    }

    function testTokenTanpaNilaiKembali() public {
        TokenBisu bisu = new TokenBisu();
        CelenganToken c = new CelenganToken(IERC20(address(bisu)));
        siapkan(address(bisu), address(c), ani);
        boleh("Ani menyetor 5 token yang transferFrom-nya tidak mengembalikan apa pun", ani, address(c), abi.encodeCall(c.setor, (5 ether)));
        cek("Ani menyetor 5 token yang tidak mengembalikan apa pun, token di celengan", bisu.balanceOf(address(c)), 5 ether);
        boleh("Ani menarik 5 token yang transfer-nya tidak mengembalikan apa pun", ani, address(c), abi.encodeCall(c.tarik, (5 ether)));
        cek("Ani menyetor 5 lalu menarik 5, token Ani", bisu.balanceOf(address(ani)), 10 ether);
    }

    function testTokenYangMenjawabFalse() public {
        CelenganToken c = new CelenganToken(IERC20(address(new TokenMenolak())));
        (bool ok, ) = ani.panggil(address(c), abi.encodeCall(c.setor, (5 ether)));
        require(!ok, "Ani menyetor token yang transferFrom-nya menjawab false: seharusnya ditolak, ternyata berhasil");
    }
}

/// Kunci waktu.
contract WaktuTest is Dasar {
    function testKunciMenahanSemuaJalanKeluar() public {
        setor(ani, 5 ether, "Ani menyetor 5");
        setor(budi, 7 ether, "Budi menyetor 7");
        boleh("Ani memberi Citra izin 5 share", ani, address(celengan), abi.encodeCall(IERC20.approve, (address(citra), 5 ether)));
        kunciTujuhHari(ani, "Ani mengunci 7 hari");
        bytes memory terkunci = abi.encodeWithSignature("MasihTerkunci(uint256)", mulai + 7 days);
        ditolak("Ani menarik saat terkunci", ani, address(celengan), abi.encodeCall(celengan.tarik, (1 ether)), terkunci);
        ditolak("Ani mengirim share ke Budi saat terkunci", ani, address(celengan), abi.encodeCall(IERC20.transfer, (address(budi), 1 ether)), terkunci);
        ditolak("Citra memindahkan share Ani yang terkunci", citra, address(celengan), abi.encodeCall(IERC20.transferFrom, (address(ani), address(citra), 1 ether)), terkunci);
        boleh("Budi menarik saat hanya Ani yang terkunci", budi, address(celengan), abi.encodeCall(celengan.tarik, (1 ether)));
    }

    function testKunciTidakMenahanYangMasuk() public {
        setor(budi, 7 ether, "Budi menyetor 7");
        kunciTujuhHari(ani, "Ani mengunci 7 hari");
        setor(ani, 5 ether, "Ani menyetor 5 saat terkunci");
        boleh("Budi mengirim 2 share ke Ani yang terkunci", budi, address(celengan), abi.encodeCall(IERC20.transfer, (address(ani), 2 ether)));
        cek("Ani menyetor 5 dan menerima 2 saat terkunci, share Ani", share(ani), 7 ether);
    }

    function testTerbukaTepatPadaWaktunya() public {
        setor(ani, 5 ether, "Ani menyetor 5");
        kunciTujuhHari(ani, "Ani mengunci 7 hari");
        VM.warp(mulai + 7 days - 1);
        ditolak("Ani menarik satu detik sebelum waktu buka", ani, address(celengan), abi.encodeCall(celengan.tarik, (1 ether)), abi.encodeWithSignature("MasihTerkunci(uint256)", mulai + 7 days));
        VM.warp(mulai + 7 days);
        boleh("Ani menarik tepat pada waktu buka", ani, address(celengan), abi.encodeCall(celengan.tarik, (1 ether)));
    }
}
