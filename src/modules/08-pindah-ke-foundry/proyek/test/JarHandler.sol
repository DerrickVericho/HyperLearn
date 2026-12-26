// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HypeJar} from "../src/HypeJar.sol";

/// Turns random numbers into calls that make sense, and keeps its own books.
contract JarHandler is Test {
    HypeJar public immutable jar;
    address[] public actors;

    uint256 public ghostDeposited;
    uint256 public ghostWithdrawn;
    uint256 public ghostSavers;
    mapping(address => bool) private _hasSaved;

    constructor(HypeJar jar_, address[] memory actors_) {
        jar = jar_;
        actors = actors_;
    }

    // Contoh yang sudah jadi.
    function deposit(uint256 actorSeed, uint256 amount) external {
        address actor = _actor(actorSeed);
        amount = bound(amount, 1, 100 ether);
        vm.deal(actor, amount);
        vm.prank(actor);
        jar.deposit{value: amount}();

        ghostDeposited += amount;
        _markSaved(actor);
    }

    // Tugas 6. Tambahkan satu per satu: depositSplit, withdraw dan withdrawAll, withdrawAsWhype, lock dan passTime.

    function actorCount() external view returns (uint256) {
        return actors.length;
    }

    function _actor(uint256 seed) private view returns (address) {
        return actors[seed % actors.length];
    }

    function _markSaved(address saver) private {
        if (_hasSaved[saver]) return;
        _hasSaved[saver] = true;
        ghostSavers++;
    }
}
