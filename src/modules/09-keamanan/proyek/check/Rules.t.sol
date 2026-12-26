// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AuditSetup} from "../test/AuditSetup.sol";
import {ClubVault} from "../src/ClubVault.sol";

/// Aturan README yang harus tetap berjalan sesudah ditambal.
contract RulesTest is AuditSetup {
    uint256 internal constant TINY = 1e14; // 0,01%

    function test_Rule_DepositAndRedeem() public {
        _join(ani, 100 ether);
        _join(budi, 300 ether);
        assertApproxEqRel(_leave(ani), 100 ether, TINY);
        assertApproxEqRel(_leave(budi), 300 ether, TINY);
        // Sesudah semua keluar, brankas tetap bisa dipakai.
        _join(ani, 50 ether);
        assertApproxEqRel(_leave(ani), 50 ether, TINY);
    }

    function test_Rule_YieldGoesToCurrentMembers() public {
        _join(ani, 100 ether);
        _yield(50 ether);
        _join(budi, 90 ether);
        assertApproxEqRel(_leave(budi), 90 ether, TINY);
        assertApproxEqRel(_leave(ani), 150 ether, TINY);
    }

    function test_Rule_OperatorMayRedeemUntilRemoved() public {
        _join(ani, 100 ether);
        uint256 shares = vault.sharesOf(ani);
        vm.prank(ani);
        vault.setOperator(budi, true);
        vm.prank(budi);
        vault.redeem(shares / 2, budi, ani);
        assertApproxEqRel(club.balanceOf(budi), 50 ether, TINY);

        vm.prank(ani);
        vault.setOperator(budi, false);
        vm.expectRevert();
        vm.prank(budi);
        vault.redeem(shares / 4, budi, ani);
    }

    function test_Rule_CashOutPaysMemberAndTeam() public {
        _join(ani, 400 ether);
        _join(budi, 400 ether);
        uint256 team = club.balanceOf(address(this));
        uint256 shares = vault.sharesOf(ani);
        vm.prank(ani);
        vault.cashOut(shares / 2);
        assertApproxEqRel(ani.balance, 5 ether, TINY);
        assertApproxEqRel(club.balanceOf(address(this)) - team, 200 ether, TINY);
        assertApproxEqRel(_leave(ani), 200 ether, TINY);
        assertApproxEqRel(_leave(budi), 400 ether, TINY);
    }

    function test_Rule_ContractsAreMembersToo() public {
        SmartWallet wallet = new SmartWallet();
        _join(address(wallet), 400 ether);
        wallet.run(address(vault), abi.encodeCall(ClubVault.cashOut, (vault.sharesOf(address(wallet)))));
        assertApproxEqRel(address(wallet).balance, 10 ether, TINY);
        assertEq(wallet.received(), address(wallet).balance);
    }

    function test_Rule_PriceMayBeOneHourOld() public {
        _join(ani, 400 ether);
        uint256 shares = vault.sharesOf(ani);
        vm.warp(block.timestamp + 1 hours);
        vm.prank(ani);
        vault.cashOut(shares);
        assertApproxEqRel(ani.balance, 10 ether, TINY);
    }

    function test_Rule_OlderPriceIsRefused() public {
        _join(ani, 400 ether);
        uint256 shares = vault.sharesOf(ani);
        vm.warp(block.timestamp + 1 hours + 1);
        vm.expectRevert();
        vm.prank(ani);
        vault.cashOut(shares);
    }

    function test_Rule_SharesCanBeMoved() public {
        _join(ani, 100 ether);
        uint256 shares = vault.sharesOf(ani);
        vm.prank(ani);
        vault.moveShares(budi, shares / 4);
        assertApproxEqRel(_leave(budi), 25 ether, TINY);
        assertApproxEqRel(_leave(ani), 75 ether, TINY);
        vm.expectRevert();
        vm.prank(ani);
        vault.moveShares(budi, 1 ether);
    }

    function test_Rule_PauseClosesTwoDoorsOnly() public {
        _join(ani, 100 ether);
        uint256 shares = vault.sharesOf(ani);
        _fund(budi, 10 ether);
        vault.pause();

        vm.startPrank(budi);
        club.approve(address(vault), 10 ether);
        vm.expectRevert();
        vault.deposit(10 ether);
        vm.stopPrank();

        vm.expectRevert();
        vm.prank(ani);
        vault.cashOut(shares / 2);
        assertApproxEqRel(_leave(ani), 100 ether, TINY);

        vault.unpause();
        vm.prank(budi);
        vault.deposit(10 ether);
        assertApproxEqRel(_leave(budi), 10 ether, TINY);
    }

    function test_Rule_OnlyTheTeamPausesAndAddsYield() public {
        vm.startPrank(attacker);
        vm.expectRevert();
        vault.pause();
        vm.expectRevert();
        vault.addYield(0);
        vm.stopPrank();
    }
}

/// Dompet berupa kontrak. receive() menulis storage, jadi butuh lebih dari 2.300 gas.
contract SmartWallet {
    uint256 public received;

    receive() external payable {
        received += msg.value;
    }

    function run(address to, bytes calldata data) external {
        (bool ok,) = to.call(data);
        require(ok, "call failed");
    }
}
