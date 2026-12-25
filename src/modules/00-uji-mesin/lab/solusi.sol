// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PembacaHarga {
    address constant ORACLE = 0x0000000000000000000000000000000000000807;

    error OracleGagal(uint32 aset);

    /// Mengembalikan harga oracle mentah untuk satu aset perp.
    function harga(uint32 aset) external view returns (uint64) {
        // Batasi gas: input yang salah menghabiskan semua gas yang diberikan.
        (bool ok, bytes memory hasil) = ORACLE.staticcall{gas: 20_000}(abi.encode(aset));
        if (!ok) revert OracleGagal(aset);
        return abi.decode(hasil, (uint64));
    }
}
