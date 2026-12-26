// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Versi pertama. Sudah dipakai orang, jadi kodenya tidak bisa diubah lagi.
contract CelenganV1 {
    address public pemilik;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256) public saldoDari;

    event Disetor(address indexed penabung, uint256 jumlah);

    error SudahDimulai();
    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error KirimGagal(address penerima, uint256 jumlah);

    /// Hanya mengisi storage kontrak ini sendiri, supaya orang lain tidak bisa memanggil mulai di sini.
    constructor() {
        pemilik = address(1);
    }

    /// Pengganti constructor untuk proxy. Hanya berhasil satu kali.
    function mulai(address pemilik_) external {
        if (pemilik != address(0)) revert SudahDimulai();
        pemilik = pemilik_;
    }

    function setor() external payable {
        saldoDari[msg.sender] += msg.value;
        totalSimpanan += msg.value;
        emit Disetor(msg.sender, msg.value);
    }

    function tarik(uint256 jumlah) external {
        uint256 tersedia = saldoDari[msg.sender];
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        saldoDari[msg.sender] = tersedia - jumlah;
        totalSimpanan -= jumlah;
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        if (!ok) revert KirimGagal(msg.sender, jumlah);
    }
}

/// Alamat yang dipakai pengguna. Datanya di sini, kodenya di kontrak logika.
contract Proxy {
    // Dua slot baku dari ERC-1967.
    bytes32 private constant SLOT_LOGIKA = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;
    bytes32 private constant SLOT_ADMIN = 0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103;

    event Upgraded(address indexed implementation);

    error BukanAdmin(address pemanggil);
    error TanpaKode(address tujuan);
    error MulaiGagal();

    /// `data` langsung dijalankan dengan kode logika, misalnya panggilan mulai(pemilik).
    constructor(address logika, bytes memory data) {
        _tulis(SLOT_ADMIN, msg.sender);
        _pasang(logika);
        (bool ok, ) = logika.delegatecall(data);
        if (!ok) revert MulaiGagal();
    }

    // TODO 3: tulis fallback yang meneruskan panggilan ke kontrak logika.

    receive() external payable {
        _teruskan(_baca(SLOT_LOGIKA));
    }

    /// Mengganti kontrak logika. Hanya untuk admin.
    function naikkan(address logikaBaru) external {
        // TODO 4: tolak pemanggil selain admin dengan BukanAdmin, lalu pasang logikaBaru.
    }

    function _pasang(address logika) internal {
        // TODO 2: tolak alamat tanpa kode dengan TanpaKode. Kalau ada kodenya, catat di SLOT_LOGIKA
        // dan terbitkan Upgraded.
    }

    function _baca(bytes32 slot) internal view returns (address isi) {
        // TODO 1: baca satu slot dengan assembly.
    }

    function _tulis(bytes32 slot, address isi) internal {
        // TODO 1: tulis satu slot dengan assembly.
    }

    /// Meneruskan panggilan dan jawabannya apa adanya. Isinya sama dengan _delegate milik OpenZeppelin.
    function _teruskan(address logika) internal {
        assembly {
            calldatacopy(0, 0, calldatasize())
            let berhasil := delegatecall(gas(), logika, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch berhasil
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }
}

/// Rancangan versi kedua dari temanmu. Pemilik bisa menjeda setoran dan membatasi besarnya.
// TODO 5: fungsinya sudah benar, tetapi letak variabelnya merusak data lama. Perbaiki.
contract CelenganV2 {
    address public pemilik;
    uint256 public batasSetoran;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256) public saldoDari;

    event Disetor(address indexed penabung, uint256 jumlah);

    error SudahDimulai();
    error BukanPemilik(address pemanggil);
    error SedangDijeda();
    error MelebihiBatas(uint256 batas, uint256 diminta);
    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error KirimGagal(address penerima, uint256 jumlah);

    constructor() {
        pemilik = address(1);
    }

    function mulai(address pemilik_) external {
        if (pemilik != address(0)) revert SudahDimulai();
        pemilik = pemilik_;
    }

    /// Batas 0 berarti tanpa batas.
    function atur(bool dijeda_, uint256 batasSetoran_) external {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
        dijeda = dijeda_;
        batasSetoran = batasSetoran_;
    }

    function setor() external payable {
        if (dijeda) revert SedangDijeda();
        if (batasSetoran != 0 && msg.value > batasSetoran) revert MelebihiBatas(batasSetoran, msg.value);
        saldoDari[msg.sender] += msg.value;
        totalSimpanan += msg.value;
        emit Disetor(msg.sender, msg.value);
    }

    function tarik(uint256 jumlah) external {
        uint256 tersedia = saldoDari[msg.sender];
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        saldoDari[msg.sender] = tersedia - jumlah;
        totalSimpanan -= jumlah;
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        if (!ok) revert KirimGagal(msg.sender, jumlah);
    }
}
