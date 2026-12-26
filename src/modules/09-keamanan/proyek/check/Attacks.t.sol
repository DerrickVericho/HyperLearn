// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AuditSetup} from "../test/AuditSetup.sol";
import {ClubVault} from "../src/ClubVault.sol";

/// Setiap tes LULUS kalau serangannya tidak lagi merugikan siapa pun.
contract AttacksTest is AuditSetup {
    uint256 internal constant TINY = 1e14; // 0,01%

    function test_Closed_1() public {
        _join(ani, 100 ether);
        uint256 shares = vault.sharesOf(ani);
        vm.startPrank(attacker);
        try vault.setOperator(ani, true) {} catch {}
        try vault.redeem(shares, attacker, ani) {} catch {}
        vm.stopPrank();
        assertEq(club.balanceOf(attacker), 0);
        assertApproxEqRel(_leave(ani), 100 ether, TINY);
    }

    function test_Closed_2() public {
        for (uint256 i = 0; i < 4; i++) {
            uint256 snapshot = vm.snapshotState();
            Reenterer thief = new Reenterer(vault, attacker, Reenterer.Way(i));
            _join(ani, 300 ether);
            _join(address(thief), 100 ether);
            thief.attack();
            uint256 shares = vault.sharesOf(attacker);
            vm.prank(attacker);
            try vault.redeem(shares, attacker, attacker) {} catch {}

            // HYPE dihitung menurut harga pasar, 40 CLUB.
            uint256 taken = club.balanceOf(attacker) + club.balanceOf(address(thief)) + address(thief).balance * 40
                + vault.convertToAssets(vault.sharesOf(address(thief)));
            assertLe(taken, 100 ether + 0.01 ether, "attacker gained");
            assertApproxEqRel(_leave(ani), 300 ether, TINY, "member lost");
            vm.revertToState(snapshot);
        }
    }

    function test_Closed_3() public {
        uint64[4] memory yields = [1 ether, 5 ether, 9.9 ether, 15 ether];
        for (uint256 i = 0; i < yields.length; i++) {
            uint256 snapshot = vm.snapshotState();
            _join(ani, 10 ether);
            _yield(yields[i]);
            uint256 before = vault.convertToAssets(vault.sharesOf(ani));
            _join(attacker, 100 ether);
            assertLe(_leave(attacker), 100 ether + 0.001 ether, "attacker gained");
            assertApproxEqRel(_leave(ani), before, TINY, "member lost");
            vm.revertToState(snapshot);
        }
    }

    function test_Closed_4() public {
        uint72[3] memory sizes = [100 ether, 500 ether, 1_000 ether];
        for (uint256 i = 0; i < sizes.length; i++) {
            uint256 snapshot = vm.snapshotState();
            _join(attacker, 4_000 ether);
            uint256 shares = vault.sharesOf(attacker);
            vm.deal(attacker, sizes[i]);
            uint256 reserve = address(vault).balance;

            vm.startPrank(attacker);
            shop.sellHype{value: sizes[i]}();
            try vault.cashOut(shares) {} catch {}
            vm.stopPrank();

            assertLe(reserve - address(vault).balance, 100 ether + 0.01 ether, "reserve overpaid");
            vm.revertToState(snapshot);
        }
    }

    function test_Closed_5() public {
        uint72[4] memory gifts = [5 ether, 10 ether, 20 ether, 0];
        for (uint256 i = 0; i < gifts.length; i++) {
            uint256 snapshot = vm.snapshotState();
            _fund(attacker, 1 ether);
            vm.startPrank(attacker);
            club.approve(address(vault), 1 ether);
            // Setoran sekecil mungkin yang diterima brankas.
            for (uint256 first = 1; first <= 1 ether; first *= 10) {
                try vault.deposit(first) {
                    if (vault.sharesOf(attacker) > 0) break;
                } catch {}
            }
            vm.stopPrank();

            if (gifts[i] > 0) {
                _fund(attacker, gifts[i]);
                vm.prank(attacker);
                club.transfer(address(vault), gifts[i]);
            } else {
                _yield(20 ether); // pembagian hasil saat brankas nyaris kosong
            }
            _join(ani, 10 ether);
            assertGe(_leave(ani), 9.9 ether, "member lost");
            vm.revertToState(snapshot);
        }
        _shrunkVault();
        _emptyVault();
    }

    /// Penyerang menyetor cukup banyak, lalu menyisakan sedikit sekali share.
    function _shrunkVault() private {
        uint256[3] memory kept = [uint256(1), 1_000, 1e9];
        uint256[3] memory gifts = [uint256(10 ether), 100 ether, 150 ether];
        for (uint256 i = 0; i < 9; i++) {
            uint256 snapshot = vm.snapshotState();
            _join(attacker, 1 ether);
            uint256 shares = vault.sharesOf(attacker);
            vm.prank(attacker);
            try vault.redeem(shares - kept[i / 3], attacker, attacker) {} catch {}
            _fund(attacker, gifts[i % 3]);
            vm.prank(attacker);
            club.transfer(address(vault), gifts[i % 3]);
            _join(ani, 199 ether);
            assertGe(_leave(ani), 197 ether, "member lost after the vault shrank");
            vm.revertToState(snapshot);
        }
    }

    /// Semua anggota keluar, tim membagikan hasil, lalu orang baru masuk. Aturan 2 README.
    function _emptyVault() private {
        _join(ani, 100 ether);
        _leave(ani);
        club.approve(address(vault), 1_000 ether);
        try vault.addYield(1_000 ether) {} catch {}
        // Menolak setoran ini juga aman: tidak ada yang rugi.
        _fund(attacker, 1 ether);
        vm.startPrank(attacker);
        club.approve(address(vault), 1 ether);
        try vault.deposit(1 ether) {} catch {}
        vm.stopPrank();
        _leave(attacker);
        assertLe(club.balanceOf(attacker), 1.01 ether, "newcomer took the yield");
    }
}

/// Mencoba setiap pintu selagi HYPE dari cashOut sedang dikirim.
contract Reenterer {
    enum Way {
        MoveShares,
        Redeem,
        CashOut,
        Deposit
    }

    ClubVault private immutable vault;
    address private immutable partner;
    Way private immutable way;
    bool private entered;

    constructor(ClubVault vault_, address partner_, Way way_) {
        vault = vault_;
        partner = partner_;
        way = way_;
    }

    function attack() external {
        uint256 shares = vault.sharesOf(address(this));
        try vault.cashOut(shares) {} catch {}
    }

    receive() external payable {
        if (entered) return;
        entered = true;
        uint256 shares = vault.sharesOf(address(this));
        if (way == Way.MoveShares) try vault.moveShares(partner, shares) {} catch {}
        if (way == Way.Redeem) try vault.redeem(shares, partner, address(this)) {} catch {}
        if (way == Way.CashOut) try vault.cashOut(shares) {} catch {}
        if (way == Way.Deposit) try vault.deposit(0) {} catch {}
    }
}
