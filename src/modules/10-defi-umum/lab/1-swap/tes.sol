// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ClubPool} from "./Lab.sol";
import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

interface Vm {
    function warp(uint256) external;
}

/// Memberi tahu pengirim dan penerima setiap kali token berpindah.
contract TokenUji is ERC20 {
    constructor(string memory nama) ERC20(nama, nama) {}

    function cetak(address ke, uint256 jumlah) external {
        _mint(ke, jumlah);
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        _kabari(from);
        _kabari(to);
    }

    function _kabari(address siapa) private {
        if (siapa.code.length == 0) return;
        (bool ok,) = siapa.call(abi.encodeWithSignature("tokenBerpindah()"));
        ok; // boleh tidak punya fungsi ini
    }
}

/// Pengguna. Bisa memanggil fungsi apa pun, dan mencatat cadangan pool saat tokennya pertama kali berpindah.
contract Orang {
    ClubPool immutable pool;
    IERC20 immutable hype;
    IERC20 immutable club;
    bytes32 public catatan;

    constructor(ClubPool pool_, IERC20 hype_, IERC20 club_) {
        pool = pool_;
        hype = hype_;
        club = club_;
        hype_.approve(address(pool_), type(uint256).max);
        club_.approve(address(pool_), type(uint256).max);
    }

    function panggil(bytes calldata data) external returns (bool, bytes memory) {
        catatan = 0;
        return address(pool).call(data);
    }

    function setujui(IERC20 token) external {
        token.approve(address(pool), type(uint256).max);
    }

    function tokenBerpindah() external {
        if (catatan == 0) catatan = keccak256(abi.encode(pool.hypeReserve(), pool.clubReserve()));
    }
}

