// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {JarSetup} from "./JarSetup.sol";

contract HypeJarFuzzTest is JarSetup {
    // Tugas 3. Tulis dari kalimat: berapa pun amount dan bps, tidak ada wei yang hilang.
    function testFuzz_SplitKeepsEveryWei(uint256 amount, uint256 bps) public {
        // Tulis di sini
    }

    // Tugas 4. Tulis dari kalimat: lock kedua tidak pernah membuat unlockAt lebih awal.
    function testFuzz_LockNeverShortens(uint256 first, uint256 second) public {
        // Tulis di sini
    }
}
