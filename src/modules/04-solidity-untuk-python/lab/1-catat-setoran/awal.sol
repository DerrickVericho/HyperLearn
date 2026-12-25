// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang mencatat angka per penabung. Belum memindahkan HYPE sungguhan.
contract HypeJar {
    string public nama;
    address public pemilik;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256 saldo) private _saldo;

    constructor(string memory nama_) {
        // TODO 1: simpan argumen nama_ ke variabel state nama.
        // TODO 2: catat alamat pen-deploy sebagai pemilik.
    }

    /// Mencatat setoran atas nama pemanggil. Satuan: wei, 1 HYPE = 1 ether = 1e18 wei.
    function setor(uint256 jumlah) external {
        // TODO 3: tambahkan jumlah ke saldo pemanggil.
        // TODO 4: tambahkan jumlah ke totalSimpanan.
    }

    function saldoDari(address penabung) external view returns (uint256) {
        // TODO 5: ganti baris di bawah supaya mengembalikan saldo alamat yang diminta, bukan saldo pemanggil.
        return 0;
    }
}
