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
        if (runtimeSize > MAX_CODE_SIZE) revert CodeTooLarge(runtimeSize);
        total = 21_000 + 32_000 + constructorGas;
        for (uint256 i = 0; i < initcode.length; i++) {
            total += initcode[i] != 0x00 ? 16 : 4;
        }
        total += ((initcode.length + 31) >> 5) << 1;
        total += runtimeSize * 200;
    }

    function blockFor(uint256 gasLimit) public pure returns (BlockKind) {
        if (gasLimit <= SMALL_LIMIT) return BlockKind.Small;
        if (gasLimit <= BIG_LIMIT) return BlockKind.Big;
        revert DoesNotFit(gasLimit);
    }

    function smallTxsNeeded(uint256 items, uint256 gasPerItem, uint256 fixedGas) public pure returns (uint256) {
        if (fixedGas + gasPerItem > SMALL_LIMIT) revert DoesNotFit(fixedGas + gasPerItem);
        uint256 perTx = (SMALL_LIMIT - fixedGas) / gasPerItem;
        return items / perTx + (items % perTx == 0 ? 0 : 1);
    }
}
