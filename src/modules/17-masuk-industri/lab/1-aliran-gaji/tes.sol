// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {PayStream} from "./Lab.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

interface Vm {
    function warp(uint256) external;
}

/// 6 desimal, seperti USDC.
contract Dolar is ERC20 {
    constructor() ERC20("Dolar latihan", "pUSD") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function cetak(address ke, uint256 jumlah) external {
        _mint(ke, jumlah);
    }
}

contract Orang {
    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory hasil) {
        return ke.call(data);
    }
}

contract TesLab {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint64 constant HARI = 1 days;
    uint256 constant GAJI = 100e6;

    Dolar uang;
    PayStream s;
    Orang kantor = new Orang();
    Orang ani = new Orang();
    Orang budi = new Orang();
    uint64 t0;

    function setUp() public {
        t0 = uint64(block.timestamp);
        uang = new Dolar();
        s = new PayStream(uang);
        uang.cetak(address(kantor), 1_000e6);
        _harus(kantor, address(uang), abi.encodeCall(uang.approve, (address(s), type(uint256).max)), "approve gagal");
        // Aliran 0: 100 pUSD untuk Ani selama 30 hari. Aliran 1: 100 pUSD untuk Budi selama 60 hari.
        _buka(ani, t0, t0 + 30 * HARI);
        _buka(budi, t0, t0 + 60 * HARI);
    }

    // Yang sudah benar sejak awal dan harus tetap benar.

    function test_tetap_a_klaim_siapa_saja_uangnya_ke_pekerja() public {
        vm.warp(t0 + 15 * HARI);
        _harus(budi, address(s), abi.encodeCall(s.claim, (0)), "Budi harus bisa memicu klaim untuk Ani");
        require(uang.balanceOf(address(budi)) == 0, "Uang klaim jatuh ke pemanggil");
        require(uang.balanceOf(address(ani)) > 0, "Uang klaim tidak sampai ke pekerja");
    }

    function test_tetap_b_boleh_mulai_di_masa_lampau() public {
        uint256 id = _buka(ani, t0 - 10 * HARI, t0 + 10 * HARI);
        _sama(s.earned(id), 50e6, "Aliran 20 hari yang mulai 10 hari lalu");
    }

    function test_tetap_c_hanya_pemberi_dana_yang_membatalkan() public {
        vm.warp(t0 + 3 * HARI);
        (bool ok,) = budi.panggil(address(s), abi.encodeCall(s.cancel, (0)));
        require(!ok, "Orang lain bisa membatalkan aliran");
    }

    // Laporan 1: aliran selesai, tetapi uangnya kurang.

    function test_1a_aliran_selesai_dibayar_penuh() public {
        vm.warp(t0 + 30 * HARI);
        _klaim(0);
        _sama(uang.balanceOf(address(ani)), GAJI, "Saldo Ani sesudah 30 hari penuh");
    }

    function test_1b_separuh_jalan_separuh_gaji() public {
        vm.warp(t0 + 15 * HARI);
        _sama(s.earned(0), GAJI / 2, "Hak Ani di hari ke-15");
    }

    function test_1c_klaim_bertahap_sama_dengan_sekaligus() public {
        for (uint64 h = 7; h < 30; h += 7) {
            vm.warp(t0 + h * HARI);
            _klaim(0);
        }
        vm.warp(t0 + 30 * HARI);
        _klaim(0);
        _sama(uang.balanceOf(address(ani)), GAJI, "Jumlah semua klaim Ani");
    }

    // Laporan 2: halaman galat sebelum tanggal mulai.

    function test_2_sebelum_mulai_haknya_nol() public {
        uint256 id = _buka(ani, t0 + 5 * HARI, t0 + 35 * HARI);
        try s.earned(id) returns (uint256 hak) {
            _sama(hak, 0, "Hak sebelum tanggal mulai");
        } catch {
            revert("earned() revert sebelum tanggal mulai, seharusnya 0");
        }
    }

    // Laporan 3: klaim Budi gagal sesudah Ani terlambat klaim.

    function test_3a_hak_berhenti_di_total() public {
        vm.warp(t0 + 45 * HARI);
        _sama(s.earned(0), GAJI, "Hak Ani 15 hari sesudah alirannya selesai");
    }

    function test_3b_uang_budi_tidak_terambil() public {
        vm.warp(t0 + 60 * HARI);
        _klaim(0);
        _sama(uang.balanceOf(address(ani)), GAJI, "Ani klaim sesudah hari ke-60");
        _klaim(1);
        _sama(uang.balanceOf(address(budi)), GAJI, "Budi klaim sesudah Ani");
    }

    // Laporan 4: aliran dibatalkan, pekerja tidak dibayar.

    function test_4a_batal_membagi_menurut_waktu() public {
        uint256 awal = uang.balanceOf(address(kantor));
        vm.warp(t0 + 12 * HARI);
        _batal(0);
        _cobaKlaim(0);
        _sama(uang.balanceOf(address(ani)), 40e6, "Ani dibatalkan di hari ke-12 dari 30");
        _sama(uang.balanceOf(address(kantor)) - awal, 60e6, "Uang kembali ke kantor");
    }

    function test_4b_batal_sesudah_sebagian_diklaim() public {
        uint256 awal = uang.balanceOf(address(kantor));
        vm.warp(t0 + 6 * HARI);
        _klaim(0);
        vm.warp(t0 + 12 * HARI);
        _batal(0);
        _cobaKlaim(0);
        _sama(uang.balanceOf(address(ani)), 40e6, "Ani: 20 sudah diklaim, lalu dibatalkan di hari ke-12");
        _sama(uang.balanceOf(address(kantor)) - awal, 60e6, "Uang kembali ke kantor");
    }

    function test_4c_sesudah_batal_hak_tidak_berubah() public {
        vm.warp(t0 + 12 * HARI);
        _batal(0);
        uint256 hak = s.earned(0);
        vm.warp(t0 + 13 * HARI);
        _sama(s.earned(0), hak, "earned() sehari sesudah dibatalkan harus sama dengan saat dibatalkan");
        vm.warp(t0 + 29 * HARI);
        _sama(s.earned(0), hak, "earned() 17 hari sesudah dibatalkan harus sama dengan saat dibatalkan");
        _cobaKlaim(0);
        vm.warp(t0 + 40 * HARI);
        _cobaKlaim(0);
        _sama(uang.balanceOf(address(ani)), 40e6, "Ani klaim lagi lama sesudah dibatalkan");
    }

    // Tidak ada yang melaporkan ini.

    function test_5a_batal_dua_kali_tidak_menguras() public {
        uint256 awal = uang.balanceOf(address(kantor));
        vm.warp(t0 + 12 * HARI);
        _batal(0);
        (bool ok,) = kantor.panggil(address(s), abi.encodeCall(s.cancel, (0)));
        ok; // boleh ditolak, boleh juga berhasil dengan pengembalian 0
        _sama(uang.balanceOf(address(kantor)) - awal, 60e6, "Uang kantor sesudah membatalkan dua kali");
    }

    function test_5b_batal_sebelum_mulai_mengembalikan_semua() public {
        uint256 id = _buka(ani, t0 + 5 * HARI, t0 + 35 * HARI);
        uint256 awal = uang.balanceOf(address(kantor));
        _batal(id);
        _sama(uang.balanceOf(address(kantor)) - awal, GAJI, "Uang kembali kalau dibatalkan sebelum mulai");
        vm.warp(t0 + 20 * HARI);
        _cobaKlaim(id);
        _sama(uang.balanceOf(address(ani)), 0, "Ani klaim dari aliran yang batal sebelum mulai");
    }

    function test_5c_periode_kosong_atau_terbalik_ditolak() public {
        _tolakPeriode(t0 + 5 * HARI, t0 + 5 * HARI, "Aliran 0 detik harus ditolak dengan BadPeriod");
        _tolakPeriode(t0 + 5 * HARI, t0 + 4 * HARI, "Aliran yang selesai sebelum mulai harus ditolak dengan BadPeriod");
    }

    function test_5d_batal_sesudah_selesai_tidak_mengambil_gaji() public {
        uint256 awal = uang.balanceOf(address(kantor));
        vm.warp(t0 + 45 * HARI);
        (bool ok,) = kantor.panggil(address(s), abi.encodeCall(s.cancel, (0)));
        ok; // boleh ditolak, boleh juga berhasil dengan pengembalian 0
        _cobaKlaim(0);
        _sama(uang.balanceOf(address(ani)), GAJI, "Ani belum klaim, lalu kantor membatalkan sesudah alirannya selesai");
        _sama(uang.balanceOf(address(kantor)), awal, "Uang kantor sesudah membatalkan aliran yang sudah selesai");
    }

    // Pembantu.

    function _buka(Orang untuk, uint64 mulai, uint64 selesai) private returns (uint256) {
        (bool ok, bytes memory hasil) = kantor.panggil(address(s), abi.encodeCall(s.open, (address(untuk), GAJI, mulai, selesai)));
        require(ok, "open() ditolak padahal periodenya sah");
        return abi.decode(hasil, (uint256));
    }

    function _tolakPeriode(uint64 mulai, uint64 selesai, string memory pesan) private {
        (bool ok, bytes memory hasil) = kantor.panggil(address(s), abi.encodeCall(s.open, (address(ani), GAJI, mulai, selesai)));
        require(!ok && bytes4(hasil) == PayStream.BadPeriod.selector, pesan);
    }

    function _klaim(uint256 id) private {
        _harus(ani, address(s), abi.encodeCall(s.claim, (id)), "claim() revert");
    }

    /// Sesudah batal, claim boleh ditolak kalau memang tidak ada sisa. Yang diperiksa adalah saldonya.
    function _cobaKlaim(uint256 id) private {
        (bool ok,) = ani.panggil(address(s), abi.encodeCall(s.claim, (id)));
        ok;
    }

    function _batal(uint256 id) private {
        _harus(kantor, address(s), abi.encodeCall(s.cancel, (id)), "cancel() dari pemberi dana revert");
    }

    function _harus(Orang siapa, address ke, bytes memory data, string memory pesan) private {
        (bool ok,) = siapa.panggil(ke, data);
        require(ok, pesan);
    }

    function _sama(uint256 dapat, uint256 harap, string memory pesan) private pure {
        if (dapat != harap) revert(string.concat(pesan, ". Harapan ", _teks(harap), ", dapat ", _teks(dapat)));
    }

    function _teks(uint256 n) private pure returns (string memory) {
        if (n == 0) return "0";
        bytes memory b;
        for (; n > 0; n /= 10) b = bytes.concat(bytes1(uint8(48 + n % 10)), b);
        return string(b);
    }
}
