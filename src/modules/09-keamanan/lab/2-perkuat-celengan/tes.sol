// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {TokenJar} from "./Lab.sol";
import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

contract TokenBiasa is ERC20 {
    constructor() ERC20("Biasa", "BIASA") {}

    function cetak(address ke, uint256 jumlah) external {
        _mint(ke, jumlah);
    }
}

/// Memotong 1% dari setiap transfer.
contract TokenBerbiaya is TokenBiasa {
    function _update(address from, address to, uint256 value) internal override {
        if (from == address(0)) return super._update(from, to, value);
        uint256 biaya = value / 100;
        super._update(from, to, value - biaya);
        super._update(from, address(0), biaya);
    }
}

/// Memberi tahu pengirim sebelum token pindah, dan penerima sesudahnya.
contract TokenMemanggil is TokenBiasa {
    function _update(address from, address to, uint256 value) internal override {
        _kabari(from, "tokenAkanPergi()");
        super._update(from, to, value);
        _kabari(to, "tokenTiba()");
    }

    function _kabari(address siapa, string memory fungsi) private {
        if (siapa.code.length == 0) return;
        (bool ok,) = siapa.call(abi.encodeWithSignature(fungsi));
        ok; // penerima boleh tidak punya fungsi ini
    }
}

/// Pengguna. Bisa memanggil fungsi apa pun, dan bisa menyelipkan satu panggilan di tengah transfer token.
contract Orang {
    address tujuan;
    bytes saatPergi;
    bytes saatTiba;
    bool public selipanBerhasil;

    function panggil(address ke, bytes calldata data) external returns (bool ok, bytes memory hasil) {
        return ke.call(data);
    }

    function selipkan(address ke, bytes calldata pergi, bytes calldata tiba) external {
        (tujuan, saatPergi, saatTiba) = (ke, pergi, tiba);
    }

    function tokenAkanPergi() external {
        bytes memory data = saatPergi;
        delete saatPergi;
        if (data.length > 0) (selipanBerhasil,) = tujuan.call(data);
    }

    function tokenTiba() external {
        bytes memory data = saatTiba;
        delete saatTiba;
        if (data.length > 0) (selipanBerhasil,) = tujuan.call(data);
    }
}

