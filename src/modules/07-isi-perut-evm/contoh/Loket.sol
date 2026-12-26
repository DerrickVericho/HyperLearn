// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Loket {
    uint256 public total;

    function tambah(uint256 jumlah) external {
        total += jumlah;
    }
}
