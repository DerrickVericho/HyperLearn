// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Buku tabungan bersama. Hitungannya benar, tetapi boros gas.
contract BukuTabungan {
    // TODO 1: buat isi struct ini muat di satu slot. Tipe dan urutannya boleh diubah.
    struct Akun {
        bool aktif;
        uint256 saldo;
        uint256 bukaPada;
    }

    // TODO 2: angka ini tidak pernah berubah. Haruskah ia tinggal di storage?
    uint256 public batasOrang = 100;
    uint256 public totalSimpanan;
    mapping(address penabung => Akun) internal _akun;

    error SudahAktif();
    error BelumAktif(address penabung);
    error TerlaluBesar();
    error TerlaluBanyakOrang(uint256 maksimum, uint256 diminta);

    /// Membuka akun pemanggil dengan saldo awal, terkunci selama `lama` detik.
    function buka(uint256 saldoAwal, uint32 lama) external {
        if (_akun[msg.sender].aktif) revert SudahAktif();
        // TODO 1: kalau tipe saldo mengecil, tolak angka yang tidak muat dengan TerlaluBesar.
        _akun[msg.sender].aktif = true;
        _akun[msg.sender].saldo = saldoAwal;
        _akun[msg.sender].bukaPada = block.timestamp + lama;
        totalSimpanan += saldoAwal;
    }

    /// Menambah saldo setiap penerima sebanyak `jumlah`. Alamat yang sama boleh muncul dua kali.
    function bagikan(address[] memory penerima, uint256 jumlah) external {
        // TODO 3: apa yang dibaca atau ditulis berulang, padahal cukup sekali?
        for (uint256 i = 0; i < penerima.length; i++) {
            if (penerima.length > batasOrang) revert TerlaluBanyakOrang(batasOrang, penerima.length);
            if (!_akun[penerima[i]].aktif) revert BelumAktif(penerima[i]);
            _akun[penerima[i]].saldo += jumlah;
            totalSimpanan += jumlah;
        }
    }

    function akunDari(address penabung) external view returns (uint256 saldo, uint256 bukaPada, bool aktif) {
        Akun storage a = _akun[penabung];
        return (a.saldo, a.bukaPada, a.aktif);
    }
}
