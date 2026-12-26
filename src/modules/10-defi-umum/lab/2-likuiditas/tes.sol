// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ClubPool} from "./Lab.sol";
import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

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

/// Pengguna. Bisa memanggil fungsi apa pun, dan mencatat isi pool saat tokennya pertama kali berpindah.
contract Orang {
    ClubPool immutable pool;
    bytes32 public catatan;

    constructor(ClubPool pool_, TokenUji hype, TokenUji club) {
        pool = pool_;
        hype.approve(address(pool_), type(uint256).max);
        club.approve(address(pool_), type(uint256).max);
        hype.cetak(address(this), 10_000 ether);
        club.cetak(address(this), 400_000 ether);
    }

    function panggil(bytes calldata data) external returns (bool, bytes memory) {
        catatan = 0;
        return address(pool).call(data);
    }

    function tokenBerpindah() external {
        if (catatan == 0) catatan = keccak256(abi.encode(pool.hypeReserve(), pool.clubReserve(), pool.totalSupply()));
    }
}

contract TesLab {
    // Akar dari 1.000e18 * 40.000e18.
    uint256 constant AKAR = 6324555320336758663997;

    TokenUji immutable hype = new TokenUji("HYPE");
    TokenUji immutable club = new TokenUji("CLUB");
    ClubPool immutable pool;
    Orang immutable ani; // penyetor pertama
    Orang immutable budi; // penyetor kedua
    Orang immutable citra; // hanya swap

    constructor() {
        pool = new ClubPool(hype, club);
        ani = new Orang(pool, hype, club);
        budi = new Orang(pool, hype, club);
        citra = new Orang(pool, hype, club);
    }

    // Aturan 1: setoran pertama

    function test_1a_share_setoran_pertama() external {
        (bool ok, bytes memory data) = _setor(ani, 1_000 ether, 40_000 ether, 0);
        require(
            ok || keccak256(data) != keccak256(abi.encodeWithSignature("Panic(uint256)", 0x12)),
            "Setoran pertama membagi dengan nol, karena pool masih kosong. Buat cabang untuk totalSupply() == 0."
        );
        _teruskan(ok, data);
        uint256 milik = pool.balanceOf(address(ani));
        require(milik != 0, "Ani belum menerima share. Mulai dari aturan 1.");
        require(
            pool.balanceOf(address(0xdead)) == 1000, "Setoran pertama harus mencetak 1000 share ke LOCK, supaya terkunci."
        );
        require(
            milik != AKAR, "Ani mendapat akar penuh. Kurangi dengan LOCKED_SHARES, karena 1000 share itu untuk LOCK."
        );
        require(
            milik == AKAR - 1000,
            "Ani menyetor 1.000 HYPE dan 40.000 CLUB. Sharenya harus akar dari hasil kalinya, dikurangi 1000."
        );
    }

    function test_1b_token_dan_cadangan_masuk() external {
        _buka();
        require(
            hype.balanceOf(address(pool)) == 1_000 ether && club.balanceOf(address(pool)) == 40_000 ether,
            "Sesudah setoran pertama, pool harus memegang 1.000 HYPE dan 40.000 CLUB."
        );
        _cocok();
        _sudahDicatat(ani);
    }

    function test_1c_minShares_di_setoran_pertama() external {
        _harusGagal(
            ani,
            abi.encodeCall(ClubPool.addLiquidity, (1_000 ether, 40_000 ether, AKAR)),
            abi.encodeWithSelector(ClubPool.TooFewShares.selector, AKAR - 1000, AKAR),
            "minShares harus diperiksa juga di setoran pertama, dengan galat TooFewShares(shares, minShares)."
        );
    }

    // Aturan 2: setoran berikutnya

    function test_2a_sesuai_isi_pool() external {
        _buka();
        _teruskan2(_setor2(budi, 100 ether, 9_000 ether, 0));
        uint256 dibayar = 400_000 ether - club.balanceOf(address(budi));
        require(
            dibayar != 9_000 ether,
            "Budi membayar 9.000 CLUB, yaitu seluruh maxClubIn. Ambil hanya yang sebanding dengan isi pool."
        );
        _bukanLebihSatu(dibayar);
        require(dibayar == 4_000 ether, "Budi menyetor 100 HYPE ke pool berisi 1.000 dan 40.000. Ia harus membayar 4.000 CLUB.");
        require(
            pool.balanceOf(address(budi)) == AKAR / 10, "Budi menambah sepersepuluh isi pool. Sharenya harus 632,4555, dibulatkan ke bawah."
        );
        _cocok();
        _sudahDicatat(budi);
    }

    function test_2b_fee_lama_tidak_ikut_dibagi() external {
        _buka();
        _tukar(citra, club, 10_000 ether);
        _tukar(citra, hype, 200 ether);
        uint256 supply = pool.totalSupply();
        uint256 cadangan = pool.hypeReserve();
        _teruskan2(_setor2(budi, 100 ether, 9_000 ether, 0));
        uint256 porsi = 100 ether * supply / cadangan;
        require(
            pool.balanceOf(address(budi)) != porsi + 1,
            "Share Budi kelebihan 1 wei. Bulatkan share ke bawah, supaya LP lama tidak rugi."
        );
        require(
            pool.balanceOf(address(budi)) == porsi,
            "Sesudah ada fee, share Budi terlalu besar atau kecil. Pakai porsi dari totalSupply(), bukan akar. Akar hanya untuk setoran pertama."
        );
    }

    function test_2c_club_dibulatkan_ke_atas() external {
        _buka();
        _tukar(citra, club, 10_000 ether);
        uint256 h = pool.hypeReserve();
        uint256 c = pool.clubReserve();
        _teruskan2(_setor2(budi, 1, 9_000 ether, 0));
        uint256 dibayar = pool.clubReserve() - c;
        require(dibayar <= c / h + 1, "Untuk 1 wei HYPE, CLUB yang dibayar terlalu banyak.");
        require(
            dibayar == c / h + 1,
            "Untuk 1 wei HYPE, CLUB yang dibayar 62,46 wei dan harus menjadi 63. Bulatkan ke atas, supaya LP lama tidak rugi."
        );
    }

    function test_2d_melebihi_maxClubIn_ditolak() external {
        _buka();
        _harusGagal(
            budi,
            abi.encodeCall(ClubPool.addLiquidity, (100 ether, 4_000 ether - 1, 0)),
            abi.encodeWithSelector(ClubPool.TooMuchClub.selector, 4_000 ether, 4_000 ether - 1),
            "Budi butuh 4.000 CLUB, tapi batasnya kurang 1 wei. Harus gagal dengan TooMuchClub(clubIn, maxClubIn)."
        );
        (bool ok,) = _setor(budi, 100 ether, 4_000 ether, 0);
        require(ok, "clubIn yang tepat sama dengan maxClubIn harus diterima.");
    }

    function test_2e_kurang_dari_minShares_ditolak() external {
        _buka();
        uint256 dapat = AKAR / 10;
        _harusGagal(
            budi,
            abi.encodeCall(ClubPool.addLiquidity, (100 ether, 4_000 ether, dapat + 1)),
            abi.encodeWithSelector(ClubPool.TooFewShares.selector, dapat, dapat + 1),
            "Share Budi kurang 1 wei dari minShares. Harus gagal dengan TooFewShares(shares, minShares)."
        );
        (bool ok,) = _setor(budi, 100 ether, 4_000 ether, dapat);
        require(ok, "Share yang tepat sama dengan minShares harus diterima.");
    }

    function test_2f_kiriman_langsung_tidak_berpengaruh() external {
        _buka();
        club.cetak(address(pool), 40_000 ether);
        _teruskan2(_setor2(budi, 100 ether, 9_000 ether, 0));
        _bukanLebihSatu(400_000 ether - club.balanceOf(address(budi)));
        require(
            club.balanceOf(address(budi)) == 396_000 ether,
            "Ada yang mengirim 40.000 CLUB langsung ke pool, lalu Budi harus membayar lebih dari 4.000 CLUB. Pakai cadangan, bukan balanceOf."
        );
    }

    // Aturan 3: penarikan

    function test_3a_tarik_sesuai_porsi() external {
        _buka();
        _teruskan2(_setor2(budi, 100 ether, 4_001 ether, 0));
        _tukar(citra, club, 10_000 ether);
        uint256 punyaH = hype.balanceOf(address(budi));
        uint256 punyaC = club.balanceOf(address(budi));
        uint256 supply = pool.totalSupply();
        uint256 h = pool.hypeReserve();
        uint256 c = pool.clubReserve();
        uint256 milik = pool.balanceOf(address(budi));
        (uint256 dapatH, uint256 dapatC) = _tarik(budi, milik);
        require(dapatH != 0 && dapatC != 0, "removeLiquidity masih mengembalikan 0. Isi hypeOut dan clubOut.");
        require(
            hype.balanceOf(address(budi)) == punyaH + dapatH && club.balanceOf(address(budi)) == punyaC + dapatC,
            "Budi harus menerima hypeOut dan clubOut. Kirim kedua tokennya."
        );
        require(
            dapatH <= milik * h / supply && dapatC <= milik * c / supply,
            "Budi menerima lebih dari porsinya. Hitung dengan totalSupply() sebelum share dibakar, dan bulatkan ke bawah."
        );
        require(
            dapatH == milik * h / supply && dapatC == milik * c / supply,
            "Hasil Budi terlalu kecil. Ia harus menerima shares * cadangan / totalSupply() untuk tiap token."
        );
        _cocok();
        _sudahDicatat(budi);

        hype.cetak(address(pool), 100 ether);
        club.cetak(address(pool), 4_000 ether);
        milik = pool.balanceOf(address(ani)) / 2;
        supply = pool.totalSupply();
        h = milik * pool.hypeReserve() / supply;
        c = milik * pool.clubReserve() / supply;
        (dapatH, dapatC) = _tarik(ani, milik);
        require(
            dapatH == h && dapatC == c,
            "Ada yang mengirim token langsung ke pool, lalu hasil tarik Ani berubah. Pakai cadangan, bukan balanceOf."
        );
    }

    function test_3b_share_dibakar() external {
        _buka();
        uint256 milik = pool.balanceOf(address(ani));
        _tarik(ani, milik / 2);
        require(
            pool.balanceOf(address(ani)) == milik - milik / 2,
            "Ani menarik setengah, tapi sharenya tidak berkurang setengah. Bakar share yang ditukar."
        );
    }

    function test_3c_batas_tarik_untuk_dua_token() external {
        _buka();
        uint256 milik = pool.balanceOf(address(ani)) / 2;
        uint256 h = milik * 1_000 ether / pool.totalSupply();
        uint256 c = milik * 40_000 ether / pool.totalSupply();
        _harusGagal(
            ani,
            abi.encodeCall(ClubPool.removeLiquidity, (milik, h + 1, 0)),
            abi.encodeWithSelector(ClubPool.TooLittleOut.selector, h, h + 1),
            "HYPE yang keluar kurang 1 wei dari minHypeOut. Harus gagal dengan TooLittleOut(hypeOut, minHypeOut)."
        );
        _harusGagal(
            ani,
            abi.encodeCall(ClubPool.removeLiquidity, (milik, 0, c + 1)),
            abi.encodeWithSelector(ClubPool.TooLittleOut.selector, c, c + 1),
            "CLUB yang keluar kurang 1 wei dari minClubOut. Harus gagal dengan TooLittleOut(clubOut, minClubOut)."
        );
        (bool ok,) = ani.panggil(abi.encodeCall(ClubPool.removeLiquidity, (milik, h, c)));
        require(ok, "Hasil yang tepat sama dengan kedua batasnya harus diterima.");
    }

    function test_3d_semua_keluar_lalu_masuk_lagi() external {
        _buka();
        _tarik(ani, pool.balanceOf(address(ani)));
        require(pool.totalSupply() == 1000, "Sesudah Ani menarik semuanya, hanya 1000 share terkunci yang tersisa.");
        (bool ok,) = _setor(budi, 100 ether, 5_000 ether, 1);
        require(ok && pool.balanceOf(address(budi)) != 0, "Sesudah semua LP keluar, Budi harus tetap bisa menyetor lagi.");
        _cocok();
    }

    // Alat bantu

    function _setor(Orang o, uint256 h, uint256 maks, uint256 min) private returns (bool, bytes memory) {
        return o.panggil(abi.encodeCall(ClubPool.addLiquidity, (h, maks, min)));
    }

    struct Hasil {
        bool ok;
        bytes data;
    }

    function _setor2(Orang o, uint256 h, uint256 maks, uint256 min) private returns (Hasil memory r) {
        (r.ok, r.data) = _setor(o, h, maks, min);
    }

    function _teruskan2(Hasil memory r) private pure {
        _teruskan(r.ok, r.data);
    }

    function _buka() private {
        (bool ok,) = _setor(ani, 1_000 ether, 40_000 ether, 0);
        require(
            ok && pool.totalSupply() == AKAR && pool.balanceOf(address(0xdead)) == 1000
                && pool.hypeReserve() == 1_000 ether && pool.clubReserve() == 40_000 ether,
            "Selesaikan aturan 1 dulu: share, share terkunci, dan kedua cadangan."
        );
    }

    function _tukar(Orang o, IERC20 token, uint256 jumlah) private {
        (bool ok, bytes memory data) =
            o.panggil(abi.encodeCall(ClubPool.swap, (token, jumlah, 0, block.timestamp)));
        _teruskan(ok, data);
    }

    function _tarik(Orang o, uint256 jumlah) private returns (uint256, uint256) {
        (bool ok, bytes memory data) = o.panggil(abi.encodeCall(ClubPool.removeLiquidity, (jumlah, 0, 0)));
        _teruskan(ok, data);
        return abi.decode(data, (uint256, uint256));
    }

    function _teruskan(bool ok, bytes memory data) private pure {
        if (ok) return;
        assembly {
            revert(add(data, 32), mload(data))
        }
    }

    function _harusGagal(Orang o, bytes memory panggilan, bytes memory galat, string memory pesan) private {
        (bool ok, bytes memory data) = o.panggil(panggilan);
        require(!ok && keccak256(data) == keccak256(galat), pesan);
    }

    function _bukanLebihSatu(uint256 dibayar) private pure {
        require(
            dibayar != 4_000 ether + 1,
            "Budi membayar 1 wei lebih dari 4.000 CLUB. Kalau pembagiannya sudah pas, jangan ditambah 1. Pakai Math.mulDiv dengan Rounding.Ceil."
        );
    }

    function _sudahDicatat(Orang o) private view {
        require(
            o.catatan() == keccak256(abi.encode(pool.hypeReserve(), pool.clubReserve(), pool.totalSupply())),
            "Saat token pertama berpindah, cadangan atau share belum selesai diubah. Ubah semuanya sebelum transfer."
        );
    }

    function _cocok() private view {
        require(
            pool.hypeReserve() == hype.balanceOf(address(pool)) && pool.clubReserve() == club.balanceOf(address(pool)),
            "hypeReserve dan clubReserve harus sama dengan token yang ada di pool. Ubah keduanya setiap token masuk atau keluar."
        );
    }
}
