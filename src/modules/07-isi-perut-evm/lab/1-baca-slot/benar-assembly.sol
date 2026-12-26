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
        uint256 angka = uint256(isi);
        pemilik = address(uint160(angka));
        dibukaPada = uint64(angka >> 160);
        aktif = (angka >> 224) & 1 == 1;
    }

    /// Letak _poin[penabung].
    function slotPoin(address penabung) external pure returns (bytes32) {
        bytes32 hasil;
        assembly {
            mstore(0x00, penabung)
            mstore(0x20, 2)
            hasil := keccak256(0x00, 0x40)
        }
        return hasil;
    }

    /// Letak _daftar[nomor]. Nomor pertama adalah 0.
    function slotDaftar(uint256 nomor) external pure returns (bytes32) {
        return bytes32(uint256(keccak256(abi.encode(3))) + nomor);
    }

    /// Letak _celengan[penabung].target.
    function slotTarget(address penabung) external pure returns (bytes32) {
        return bytes32(uint256(keccak256(abi.encode(penabung, 4))) + 1);
    }
}
