// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HypeJar, IWHYPE} from "../src/HypeJar.sol";

interface IERC20Read {
    function balanceOf(address owner) external view returns (uint256);
    function decimals() external view returns (uint8);
}

contract HypeJarForkTest is Test {
    address internal constant WHYPE = 0x5555555555555555555555555555555555555555;
    HypeJar internal jar;
    address internal ani = makeAddr("ani");

    function setUp() public {
        vm.createSelectFork("hyperevm");
        jar = new HypeJar(IWHYPE(WHYPE));
    }

    function test_ChainIsHyperEvm() public view {
        assertEq(block.chainid, 999);
        assertEq(IERC20Read(WHYPE).decimals(), 18);
    }

    // Tugas 7. Setor 3 HYPE, tarik 1 sebagai WHYPE, lalu periksa selisih saldo WHYPE dan totalSaved.
    function test_WithdrawAsRealWhype() public {
        // Tulis di sini
    }
}
