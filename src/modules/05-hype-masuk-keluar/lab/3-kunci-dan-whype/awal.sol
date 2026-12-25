// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Bagian WHYPE yang dipakai HypeJar. Nama fungsinya mengikuti kontrak aslinya.
interface IWHYPE {
    function deposit() external payable;
    // TODO 3: deklarasikan transfer(address dst, uint256 wad) yang mengembalikan bool.
}

/// Celengan yang memegang HYPE sungguhan. Setiap angka di catatan didukung HYPE di kontrak ini.
contract HypeJar {
    struct Celengan {
        uint256 saldo;
        uint256 target;
        uint256 bukaPada;
        bool terdaftar;
    }

    uint256 public constant BPS = 10_000;
    uint256 public constant KUNCI_MAKS = 365 days;
    IWHYPE public constant WHYPE = IWHYPE(0x5555555555555555555555555555555555555555);

    string public nama;
    address public pemilik;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => Celengan) private _celengan;
    address[] public daftarPenabung;

    event Disetor(address indexed penabung, uint256 jumlah);
    event Ditarik(address indexed penabung, uint256 jumlah);
    event Dikunci(address indexed penabung, uint256 bukaPada);

    error BukanPemilik(address pemanggil);
    error SedangDijeda();
    error JumlahNol();
    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error KirimGagal(address penerima, uint256 jumlah);
    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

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
        _catatSetoran(msg.sender, msg.value);
    }

    /// Menyetor HYPE yang dikirim bersama panggilan ini.
    function setor() external payable {
        _catatSetoran(msg.sender, msg.value);
    }

    /// Menarik HYPE. Tetap bisa dipakai saat setoran dijeda.
    function tarik(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
        _kirim(msg.sender, jumlah);
    }

    /// Menarik dalam bentuk WHYPE, untuk penerima yang tidak bisa menerima HYPE langsung.
    function tarikSebagaiWhype(uint256 jumlah) external {
        // TODO 4: catat penarikan, bungkus HYPE menjadi WHYPE, lalu kirim WHYPE-nya ke pemanggil.
        // Tolak dengan KirimGagal kalau pengiriman WHYPE mengembalikan false.
    }

    /// Mengunci celengan pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        // TODO 1: tolak dengan KunciTerlaluLama kalau lama lebih dari KUNCI_MAKS.
        // Hitung waktu buka yang baru dari waktu sekarang. Kalau lebih cepat dari waktu buka yang tersimpan,
        // tolak dengan MasihTerkunci berisi waktu buka yang tersimpan itu. Kalau tidak, simpan yang baru.
        // Terakhir, terbitkan Dikunci.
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

    /// Waktu buka dalam detik Unix. 0 berarti belum pernah dikunci.
    function bukaPadaDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].bukaPada;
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
        // TODO 2: tolak dengan MasihTerkunci kalau waktu buka belum tiba. Tepat pada waktu buka, penarikan sudah boleh.
        uint256 tersedia = c.saldo;
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        c.saldo = tersedia - jumlah;
        totalSimpanan -= jumlah;
        emit Ditarik(penabung, jumlah);
    }

    function _kirim(address penerima, uint256 jumlah) internal {
        (bool ok, ) = penerima.call{value: jumlah}("");
        if (!ok) revert KirimGagal(penerima, jumlah);
    }

    function _bps(uint256 bagian, uint256 keseluruhan) internal pure returns (uint256) {
        if (keseluruhan == 0) return 0;
        return bagian * BPS / keseluruhan;
    }
}
