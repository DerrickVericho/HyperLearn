// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DeployPlanner {
    enum BlockKind {
        Small,
        Big
    }

    uint256 public constant SMALL_LIMIT = 3_000_000;
    uint256 public constant BIG_LIMIT = 30_000_000;
    uint256 public constant MAX_CODE_SIZE = 24_576;

    error CodeTooLarge(uint256 size);
    error DoesNotFit(uint256 gasNeeded);

    function deployGas(bytes calldata initcode, uint256 runtimeSize, uint256 constructorGas)
        public
        pure
        returns (uint256 total)
    {
        // Aturan 1: tulis di sini.
        initcode;
        runtimeSize;
        constructorGas;
        total = 0;
    }

    function blockFor(uint256 gasLimit) public pure returns (BlockKind) {
        // Aturan 2: tulis di sini.
        gasLimit;
        return BlockKind.Small;
    }

    function smallTxsNeeded(uint256 items, uint256 gasPerItem, uint256 fixedGas) public pure returns (uint256) {
        // Aturan 3: tulis di sini.
        items;
        gasPerItem;
        fixedGas;
        return 0;
    }
}
