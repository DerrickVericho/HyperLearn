// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {PembacaHarga} from "./Lab.sol";

contract PembacaHargaTest {
    PembacaHarga pembaca;

    function setUp() public {
        pembaca = new PembacaHarga();
    }

    function testHargaBtc() public view {
        require(pembaca.harga(0) == 500_000, "harga aset 0 harus 500000");
    }

    function testHargaEth() public view {
        require(pembaca.harga(1) == 250_000, "harga aset 1 harus 250000");
    }

    function testAsetTidakValidHarusGagal() public view {
        try pembaca.harga(999_999) returns (uint64) {
            revert("aset tidak valid harus revert, bukan mengembalikan angka");
        } catch {}
    }
}
