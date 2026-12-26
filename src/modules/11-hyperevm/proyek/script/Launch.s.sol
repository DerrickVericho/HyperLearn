// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {ClubPoints} from "../src/ClubPoints.sol";
import {Members} from "./Members.sol";

/// Skrip ini berjalan di rantai tanpa batas gas, tetapi tidak muat di blok kecil.
/// Ubah supaya setiap transaksinya muat, dan aman dijalankan ulang kapan pun.
contract Launch is Script {
    bytes32 public constant SALT = "club-points-v1";

    function run() external returns (ClubPoints club) {
        address owner = msg.sender;
        (address[] memory members, uint256[] memory amounts) = Members.slice(0, Members.TOTAL);

        vm.startBroadcast(owner);
        club = new ClubPoints(owner);
        club.add(0, members, amounts);
        club.open(Members.TOTAL);
        vm.stopBroadcast();
    }
}
