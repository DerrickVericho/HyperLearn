// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Peti {
    bool public terbuka;

    error Salah();

    function buka(uint256 kode) external {
        unchecked {
            if (kode * 3 + 7 != 1000) revert Salah();
        }
        terbuka = true;
    }
}
