// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {ClubVault} from "../src/ClubVault.sol";
import {ClubToken, PriceFeed, Shop} from "../src/Market.sol";

/// The world before every test. This contract is the team: it owns the vault, the feed, and most CLUB.
abstract contract AuditSetup is Test {
    address internal ani = makeAddr("ani");
    address internal budi = makeAddr("budi");
    address internal attacker = makeAddr("attacker");

    ClubToken internal club;
    Shop internal shop;
    PriceFeed internal feed;
    ClubVault internal vault;

    function setUp() public virtual {
        vm.warp(1_798_156_800);
        club = new ClubToken();

        // 40 CLUB per HYPE, in the shop and in the feed.
        shop = new Shop{value: 1_000 ether}(club);
        club.transfer(address(shop), 40_000 ether);
        feed = new PriceFeed(40 ether);

        // check.ps1 sets VAULT to run your exploits against another version.
        string memory which = vm.envOr("VAULT", string("ClubVault.sol:ClubVault"));
        vault = ClubVault(payable(deployCode(which, abi.encode(club, shop, feed))));

        // The team's HYPE reserve, used by cashOut.
        vm.deal(address(this), 500 ether);
        (bool ok,) = address(vault).call{value: 500 ether}("");
        require(ok);
    }

    /// Gives `who` CLUB from the team.
    function _fund(address who, uint256 amount) internal {
        club.transfer(who, amount);
    }

    /// `member` receives CLUB from the team and saves all of it.
    function _join(address member, uint256 amount) internal {
        _fund(member, amount);
        vm.startPrank(member);
        club.approve(address(vault), amount);
        vault.deposit(amount);
        vm.stopPrank();
    }

    /// The team shares `amount` with everyone who is a member now.
    function _yield(uint256 amount) internal {
        club.approve(address(vault), amount);
        vault.addYield(amount);
    }

    /// `member` redeems everything. Returns the CLUB received.
    function _leave(address member) internal returns (uint256) {
        uint256 before = club.balanceOf(member);
        uint256 shares = vault.sharesOf(member);
        vm.prank(member);
        vault.redeem(shares, member, member);
        return club.balanceOf(member) - before;
    }
}
