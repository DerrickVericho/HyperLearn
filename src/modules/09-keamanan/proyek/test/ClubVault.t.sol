// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AuditSetup} from "./AuditSetup.sol";

/// The team's own tests. All green.
contract ClubVaultTest is AuditSetup {
    function test_DepositAndRedeem() public {
        _join(ani, 100 ether);
        _join(budi, 300 ether);
        assertApproxEqRel(_leave(ani), 100 ether, 1e12);
        assertApproxEqRel(_leave(budi), 300 ether, 1e12);
    }

    function test_YieldIsShared() public {
        _join(ani, 100 ether);
        _join(budi, 300 ether);
        _yield(40 ether);
        assertApproxEqRel(_leave(ani), 110 ether, 1e12);
        assertApproxEqRel(_leave(budi), 330 ether, 1e12);
    }

    function test_CashOutPaysMarketPrice() public {
        _join(ani, 400 ether);
        uint256 shares = vault.sharesOf(ani);
        vm.prank(ani);
        vault.cashOut(shares / 2);
        assertApproxEqRel(ani.balance, 5 ether, 1e12);
        assertApproxEqRel(vault.convertToAssets(vault.sharesOf(ani)), 200 ether, 1e12);
    }

    function test_PauseStopsDepositButNotRedeem() public {
        _join(ani, 100 ether);
        vault.pause();
        vm.expectRevert();
        vault.deposit(1 ether);
        assertApproxEqRel(_leave(ani), 100 ether, 1e12);
    }

    function test_RevertWhen_StrangerAddsYieldOrPauses() public {
        vm.startPrank(attacker);
        vm.expectRevert();
        vault.addYield(0);
        vm.expectRevert();
        vault.pause();
        vm.stopPrank();
    }
}
