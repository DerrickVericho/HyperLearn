// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang mencatat angka per penabung. Belum memindahkan HYPE sungguhan.
contract HypeJar {
    string public nama;
    address public pemilik;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256 saldo) private _saldo;

    constructor(string memory nama_) {
        nama = nama_;
        pemilik = msg.sender;
    }

    /// Mencatat setoran atas nama pemanggil. Satuan: wei, 1 HYPE = 1 ether = 1e18 wei.
    function setor(uint256 jumlah) external {
        // Kesalahan umum: `saldo` adalah salinan. Perubahannya hilang setelah fungsi selesai.
        uint256 saldo = _saldo[msg.sender];
        saldo += jumlah;
        totalSimpanan += jumlah;
    }

    function saldoDari(address penabung) external view returns (uint256) {
        return _saldo[penabung];
    }
}
