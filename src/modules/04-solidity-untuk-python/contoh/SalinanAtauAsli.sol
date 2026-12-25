// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Dua fungsi yang tampak sama. Hanya satu yang benar-benar menyimpan.
contract SalinanAtauAsli {
    struct Trader {
        uint256 poin;
        bool aktif;
    }

    mapping(address => Trader) public trader;
    address[] public daftar;

    function lewatMemory(uint256 jumlah) external {
        Trader memory t = trader[msg.sender];
        t.poin += jumlah;
        t.aktif = true;
    }

    function lewatStorage(uint256 jumlah) external {
        Trader storage t = trader[msg.sender];
        t.poin += jumlah;
        t.aktif = true;
    }

    function masukDaftar() external {
        daftar.push(msg.sender);
    }
}
