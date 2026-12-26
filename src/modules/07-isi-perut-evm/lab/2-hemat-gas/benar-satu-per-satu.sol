// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Buku tabungan bersama.
contract BukuTabungan {
    /// 16 + 8 + 1 = 25 byte, jadi muat di satu slot.
    struct Akun {
        uint128 saldo;
        uint64 bukaPada;
        bool aktif;
    }

    uint256 public constant batasOrang = 100;
    uint256 public totalSimpanan;
    mapping(address penabung => Akun) internal _akun;

    error SudahAktif();
    error BelumAktif(address penabung);
    error TerlaluBesar();
    error TerlaluBanyakOrang(uint256 maksimum, uint256 diminta);

    /// Membuka akun pemanggil dengan saldo awal, terkunci selama `lama` detik.
    function buka(uint256 saldoAwal, uint32 lama) external {
        if (_akun[msg.sender].aktif) revert SudahAktif();
        if (saldoAwal > type(uint128).max) revert TerlaluBesar();
        Akun storage a = _akun[msg.sender];
        a.saldo = uint128(saldoAwal);
        a.bukaPada = uint64(block.timestamp + lama);
        a.aktif = true;
        totalSimpanan += saldoAwal;
    }

    /// Menambah saldo setiap penerima sebanyak `jumlah`. Alamat yang sama boleh muncul dua kali.
    function bagikan(address[] calldata penerima, uint256 jumlah) external {
        uint256 banyak = penerima.length;
        uint256 total = totalSimpanan;
        if (banyak > batasOrang) revert TerlaluBanyakOrang(batasOrang, banyak);
        for (uint256 i = 0; i < banyak; i++) {
            Akun storage a = _akun[penerima[i]];
            if (!a.aktif) revert BelumAktif(penerima[i]);
            uint256 baru = a.saldo + jumlah;
            if (baru > type(uint128).max) revert TerlaluBesar();
            a.saldo = uint128(baru);
            total += jumlah;
        }
        totalSimpanan = total;
    }

    function akunDari(address penabung) external view returns (uint256 saldo, uint256 bukaPada, bool aktif) {
        Akun storage a = _akun[penabung];
        return (a.saldo, a.bukaPada, a.aktif);
    }
}
