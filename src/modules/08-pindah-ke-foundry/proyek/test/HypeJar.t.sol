// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {HypeJar} from "../src/HypeJar.sol";
import {JarSetup} from "./JarSetup.sol";

contract HypeJarTest is JarSetup {
    // Contoh yang sudah jadi.
    function test_DepositIsRecorded() public {
        vm.deal(ani, 5 ether);
        vm.prank(ani);
        jar.deposit{value: 2 ether}();

        assertEq(jar.balanceOf(ani), 2 ether);
        assertEq(jar.totalSaved(), 2 ether);
        assertEq(ani.balance, 3 ether);
    }

    // Tugas 1. Pindahkan kedua tes dari lab browser. Penabungnya sekarang ani, bukan kontrak ini.
    function test_WithdrawAtUnlockTime() public {
        // Tulis di sini
    }

    function test_RevertWhen_OneSecondBeforeUnlock() public {
        // Tulis di sini
    }

    // Tugas 2. whype.setRefuses(true) membuat WHYPE palsu mengembalikan false.
    function test_RevertWhen_WhypeRefuses() public {
        // Tulis di sini
    }

    /// Mengisi celengan `saver`. Boleh kamu pakai di semua tes.
    function _save(address saver, uint256 amount) internal {
        vm.deal(saver, amount);
        vm.prank(saver);
        jar.deposit{value: amount}();
    }
}