contract TesLab {
    Vm constant vm = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);

    // Menjual 10.000 CLUB ke pool berisi 1.000 HYPE dan 40.000 CLUB, dengan fee 0,3%.
    uint256 constant HASIL = 199519711827096257754;
    // Arah sebaliknya: menjual 100 HYPE.
    uint256 constant HASIL_BALIK = 3626443575520596526325;

    TokenUji immutable hype = new TokenUji("HYPE");
    TokenUji immutable club = new TokenUji("CLUB");
    ClubPool immutable pool;
    Orang immutable ani;
    uint256 immutable besok;

    constructor() {
        pool = new ClubPool(hype, club);
        ani = new Orang(pool, hype, club);
        besok = block.timestamp + 1 days;
        hype.cetak(address(this), 1_000 ether);
        club.cetak(address(this), 40_000 ether);
        hype.approve(address(pool), type(uint256).max);
        club.approve(address(pool), type(uint256).max);
        pool.open(1_000 ether, 40_000 ether);
        hype.cetak(address(ani), 1_000 ether);
        club.cetak(address(ani), 100_000 ether);
    }

    // Aturan 1: getAmountOut

    function test_1a_rumus_dengan_fee() external view {
        uint256 hasil = pool.getAmountOut(10_000 ether, 40_000 ether, 1_000 ether);
        require(hasil != 0, "getAmountOut masih mengembalikan 0. Tulis rumusnya di aturan 1.");
        require(hasil != 200 ether, "Hasilnya 200 HYPE, yaitu hasil tanpa fee. Potong 0,3% dari amountIn di dalam rumus, dan tetap bagi paling akhir.");
        require(
            hasil != 249.25 ether,
            "Hasilnya 249,25 HYPE. Itu harga lama dikali jumlah. Penyebutnya harus isi pool sesudah token masuk."
        );
        require(
            hasil != 199.4 ether,
            "Hasilnya 199,4 HYPE. Fee-mu dipotong dari token yang keluar. Potong dari token yang masuk."
        );
        require(hasil <= HASIL, "getAmountOut memberi lebih dari 199,5197 HYPE. Periksa rumus dan arah pembulatan.");
        require(hasil == HASIL, "Menjual 10.000 CLUB seharusnya menghasilkan 199,5197 HYPE. Kalikan dulu, bagi terakhir.");
    }

    function test_1b_dibulatkan_ke_bawah() external view {
        require(pool.getAmountOut(10_000 ether, 40_000 ether, 1_000 ether) != 0, "Kerjakan test_1a dulu.");
        require(
            pool.getAmountOut(10, 100, 10) == 0,
            "getAmountOut(10, 100, 10) bernilai 0,9 dan harus menjadi 0. Sisa pembagian menjadi milik pool."
        );
    }

    function test_1c_pool_tidak_bisa_kosong() external view {
        require(pool.getAmountOut(10_000 ether, 40_000 ether, 1_000 ether) != 0, "Kerjakan test_1a dulu.");
        require(
            pool.getAmountOut(1e30, 40_000 ether, 1_000 ether) < 1_000 ether,
            "Masukan yang sangat besar mengeluarkan semua isi pool. Penyebutnya harus ikut membesar."
        );
    }

    // Aturan 2: swap ke dua arah

    function test_2a_jual_club() external {
        _aturan1();
        _tukar(club, 10_000 ether);
        require(club.balanceOf(address(ani)) == 90_000 ether, "Sesudah swap, 10.000 CLUB milik Ani harus pindah ke pool.");
        require(
            hype.balanceOf(address(ani)) == 1_000 ether + HASIL,
            "Ani menjual 10.000 CLUB, dan harus menerima 199,5197 HYPE. Periksa urutan argumen getAmountOut dan transfer keluarnya."
        );
        _cocok();
    }

    function test_2b_jual_hype() external {
        _aturan1();
        _tukar(hype, 100 ether);
        require(hype.balanceOf(address(ani)) == 900 ether, "Sesudah swap, 100 HYPE milik Ani harus pindah ke pool.");
        require(
            club.balanceOf(address(ani)) == 100_000 ether + HASIL_BALIK,
            "Ani menjual 100 HYPE, dan harus menerima 3.626,4436 CLUB. Untuk arah ini, cadangan masuknya hypeReserve."
        );
        _cocok();
    }

    function test_2c_token_lain_ditolak() external {
        _aturan1();
        TokenUji asing = new TokenUji("ASING");
        asing.cetak(address(ani), 10_000 ether);
        ani.setujui(asing);
        _ditolak(
            asing,
            10_000 ether,
            0,
            besok,
            abi.encodeWithSelector(ClubPool.UnknownToken.selector, asing),
            "swap dengan token selain HYPE dan CLUB harus gagal dengan UnknownToken(tokenIn)."
        );
    }

    function test_2d_kiriman_langsung_tidak_menggeser_harga() external {
        _aturan1();
        club.cetak(address(pool), 40_000 ether);
        uint256 dapat = _tukar(club, 10_000 ether);
        require(
            dapat == HASIL,
            "Sesudah ada yang mengirim 40.000 CLUB langsung ke pool, hasil swap berubah. Pakai hypeReserve dan clubReserve, bukan balanceOf."
        );
    }

    function test_2e_catatan_diubah_sebelum_token_keluar() external {
        _aturan1();
        _tukar(club, 10_000 ether);
        require(
            _sudahDicatat(),
            "Ani menjual CLUB. Saat token pertama berpindah, cadangan belum selesai diubah. Ubah keduanya sebelum transferFrom dan transfer."
        );
        _tukar(hype, 100 ether);
        require(
            _sudahDicatat(),
            "Ani menjual HYPE. Saat token pertama berpindah, cadangan belum selesai diubah. Ubah keduanya sebelum transferFrom dan transfer."
        );
    }

    function test_2f_k_tidak_pernah_turun() external {
        _aturan1();
        uint256 k = pool.hypeReserve() * pool.clubReserve();
        for (uint256 i; i < 4; i++) {
            i % 2 == 0 ? _tukar(club, 7_777 ether + i) : _tukar(hype, 123 ether + i);
            uint256 baru = pool.hypeReserve() * pool.clubReserve();
            require(baru > k, "hypeReserve * clubReserve harus naik sesudah setiap swap, karena fee tinggal di pool.");
            k = baru;
        }
    }

    // Aturan 3: batas hasil

    function test_3a_hasil_di_bawah_batas_ditolak() external {
        uint256 dapat = _aturan2();
        _ditolak(
            club,
            10_000 ether,
            dapat + 1,
            besok,
            abi.encodeWithSelector(ClubPool.TooLittleOut.selector, dapat, dapat + 1),
            "Hasilnya kurang 1 wei dari minAmountOut, jadi swap harus gagal dengan TooLittleOut(amountOut, minAmountOut)."
        );
        dapat = pool.getAmountOut(100 ether, pool.hypeReserve(), pool.clubReserve());
        _ditolak(
            hype,
            100 ether,
            dapat + 1,
            besok,
            abi.encodeWithSelector(ClubPool.TooLittleOut.selector, dapat, dapat + 1),
            "minAmountOut belum berlaku saat Ani menjual HYPE. Periksa di luar cabang token, supaya kedua arah ikut."
        );
    }

    function test_3b_hasil_tepat_di_batas_diterima() external {
        uint256 dapat = _aturan2();
        (bool ok,) = _coba(club, 10_000 ether, dapat, besok);
        require(ok, "Hasil yang tepat sama dengan minAmountOut harus diterima.");
    }

    // Aturan 4: batas waktu

    function test_4a_lewat_batas_waktu_ditolak() external {
        _aturan2();
        uint256 batas = block.timestamp + 10 minutes;
        vm.warp(batas + 1);
        _ditolak(
            club,
            10_000 ether,
            0,
            batas,
            abi.encodeWithSelector(ClubPool.Expired.selector, batas),
            "Satu detik sesudah deadline, swap harus gagal dengan Expired(deadline)."
        );
        _ditolak(
            hype,
            100 ether,
            0,
            batas,
            abi.encodeWithSelector(ClubPool.Expired.selector, batas),
            "deadline belum berlaku saat Ani menjual HYPE. Periksa di luar cabang token, supaya kedua arah ikut."
        );
    }

    function test_4b_tepat_di_batas_waktu_diterima() external {
        _aturan2();
        (bool ok,) = _coba(club, 10_000 ether, 0, block.timestamp);
        require(ok, "Tepat pada detik deadline, swap masih diterima.");
    }

    // Alat bantu

    function _aturan1() private view {
        require(pool.getAmountOut(10_000 ether, 40_000 ether, 1_000 ether) == HASIL, "Selesaikan aturan 1 dulu.");
    }

    /// Mencoba kedua arah, lalu mengembalikan hasil yang diharapkan untuk 10.000 CLUB berikutnya.
    function _aturan2() private returns (uint256) {
        _aturan1();
        uint256 sebelum = hype.balanceOf(address(ani));
        (bool ok1,) = _coba(hype, 1 ether, 0, besok);
        (bool ok2,) = _coba(club, 1 ether, 0, besok);
        bool cocok = pool.hypeReserve() == hype.balanceOf(address(pool)) && pool.clubReserve() == club.balanceOf(address(pool));
        uint256 sesudah = hype.balanceOf(address(ani));
        require(
            ok1 && ok2 && cocok && sesudah > sebelum - 1 ether && sesudah < sebelum,
            "Selesaikan aturan 2 dulu."
        );
        return pool.getAmountOut(10_000 ether, pool.clubReserve(), pool.hypeReserve());
    }

    function _coba(IERC20 token, uint256 jumlah, uint256 batas, uint256 deadline) private returns (bool, bytes memory) {
        return ani.panggil(abi.encodeCall(ClubPool.swap, (token, jumlah, batas, deadline)));
    }

    function _tukar(IERC20 token, uint256 jumlah) private returns (uint256) {
        (bool ok, bytes memory data) = _coba(token, jumlah, 0, besok);
        require(
            keccak256(data) != keccak256(abi.encodeWithSignature("Panic(uint256)", 0x11)),
            "swap gagal karena angkanya turun di bawah nol. Cadangan token yang masuk bertambah, dan cadangan token yang keluar berkurang."
        );
        if (!ok) {
            assembly {
                revert(add(data, 32), mload(data))
            }
        }
        uint256 dapat = abi.decode(data, (uint256));
        require(dapat != 0, "swap masih mengembalikan 0. Isi amountOut dengan getAmountOut, tanpa menulis uint256 lagi di depannya.");
        return dapat;
    }

    function _ditolak(
        IERC20 token,
        uint256 jumlah,
        uint256 batas,
        uint256 deadline,
        bytes memory galat,
        string memory pesan
    ) private {
        (bool ok, bytes memory data) = _coba(token, jumlah, batas, deadline);
        require(!ok && keccak256(data) == keccak256(galat), pesan);
    }

    function _sudahDicatat() private view returns (bool) {
        return ani.catatan() == keccak256(abi.encode(pool.hypeReserve(), pool.clubReserve()));
    }

    function _cocok() private view {
        require(
            pool.hypeReserve() == hype.balanceOf(address(pool)) && pool.clubReserve() == club.balanceOf(address(pool)),
            "Sesudah swap, hypeReserve dan clubReserve harus sama dengan token yang ada di pool. Tambahkan amountIn penuh, termasuk fee."
        );
    }
}
