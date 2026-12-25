// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Papan {
    mapping(address => uint256) public skor;
    uint256 public total;

    event Tambah(address indexed siapa, uint256 jumlah);

    function tambah(uint256 jumlah) external payable {
        require(jumlah > 0, "jumlah harus lebih dari 0");
        skor[msg.sender] += jumlah;
        total += jumlah;
        emit Tambah(msg.sender, jumlah);
    }
}
