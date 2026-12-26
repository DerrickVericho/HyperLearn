// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kontrak latihan yang sengaja rentan. Jangan diubah dulu.
contract HypeBank {
    mapping(address => uint256) public balanceOf;

    function deposit() external payable {
        balanceOf[msg.sender] += msg.value;
    }

    function withdrawAll() external {
        uint256 amount = balanceOf[msg.sender];
        require(amount > 0, "nothing to withdraw");
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "HYPE transfer failed");
        balanceOf[msg.sender] = 0;
    }
}

/// Tulis seranganmu di sini.
contract Attacker {
    HypeBank public immutable bank;
    address public immutable owner;

    constructor(HypeBank bank_) {
        bank = bank_;
        owner = msg.sender;
    }

    /// Dipanggil owner dengan modal, misalnya 1 HYPE.
    function attack() external payable {
        // TODO 1: setor modalnya ke bank, lalu tarik.

        // TODO 3: kirim semua HYPE di kontrak ini ke owner.
    }

    /// Berjalan setiap kali bank mengirim HYPE ke sini.
    receive() external payable {
        // TODO 2: tarik lagi selama bank masih punya cukup HYPE.
    }
}
