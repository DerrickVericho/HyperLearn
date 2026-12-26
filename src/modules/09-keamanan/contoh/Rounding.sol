// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Biaya 0,3% dari `amount`. Dua urutan hitungan, dua arah pembulatan.
contract Rounding {
    function divideFirst(uint256 amount) external pure returns (uint256) {
        return amount / 1000 * 3;
    }

    function multiplyFirst(uint256 amount) external pure returns (uint256) {
        return amount * 3 / 1000;
    }

    function multiplyFirstRoundUp(uint256 amount) external pure returns (uint256) {
        return (amount * 3 + 999) / 1000;
    }
}
