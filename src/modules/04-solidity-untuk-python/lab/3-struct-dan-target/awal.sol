// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang mencatat angka per penabung. Belum memindahkan HYPE sungguhan.
contract HypeJar {
    /// Data satu penabung. Di lab 2 hanya ada saldo, sekarang ditambah target dan penanda terdaftar.
    struct Celengan {
        uint256 saldo;
        uint256 target;
        bool terdaftar;
    }

    uint256 public constant BPS = 10_000;

    string public nama;
    address public pemilik;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => Celengan) private _celengan;
    address[] public daftarPenabung;

    error BukanPemilik(address pemanggil);
    error SedangDijeda();
    error JumlahNol();
    error SaldoKurang(uint256 tersedia, uint256 diminta);

    modifier hanyaPemilik() {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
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

    /// Mengatur target tabungan pemanggil. Target 0 berarti tanpa target.
    function aturTarget(uint256 target) external {
        // TODO 1: simpan target milik pemanggil tanpa mengubah data lainnya.
    }

    /// Menjeda atau membuka setoran baru.
    function aturJeda(bool dijeda_) external hanyaPemilik {
        dijeda = dijeda_;
    }

    /// Perhatikan: dari luar fungsi ini sama seperti di lab 2, walau saldo sekarang disimpan di dalam struct.
    function saldoDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].saldo;
    }

    function targetDari(address penabung) external view returns (uint256) {
        // TODO 2: ganti baris di bawah supaya mengembalikan target milik penabung.
        return 0;
    }

    /// Progres dalam basis poin: 10_000 = 100%. Bisa lebih dari 10_000. Tanpa target hasilnya 0.
    function progresBps(address penabung) external view returns (uint256) {
        Celengan storage c = _celengan[penabung];
        return _bps(c.saldo, c.target);
    }

    function jumlahPenabung() external view returns (uint256) {
        // TODO 3: ganti baris di bawah supaya mengembalikan panjang daftarPenabung.
        return 0;
    }

    function _catatSetoran(address penabung, uint256 jumlah) internal {
        if (dijeda) revert SedangDijeda();
        if (jumlah == 0) revert JumlahNol();
        // TODO 4: masukkan penabung ke daftarPenabung, hanya pada setoran pertamanya.
        _celengan[penabung].saldo += jumlah;
        totalSimpanan += jumlah;
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        uint256 tersedia = c.saldo;
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        c.saldo = tersedia - jumlah;
        totalSimpanan -= jumlah;
    }

    /// Menghitung bagian / keseluruhan dalam basis poin, dibulatkan ke bawah.
    function _bps(uint256 bagian, uint256 keseluruhan) internal pure returns (uint256) {
        // TODO 5: kembalikan 0 kalau keseluruhan bernilai 0.
        // TODO 6: ganti baris di bawah dengan perhitungan basis poinnya.
        return 0;
    }
}
