// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC4626, ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

contract TokenUji is ERC20 {
    constructor() ERC20("Token Uji", "UJI") {}

    function cetak(address ke, uint256 jumlah) external {
        _mint(ke, jumlah);
    }
}

/// Rumus A: penyetor pertama 1 banding 1, sesudahnya setoran x share / isi. Tanpa share virtual.
contract VaultA is ERC4626 {
    constructor(IERC20 aset) ERC20("A", "A") ERC4626(aset) {}

    function _convertToShares(uint256 assets, Math.Rounding arah) internal view override returns (uint256) {
        uint256 share = totalSupply();
        return share == 0 ? assets : Math.mulDiv(assets, share, totalAssets(), arah);
    }

    function _convertToAssets(uint256 shares, Math.Rounding arah) internal view override returns (uint256) {
        uint256 share = totalSupply();
        return share == 0 ? shares : Math.mulDiv(shares, totalAssets(), share, arah);
    }
}

/// Rumus B: bawaan OpenZeppelin, 1 share virtual dan 1 wei virtual.
contract VaultB is ERC4626 {
    constructor(IERC20 aset) ERC20("B", "B") ERC4626(aset) {}
}

/// Rumus C: 1.000 share virtual dan 1 wei virtual, sama seperti HypeJar v3.
contract VaultC is ERC4626 {
    constructor(IERC20 aset) ERC20("C", "C") ERC4626(aset) {}

    function _decimalsOffset() internal pure override returns (uint8) {
        return 3;
    }
}
