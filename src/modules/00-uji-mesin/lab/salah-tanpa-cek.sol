// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// Kesalahan umum: nilai `ok` diabaikan, sehingga aset tidak valid terbaca sebagai harga 0.
contract PembacaHarga {
    address constant ORACLE = 0x0000000000000000000000000000000000000807;

    function harga(uint32 aset) external view returns (uint64) {
        (, bytes memory hasil) = ORACLE.staticcall{gas: 20_000}(abi.encode(aset));
        return hasil.length == 0 ? 0 : abi.decode(hasil, (uint64));
    }
}
