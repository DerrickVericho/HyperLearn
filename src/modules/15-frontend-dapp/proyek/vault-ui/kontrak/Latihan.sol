// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

/// Token latihan. Siapa pun boleh mencetak, jadi JANGAN dipakai di luar anvil.
contract PracticeUSD is ERC20, ERC20Permit {
    constructor() ERC20("Practice USD", "pUSD") ERC20Permit("Practice USD") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

/// Vault latihan. "Imbal hasil" adalah token yang dicetak langsung ke alamat vault.
contract PracticeVault is ERC4626 {
    error TooFewShares(uint256 shares, uint256 minShares);

    constructor(PracticeUSD token) ERC20("Practice Vault", "pvUSD") ERC4626(token) {}

    function depositWithMin(uint256 assets, address receiver, uint256 minShares) public returns (uint256 shares) {
        shares = deposit(assets, receiver);
        if (shares < minShares) revert TooFewShares(shares, minShares);
    }

    function depositWithPermit(
        uint256 assets,
        address receiver,
        uint256 minShares,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external returns (uint256) {
        // Permit yang sudah dipakai orang lain tidak boleh menggagalkan setoran:
        // allowance-nya tetap ada, dan deposit() yang akan memeriksanya.
        try ERC20Permit(asset()).permit(msg.sender, address(this), assets, deadline, v, r, s) {} catch {}
        return depositWithMin(assets, receiver, minShares);
    }
}
