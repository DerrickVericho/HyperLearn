// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang memegang HYPE sungguhan. Setiap angka di catatan didukung HYPE di kontrak ini.
contract HypeJar {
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

    event Disetor(address indexed penabung, uint256 jumlah);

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

    /// HYPE yang dikirim tanpa memanggil fungsi dicatat sebagai setoran pengirimnya.
    receive() external payable {
        if (dijeda) revert SedangDijeda();
        Celengan storage c = _celengan[msg.sender];
        if (!c.terdaftar) {
            c.terdaftar = true;
            daftarPenabung.push(msg.sender);
        }
        c.saldo += msg.value;
        totalSimpanan += msg.value;
        emit Disetor(msg.sender, msg.value);
    }

    /// Menyetor HYPE yang dikirim bersama panggilan ini.
    function setor() external payable {
        _catatSetoran(msg.sender, msg.value);
    }

    /// Baru mencatat. HYPE-nya belum dikirim, itu tugas lab 2.
    function tarik(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
    }

    /// Mengatur target tabungan pemanggil. Target 0 berarti tanpa target.
    function aturTarget(uint256 target) external {
        _celengan[msg.sender].target = target;
    }

    /// Menjeda atau membuka setoran baru.
    function aturJeda(bool dijeda_) external hanyaPemilik {
        dijeda = dijeda_;
    }

    function saldoDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].saldo;
    }

    function targetDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].target;
    }

    /// Progres dalam basis poin: 10_000 = 100%. Bisa lebih dari 10_000. Tanpa target hasilnya 0.
    function progresBps(address penabung) external view returns (uint256) {
        Celengan storage c = _celengan[penabung];
        return _bps(c.saldo, c.target);
    }

    function jumlahPenabung() external view returns (uint256) {
        return daftarPenabung.length;
    }

    function _catatSetoran(address penabung, uint256 jumlah) internal {
        if (dijeda) revert SedangDijeda();
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        if (!c.terdaftar) {
            c.terdaftar = true;
            daftarPenabung.push(penabung);
        }
        c.saldo += jumlah;
        totalSimpanan += jumlah;
        emit Disetor(penabung, jumlah);
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        uint256 tersedia = c.saldo;
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        c.saldo = tersedia - jumlah;
        totalSimpanan -= jumlah;
    }

    function _bps(uint256 bagian, uint256 keseluruhan) internal pure returns (uint256) {
        if (keseluruhan == 0) return 0;
        return bagian * BPS / keseluruhan;
    }
}