contract TesLab {
    uint256 constant BIASA = 0;
    uint256 constant BERBIAYA = 1;
    uint256 constant MEMANGGIL = 2;

    Orang ani;
    Orang budi;
    Orang penjaga;
    Orang asing;
    TokenBiasa token;
    TokenJar jar;
    TokenBiasa[3] semuaToken;
    TokenJar[3] semuaJar;

    /// Di constructor, bukan setUp, karena deploy di mesin lab punya batas gas yang lebih besar.
    constructor() {
        ani = new Orang();
        budi = new Orang();
        penjaga = new Orang();
        asing = new Orang();
        semuaToken[BIASA] = new TokenBiasa();
        semuaToken[BERBIAYA] = new TokenBerbiaya();
        semuaToken[MEMANGGIL] = new TokenMemanggil();
        for (uint256 i = 0; i < 3; i++) semuaJar[i] = new TokenJar(semuaToken[i], address(penjaga));
        _pakai(BIASA);
    }

    // ---------------------------------------------------------------- yang tidak boleh rusak

    function test_0_SetorDanTarikBiasa() external {
        _setor(ani, 100);
        _setor(budi, 50);
        _harus(ani, abi.encodeCall(jar.withdraw, (100)), "Ani harus bisa menarik semua miliknya");
        require(token.balanceOf(address(ani)) == 100, "Ani harus menerima 100");
        require(jar.balanceOf(address(ani)) == 0 && jar.totalSaved() == 50, "catatan sesudah tarik salah");
        (bool ok,) = budi.panggil(address(jar), abi.encodeCall(jar.withdraw, (51)));
        require(!ok, "Budi menyimpan 50, jadi menarik 51 harus ditolak");
    }

    // ---------------------------------------------------------------- aturan 1

    function test_1a_OrangAsingDitolak() external {
        bytes memory bukanOwner = abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(asing));
        _ditolak(asing, abi.encodeCall(jar.setGuardian, (address(asing))), bukanOwner, "setGuardian");
        _ditolak(asing, abi.encodeCall(jar.pause, ()), abi.encodeWithSelector(TokenJar.NotGuardian.selector, address(asing)), "pause");
        jar.pause();
        _ditolak(asing, abi.encodeCall(jar.unpause, ()), bukanOwner, "unpause");
        _ditolak(penjaga, abi.encodeCall(jar.unpause, ()), abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(penjaga)), "unpause oleh guardian");
    }

    function test_1b_YangBerhakDiterima() external {
        _harus(penjaga, abi.encodeCall(jar.pause, ()), "guardian harus bisa menjeda");
        jar.unpause();
        jar.pause(); // owner
        jar.unpause();
        jar.setGuardian(address(budi));
        require(jar.guardian() == address(budi), "guardian belum berganti");
        _ditolak(penjaga, abi.encodeCall(jar.pause, ()), abi.encodeWithSelector(TokenJar.NotGuardian.selector, address(penjaga)), "pause oleh guardian lama");
    }

    // ---------------------------------------------------------------- aturan 2

    function test_2_JedaMenutupSetoranSaja() external {
        _setor(ani, 100);
        token.cetak(address(ani), 10);
        ani.panggil(address(token), abi.encodeCall(token.approve, (address(jar), 10)));
        jar.pause();
        _ditolak(ani, abi.encodeCall(jar.deposit, (10)), abi.encodeWithSelector(Pausable.EnforcedPause.selector), "deposit saat dijeda");
        _harus(ani, abi.encodeCall(jar.withdraw, (100)), "penarikan harus tetap bisa saat dijeda");
    }

    // ---------------------------------------------------------------- aturan 3

    function test_3_TokenBerbiayaDicatatSesuaiYangTiba() external {
        _pakai(BERBIAYA);
        _setor(ani, 10_000);
        _setor(budi, 10_000);
        require(jar.balanceOf(address(ani)) != 10_000, "yang tiba hanya 9.900, tetapi tercatat 10.000");
        require(jar.balanceOf(address(ani)) == 9_900 && jar.totalSaved() == 19_800, "catatan harus sama dengan yang tiba, 9.900 per orang");
        _harus(ani, abi.encodeCall(jar.withdraw, (9_900)), "Ani harus bisa menarik");
        _harus(budi, abi.encodeCall(jar.withdraw, (9_900)), "Budi, penarik terakhir, juga harus kebagian");
    }

    // ---------------------------------------------------------------- aturan 4

    function test_4a_TarikBerulangTidakMenguntungkan() external {
        _pakai(MEMANGGIL);
        _setor(ani, 300);
        _setor(asing, 100);
        asing.selipkan(address(jar), "", abi.encodeCall(jar.withdraw, (100)));
        asing.panggil(address(jar), abi.encodeCall(jar.withdraw, (100)));
        require(token.balanceOf(address(asing)) <= 100, "penyerang menyetor 100 dan membawa lebih, lewat withdraw di dalam withdraw");
        require(token.balanceOf(address(jar)) >= jar.totalSaved(), "isi celengan kurang dari catatannya");
    }

    function test_4b_SetorBerulangTidakMenguntungkan() external {
        _pakai(MEMANGGIL);
        _setor(ani, 300);
        token.cetak(address(asing), 200);
        asing.panggil(address(token), abi.encodeCall(token.approve, (address(jar), 200)));
        asing.selipkan(address(jar), abi.encodeCall(jar.deposit, (100)), "");
        asing.panggil(address(jar), abi.encodeCall(jar.deposit, (100)));
        require(jar.balanceOf(address(asing)) <= 200, "penyerang menyetor 200 dan tercatat lebih, lewat deposit di dalam deposit");
        require(token.balanceOf(address(jar)) >= jar.totalSaved(), "isi celengan kurang dari catatannya");
    }

    // ---------------------------------------------------------------- aturan 5

    function test_5_RescueTidakMenyentuhTabungan() external {
        _setor(ani, 100);
        token.cetak(address(jar), 7); // salah kirim
        _setor(budi, 50);
        require(jar.balanceOf(address(budi)) == 50, "Budi menyetor 50. Token yang salah kirim bukan bagian dari setorannya");
        TokenBiasa lain = new TokenBiasa();
        lain.cetak(address(jar), 40);

        (bool ok, bytes memory hasil) = address(jar).call(abi.encodeCall(jar.rescue, (token, address(this), 8)));
        require(!ok, "hanya 7 yang salah kirim, tetapi rescue 8 diterima");
        require(keccak256(hasil) == keccak256(abi.encodeWithSelector(TokenJar.TouchesSavings.selector, 7, 8)), "rescue 8 harus ditolak dengan TouchesSavings(7, 8)");
        jar.rescue(token, address(this), 7);
        jar.rescue(lain, address(this), 40);
        require(token.balanceOf(address(this)) == 7 && lain.balanceOf(address(this)) == 40, "token salah kirim harus bisa diambil");
        _ditolak(asing, abi.encodeCall(jar.rescue, (lain, address(asing), 0)), abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, address(asing)), "rescue");
        _harus(ani, abi.encodeCall(jar.withdraw, (100)), "tabungan Ani harus tetap utuh");
    }

    // ---------------------------------------------------------------- alat bantu

    function _pakai(uint256 i) internal {
        token = semuaToken[i];
        jar = semuaJar[i];
    }

    function _setor(Orang siapa, uint256 jumlah) internal {
        token.cetak(address(siapa), jumlah);
        siapa.panggil(address(token), abi.encodeCall(token.approve, (address(jar), jumlah)));
        _harus(siapa, abi.encodeCall(jar.deposit, (jumlah)), "setoran biasa harus diterima");
    }

    function _harus(Orang siapa, bytes memory data, string memory pesan) internal {
        (bool ok,) = siapa.panggil(address(jar), data);
        require(ok, pesan);
    }

    function _ditolak(Orang siapa, bytes memory data, bytes memory galat, string memory apa) internal {
        (bool ok, bytes memory hasil) = siapa.panggil(address(jar), data);
        require(!ok, string.concat(apa, " harus ditolak, tetapi diterima"));
        require(keccak256(hasil) == keccak256(galat), string.concat(apa, " ditolak, tetapi dengan error yang salah"));
    }
}
