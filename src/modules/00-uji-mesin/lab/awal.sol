// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PembacaHarga {
    address constant ORACLE = 0x0000000000000000000000000000000000000807;

    /// Mengembalikan harga oracle mentah untuk satu aset perp.
    function harga(uint32 aset) external view returns (uint64) {
        // TODO: panggil ORACLE dengan staticcall, lalu decode hasilnya.
        return 0;
    }
}
