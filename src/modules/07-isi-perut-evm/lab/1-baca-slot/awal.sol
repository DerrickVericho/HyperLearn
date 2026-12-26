// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kontrak orang lain. Semua variabelnya private. Jangan diubah.
contract Arsip {
    struct Celengan {
        uint256 saldo;
        uint256 target;
    }

    address private _pemilik;
    uint64 private _dibukaPada;
    bool private _aktif;
    uint256 private _total;
    mapping(address penabung => uint256) private _poin;
    address[] private _daftar;
    mapping(address penabung => Celengan) private _celengan;

    constructor(address pemilik, uint64 dibukaPada, bool aktif) {
        _pemilik = pemilik;
        _dibukaPada = dibukaPada;
        _aktif = aktif;
    }

    function catat(address penabung, uint256 poin, uint256 saldo, uint256 target) external {
        _total += saldo;
        _poin[penabung] = poin;
        _daftar.push(penabung);
        _celengan[penabung] = Celengan(saldo, target);
    }

    /// Meniru eth_getStorageAt: isi satu slot, apa adanya.
    function ambilSlot(bytes32 slot) external view returns (bytes32 isi) {
        assembly {
            isi := sload(slot)
        }
    }
}

/// Menghitung letak data Arsip. Tidak memanggil Arsip sama sekali.
contract PembacaArsip {
    /// Memecah isi slot 0 menjadi tiga variabel yang berbagi slot itu.
    function bukaSlot0(bytes32 isi) external pure returns (address pemilik, uint64 dibukaPada, bool aktif) {
        // TODO 1: ambil ketiganya dari isi. Variabel pertama ada di ujung kanan.
    }

    /// Letak _poin[penabung].
    function slotPoin(address penabung) external pure returns (bytes32) {
        // TODO 2: cari dulu nomor slot _poin, lalu hitung letak isinya.
    }

    /// Letak _daftar[nomor]. Nomor pertama adalah 0.
    function slotDaftar(uint256 nomor) external pure returns (bytes32) {
        // TODO 3: isi array dimulai dari keccak256 nomor slotnya.
    }

    /// Letak _celengan[penabung].target.
    function slotTarget(address penabung) external pure returns (bytes32) {
        // TODO 4: struct menempati slot berurutan, mulai dari letak isi mapping.
    }
}
