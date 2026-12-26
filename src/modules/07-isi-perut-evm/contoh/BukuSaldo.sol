// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BukuSaldo {
    address public pembuat;
    mapping(address penabung => uint256) public saldo;

    function catat(uint256 jumlah) external {
        saldo[msg.sender] += jumlah;
    }
}
