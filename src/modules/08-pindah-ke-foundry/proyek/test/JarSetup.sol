// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HypeJar} from "../src/HypeJar.sol";
import {FakeWhype} from "./FakeWhype.sol";

/// Shared by every test file. Runs before each test.
abstract contract JarSetup is Test {
    address internal ani = makeAddr("ani");
    address internal budi = makeAddr("budi");
    address internal citra = makeAddr("citra");

    FakeWhype internal whype;
    HypeJar internal jar;

    function setUp() public virtual {
        whype = new FakeWhype();
        // check.ps1 sets JAR to run your tests against a broken version.
        string memory which = vm.envOr("JAR", string("HypeJar.sol:HypeJar"));
        jar = HypeJar(payable(deployCode(which, abi.encode(whype))));
    }
}
