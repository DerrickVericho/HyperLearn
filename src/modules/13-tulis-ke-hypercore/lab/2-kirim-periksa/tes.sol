// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {StakeDesk} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

struct Log {
    bytes32[] topics;
    bytes data;
    address emitter;
}

interface Vm {
    function warp(uint256) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function mockCall(address, bytes calldata, bytes calldata) external;
}

contract Orang {
    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory r) {
        return ke.call(data);
    }
}

/// Core tiruan ada di bagian bawah file ini. Aksi dari CoreWriter baru dijalankan saat _majukan() dipanggil,
/// dan aksi yang tidak sah dibuang tanpa galat, seperti di HyperCore.
contract StakeDeskTest {
    using Strings for uint256;

    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant CORE_WRITER = 0x3333333333333333333333333333333333333333;
    address constant BRIDGE = 0x2222222222222222222222222222222222222222;
    uint256 constant MULAI = 1798156800;

    StakeDesk desk;

    // Keadaan Core tiruan untuk alamat desk, 8 desimal.
    uint64 spot;
    uint64 hold;
    uint64 delegated;
    uint64 undelegated;
    uint64 withdrawing;
    uint64 nWithdraw;
    bool ada = true;
    bool tolak;
    uint256 jembatanTerbaca;
    uint256 waktu = MULAI;
    bytes[] antre;

    function setUp() external {
        vm.recordLogs();
        desk = new StakeDesk();
        (bool ok,) = address(desk).call{value: 100 ether}("");
        require(ok, "kontrak harus bisa menerima HYPE");
        _tulis();
    }

    // Aturan 1

    function test_menyeberang() external {
        desk.bridge(10 ether);
        _total(100 ether, "sesudah bridge 10 HYPE, sebelum tiba di Core");
        _belum("settle di transaksi yang sama dengan bridge");
        _majukan(1);
        _sama(spot, 10e8, "HYPE yang tiba di spot Core");
        _total(100 ether, "HYPE sudah tiba, settle belum dipanggil (jangan terhitung dua kali)");
        _hasil(true, "bridge yang sudah tiba");
        _total(100 ether, "sesudah settle bridge");
    }

    function test_bridge_menolak_sisa() external {
        _tolakPanggil(abi.encodeCall(desk.bridge, (1 ether + 1)), StakeDesk.BadAmount.selector, "bridge 1 HYPE + 1 wei: 1 wei itu akan terbakar, harus BadAmount");
        _tolakPanggil(abi.encodeCall(desk.bridge, (0)), StakeDesk.BadAmount.selector, "bridge 0 harus BadAmount");
    }

    function test_bridge_lama_tetap_milik_kita() external {
        desk.bridge(10 ether);
        _waktu(3600);
        _belum("bridge belum tiba sesudah 1 jam: jangan ditandai gagal, uangnya masih di jalan");
        _total(100 ether, "bridge belum tiba sesudah 1 jam");
        spot += 1e8;
        _tulis();
        _belum("orang lain mengirim 1 HYPE ke spot kontrak, padahal yang ditunggu 10. Bandingkan kenaikannya dengan jumlah kirimanmu");
        _majukan(1);
        _hasil(true, "bridge yang terlambat");
        _total(101 ether, "bridge terlambat yang sudah tiba, ditambah 1 HYPE dari orang lain");
    }

    function test_antrean_staking_cair_saat_bridge() external {
        withdrawing = 20e8;
        nWithdraw = 1;
        _tulis();
        _total(120 ether, "20 HYPE di antrean staking");
        desk.bridge(10 ether);
        (spot, withdrawing, nWithdraw) = (20e8, 0, 0);
        _tulis();
        _total(120 ether, "antrean staking cair ke spot saat bridge masih di jalan");
        _belum("spot naik karena antrean staking cair, bukan karena bridge tiba");
    }

    // Aturan 2 dan 3

    function test_stake_berhasil() external {
        _isiCore(50e8, 0);
        desk.stake(30e8);
        _payload(4, 30e8, "stake 30 HYPE");
        _total(150 ether, "stake dikirim, belum jalan");
        _belum("settle di transaksi yang sama dengan stake");
        _majukan(1);
        _total(150 ether, "stake sudah jalan, settle belum dipanggil");
        _hasil(true, "stake yang berhasil");
        _sama(undelegated, 30e8, "saldo staking");
        _total(150 ether, "sesudah settle stake");
    }

    function test_stake_gagal() external {
        _isiCore(50e8, 0);
        tolak = true;
        desk.stake(30e8);
        _majukan(1);
        _belum("stake belum terlihat 1 detik sesudah dikirim: belum tentu gagal");
        _waktu(58);
        _belum("59 detik sesudah dikirim, MAX_WAIT 60");
        _waktu(1);
        _hasil(false, "stake yang dibuang HyperCore, tepat 60 detik sesudah dikirim (MAX_WAIT)");
        _total(150 ether, "sesudah stake gagal");
        tolak = false;
        desk.stake(30e8);
        _majukan(1);
        _hasil(true, "stake ulang sesudah yang pertama gagal");
    }

    function test_unstake_berhasil() external {
        _isiCore(5e8, 40e8);
        desk.unstake(15e8);
        _payload(5, 15e8, "unstake 15 HYPE");
        _belum("settle di transaksi yang sama dengan unstake");
        _majukan(1);
        _total(145 ether, "15 HYPE pindah ke antrean 7 hari, tetap milik kontrak");
        _hasil(true, "unstake yang berhasil");
        _sama(withdrawing, 15e8, "antrean penarikan");
        _boleh(abi.encodeCall(desk.unstake, (25e8)), "unstake seluruh sisa 25 HYPE");
    }

    function test_unstake_gagal() external {
        // Batas nyata: paling banyak 5 penarikan staking yang menunggu.
        (undelegated, withdrawing, nWithdraw) = (40e8, 5e8, 5);
        _tulis();
        desk.unstake(15e8);
        _majukan(1);
        _belum("unstake belum terlihat 1 detik sesudah dikirim: belum tentu gagal");
        _waktu(59);
        _hasil(false, "unstake keenam, dibuang HyperCore");
        _total(145 ether, "sesudah unstake gagal");
    }

    function test_berhasil_walau_diperiksa_terlambat() external {
        _isiCore(50e8, 0);
        desk.stake(30e8);
        _majukan(1);
        _waktu(1 days);
        _hasil(true, "stake berhasil yang baru diperiksa sehari kemudian");
    }

    function test_kiriman_orang_lain_tidak_menutupi_hasil() external {
        _isiCore(50e8, 0);
        desk.stake(30e8);
        spot += 30e8; // orang lain mengirim 30 HYPE ke spot kontrak
        _majukan(1);
        _hasil(true, "stake berhasil, tetapi spot kembali ke angka semula karena ada kiriman masuk 30 HYPE. Pilih saldo yang hanya berubah oleh aksimu");
        _total(180 ether, "sesudah kiriman orang lain");
    }

    function test_satu_kiriman_pada_satu_waktu() external {
        _isiCore(50e8, 50e8);
        desk.stake(1e8);
        _tolakPanggil(abi.encodeCall(desk.stake, (1e8)), StakeDesk.Busy.selector, "stake kedua sebelum settle harus Busy");
        _tolakPanggil(abi.encodeCall(desk.unstake, (1e8)), StakeDesk.Busy.selector, "unstake saat stake menunggu harus Busy");
        _tolakPanggil(abi.encodeCall(desk.bridge, (1 ether)), StakeDesk.Busy.selector, "bridge saat stake menunggu harus Busy");
        _majukan(1);
        _hasil(true, "stake pertama");
        _tolakPanggil(abi.encodeCall(desk.settle, ()), StakeDesk.NothingPending.selector, "settle kedua harus NothingPending");
    }

    function test_periksa_saldo_sebelum_mengirim() external {
        _isiCore(50e8, 7e8);
        hold = 20e8;
        _tulis();
        _tolakPanggil(abi.encodeCall(desk.stake, (30e8 + 1)), StakeDesk.NotEnough.selector, "20 dari 50 HYPE tertahan order, stake 30,00000001 harus NotEnough");
        _tolakPanggil(abi.encodeCall(desk.unstake, (7e8 + 1)), StakeDesk.NotEnough.selector, "unstake melebihi saldo staking harus NotEnough");
        _tolakPanggil(abi.encodeCall(desk.stake, (0)), StakeDesk.BadAmount.selector, "stake 0 harus BadAmount");
        _tolakPanggil(abi.encodeCall(desk.unstake, (0)), StakeDesk.BadAmount.selector, "unstake 0 harus BadAmount");
        (bool ok,) = address(desk).call(abi.encodeCall(desk.bridge, (101 ether)));
        require(!ok, "bridge 101 HYPE padahal kontrak hanya punya 100: harus revert, supaya tidak meninggalkan catatan untuk uang yang tidak pernah dikirim");
        _boleh(abi.encodeCall(desk.stake, (30e8)), "stake seluruh 30 HYPE yang tidak tertahan");
    }

    function test_akun_core_belum_ada() external {
        _isiCore(50e8, 50e8);
        ada = false;
        _tulis();
        _tolakPanggil(abi.encodeCall(desk.stake, (1e8)), StakeDesk.NoCoreAccount.selector, "stake tanpa akun Core harus NoCoreAccount");
        _tolakPanggil(abi.encodeCall(desk.unstake, (1e8)), StakeDesk.NoCoreAccount.selector, "unstake tanpa akun Core harus NoCoreAccount");
        _tolakPanggil(abi.encodeCall(desk.bridge, (1 ether)), StakeDesk.NoCoreAccount.selector, "bridge tanpa akun Core harus NoCoreAccount");
    }

    function test_akses() external {
        _isiCore(50e8, 50e8);
        Orang budi = new Orang();
        _tolakDari(budi, abi.encodeCall(desk.stake, (1e8)), "stake");
        _tolakDari(budi, abi.encodeCall(desk.unstake, (1e8)), "unstake");
        _tolakDari(budi, abi.encodeCall(desk.bridge, (1 ether)), "bridge");
        desk.stake(1e8);
        _majukan(1);
        (bool ok, bytes memory r) = budi.panggil(address(desk), abi.encodeCall(desk.settle, ()));
        require(ok && abi.decode(r, (bool)), "settle harus bisa dipanggil siapa pun, supaya pemilik yang hilang tidak menahan kontrak");
    }

    function test_total_menghitung_semua_tempat() external {
        (spot, hold, delegated, undelegated, withdrawing, nWithdraw) = (1e8, 5e7, 2e8, 4e8, 8e8, 1);
        _tulis();
        _total(115 ether, "100 di EVM, 1 spot (0,5 tertahan), 2 didelegasikan, 4 bebas, 8 di antrean");
    }

    // Pembanding

    function _hasil(bool mau, string memory apa) private {
        (bool ok, bytes memory r) = address(desk).call(abi.encodeCall(desk.settle, ()));
        require(ok, string.concat("settle tidak boleh revert: ", apa));
        require(abi.decode(r, (bool)) == mau, string.concat(mau ? "settle harus true: " : "settle harus false: ", apa));
    }

    function _boleh(bytes memory data, string memory apa) private {
        (bool ok,) = address(desk).call(data);
        require(ok, string.concat("tidak boleh revert: ", apa));
    }

    function _belum(string memory apa) private {
        _tolakPanggil(abi.encodeCall(desk.settle, ()), StakeDesk.StillWaiting.selector, string.concat("harus StillWaiting: ", apa));
    }

    function _tolakPanggil(bytes memory data, bytes4 galat, string memory apa) private {
        (bool ok, bytes memory r) = address(desk).call(data);
        require(!ok && bytes4(r) == galat, apa);
    }

    function _tolakDari(Orang o, bytes memory data, string memory apa) private {
        (bool ok, bytes memory r) = o.panggil(address(desk), data);
        require(!ok && bytes4(r) == StakeDesk.NotOwner.selector, string.concat(apa, " dari orang lain harus NotOwner"));
    }

    function _total(uint256 mau, string memory apa) private view {
        _sama(desk.totalHype(), mau, string.concat("totalHype, ", apa));
    }

    function _sama(uint256 a, uint256 b, string memory apa) private pure {
        require(a == b, string.concat(apa, ": ", a.toString(), ", seharusnya ", b.toString()));
    }

    function _payload(uint24 id, uint64 jumlah, string memory apa) private {
        _baca();
        require(antre.length == 1, string.concat(apa, ": harus tepat satu RawAction, ada ", antre.length.toString()));
        require(keccak256(antre[0]) == keccak256(abi.encodePacked(uint8(1), id, abi.encode(jumlah))), string.concat(apa, ": payload salah. Pakai byte versi, 3 byte nomor aksi ", uint256(id).toString(), ", lalu uint64 dalam satuan Core"));
    }

    // Core tiruan

    function _isiCore(uint64 s, uint64 u) private {
        (spot, undelegated) = (s, u);
        _tulis();
    }

    function _tulis() private {
        vm.mockCall(address(0x801), abi.encode(address(desk), uint64(150)), abi.encode(spot, hold, uint64(0)));
        vm.mockCall(address(0x805), abi.encode(address(desk)), abi.encode(delegated, undelegated, withdrawing, nWithdraw));
        vm.mockCall(address(0x810), abi.encode(address(desk)), abi.encode(ada));
    }

    function _waktu(uint256 detik) private {
        waktu += detik;
        vm.warp(waktu);
    }

    function _baca() private {
        Log[] memory l = vm.getRecordedLogs();
        for (uint256 i; i < l.length; i++) {
            if (l[i].emitter == CORE_WRITER && l[i].topics[1] == bytes32(uint256(uint160(address(desk))))) antre.push(abi.decode(l[i].data, (bytes)));
        }
    }

    /// Transfer EVM ke Core lebih dulu, lalu aksi CoreWriter.
    function _majukan(uint256 detik) private {
        _waktu(detik);
        spot += uint64((BRIDGE.balance - jembatanTerbaca) / 1e10);
        jembatanTerbaca = BRIDGE.balance;
        _baca();
        for (uint256 i; i < antre.length; i++) _jalankan(antre[i]);
        delete antre;
        _tulis();
    }

    function _jalankan(bytes memory p) private {
        if (tolak || !ada || p.length != 36 || p[0] != 0x01 || p[1] != 0 || p[2] != 0) return;
        uint256 n;
        assembly {
            n := mload(add(p, 36))
        }
        if (p[3] == 0x04 && n <= spot - hold) {
            spot -= uint64(n);
            undelegated += uint64(n);
        } else if (p[3] == 0x05 && n <= undelegated && nWithdraw < 5) {
            undelegated -= uint64(n);
            withdrawing += uint64(n);
            nWithdraw++;
        }
    }
}
