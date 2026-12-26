// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IWHYPE} from "../src/HypeJar.sol";

/// A stand-in for WHYPE. Unlike the real one, it can be told to refuse transfers.
contract FakeWhype is IWHYPE {
    mapping(address => uint256) public balanceOf;
    bool public refuses;

    function setRefuses(bool refuses_) external {
        refuses = refuses_;
    }

    function deposit() external payable {
        balanceOf[msg.sender] += msg.value;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (refuses) return false;
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}
