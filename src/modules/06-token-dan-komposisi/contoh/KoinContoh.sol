// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Token lengkap dalam tiga baris, karena isinya dipinjam dari OpenZeppelin.
contract KoinContoh is ERC20 {
    constructor() ERC20("Koin Contoh", "CTH") {
        _mint(msg.sender, 100 ether);
    }
}
