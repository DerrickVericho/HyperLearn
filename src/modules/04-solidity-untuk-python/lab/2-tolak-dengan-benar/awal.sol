// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang mencatat angka per penabung. Belum memindahkan HYPE sungguhan.
contract HypeJar {
    string public nama;
    address public pemilik;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256 saldo) private _saldo;

    error BukanPemilik(address pemanggil);
    error JumlahNol();
    // TODO 1: deklarasikan error SedangDijeda, tanpa argumen.
    // TODO 2: deklarasikan error SaldoKurang dengan dua argumen uint256: tersedia, lalu diminta.

    modifier hanyaPemilik() {
        // TODO 3: tolak pemanggil yang bukan pemilik dengan error BukanPemilik, berisi alamat pemanggil itu.
        _;
    }

    constructor(string memory nama_) {
        nama = nama_;
        pemilik = msg.sender;
    }

    /// Mencatat setoran atas nama pemanggil. Satuan: wei, 1 HYPE = 1 ether = 1e18 wei.
    function setor(uint256 jumlah) external {
        _catatSetoran(msg.sender, jumlah);
    }

    /// Mencatat penarikan atas nama pemanggil. Tetap bisa dipakai saat setoran dijeda.
    function tarik(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
    }

    /// Menjeda atau membuka setoran baru.
    // TODO 4: pasang modifier hanyaPemilik di fungsi ini.
    function aturJeda(bool dijeda_) external {
        // TODO 5: simpan dijeda_ ke variabel state dijeda.
    }

    function saldoDari(address penabung) external view returns (uint256) {
        return _saldo[penabung];
    }

    function _catatSetoran(address penabung, uint256 jumlah) internal {
        // TODO 6: tolak setoran saat dijeda dengan error SedangDijeda.
        // TODO 7: tolak jumlah 0 dengan error JumlahNol.
        _saldo[penabung] += jumlah;
        totalSimpanan += jumlah;
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        // TODO 8: tolak jumlah 0 dengan error JumlahNol.
        // TODO 9: tolak jumlah yang melebihi saldo dengan error SaldoKurang.
        // TODO 10: kurangi saldo penabung dan totalSimpanan.
    }
}
