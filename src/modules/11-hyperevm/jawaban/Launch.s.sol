// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {ClubPoints} from "../src/ClubPoints.sol";
import {Members} from "./Members.sol";

contract Launch is Script {
    bytes32 public constant SALT = "club-points-v1";
    uint256 internal constant BATCH = 75;

    function run() external returns (ClubPoints club) {
        address owner = msg.sender;
        bytes32 initCodeHash = keccak256(abi.encodePacked(type(ClubPoints).creationCode, abi.encode(owner)));
        club = ClubPoints(vm.computeCreate2Address(SALT, initCodeHash));

        vm.startBroadcast(msg.sender);
        if (address(club).code.length == 0) new ClubPoints{salt: SALT}(owner);
        for (uint256 start = club.count(); start < Members.TOTAL; start = club.count()) {
            uint256 end = start + BATCH;
            if (end > Members.TOTAL) end = Members.TOTAL;
            (address[] memory members, uint256[] memory amounts) = Members.slice(start, end);
            club.add(start, members, amounts);
        }
        if (!club.isOpen()) club.open(Members.TOTAL);
        vm.stopBroadcast();
    }
}
