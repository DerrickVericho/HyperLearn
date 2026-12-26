// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract PracticeToken is ERC20 {
    constructor() ERC20("Practice", "PRAC") {}

    /// Siapa saja boleh mengambil 100 untuk latihan.
    function faucet() external {
        _mint(msg.sender, 100);
    }
}
