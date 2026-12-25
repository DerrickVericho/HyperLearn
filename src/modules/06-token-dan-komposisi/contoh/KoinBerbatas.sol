// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Setiap orang boleh mengambil koin, tetapi tidak boleh memegang lebih dari 100.
contract KoinBerbatas is ERC20 {
    uint256 public constant BATAS = 100 ether;

    error MelebihiBatas(address penerima, uint256 saldoNanti);

    constructor() ERC20("Koin Berbatas", "KBTS") {}

    function ambil(uint256 jumlah) external {
        _mint(msg.sender, jumlah);
    }

    function buang(uint256 jumlah) external {
        _burn(msg.sender, jumlah);
    }

    function _update(address from, address to, uint256 value) internal override {
        uint256 saldoNanti = balanceOf(to) + value;
        if (to != address(0) && saldoNanti > BATAS) revert MelebihiBatas(to, saldoNanti);
        super._update(from, to, value);
    }
}
